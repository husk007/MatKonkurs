/**
 * Privacy-preserving per-invocation outcome record for trusted Firebase Callable.
 * No UID, request ID, child data, source file, test, prompt, stack or raw error.
 * A Cloud Logging metric/alert must be configured separately by an operator.
 */
const ERROR_CODES = new Set([
  'UNAUTHENTICATED', 'PERMISSION_DENIED', 'OFFLINE_ONLY',
  'REQUEST_CONFLICT', 'RATE_LIMITED', 'TEMPORARILY_UNAVAILABLE',
  'PROFILE_NOT_FOUND', 'PROFILE_UNSUPPORTED', 'GENERATION_FAILED',
  'INVALID_ARGUMENT'
]);

export function createGenerationTelemetry({write = console.info} = {}) {
  if (typeof write !== 'function') throw new TypeError('Telemetry writer must be a function');
  return function recordGenerationOutcome(status, reason) {
    const success = status === 'ok';
    const label = success ? 'SUCCESS' : ERROR_CODES.has(reason) ? reason : 'INTERNAL';
    // Construct a new, fixed-shape record. Never forward untrusted context.
    const record = Object.freeze({
      metric: 'matkonkurs_generation_requests',
      schemaVersion: 1,
      outcome: success ? 'ok' : 'error',
      reason: label,
      count: 1
    });
    try {
      // A best-effort sink may reject asynchronously. Do not leave a rejected
      // Promise unhandled or make telemetry a prerequisite for a Callable result.
      Promise.resolve(write(record)).catch(() => {});
    } catch {
      // Observability must never change a security or generation decision.
    }
  };
}
