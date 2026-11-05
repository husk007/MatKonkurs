// WP-18A: guarded, intentionally unexported Firebase v2 Callable factory.
// Source PDF and URL are never stored in quota jobs or returned to clients.
import {createHash, randomUUID} from 'node:crypto';
import {assertAccountNotFenced} from './account-deletion-fence.mjs';

export const SOURCE_IMPORT_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck: true, timeoutSeconds: 120, memory: '512MiB', maxInstances: 3
});
const HOUR_MS = 3_600_000;
const LEASE_MS = 180_000; // longer than the 120-second Callable lifetime
// One initial Gemini attempt plus at most two recoveries of an expired lease.
// Prevents an attacker from reusing one quota slot for unlimited paid calls.
export const MAX_SOURCE_IMPORT_ATTEMPTS = 3;
const FIELDS = ['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType'];
const uidOk = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(s);
const requestOk = s => typeof s === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
const shaOk = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fail = () => new Error('Private source import unavailable');
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const ownOnly = (value, keys) => record(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const validTime = now => {
  const result = now();
  if (!Number.isSafeInteger(result) || result < 0 || result > 8_640_000_000_000_000 - 300_000)
    throw fail();
  return result;
};

function parseRequest(data) {
  if (!ownOnly(data, ['schemaVersion', 'requestId', 'url']) ||
      data.schemaVersion !== '1.0' || !requestOk(data.requestId) ||
      typeof data.url !== 'string' || data.url.length < 10 || data.url.length > 2048 ||
      data.url !== data.url.trim()) return null;
  try {
    const url = new URL(data.url);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || url.hash)
      return null;
  } catch { return null; }
  // SSRF, DNS pinning, redirects and PDF limits are independently revalidated
  // by intakePdfHttps; parsing here is not an SSRF security boundary.
  return {requestId: data.requestId, url: data.url};
}

/** Persist only metadata in the public Callable response; reject unknown shapes. */
export function publicDraft(value) {
  const keys = ['schemaVersion', 'sourceSha256', 'status', 'candidate',
    'confidence', 'reviewFields', 'confirmedMetadata', 'publishReady'];
  if (!ownOnly(value, keys) || value.schemaVersion !== '1.0' ||
      !shaOk(value.sourceSha256) || value.publishReady !== false ||
      !['confirmed', 'needs_confirmation'].includes(value.status) ||
      !ownOnly(value.candidate, FIELDS) || !ownOnly(value.confidence, FIELDS) ||
      !Array.isArray(value.reviewFields) || value.reviewFields.length > FIELDS.length ||
      value.reviewFields.some(field => !FIELDS.includes(field)) ||
      (value.status === 'confirmed' ? !ownOnly(value.confirmedMetadata, FIELDS) :
        value.confirmedMetadata !== null)) throw fail();
  for (const key of FIELDS) {
    const val = value.candidate[key];
    const conf = value.confidence[key];
    if (!(val === null || typeof val === 'string' || Number.isInteger(val)) ||
        (typeof val === 'string' && val.length > 64) ||
        typeof conf !== 'number' || !Number.isFinite(conf) || conf < 0 || conf > 1)
      throw fail();
    if (value.status === 'confirmed') {
      const confirmed = value.confirmedMetadata[key];
      if (!(confirmed === null || typeof confirmed === 'string' || Number.isInteger(confirmed)) ||
          (typeof confirmed === 'string' && confirmed.length > 64)) throw fail();
    }
  }
  return {schemaVersion: '1.0', sourceSha256: value.sourceSha256,
    status: value.status, candidate: Object.fromEntries(FIELDS.map(k => [k, value.candidate[k]])),
    confidence: Object.fromEntries(FIELDS.map(k => [k, value.confidence[k]])),
    reviewFields: [...value.reviewFields],
    confirmedMetadata: value.status === 'confirmed'
      ? Object.fromEntries(FIELDS.map(k => [k, value.confirmedMetadata[k]])) : null,
    publishReady: false};
}

