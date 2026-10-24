// WP-07: reject mathematically inconsistent approved scoring before billing AI.
// These are additive MAXIMUM scores, not a rule for penalties or partial credit.
// A wide ceiling protects calculations from unbounded/unreliable model metadata.
const MAX_SCORE = 1_000_000;
const FLOAT_TOLERANCE = 1e-7;

export function hasConsistentScoringPolicy(policy) {
  if (!policy || typeof policy !== 'object' || Array.isArray(policy) ||
      !Array.isArray(policy.points) || policy.points.length < 1 ||
      policy.points.length > 50 || !Number.isFinite(policy.startPoints) ||
      !Number.isFinite(policy.maxPoints) || policy.startPoints < 0 ||
      policy.maxPoints <= 0 || policy.startPoints > MAX_SCORE ||
      policy.maxPoints > MAX_SCORE) return false;

  let total = policy.startPoints;
  let scorable = false;
  for (const points of policy.points) {
    if (typeof points !== 'number' || !Number.isFinite(points) ||
        points < 0 || points > MAX_SCORE) return false;
    if (points > 0) scorable = true;
    total += points;
    if (!Number.isFinite(total) || total > MAX_SCORE) return false;
  }
  return scorable && Math.abs(total - policy.maxPoints) <= FLOAT_TOLERANCE;
}
