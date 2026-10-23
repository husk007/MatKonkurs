// Firebase SDK wiring is deliberately a factory, not an exported deployable
// Cloud Function. Do not deploy until the trusted Gemini ports are implemented.
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { createFirebaseV2GenerationCallable } from './firebase-v2-adapter.mjs';

export function createFirebaseGenerationRuntime({
  planner, writer, verifier, maxJobsPerHour = 8
} = {}) {
  // Validate before initializing any SDK resources.
  if (typeof planner?.plan !== 'function' ||
      typeof writer?.generate !== 'function' ||
      typeof verifier?.verify !== 'function') {
    throw new TypeError('Trusted model ports required before runtime registration');
  }
  const app = getApps().some(candidate => candidate.name === '[DEFAULT]')
    ? getApp() : initializeApp();
  return createFirebaseV2GenerationCallable({
    onCall, HttpsError, db: getFirestore(app),
    planner, writer, verifier, maxJobsPerHour
  });
}
