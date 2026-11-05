// WP-18A: private PDF upload through Cloud Storage without sending up to
// 20 MiB through a Callable. The backend issues a short-lived V4 signed PUT
// URL for one private object; Storage Security Rules stay deny-all (signed
// URLs are authorized by the service-account signature, not by client SDK
// rules). Import downloads the object ONCE and always deletes it (retention:
// none after processing; a bucket lifecycle rule removes abandoned uploads).
// Intentionally unexported Callable factory; nothing is deployed here.
import {createHash, randomUUID} from 'node:crypto';
import {assertAccountNotFenced} from './account-deletion-fence.mjs';
import {PDF_MAX_BYTES} from './source-pdf-intake.mjs';
import {createSourceImportQuota, publicDraft, SOURCE_IMPORT_CALLABLE_OPTIONS} from './source-import-callable.mjs';
import {createSourceImportService} from './source-import-service.mjs';
import {createSourceMetadataAi} from './source-metadata-ai.mjs';
import {createPrivateSourceDraftStore} from './source-import-draft.mjs';

export const UPLOAD_PREFIX = 'privateSourceUploads';
export const UPLOAD_URL_TTL_MS = 10 * 60 * 1000;
export const MAX_UPLOAD_URLS_PER_HOUR = 6;
const HOUR_MS = 3_600_000;
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fail = () => new Error('Private source upload unavailable');
export const uploadObjectPath = (ownerUid, uploadId) => `${UPLOAD_PREFIX}/${ownerUid}/${uploadId}.pdf`;
const LENGTH_RANGE = `1,${PDF_MAX_BYTES}`;
// A replayed signed PUT cannot overwrite an existing live PDF.
const CREATE_ONLY_GENERATION = '0';

export function createPrivateSourceUploads({bucket, db, now = Date.now, newId = randomUUID} = {}) {
  if (typeof bucket?.file !== 'function' || typeof db?.runTransaction !== 'function' ||
      typeof db?.collection !== 'function' || typeof now !== 'function' || typeof newId !== 'function')
    throw new TypeError('Trusted Storage and Firestore Admin SDK required');
  const ref = (collection, id) => db.collection(collection).doc(id);

  async function issue({ownerUid}) {
    if (!UID.test(ownerUid ?? '')) throw fail();
    const time = now(), uploadId = newId();
    if (!UUID.test(uploadId)) throw fail();
    const hour = Math.floor(time / HOUR_MS);
    const allowed = await db.runTransaction(async tx => {
      await assertAccountNotFenced({db, tx, ownerUid});
      const quotaRef = ref('sourceUploadQuotaHours', digest([ownerUid, hour]));
      const quota = await tx.get(quotaRef);
      const count = quota.exists ? quota.data()?.count : 0;
      if (!Number.isSafeInteger(count) || count < 0) throw fail();
      if (count >= MAX_UPLOAD_URLS_PER_HOUR) return false;
      const iso = new Date(time).toISOString();
      // expiresAt fields are Firestore TTL targets (configured manually).
      tx.set(quotaRef, {schemaVersion: '1.0', ownerUid, hour, count: count + 1, updatedAt: iso,
        expiresAt: new Date((hour + 25) * HOUR_MS)});
      tx.create(ref('sourceUploads', digest([ownerUid, uploadId])), {schemaVersion: '1.0', ownerUid, uploadId,
        status: 'issued', createdAt: iso, urlExpiresAtMs: time + UPLOAD_URL_TTL_MS,
        expiresAt: new Date(time + 24 * HOUR_MS)});
      return true;
    });
    if (!allowed) return {schemaVersion: '1.0', status: 'rate_limited'};
    const [uploadUrl] = await bucket.file(uploadObjectPath(ownerUid, uploadId)).getSignedUrl({
      version: 'v4', action: 'write', expires: time + UPLOAD_URL_TTL_MS, contentType: 'application/pdf',
      extensionHeaders: {'x-goog-content-length-range': LENGTH_RANGE,
        'x-goog-if-generation-match': CREATE_ONLY_GENERATION}});
    if (typeof uploadUrl !== 'string' || !uploadUrl.startsWith('https://')) throw fail();
    return {schemaVersion: '1.0', status: 'issued', uploadId, uploadUrl, method: 'PUT',
      headers: {'content-type': 'application/pdf', 'x-goog-content-length-range': LENGTH_RANGE,
        'x-goog-if-generation-match': CREATE_ONLY_GENERATION},
      expiresAtMs: time + UPLOAD_URL_TTL_MS};
  }

  /** One-shot: claims the upload, downloads the bytes and ALWAYS deletes the object. */
  async function consume({ownerUid, uploadId}) {
    if (!UID.test(ownerUid ?? '') || !UUID.test(uploadId ?? '')) throw fail();
    const recordRef = ref('sourceUploads', digest([ownerUid, uploadId]));
    await db.runTransaction(async tx => {
      await assertAccountNotFenced({db, tx, ownerUid});
      const snap = await tx.get(recordRef);
      const rec = snap.exists ? snap.data() : null;
      if (rec?.schemaVersion !== '1.0' || rec.ownerUid !== ownerUid || rec.uploadId !== uploadId ||
          rec.status !== 'issued') throw fail();
      tx.update(recordRef, {status: 'consumed', consumedAt: new Date(now()).toISOString()});
    });
    const file = bucket.file(uploadObjectPath(ownerUid, uploadId));
    try {
      const [meta] = await file.getMetadata();
      const size = Number(meta?.size);
      if (meta?.contentType !== 'application/pdf' || !Number.isSafeInteger(size) || size < 1 || size > PDF_MAX_BYTES)
        throw fail();
      const [bytes] = await file.download();
      if (!(bytes instanceof Uint8Array) || bytes.length !== size) throw fail();
      return new Uint8Array(bytes);
    } finally {
      // Never report a successful import if private-PDF cleanup failed.
      // Bucket lifecycle remains a separate fallback for abandoned objects.
      await file.delete({ignoreNotFound: true}).catch(() => { throw fail(); });
    }
  }
  return Object.freeze({issue, consume});
}

