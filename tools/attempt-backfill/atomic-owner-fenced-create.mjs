import {isDeepStrictEqual} from 'node:util';
import {isProxy} from 'node:util/types';
import {versionedAttemptDocumentSegments} from '../../web/src/attempt-storage-v2.js';

// Admin SDK-only adapter for an already validated Attempt v1 export. Use as
// adapter.createV2 in copyLegacyAttemptsCreateOnly. No SDK, credentials,
// network requests, or Firestore writes are initialized on import.
const ATTEMPT_FIELDS = [
  'schemaVersion', 'attemptId', 'studentId', 'testId', 'rankingKey',
  'startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage',
  'correctCount', 'wrongCount', 'skippedCount', 'totalQuestions',
  'durationSeconds', 'completedAt', 'isDemoOffline', 'rankingEligible', 'source'
];
const RANKING_FIELDS = [
  'schemaVersion', 'contestId', 'editionId', 'grade', 'category', 'stage',
  'mode', 'scoringModel', 'profileVersion'
];
function refuse() {
  return Object.assign(new Error('Migracja historii wymaga przegladu. Nie potwierdzono zapisu.'), {
    code: 'attempt/backfill-review-required'
  });
}

function ownData(record, names) {
  if (isProxy(record) || !record || typeof record !== 'object' || Array.isArray(record) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(record))) throw refuse();
  const descriptors = Object.getOwnPropertyDescriptors(record);
  if (Reflect.ownKeys(descriptors).length !== names.length ||
      !names.every(name => Object.hasOwn(descriptors, name) &&
        Object.hasOwn(descriptors[name], 'value'))) throw refuse();
  return Object.fromEntries(names.map(name => [name, descriptors[name].value]));
}

// Firestore transactions track every read and retry on concurrent changes.
// Only a transaction that sees the *current* student owner, matching source,
// and an absent target may create the new document. Never set/upsert/delete.
// Confirm the identity of the current parent document inside the same transaction.
// Admin SDK bypasses Rules. A matching owner UID alone is not sufficient if
// students/{studentId} contains a different or incomplete Student v1 record.
function currentStudentOwner(record, studentId) {
  if (isProxy(record) || !record || typeof record !== 'object' || Array.isArray(record) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(record))) throw refuse();
  const identity = Object.getOwnPropertyDescriptor(record, 'studentId');
  const owner = Object.getOwnPropertyDescriptor(record, 'ownerUserId');
  if (!identity || !Object.hasOwn(identity, 'value') || identity.value !== studentId ||
      !owner || !Object.hasOwn(owner, 'value') ||
      typeof owner.value !== 'string' || !owner.value) throw refuse();
  return owner.value;
}

export function createAtomicOwnerFencedV2Writer(db) {
  if (!db || typeof db.doc !== 'function' || typeof db.runTransaction !== 'function') {
    throw refuse();
  }
  return async function createV2(targetPath, inputData) {
    try {
      const envelope = ownData(inputData, ['ownerUserId', 'payload']);
      const payload = ownData(envelope.payload, ATTEMPT_FIELDS);
      ownData(payload.rankingKey, RANKING_FIELDS);
      const {studentId, attemptId} = payload;
      const segments = versionedAttemptDocumentSegments({studentId, attemptId});
      if (targetPath !== segments.join('/') ||
          typeof envelope.ownerUserId !== 'string' || !envelope.ownerUserId) throw refuse();
      // Freeze the expected value by copying it before the first async boundary.
      // All public-field shapes have been checked before this clone.
      const expected = structuredClone(inputData);
      const student = db.doc('students/' + studentId);
      const legacy = db.doc('attempts/' + attemptId);
      const target = db.doc(targetPath);
      await db.runTransaction(async transaction => {
        if (!transaction || typeof transaction.get !== 'function' ||
            typeof transaction.create !== 'function') throw refuse();
        // All reads precede transaction writes, as required by Firestore.
        const [studentSnapshot, sourceSnapshot, targetSnapshot] = await Promise.all([
          transaction.get(student), transaction.get(legacy), transaction.get(target)
        ]);
        if (!studentSnapshot?.exists || !sourceSnapshot?.exists || targetSnapshot?.exists) throw refuse();
        const currentStudent = studentSnapshot.data();
        const currentSource = sourceSnapshot.data();
        if (isProxy(currentSource) ||
            currentStudentOwner(currentStudent, studentId) !== envelope.ownerUserId ||
            !isDeepStrictEqual(currentSource, expected)) throw refuse();
        transaction.create(target, structuredClone(expected));
      });
      return true;
    } catch {
      // SDK errors can include private child identifiers and document paths.
      throw refuse();
    }
  };
}
