import {compareAttemptCompletedAt, isValidAttemptCompletedAt} from './attempt-completed-at.js';
import {isCoherentAttemptPointBreakdown, isCoherentAttemptAnswerCounts} from './attempt-score-integrity.js';

// Archived history is untrusted and may have been restored from a local backup.
// Keep invalid records for recovery but never use their points in statistics.
const INVALID_SCORE = 'Nieprawidłowe dane punktacji';
const ROUNDING_TOLERANCE = 0.500001; // legacy history may store whole percent.

function checkedHistoryScore(row) {
  try {
    const total = row?.totalPoints;
    const max = row?.maxPoints;
    const stored = row?.percentage;
    if (![total, max, stored].every(value => typeof value === 'number' && Number.isFinite(value)) ||
        max <= 0 || total > max || stored < 0 || stored > 100) return null;
    // The legacy evaluator clamps negative penalties to 0% and caps at 100%.
    // Restored local history must respect the same arithmetic boundary as
    // current Firestore history. Incomplete older records remain readable.
    if (['startPoints', 'earnedPoints', 'totalPoints'].every(key => Object.hasOwn(row, key)) &&
        !isCoherentAttemptPointBreakdown(row)) return null;
    if (!isCoherentAttemptAnswerCounts(row)) return null;
    const calculated = Math.max(0, Math.min(100, 100 * (total / max)));
    if (!Number.isFinite(calculated) || Math.abs(calculated - stored) > ROUNDING_TOLERANCE) return null;
    return {total, max, percentage: calculated};
  } catch {
    return null; // Throwing getters / revoked Proxy must not break the history view.
  }
}

export function presentHistoryScore(row) {
  const score = checkedHistoryScore(row);
  return score ? `${score.total} / ${score.max} pkt (${score.percentage.toFixed(0)}%)` : INVALID_SCORE;
}

export function summarizeHistoryScores(rows) {
  const history = Array.isArray(rows) ? rows : [];
  let counted = 0, sum = 0, best = 0;
  for (const row of history) {
    const score = checkedHistoryScore(row);
    if (!score) continue;
    counted++;
    sum += score.percentage;
    best = Math.max(best, score.percentage);
  }
  return {
    total: history.length,
    counted,
    invalidCount: history.length - counted,
    best,
    average: counted ? sum / counted : 0
  };
}


// A restored local copy can share (studentId, attemptId) with an already
// coherent server row while describing a different test or ranking cohort.
// Arithmetic alone must not let it overwrite that row. Compare own scalar
// values, not JSON serialization (property order is irrelevant), and never
// invoke untrusted getters when deciding provenance.
const ATTEMPT_PROVENANCE_FIELDS = [
  'schemaVersion', 'testId', 'source', 'isDemoOffline', 'rankingEligible',
  // The committed completion instant is part of the attempt, not editable
  // local sort metadata. Keep a coherent server row on any mismatch.
  'completedAt'
];
// A coherent restored score is not proof that it is the score committed on
// the server. Require matching scoring facts before local precedence applies.
// Presence also matters: a partial archive cannot replace a complete result.
const ATTEMPT_SCORE_FIELDS = [
  'startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage',
  'correctCount', 'wrongCount', 'skippedCount', 'totalQuestions',
  'durationSeconds'
];
const safeProvenanceScalar = value => value === null ||
  typeof value === 'string' || typeof value === 'boolean' ||
  (typeof value === 'number' && Number.isFinite(value));

function sameOwnScalars(left, right, keys) {
  for (const key of keys) {
    const a = Object.getOwnPropertyDescriptor(left, key);
    const b = Object.getOwnPropertyDescriptor(right, key);
    if (Boolean(a) !== Boolean(b)) return false;
    if (!a) continue;
    if (!Object.hasOwn(a, 'value') || !Object.hasOwn(b, 'value') ||
        !safeProvenanceScalar(a.value) || !safeProvenanceScalar(b.value) ||
        !Object.is(a.value, b.value)) return false;
  }
  return true;
}

