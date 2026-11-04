// WP-08: Firestore Admin ports and an intentionally UNEXPORTED Firebase v2
// Callable factory for submit/finish/evaluate. No deployment happens here.
import {createHash} from 'node:crypto';
import {assertAccountNotFenced} from './account-deletion-fence.mjs';
import {createAttemptEvaluationService} from './attempt-evaluation.mjs';

export const ATTEMPT_SESSIONS_COLLECTION = 'attemptSessions';
export const ATTEMPT_EVALUATION_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck: true, timeoutSeconds: 30, memory: '256MiB', maxInstances: 5
});
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const rec = v => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const exactly = (v, keys) => rec(v) && Object.keys(v).length === keys.length &&
  keys.every(k => Object.hasOwn(v, k));

/** Session document ID is owner-scoped so equal client attempt IDs never collide. */
export const attemptSessionId = (ownerUid, attemptId) =>
  createHash('sha256').update(JSON.stringify([ownerUid, attemptId])).digest('hex');

export function createFirestoreAttemptEvaluationPorts({db, clock = () => Date.now()} = {}) {
  if (typeof db?.runTransaction !== 'function' || typeof db?.collection !== 'function' ||
      typeof clock !== 'function')
    throw new TypeError('Trusted Firestore Admin SDK required');
  const ref = (collection, id) => db.collection(collection).doc(id);
  // Generated tests and keys are immutable backend writes (firestore-ports.mjs);
  // both are bound to their owner before anything is returned to the service.
  const ownedPayload = async (collection, testId, ownerUid) => {
    if (!ID.test(testId ?? '')) return null;
    const snap = await ref(collection, testId).get();
    const data = snap.exists ? snap.data() : null;
    return data?.schemaVersion === '1.0' && data.ownerUserId === ownerUid &&
      rec(data.payload) && data.payload.testId === testId ? data.payload : null;
  };
  const store = {
    async transact({ownerUid, attemptId}, fn) {
      if (!ID.test(ownerUid ?? '') || !ID.test(attemptId ?? '')) throw new TypeError('Invalid attempt identity');
      const sessionRef = ref(ATTEMPT_SESSIONS_COLLECTION, attemptSessionId(ownerUid, attemptId));
      return db.runTransaction(async tx => {
        await assertAccountNotFenced({db, tx, ownerUid});
        const snap = await tx.get(sessionRef);
        const out = await fn(snap.exists ? snap.data() : null);
        if (out.record) tx.set(sessionRef, {...out.record, updatedAt: new Date(clock()).toISOString()});
        return out.result;
      });
    }
  };
  return {
    store,
    now: clock,
    loadPublicTest: (testId, ownerUid) => ownedPayload('tests', testId, ownerUid),
    loadAnswerKey: (testId, ownerUid) => ownedPayload('privateAnswerKeys', testId, ownerUid)
  };
}

/** Strict client request: open-answer reviews are never accepted from clients. */
export function parseAttemptEvaluationRequest(data) {
  if (!rec(data) || data.schemaVersion !== '1.0' || !ID.test(data.attemptId ?? '')) return null;
  switch (data.action) {
    case 'start':
      return exactly(data, ['schemaVersion', 'action', 'attemptId', 'testId']) &&
        ID.test(data.testId ?? '') ? {action: 'start', attemptId: data.attemptId, testId: data.testId} : null;
    case 'submit':
      return exactly(data, ['schemaVersion', 'action', 'attemptId', 'responses']) && rec(data.responses)
        ? {action: 'submit', attemptId: data.attemptId, responses: data.responses} : null;
    case 'finish':
      return exactly(data, ['schemaVersion', 'action', 'attemptId'])
        ? {action: 'finish', attemptId: data.attemptId} : null;
    default:
      return null;
  }
}

export function createAttemptEvaluationCallable({onCall, HttpsError, db, clock,
  reviewOpenAnswers = null} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function')
    throw new TypeError('Verified Firebase v2 callable dependencies required');
  // reviewOpenAnswers is a trusted server-side port (open-answer-review.mjs).
  const service = createAttemptEvaluationService({
    ...createFirestoreAttemptEvaluationPorts({db, clock}), reviewOpenAnswers});
  return onCall({...ATTEMPT_EVALUATION_CALLABLE_OPTIONS}, async event => {
    const ownerUid = event?.auth?.uid;
    if (typeof ownerUid !== 'string' || !ID.test(ownerUid))
      throw new HttpsError('unauthenticated', 'Authentication required');
    if (typeof event?.app?.appId !== 'string' || !event.app.appId.trim() ||
        event.app.alreadyConsumed === true)
      throw new HttpsError('permission-denied', 'App Check required');
    const request = parseAttemptEvaluationRequest(event?.data);
    if (!request) throw new HttpsError('invalid-argument', 'Invalid attempt request');
    try {
      if (request.action === 'start')
        return await service.start({ownerUid, attemptId: request.attemptId, testId: request.testId});
      if (request.action === 'submit')
        return await service.submit({ownerUid, attemptId: request.attemptId, responses: request.responses});
      // No client-supplied reviews; only the injected trusted port may review.
      return await service.finish({ownerUid, attemptId: request.attemptId});
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Invalid responses')
        throw new HttpsError('invalid-argument', 'Invalid attempt request');
      throw new HttpsError('internal', 'Attempt evaluation unavailable');
    }
  });
}
