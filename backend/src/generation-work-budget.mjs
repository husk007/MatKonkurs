import {performance} from 'node:perf_hooks';

// Callable v2 currently has a 120-second timeout. Reserve 20 seconds for
// validation, a Firestore transaction and a sanitized response. This limits
// starting NEW paid AI calls; it cannot cancel a request already in flight.
export const MAX_GENERATION_WORK_MS = 100_000;

export function createGenerationWorkBudget(readMs = () => performance.now()) {
  if (typeof readMs !== 'function') throw new TypeError('Invalid monotonic clock');
  const started = readMs();
  if (typeof started !== 'number' || !Number.isFinite(started))
    throw new TypeError('Invalid monotonic clock');
  return () => {
    try {
      const current = readMs();
      if (typeof current !== 'number' || !Number.isFinite(current)) return false;
      const elapsed = current - started;
      return elapsed >= 0 && elapsed < MAX_GENERATION_WORK_MS;
    } catch { return false; }
  };
}
