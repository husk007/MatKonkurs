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
