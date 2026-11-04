import {makeGeneratorSuccess} from '../../shared/generator-protocol.mjs';

// Read-only recovery of a completed test. Not a production Cloud Function export.
// In particular, never load privateAnswerKeys.
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const own = (record, fields) => record !== null && typeof record === 'object' &&
  !Array.isArray(record) && Object.keys(record).length === fields.length &&
  fields.every(key => Object.hasOwn(record, key));
const missing = () => ({schemaVersion:'1.0', status:'not_found'});

export function createPublicTestRecoveryPort({db} = {}) {
  if (typeof db?.runTransaction !== 'function' || typeof db?.collection !== 'function')
    throw new TypeError('Trusted Firestore Admin SDK required');
  return async function recover({ownerUid, studentId, attemptId}) {
    if (typeof ownerUid !== 'string' || !ownerUid.trim() ||
        !ID.test(studentId) || !ID.test(attemptId)) throw new TypeError('Invalid recovery identity');
    const ref = (collection, id) => db.collection(collection).doc(id);
    const studentRef = ref('students', studentId);
    const attemptRef = studentRef.collection('attemptsV2').doc(attemptId);
    return db.runTransaction(async tx => {
      if ((await tx.get(ref('accountDeletionJobs', ownerUid))).exists) return missing();
      const studentSnap = await tx.get(studentRef);
      const student = studentSnap.exists ? studentSnap.data() : null;
      if (student?.schemaVersion !== '1.0' || student.ownerUserId !== ownerUid ||
          student.studentId !== studentId) return missing();
      const attemptSnap = await tx.get(attemptRef);
      const attempt = attemptSnap.exists ? attemptSnap.data() : null;
      const summary = attempt?.payload;
      if (attempt?.ownerUserId !== ownerUid || summary?.schemaVersion !== '1.0' ||
          summary.studentId !== studentId || summary.attemptId !== attemptId ||
          typeof summary.testId !== 'string' || !ID.test(summary.testId)) return missing();
      const testSnap = await tx.get(ref('tests', summary.testId));
      const stored = testSnap.exists ? testSnap.data() : null;
      if (stored?.ownerUserId !== ownerUid || stored.schemaVersion !== '1.0' ||
          stored.payload?.testId !== summary.testId) return missing();
      // Reuse the generator's full, recursive PublicTest contract; unsafe data
      // must be rejected, never stripped into a plausible-looking paper.
      const paper = structuredClone(stored.payload);
      const safe = makeGeneratorSuccess({
        schemaVersion:'1.0', requestId:'public_test_recovery_v1',
        difficulty:'mixed', executionMode:'online',
        contestId:paper.contestId, editionId:paper.editionId, grade:paper.grade,
        category:paper.category, stage:paper.stage, mode:paper.mode,
        profileVersion:paper.profileVersion
      }, paper, 'backend').publicTest;
      const key = summary.rankingKey;
      if (key?.schemaVersion !== '1.0' ||
          ['contestId','editionId','grade','category','stage','mode','scoringModel','profileVersion']
            .some(field => key[field] !== safe[field]) ||
          summary.totalQuestions !== safe.questions.length ||
          summary.startPoints !== safe.startPoints ||
          summary.maxPoints !== safe.maxPoints) return missing();
      return {schemaVersion:'1.0', status:'ok', attemptId, publicTest:safe};
    }, {readOnly:true});
  };
}

export const PUBLIC_TEST_RECOVERY_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck:true, timeoutSeconds:30, memory:'256MiB', maxInstances:3
});

export function createPublicTestRecoveryCallable({onCall, HttpsError, db} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function')
    throw new TypeError('Verified Firebase v2 callable dependencies required');
  const recover = createPublicTestRecoveryPort({db});
  return onCall({...PUBLIC_TEST_RECOVERY_CALLABLE_OPTIONS}, async event => {
    const data = event?.data;
    if (!own(data, ['schemaVersion','studentId','attemptId']) ||
        data.schemaVersion !== '1.0' || typeof data.studentId !== 'string' ||
        typeof data.attemptId !== 'string' ||
        !ID.test(data.studentId) || !ID.test(data.attemptId))
      throw new HttpsError('invalid-argument', 'Invalid public test recovery request');
    const ownerUid = event?.auth?.uid;
    if (typeof ownerUid !== 'string' || !ownerUid.trim())
      throw new HttpsError('unauthenticated', 'Authentication required');
    if (typeof event?.app?.appId !== 'string' || !event.app.appId.trim() ||
        event.app.alreadyConsumed === true)
      throw new HttpsError('permission-denied', 'App Check required');
    try { return await recover({ownerUid, studentId:data.studentId, attemptId:data.attemptId}); }
    catch { throw new HttpsError('internal', 'Public test recovery unavailable'); }
  });
}