function sameHistoryProvenance(left, right) {
  try {
    if (!sameOwnScalars(left, right, ATTEMPT_PROVENANCE_FIELDS)) return false;
    const a = Object.getOwnPropertyDescriptor(left, 'rankingKey');
    const b = Object.getOwnPropertyDescriptor(right, 'rankingKey');
    if (!a || !b || !Object.hasOwn(a, 'value') || !Object.hasOwn(b, 'value') ||
        !a.value || !b.value || typeof a.value !== 'object' ||
        typeof b.value !== 'object' || Array.isArray(a.value) ||
        Array.isArray(b.value)) return false;
    const keys = Reflect.ownKeys(a.value);
    if (keys.length !== Reflect.ownKeys(b.value).length ||
        keys.some(key => typeof key !== 'string' || !Object.hasOwn(b.value, key)))
      return false;
    return sameOwnScalars(a.value, b.value, keys) &&
      sameOwnScalars(left, right, ATTEMPT_SCORE_FIELDS);
  } catch {
    return false; // A damaged archive cannot displace a valid remote result.
  }
}

// The same attempt ID can occur in different pupil histories after a restore.
// Prefer coherent scoring when local and remote disagree, but retain a uniquely
// damaged record for recovery instead of silently deleting a pupil's history.
export function mergeArchivedHistory(local, remote) {
  const unique = new Map();
  const add = rows => {
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      let attemptId, studentId, completedAt, rankingKey, percentage;
      try {
        if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
        // The restored archive is not trusted JavaScript. Never execute an own
        // getter when deriving a pupil/attempt key, score or sort order. JSON
        // records are ordinary own data properties; an accessor is not one.
        const required = ['attemptId', 'completedAt', 'rankingKey',
          'totalPoints', 'maxPoints', 'percentage'];
        const fields = ['studentId', ...required, ...ATTEMPT_SCORE_FIELDS];
        const values = Object.create(null);
        let unsafe = false;
        for (const field of new Set(fields)) {
          const descriptor = Object.getOwnPropertyDescriptor(row, field);
          if (descriptor && !Object.hasOwn(descriptor, 'value')) {
            unsafe = true;
            break;
          }
          values[field] = descriptor?.value;
        }
        if (unsafe || required.some(field => !Object.hasOwn(row, field))) continue;
        // A Proxy can report a safe data descriptor while returning different
        // values (or throwing) on property access. Keep that old rejection
        // boundary, but only *after* rejecting own accessors without calling them.
        const verify = [...required, ...(Object.hasOwn(row, 'studentId') ? ['studentId'] : [])];
        if (verify.some(field => row[field] !== values[field])) continue;
        ({attemptId, studentId, completedAt, rankingKey, percentage} = values);
      } catch { continue; }
      if (typeof attemptId !== 'string' || !attemptId || !rankingKey ||
          typeof completedAt !== 'string' || !Number.isFinite(percentage)) continue;
      const key = JSON.stringify([typeof studentId === 'string' ? studentId : null, attemptId]);
      const coherent = checkedHistoryScore(row) !== null;
      const previous = unique.get(key);
      if (!previous || !previous.coherent ||
          (coherent && sameHistoryProvenance(previous.row, row))) {
        unique.set(key, {row, completedAt, coherent,
          validDate: isValidAttemptCompletedAt(completedAt)});
      }
    }
  };
  add(remote); // Local only wins when identity and committed scoring facts match.
  add(local);
  // Sort by the actual instant, not the local clock/offset in RFC3339 text.
  // Keep damaged old entries for recovery, but show verified dates first.
  return [...unique.values()].sort((a, b) => {
    if (a.validDate && b.validDate) return compareAttemptCompletedAt(b.completedAt, a.completedAt);
    if (a.validDate !== b.validDate) return a.validDate ? -1 : 1;
    return b.completedAt.localeCompare(a.completedAt);
  }).map(x => x.row);
}
