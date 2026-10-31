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
        ({attemptId, studentId, completedAt, rankingKey, percentage} = row);
      } catch { continue; }
      if (typeof attemptId !== 'string' || !attemptId || !rankingKey ||
          typeof completedAt !== 'string' || !Number.isFinite(percentage)) continue;
      const key = JSON.stringify([typeof studentId === 'string' ? studentId : null, attemptId]);
      const coherent = checkedHistoryScore(row) !== null;
      const previous = unique.get(key);
      if (!previous || coherent || !previous.coherent) unique.set(key, {row, completedAt, coherent, validDate: isValidAttemptCompletedAt(completedAt)});
    }
  };
  add(remote); // Local wins only when it is as trustworthy as the remote copy.
  add(local);
  // Sort by the actual instant, not the local clock/offset in RFC3339 text.
  // Keep damaged old entries for recovery, but show verified dates first.
  return [...unique.values()].sort((a, b) => {
    if (a.validDate && b.validDate) return compareAttemptCompletedAt(b.completedAt, a.completedAt);
    if (a.validDate !== b.validDate) return a.validDate ? -1 : 1;
    return b.completedAt.localeCompare(a.completedAt);
  }).map(x => x.row);
}
