import {MAX_FIRESTORE_TIMESTAMP_MS} from './firestore-clock.mjs';

// Firestore Admin SDK serializes JavaScript Date as a native Firestore Timestamp.
// Expiry is fixed to the end of the UTC quota hour, not the mutation time.
export const QUOTA_RETENTION_HOURS = 72;
const HOUR_MS = 60 * 60 * 1000;

export function quotaExpiresAt(hour) {
  if (!Number.isSafeInteger(hour) || hour < 0) throw new TypeError('Invalid UTC quota hour');
  const expiryMs = (hour + 1 + QUOTA_RETENTION_HOURS) * HOUR_MS;
  if (!Number.isSafeInteger(expiryMs) || expiryMs > MAX_FIRESTORE_TIMESTAMP_MS) {
    throw new TypeError('Quota expiry outside supported timestamp range');
  }
  return new Date(expiryMs);
}