/** Atomic per-owner/per-request reservation, rate limit and deletion fence. */
export function createSourceImportQuota({db, now = Date.now, maxImportsPerHour = 2} = {}) {
  if (typeof db?.collection !== 'function' || typeof db?.runTransaction !== 'function' ||
      typeof now !== 'function' || !Number.isSafeInteger(maxImportsPerHour) ||
      maxImportsPerHour < 1 || maxImportsPerHour > 10) throw new TypeError('Trusted quota port required');
  const ref = (collection, id) => db.collection(collection).doc(id);
  return Object.freeze({
    fingerprint: (ownerUid, url) => {
      if (!uidOk(ownerUid) || typeof url !== 'string') throw fail();
      return digest([ownerUid, url]);
    },
    async claim({ownerUid, requestId, fingerprint}) {
      if (!uidOk(ownerUid) || !requestOk(requestId) || !shaOk(fingerprint)) throw fail();
      const jobRef = ref('sourceImportJobs', digest([ownerUid, requestId]));
      return db.runTransaction(async tx => {
        await assertAccountNotFenced({db, tx, ownerUid});
        const snapshot = await tx.get(jobRef);
        const time = validTime(now);
        if (snapshot.exists) {
          const job = snapshot.data();
          if (job?.schemaVersion !== '1.0' || job.ownerUid !== ownerUid ||
              job.requestId !== requestId || job.fingerprint !== fingerprint)
            return {state: 'conflict'};
          if (job.status === 'done' && shaOk(job.sourceSha256))
            return {state: 'done', sourceSha256: job.sourceSha256};
          if (job.status !== 'working' || !Number.isSafeInteger(job.leaseUntil) ||
              job.leaseUntil < 0 || job.leaseUntil > time + LEASE_MS) throw fail();
          const attempts = job.attemptCount === undefined ? 1 : job.attemptCount;
          if (!Number.isSafeInteger(attempts) || attempts < 1 ||
              attempts > MAX_SOURCE_IMPORT_ATTEMPTS) throw fail();
          if (job.leaseUntil > time) return {state: 'pending'};
          if (attempts >= MAX_SOURCE_IMPORT_ATTEMPTS) return {state: 'retry_exhausted'};
          const leaseId = randomUUID();
          tx.update(jobRef, {leaseId, leaseUntil: time + LEASE_MS,
            attemptCount: attempts + 1, updatedAt: new Date(time).toISOString()});
          return {state: 'claimed', leaseId};
        }
        if (snapshot.exists !== false) throw fail();
        const hour = Math.floor(time / HOUR_MS);
        const quotaRef = ref('sourceImportQuotaHours', digest([ownerUid, hour]));
        const quotaSnap = await tx.get(quotaRef);
        const quota = quotaSnap.exists ? quotaSnap.data() : null;
        if (quota && (quota.schemaVersion !== '1.0' || quota.ownerUid !== ownerUid ||
            quota.hour !== hour || !Number.isSafeInteger(quota.count) ||
            quota.count < 1 || quota.count > maxImportsPerHour)) throw fail();
        if (quota && quota.count >= maxImportsPerHour)
          return {state: 'rate_limited'};
        const expiresAt = new Date((hour + 73) * HOUR_MS);
        const iso = new Date(time).toISOString();
        if (quota) tx.update(quotaRef, {count: quota.count + 1, updatedAt: iso, expiresAt});
        else tx.create(quotaRef, {schemaVersion:'1.0', ownerUid, hour, count:1,
          createdAt:iso, updatedAt:iso, expiresAt});
        const leaseId = randomUUID();
        tx.create(jobRef, {schemaVersion:'1.0', ownerUid, requestId, fingerprint,
          status:'working', leaseId, leaseUntil:time + LEASE_MS, attemptCount:1,
          createdAt:iso, updatedAt:iso});
        return {state:'claimed', leaseId};
      });
    },
    async complete({ownerUid, requestId, fingerprint, leaseId, sourceSha256}) {
      if (!uidOk(ownerUid) || !requestOk(requestId) || !shaOk(fingerprint) ||
          !requestOk(leaseId) || !shaOk(sourceSha256)) throw fail();
      const jobRef = ref('sourceImportJobs', digest([ownerUid, requestId]));
      return db.runTransaction(async tx => {
        await assertAccountNotFenced({db, tx, ownerUid});
        const snapshot = await tx.get(jobRef);
        const time = validTime(now);
        const job = snapshot.exists ? snapshot.data() : null;
        if (job?.schemaVersion !== '1.0' || job.ownerUid !== ownerUid ||
            job.requestId !== requestId || job.fingerprint !== fingerprint ||
            job.status !== 'working' || job.leaseId !== leaseId ||
            !Number.isSafeInteger(job.leaseUntil) || job.leaseUntil <= time)
          throw fail();
        tx.update(jobRef, {status:'done', sourceSha256, leaseId:null,
          leaseUntil:null, updatedAt:new Date(time).toISOString()});
      });
    }
  });
}

/** Factory only; deliberately no deployable export or unauthenticated HTTP handler. */
export function createFirebaseV2SourceImportCallable({onCall, HttpsError, quota,
  importer, draftStore} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function' ||
      typeof quota?.fingerprint !== 'function' || typeof quota?.claim !== 'function' ||
      typeof quota?.complete !== 'function' || typeof importer?.importHttps !== 'function' ||
      typeof draftStore?.find !== 'function') throw new TypeError('Trusted callable ports required');
  return onCall({...SOURCE_IMPORT_CALLABLE_OPTIONS}, async event => {
    if (!uidOk(event?.auth?.uid)) throw new HttpsError('unauthenticated', 'Sign-in required');
    if (typeof event?.app?.appId !== 'string' || !event.app.appId ||
        event.app.alreadyConsumed === true)
      throw new HttpsError('permission-denied', 'Verified App Check required');
    const request = parseRequest(event?.data);
    if (!request) throw new HttpsError('invalid-argument', 'Invalid source import request');
    const ownerUid = event.auth.uid;
    try {
      const fingerprint = quota.fingerprint(ownerUid, request.url);
      const claim = await quota.claim({ownerUid, requestId:request.requestId, fingerprint});
      if (claim?.state === 'rate_limited' || claim?.state === 'retry_exhausted')
        throw new HttpsError('resource-exhausted', 'Import quota exceeded');
      if (claim?.state === 'conflict')
        throw new HttpsError('already-exists', 'Import request ID conflict');
      if (claim?.state === 'pending')
        throw new HttpsError('aborted', 'Import already running; retry later');
      if (claim?.state === 'done') {
        const existing = await draftStore.find({ownerUid, sourceSha256:claim.sourceSha256});
        return publicDraft(existing);
      }
      if (claim?.state !== 'claimed' || !requestOk(claim.leaseId)) throw fail();
      const imported = publicDraft(await importer.importHttps({ownerUid, url:request.url}));
      await quota.complete({ownerUid, requestId:request.requestId, fingerprint,
        leaseId:claim.leaseId, sourceSha256:imported.sourceSha256});
      return imported;
    } catch (error) {
      // Only predeclared transport errors are safe to show; provider/SDK
      // messages can contain PDF text or URL and are always hidden.
      if (error instanceof HttpsError && ['resource-exhausted', 'already-exists', 'aborted'].includes(error.code))
        throw error;
      throw new HttpsError('internal', 'Private source import temporarily unavailable');
    }
  });
}
