import {createHash, randomUUID} from 'node:crypto';
import {assertGeneratorResponse} from '../../shared/generator-protocol.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
const isString = value => typeof value === 'string' && value.length > 0;
export const generatorJobId = (ownerUid, requestId) => digest(JSON.stringify([ownerUid, requestId]));
export const approvedProfileId = (contestId, profileVersion) => digest(JSON.stringify([contestId, profileVersion]));

// Accepts a trusted Firebase Admin Firestore instance. No untrusted client SDK is allowed.
export function createFirestorePorts({db, clock=()=>Date.now(), leaseMs=90_000}={}) {
  if (!db || typeof db.runTransaction !== 'function' || typeof db.collection !== 'function' ||
      !Number.isSafeInteger(leaseMs) || leaseMs < 30_000 || leaseMs > 300_000) {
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
      async claim({ownerUid, requestId, fingerprint}) {
        if (![ownerUid, requestId, fingerprint].every(isString)) throw TypeError('Invalid job identity');
        const jobRef = ref('generationJobs', generatorJobId(ownerUid, requestId));
        return db.runTransaction(async tx => {
          const snapshot = await tx.get(jobRef);
          const now = clock();
          if (!Number.isSafeInteger(now) || now < 0) throw TypeError('Invalid clock');
          if (snapshot.exists) {
            const state = snapshot.data();
            if (state.ownerUid !== ownerUid || state.requestId !== requestId ||
                state.fingerprint !== fingerprint) return {state:'conflict'};
            if (state.status === 'done') return {state:'done', response:state.response};
            if (state.status !== 'working') throw Error('Invalid existing job state');
            if (!Number.isSafeInteger(state.leaseUntil)) throw Error('Invalid lease');
            if (state.leaseUntil > now) return {state:'pending'};
            const leaseId = randomUUID();
            tx.update(jobRef, {leaseId, leaseUntil:now+leaseMs, updatedAt:new Date(now).toISOString()});
            return {state:'claimed', leaseId};
          }
          const leaseId = randomUUID();
          tx.create(jobRef, {ownerUid, requestId, fingerprint, status:'working',
            leaseId, leaseUntil:now+leaseMs, createdAt:new Date(now).toISOString(),
            updatedAt:new Date(now).toISOString()});
          return {state:'claimed', leaseId};
        });
      },
      async finish({ownerUid, requestId, fingerprint, leaseId, request, response, privateAnswerKey=null}) {
        if (![ownerUid, requestId, fingerprint, leaseId].every(isString)) throw TypeError('Invalid job identity');
        assertGeneratorResponse(request, response);
        if (request.requestId !== requestId) throw TypeError('Request ID mismatch');
        if (response.status === 'ok') {
          if (privateAnswerKey?.testId !== response.publicTest.testId ||
              privateAnswerKey.schemaVersion !== '1.0' ||
              !Array.isArray(privateAnswerKey.answers) ||
              privateAnswerKey.answers.length !== response.publicTest.questions.length) {
            throw TypeError('Incomplete private answer key');
          }
          if (privateAnswerKey.answers.some((a,i)=>a.questionId !== response.publicTest.questions[i].id)) {
            throw TypeError('Answer key question mismatch');
          }
        } else if (privateAnswerKey !== null) throw TypeError('Private key without test');
        const jobRef = ref('generationJobs', generatorJobId(ownerUid,requestId));
        return db.runTransaction(async tx=>{
          const snapshot = await tx.get(jobRef);
          const record = snapshot.exists ? snapshot.data() : null;
          const now=clock();
          if (!record || record.ownerUid!==ownerUid || record.fingerprint!==fingerprint ||
              record.requestId!==requestId || record.status!=='working' ||
              record.leaseId!==leaseId || !Number.isSafeInteger(record.leaseUntil) ||
              record.leaseUntil<=now) throw Error('Stale job lease');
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
