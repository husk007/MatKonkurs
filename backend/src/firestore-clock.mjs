// Firestore job and lease timestamps are integer UTC milliseconds.
// An invalid clock must never extend a lease or finalize a private key.
export const MAX_FIRESTORE_TIMESTAMP_MS = 8_640_000_000_000_000;

export function assertValidFirestoreNow(now) {
  if (!Number.isSafeInteger(now) || now < 0 || now > MAX_FIRESTORE_TIMESTAMP_MS) {
    throw new TypeError('Invalid Firestore clock');
  }
  return now;
}

// The instant used to read the lease can be valid while adding its duration
// crosses the configured JavaScript Date limit. Fail before the transaction
// stages writes; never persist an unrepresentable lease expiry.
export function boundedLeaseUntil(now, leaseMs) {
  assertValidFirestoreNow(now);
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1 ||
      leaseMs > MAX_FIRESTORE_TIMESTAMP_MS - now) {
    throw new TypeError('Invalid Firestore lease deadline');
  }
  return now + leaseMs;
}
