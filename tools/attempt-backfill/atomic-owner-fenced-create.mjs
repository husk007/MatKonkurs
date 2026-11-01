import {isDeepStrictEqual} from 'node:util';
import {isProxy} from 'node:util/types';
import {versionedAttemptDocumentSegments} from '../../web/src/attempt-storage-v2.js';
import {isCoherentAttemptScore, isCoherentAttemptPointBreakdown} from '../../web/src/attempt-score-integrity.js';
import {isValidAttemptCompletedAt} from '../../web/src/attempt-completed-at.js';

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
const SOURCES = new Set(['android-room-v3', 'web-history-v0', 'shared-v1']);
function refuse() {
  return Object.assign(new Error('Migracja historii wymaga przegladu. Nie potwierdzono zapisu.'), {
    code: 'attempt/backfill-review-required'
  });
}

function ownData(record, names) {
  if (isProxy(record) || !record || typeof record !== 'object' || Array.isArray(record) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(record))) throw refuse();
  // structuredClone ignores non-enumerable fields. A hidden but validated
  // required field must never disappear from an Admin SDK create-only write.
  const descriptors = Object.getOwnPropertyDescriptors(record);
  if (Reflect.ownKeys(descriptors).length !== names.length ||
      !names.every(name => Object.hasOwn(descriptors, name) &&
        Object.hasOwn(descriptors[name], 'value') &&
        descriptors[name].enumerable === true)) throw refuse();
  return Object.fromEntries(names.map(name => [name, descriptors[name].value]));
}

// Defense in depth for direct operator use of the exported writer: checking
// property names is not enough. A nested object in a scalar field could execute
// its getter during structuredClone, while Admin SDK writes bypass client Rules.
// Check only the descriptor-derived copies, never the caller's original fields.
function validatedAttemptV1(payload, ranking) {
  const nonempty = value => typeof value === 'string' && value.length > 0;
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  if (payload.schemaVersion !== '1.0' || payload.rankingEligible !== false ||
      typeof payload.isDemoOffline !== 'boolean' || !SOURCES.has(payload.source) ||
      !nonempty(payload.testId) || !isValidAttemptCompletedAt(payload.completedAt) ||
      ranking.schemaVersion !== '1.0' || !nonempty(ranking.contestId) ||
      !Number.isInteger(ranking.grade) || ranking.grade < 1 || ranking.grade > 12 ||
      !nonempty(ranking.mode) || !nonempty(ranking.scoringModel) ||
      !nonempty(ranking.profileVersion) ||
      ![ranking.editionId, ranking.category, ranking.stage].every(
        value => value === null || typeof value === 'string') ||
      !['startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage'].every(
        key => finite(payload[key])) ||
      !['correctCount', 'wrongCount', 'skippedCount', 'totalQuestions', 'durationSeconds'].every(
        key => Number.isSafeInteger(payload[key]) && payload[key] >= 0) ||
      payload.correctCount + payload.wrongCount + payload.skippedCount !== payload.totalQuestions ||
      !isCoherentAttemptScore(payload) || !isCoherentAttemptPointBreakdown(payload)) {
    throw refuse();
  }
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
      const ranking = ownData(payload.rankingKey, RANKING_FIELDS);
      validatedAttemptV1(payload, ranking);
      const {studentId, attemptId} = payload;
      const segments = versionedAttemptDocumentSegments({studentId, attemptId});
      if (targetPath !== segments.join('/') ||
          typeof envelope.ownerUserId !== 'string' || !envelope.ownerUserId) throw refuse();
      // Freeze the expected value by copying it before the first async boundary.
      // All Attempt v1 scalars and ranking fields are validated before this clone.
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
