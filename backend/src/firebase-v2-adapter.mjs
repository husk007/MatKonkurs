import { createCallableBoundary } from './callable-boundary.mjs';
import { createFirestorePorts } from './firestore-ports.mjs';
import { createGeneratorService } from './generation-core.mjs';
import { createGenerationTelemetry } from './generation-telemetry.mjs';
import { isInvalidArgumentFailure } from './callable-error-code.mjs';

// Only Firebase Functions v2 onCall provides verified auth/App Check metadata.
// Never register this as onRequest or forward unverified HTTP JSON to the boundary.
export const GENERATION_CALLABLE_OPTIONS = Object.freeze({
  enforceAppCheck: true,
  timeoutSeconds: 120,
  memory: '512MiB',
  maxInstances: 3
});

export function createFirebaseV2GenerationCallable({
  onCall, HttpsError, db, planner, writer, verifier, maxJobsPerHour = 8,
  logger = console.info
} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function') {
    throw new TypeError('Firebase Functions v2 onCall and HttpsError are required');
  }
  // Missing model ports MUST prevent registration: no placeholder AI results.
  if (typeof planner?.plan !== 'function' ||
      typeof writer?.generate !== 'function' ||
      typeof verifier?.verify !== 'function') {
    throw new TypeError('Trusted planner, writer and independent verifier are required');
  }
  const report = createGenerationTelemetry({write: logger});
  const firestore = createFirestorePorts({ db, maxJobsPerHour });
  const generate = createGeneratorService({
    ...firestore, planner, writer, verifier
  });
  const boundary = createCallableBoundary({ generate });

  return onCall({ ...GENERATION_CALLABLE_OPTIONS }, async event => {
    try {
      // Auth and App Check must come from Firebase's verified CallableRequest.
      const result = await boundary(event);
      report(result?.status, result?.error?.code);
      return result;
    } catch (error) {
      const invalid = isInvalidArgumentFailure(error);
      report('error', invalid ? 'INVALID_ARGUMENT' : 'INTERNAL');
      if (invalid) {
        throw new HttpsError('invalid-argument', 'Invalid generator request');
      }
      // Never expose Firestore paths, credentials or model-provider messages.
      throw new HttpsError('internal', 'Generation service temporarily unavailable');
    }
  });
}
