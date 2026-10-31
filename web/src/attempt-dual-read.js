import { assertAttemptDocumentIdentity } from './attempt-identity.js';
import { isCoherentAttemptScore, isCoherentAttemptPointBreakdown } from './attempt-score-integrity.js';
import { isValidAttemptCompletedAt, compareAttemptCompletedAt } from './attempt-completed-at.js';
import { versionedAttemptDocumentSegments } from './attempt-storage-v2.js';

// Preparation for an owner-scoped dual-read rollout, not a Firestore reader.
// The current WWW runtime still reads/writes legacy attempts/{attemptId}.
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
const MAX_DOCUMENTS_PER_SOURCE = 10000;

function refuse() {
  return Object.assign(new Error('Historia wymaga weryfikacji. Dane lokalne pozostają bez zmian.'), {
    code: 'attempt/dual-read-review-required'
  });
}
function requireValid(value) { if (!value) throw refuse(); }
function nonempty(value) { return typeof value === 'string' && value.length > 0; }
function finite(value) { return typeof value === 'number' && Number.isFinite(value); }

// Never forward untrusted extra fields, private answers, symbols, accessors or
// custom object prototypes into the client history view. No lossy coercions.
function copyExactRecord(value, fields) {
  requireValid(value !== null && typeof value === 'object' && !Array.isArray(value));
  const proto = Object.getPrototypeOf(value);
  requireValid(proto === Object.prototype || proto === null);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  requireValid(Reflect.ownKeys(descriptors).length === fields.length);
  const copy = {};
  for (const field of fields) {
    requireValid(Object.hasOwn(descriptors, field) && Object.hasOwn(descriptors[field], 'value'));
    copy[field] = descriptors[field].value;
  }
  return copy;
}

function copySafeAttempt(envelope, ownerUid) {
  const data = copyExactRecord(envelope, ['ownerUserId', 'payload']);
  const payload = copyExactRecord(data.payload, ATTEMPT_FIELDS);
  const ranking = copyExactRecord(payload.rankingKey, RANKING_FIELDS);
  const identity = { studentId: payload.studentId, attemptId: payload.attemptId };
  versionedAttemptDocumentSegments(identity); // Reject invalid Firestore segments.
  assertAttemptDocumentIdentity(data, ownerUid, identity);
  requireValid(payload.schemaVersion === '1.0' && payload.rankingEligible === false &&
    typeof payload.isDemoOffline === 'boolean' && SOURCES.has(payload.source) &&
    nonempty(payload.testId) && isValidAttemptCompletedAt(payload.completedAt));
  requireValid(ranking.schemaVersion === '1.0' && nonempty(ranking.contestId) &&
    Number.isInteger(ranking.grade) && ranking.grade >= 1 && ranking.grade <= 12 &&
    nonempty(ranking.mode) && nonempty(ranking.scoringModel) && nonempty(ranking.profileVersion) &&
    [ranking.editionId, ranking.category, ranking.stage].every(v => v === null || typeof v === 'string'));
  requireValid(['startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage'].every(field => finite(payload[field])) &&
    payload.maxPoints >= 0 && payload.percentage >= 0 && payload.percentage <= 100);
  requireValid(['correctCount', 'wrongCount', 'skippedCount', 'totalQuestions', 'durationSeconds'].every(field =>
    Number.isSafeInteger(payload[field]) && payload[field] >= 0) &&
    payload.correctCount + payload.wrongCount + payload.skippedCount === payload.totalQuestions);
  // A plausible percentage cannot certify a result whose stored components disagree.
  // Reject before reconciling either legacy or versioned copies; no writes occur here.
  requireValid(isCoherentAttemptScore(payload) && isCoherentAttemptPointBreakdown(payload));
  return { ...payload, rankingKey: ranking };
}

// Compare only validated, plain v1 fields; no stringify of arbitrary input,
// no property getter execution and no silent source preference on divergence.
function sameAttempt(left, right) {
  return ATTEMPT_FIELDS.every(field => field === 'rankingKey'
    ? RANKING_FIELDS.every(key => Object.is(left.rankingKey[key], right.rankingKey[key]))
    : Object.is(left[field], right[field]));
}

// Inputs must be complete, already owner-scoped snapshots from an authorized
// caller. This pure helper performs no SDK reads/writes or account switching.
// If v1 and v2 disagree, refuse the *entire* union so local history is not
// silently replaced by an arbitrary remote copy. Caller must retain its cache.
export function reconcileAttemptHistoryDualRead(options) {
  try {
    // Reject accessors and unexpected fields inside the neutral error boundary.
    const { ownerUid, legacyDocuments, versionedDocuments } =
      copyExactRecord(options, ['ownerUid', 'legacyDocuments', 'versionedDocuments']);
    requireValid(nonempty(ownerUid) && Array.isArray(legacyDocuments) &&
      Array.isArray(versionedDocuments) && legacyDocuments.length <= MAX_DOCUMENTS_PER_SOURCE &&
      versionedDocuments.length <= MAX_DOCUMENTS_PER_SOURCE);
    const byIdentity = new Map();
    const legacyIds = new Set();
    const versionedPaths = new Set();
    for (const doc of legacyDocuments) {
      const row = copyExactRecord(doc, ['id', 'data']);
      const payload = copySafeAttempt(row.data, ownerUid);
      requireValid(row.id === payload.attemptId && !legacyIds.has(row.id));
      legacyIds.add(row.id);
      const key = JSON.stringify([payload.studentId, payload.attemptId]);
      requireValid(!byIdentity.has(key));
      byIdentity.set(key, { legacy: payload });
    }
    for (const doc of versionedDocuments) {
      const row = copyExactRecord(doc, ['path', 'data']);
      const payload = copySafeAttempt(row.data, ownerUid);
      const path = versionedAttemptDocumentSegments(payload).join('/');
      requireValid(row.path === path && !versionedPaths.has(path));
      versionedPaths.add(path);
      const key = JSON.stringify([payload.studentId, payload.attemptId]);
      const previous = byIdentity.get(key) ?? {};
      requireValid(!previous.versioned);
      byIdentity.set(key, { ...previous, versioned: payload });
    }
    let legacyOnly = 0, versionedOnly = 0, mirrored = 0;
    const records = [];
    for (const entry of byIdentity.values()) {
      if (entry.legacy && entry.versioned) {
        requireValid(sameAttempt(entry.legacy, entry.versioned));
        mirrored++;
      } else if (entry.legacy) legacyOnly++;
      else versionedOnly++;
      records.push(entry.versioned ?? entry.legacy);
    }
    records.sort((a, b) => compareAttemptCompletedAt(b.completedAt, a.completedAt));
    return { records, legacyOnly, versionedOnly, mirrored };
  } catch { throw refuse(); }
}
