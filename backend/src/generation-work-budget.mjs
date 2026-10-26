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
  let last = started, expired = false;
  return () => {
    // A budget cannot be reopened after expiry, a clock fault or time reversal.
    // Otherwise a faulty injected clock could initiate more paid AI calls.
    if (expired) return false;
    try {
      const current = readMs();
      if (typeof current !== 'number' || !Number.isFinite(current) ||
          current < last || current - started >= MAX_GENERATION_WORK_MS) {
        expired = true;
        return false;
      }
      last = current;
      return true;
    } catch {
      expired = true;
      return false;
    }
  };
}
