// Attempt v1 may store a rounded whole-number percentage. Reject incoherent
// archived scores before they can replace a local history snapshot. No data is
// rewritten, rounded in storage or considered eligible for rankings here.
const WHOLE_PERCENT_TOLERANCE = 0.500001;

export function isCoherentAttemptScore(value) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const { totalPoints, maxPoints, percentage } = value;
    if (![totalPoints, maxPoints, percentage].every(number =>
      typeof number === 'number' && Number.isFinite(number)) ||
        maxPoints <= 0 || totalPoints > maxPoints ||
        percentage < 0 || percentage > 100) return false;
    // The legacy evaluator clamps negative penalties to zero. Keep its
    // rounding tolerance aligned with history-score-text.js.
    const expected = Math.max(0, Math.min(100, 100 * (totalPoints / maxPoints)));
    return Number.isFinite(expected) &&
      Math.abs(expected - percentage) <= WHOLE_PERCENT_TOLERANCE;
  } catch {
    return false; // A hostile getter/proxy is invalid, never a partial score.
  }
}

// Archived results may contain a starting bonus and negative penalties. When
// all three components are present, their arithmetic must agree; allow only
// floating-point addition error, not a second independently claimed score.
export function isCoherentAttemptPointBreakdown(value) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const {startPoints, earnedPoints, totalPoints} = value;
    if (![startPoints, earnedPoints, totalPoints].every(number =>
      typeof number === 'number' && Number.isFinite(number))) return false;
    const sum = startPoints + earnedPoints;
    const tolerance = 8 * Number.EPSILON * Math.max(1,
      Math.abs(startPoints), Math.abs(earnedPoints), Math.abs(totalPoints));
    return Number.isFinite(sum) && Math.abs(sum - totalPoints) <= tolerance;
  } catch {
    return false;
  }
}

// Archived local and remote results use the same answer-count invariants.
// Partial pre-versioned records may omit counters; present counters must be
// nonnegative safe integers, and a complete set must sum to totalQuestions.
export function isCoherentAttemptAnswerCounts(value) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const answerFields = ['correctCount', 'wrongCount', 'skippedCount'];
    const present = answerFields.filter(key => Object.hasOwn(value, key));
    const hasTotal = Object.hasOwn(value, 'totalQuestions');
    const total = hasTotal ? value.totalQuestions : null;
    if (hasTotal && (!Number.isSafeInteger(total) || total < 0)) return false;
    let answered = 0;
    for (const key of present) {
      const count = value[key];
      if (!Number.isSafeInteger(count) || count < 0) return false;
      answered += count;
    }
    return !hasTotal || (answered <= total &&
      (present.length !== answerFields.length || answered === total));
  } catch {
    return false; // Never surface a restored archive's accessor diagnostics.
  }
}
