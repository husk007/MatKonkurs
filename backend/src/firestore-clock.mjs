// Firestore job and lease timestamps are integer UTC milliseconds.
// An invalid clock must never extend a lease or finalize a private key.
export const MAX_FIRESTORE_TIMESTAMP_MS = 8_640_000_000_000_000;

export function assertValidFirestoreNow(now) {
  if (!Number.isSafeInteger(now) || now < 0 || now > MAX_FIRESTORE_TIMESTAMP_MS) {
    throw new TypeError('Invalid Firestore clock');
  }
  return now;
}