/** Unexported v2 Callable: {action:'issue'} or {action:'import', requestId, uploadId}. */
export function createSourceUploadCallableRuntime({onCall, HttpsError, db, bucket, ai,
  model = 'gemini-3.5-flash-lite', maxImportsPerHour = 2} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function')
    throw new TypeError('Verified Firebase v2 callable dependencies required');
  const uploads = createPrivateSourceUploads({bucket, db});
  const quota = createSourceImportQuota({db, maxImportsPerHour});
  const draftStore = createPrivateSourceDraftStore({db});
  const importer = createSourceImportService({draftStore, metadataAi: createSourceMetadataAi({ai, model})});
  return onCall({...SOURCE_IMPORT_CALLABLE_OPTIONS}, async event => {
    const ownerUid = event?.auth?.uid;
    if (!UID.test(ownerUid ?? '')) throw new HttpsError('unauthenticated', 'Sign-in required');
    if (typeof event?.app?.appId !== 'string' || !event.app.appId || event.app.alreadyConsumed === true)
      throw new HttpsError('permission-denied', 'Verified App Check required');
    const d = event?.data;
    const keys = d && typeof d === 'object' && !Array.isArray(d) ? Object.keys(d).sort().join(',') : '';
    const isIssue = keys === 'action,schemaVersion' && d.action === 'issue';
    const isImport = keys === 'action,requestId,schemaVersion,uploadId' && d.action === 'import' &&
      UUID.test(d.requestId ?? '') && UUID.test(d.uploadId ?? '');
    if (d?.schemaVersion !== '1.0' || (!isIssue && !isImport))
      throw new HttpsError('invalid-argument', 'Invalid source upload request');
    try {
      if (isIssue) return await uploads.issue({ownerUid});
      const fingerprint = quota.fingerprint(ownerUid, `upload:${d.uploadId}`);
      const claim = await quota.claim({ownerUid, requestId: d.requestId, fingerprint});
      if (claim?.state === 'rate_limited' || claim?.state === 'retry_exhausted')
        throw new HttpsError('resource-exhausted', 'Import quota exceeded');
      if (claim?.state === 'conflict') throw new HttpsError('already-exists', 'Import request ID conflict');
      if (claim?.state === 'pending') throw new HttpsError('aborted', 'Import already running; retry later');
      if (claim?.state === 'done') return publicDraft(await draftStore.find({ownerUid, sourceSha256: claim.sourceSha256}));
      if (claim?.state !== 'claimed') throw fail();
      const bytes = await uploads.consume({ownerUid, uploadId: d.uploadId});
      const imported = publicDraft(await importer.importFile({ownerUid, bytes}));
      await quota.complete({ownerUid, requestId: d.requestId, fingerprint, leaseId: claim.leaseId,
        sourceSha256: imported.sourceSha256});
      return imported;
    } catch (error) {
      if (error instanceof HttpsError && ['resource-exhausted', 'already-exists', 'aborted'].includes(error.code)) throw error;
      throw new HttpsError('internal', 'Private source upload temporarily unavailable');
    }
  });
}
