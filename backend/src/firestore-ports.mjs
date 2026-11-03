import {createHash, randomUUID} from 'node:crypto';
import {assertGeneratorResponse, assertPrivateAnswerKey} from '../../shared/generator-protocol.mjs';
import {quotaExpiresAt} from './quota-retention.mjs';
import {assertAccountNotFenced, isAccountFenced} from './account-deletion-fence.mjs';
import {assertValidFirestoreNow, boundedLeaseUntil, MAX_FIRESTORE_LEASE_MS,
  isRepresentableFirestoreLease, isActiveFirestoreLease} from './firestore-clock.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
const isString = value => typeof value === 'string' && value.length > 0;
export const generatorJobId = (ownerUid, requestId) => digest(JSON.stringify([ownerUid, requestId]));
export const approvedProfileId = (contestId, profileVersion) => digest(JSON.stringify([contestId, profileVersion]));
const HOUR_MS = 60 * 60 * 1000;
export const generationQuotaId = (ownerUid, hour) => digest(JSON.stringify([ownerUid, hour]));

// Accepts a trusted Firebase Admin Firestore instance. No untrusted client SDK is allowed.
export function createFirestorePorts({db, clock=()=>Date.now(), leaseMs=90_000, maxJobsPerHour=8}={}) {
  if (!db || typeof db.runTransaction !== 'function' || typeof db.collection !== 'function' ||
      !Number.isSafeInteger(leaseMs) || leaseMs < 30_000 || leaseMs > MAX_FIRESTORE_LEASE_MS ||
      !Number.isSafeInteger(maxJobsPerHour) || maxJobsPerHour < 1 || maxJobsPerHour > 240) {
    throw new TypeError('Trusted Firestore Admin SDK and bounded lease required');
  }
  const ref = (collection, id) => db.collection(collection).doc(id);
  return {
    profiles: {
      async resolve(request) {
        const snapshot = await ref('referenceProfiles', approvedProfileId(request.contestId, request.profileVersion)).get();
        if (!snapshot.exists) return null;
        const data = snapshot.data();
        if (data?.approved !== true || data?.profileVersion !== request.profileVersion) return null;
        // Reference profiles are public abstract statistics. Never load sourceMetadata or PDFs.
        return {approved: true, profile: data.payload, policy: data.policy};
      }
    },
    jobs: {
      // Re-read the authoritative job before every paid model stage. A delayed
      // event-loop heartbeat must not be mistaken for an active Firestore lease.
      // This is read-only; renew() remains the sole heartbeat writer.
      async isActive({ownerUid, requestId, fingerprint, leaseId}) {
        if (![ownerUid, requestId, fingerprint, leaseId].every(isString))
          throw TypeError('Invalid job identity');
        if (await isAccountFenced({db,ownerUid})) return false;
        const snapshot = await ref('generationJobs', generatorJobId(ownerUid, requestId)).get();
        const now = assertValidFirestoreNow(clock());
        if (!snapshot.exists) return false;
        const state = snapshot.data();
        return state?.ownerUid === ownerUid && state.requestId === requestId &&
          state.fingerprint === fingerprint && state.leaseId === leaseId &&
          state.status === 'working' && isActiveFirestoreLease(state.leaseUntil, now);
      },
      // Renew while a model call is pending, well ahead of lease expiry.
      leaseHeartbeatMs: Math.floor(leaseMs / 3),
      async renew({ownerUid, requestId, fingerprint, leaseId}) {
        if (![ownerUid, requestId, fingerprint, leaseId].every(isString))
          throw TypeError('Invalid job identity');
        const jobRef = ref('generationJobs', generatorJobId(ownerUid, requestId));
        return db.runTransaction(async tx => {
          await assertAccountNotFenced({db,tx,ownerUid});
          const snapshot = await tx.get(jobRef);
          const state = snapshot.exists ? snapshot.data() : null;
          const now = assertValidFirestoreNow(clock());
          if (!state || state.ownerUid !== ownerUid ||
              state.requestId !== requestId || state.fingerprint !== fingerprint ||
              state.status !== 'working' || state.leaseId !== leaseId ||
              !isActiveFirestoreLease(state.leaseUntil, now)) {
            throw Error('Stale job lease');
          }
          tx.update(jobRef, {leaseUntil: boundedLeaseUntil(now, leaseMs), updatedAt: new Date(now).toISOString()});
        });
      },
      async claim({ownerUid, requestId, fingerprint}) {
        if (![ownerUid, requestId, fingerprint].every(isString)) throw TypeError('Invalid job identity');
        const jobRef = ref('generationJobs', generatorJobId(ownerUid, requestId));
        return db.runTransaction(async tx => {
          await assertAccountNotFenced({db,tx,ownerUid});
          const snapshot = await tx.get(jobRef);
          const now = assertValidFirestoreNow(clock());
          if (snapshot.exists) {
            const state = snapshot.data();
            if (state.ownerUid !== ownerUid || state.requestId !== requestId ||
                state.fingerprint !== fingerprint) return {state:'conflict'};
            if (state.status === 'done') {
              // Historical provider failures could be mistakenly finalized.
              // Recover only owner/fingerprint-matched retryable results after
              // a lease-length cooldown, keeping the original hourly charge.
              const saved = state.response;
              if (saved?.schemaVersion !== '1.0' || saved.requestId !== requestId ||
                  saved.status !== 'error' || saved.error?.retryable !== true ||
                  !['RATE_LIMITED', 'TEMPORARILY_UNAVAILABLE'].includes(saved.error?.code)) {
                return {state:'done', response:state.response};
              }
              const completedAt = Date.parse(state.updatedAt);
              if (!Number.isSafeInteger(completedAt) || completedAt < 0 || completedAt > now)
                throw Error('Invalid legacy retry timestamp');
              if (now - completedAt < leaseMs) return {state:'pending'};
              const leaseId = randomUUID();
              tx.update(jobRef, {status:'working', response:null, leaseId,
                leaseUntil:boundedLeaseUntil(now, leaseMs), updatedAt:new Date(now).toISOString()});
              return {state:'claimed', leaseId};
            }
            if (state.status !== 'working') throw Error('Invalid existing job state');
            if (!isRepresentableFirestoreLease(state.leaseUntil)) throw Error('Invalid lease');
            if (state.leaseUntil > now) {
              // Corrupt or artificially inflated future leases must not fence a
              // request indefinitely or authorize expensive model work.
              if (!isActiveFirestoreLease(state.leaseUntil, now)) throw Error('Invalid lease');
              return {state:'pending'};
            }
            const leaseId = randomUUID();
            tx.update(jobRef, {leaseId, leaseUntil:boundedLeaseUntil(now, leaseMs), updatedAt:new Date(now).toISOString()});
            return {state:'claimed', leaseId};
          }
          // Charge only when a NEW job is created. Both writes share one transaction.
          // Replays and expired lease recovery do not consume another quota slot.
          const hour = Math.floor(now / HOUR_MS);
          const quotaRef = ref('generationQuotaHours', generationQuotaId(ownerUid, hour));
          const quotaSnapshot = await tx.get(quotaRef);
          const quota = quotaSnapshot.exists ? quotaSnapshot.data() : null;
          if (quota && (quota.ownerUid !== ownerUid || quota.hour !== hour ||
              !Number.isSafeInteger(quota.count) || quota.count < 0 ||
              quota.count > 240)) throw Error('Invalid quota state');
          if (quota && quota.count >= maxJobsPerHour) {
            const retryAfterSeconds = Math.max(1, Math.min(3600,
              Math.ceil(((hour + 1) * HOUR_MS - now) / 1000)));
            return {state:'rate_limited', retryAfterSeconds};
          }
          const leaseId = randomUUID();
          const updatedAt = new Date(now).toISOString();
          // The expiry is pinned to the end of the quota UTC hour, not the write time.
          // A legacy in-hour counter also receives its fixed expiry on increment.
          const expiresAt = quotaExpiresAt(hour);
          if (quota) tx.update(quotaRef, {count:quota.count + 1, updatedAt, expiresAt});
          else tx.create(quotaRef, {ownerUid, hour, count:1, createdAt:updatedAt, updatedAt, expiresAt});
          tx.create(jobRef, {ownerUid, requestId, fingerprint, status:'working',
            leaseId, leaseUntil:boundedLeaseUntil(now, leaseMs), createdAt:updatedAt,
            updatedAt});
          return {state:'claimed', leaseId};
        });
      },
      async finish({ownerUid, requestId, fingerprint, leaseId, request, response, privateAnswerKey=null}) {
        if (![ownerUid, requestId, fingerprint, leaseId].every(isString)) throw TypeError('Invalid job identity');
        assertGeneratorResponse(request, response);
        if (request.requestId !== requestId) throw TypeError('Request ID mismatch');
        // Transient errors must never become permanently replayed jobs.
        if (response.status === 'error' && response.error.retryable === true)
          throw TypeError('Retryable failure cannot finalize a generation job');
        if (response.status === 'ok')
          assertPrivateAnswerKey(response.publicTest, privateAnswerKey);
        else if (privateAnswerKey !== null) throw TypeError('Private key without test');
        const jobRef = ref('generationJobs', generatorJobId(ownerUid,requestId));
        return db.runTransaction(async tx=>{
          await assertAccountNotFenced({db,tx,ownerUid});
          const snapshot = await tx.get(jobRef);
          const record = snapshot.exists ? snapshot.data() : null;
          const now=assertValidFirestoreNow(clock());
          if (!record || record.ownerUid!==ownerUid || record.fingerprint!==fingerprint ||
              record.requestId!==requestId || record.status!=='working' ||
              record.leaseId!==leaseId || !isActiveFirestoreLease(record.leaseUntil, now)) throw Error('Stale job lease');
          if (response.status === 'ok') {
            const testId=response.publicTest.testId;
            tx.create(ref('tests',testId), {ownerUserId:ownerUid, payload:response.publicTest,
              schemaVersion:'1.0',createdAt:new Date(now).toISOString()});
            tx.create(ref('privateAnswerKeys',testId), {ownerUserId:ownerUid,
              payload:privateAnswerKey, schemaVersion:'1.0',createdAt:new Date(now).toISOString()});
          }
          tx.update(jobRef,{status:'done',response,leaseId:null,leaseUntil:null,
            updatedAt:new Date(now).toISOString()});
        });
      }
    }
  };
}
