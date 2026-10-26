// Firestore job and lease timestamps are integer UTC milliseconds.
// An invalid clock or implausible stored deadline must never extend a lease
// or authorize persistence of a private answer key.
export const MAX_FIRESTORE_TIMESTAMP_MS = 8_640_000_000_000_000;
export const MAX_FIRESTORE_LEASE_MS = 300_000;

export function assertValidFirestoreNow(now) {
  if (!Number.isSafeInteger(now) || now < 0 || now > MAX_FIRESTORE_TIMESTAMP_MS) {
    throw new TypeError('Invalid Firestore clock');
  }
  return now;
}

// Validate the serialized deadline as data, not merely a safe integer.
// Expired valid deadlines can still be reclaimed; corrupt ones cannot.
export function isRepresentableFirestoreLease(deadline) {
  return Number.isSafeInteger(deadline) && deadline >= 0 &&
    deadline <= MAX_FIRESTORE_TIMESTAMP_MS;
}

// A working lease must expire within the largest duration supported by the
// service, even if an older worker used a different configured duration.
// Reject inflated future timestamps rather than accepting a perpetual lease.
export function isActiveFirestoreLease(deadline, now) {
  assertValidFirestoreNow(now);
  return isRepresentableFirestoreLease(deadline) && deadline > now &&
    deadline - now <= MAX_FIRESTORE_LEASE_MS;
}

// The instant used to read the lease can be valid while adding its duration
// crosses the configured JavaScript Date limit. Fail before the transaction
// stages writes; never persist an unrepresentable lease expiry.
export function boundedLeaseUntil(now, leaseMs) {
  assertValidFirestoreNow(now);
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1 ||
      leaseMs > MAX_FIRESTORE_LEASE_MS ||
      leaseMs > MAX_FIRESTORE_TIMESTAMP_MS - now) {
    throw new TypeError('Invalid Firestore lease deadline');
  }
  return now + leaseMs;
}
