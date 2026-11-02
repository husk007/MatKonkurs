import { compareAttemptCompletedAt } from './attempt-completed-at.js';

// Both the primary bounded server read and its paginated index fallback must
// present the same chronological history. Rows have passed the public Attempt
// v1/legacy validation before entering either path; dates, when present, are
// valid RFC3339 instants. Keep undated pre-versioned rows at the end.
export function sortLegacyHistoryNewestFirst(rows) {
  return rows.sort((left, right) => {
    if (left.completedAt === undefined) return right.completedAt === undefined ? 0 : 1;
    if (right.completedAt === undefined) return -1;
    return -compareAttemptCompletedAt(left.completedAt, right.completedAt);
  });
}
