import { assertHistorySnapshotSize, HISTORY_SYNC_MAX_ROWS } from './cloud-utils.js';
import { confirmedLegacyAttemptPage } from './legacy-history-server-snapshot.js';
import { sortLegacyHistoryNewestFirst } from './legacy-history-chronology.js';

// Firestore orderBy('payload.completedAt') excludes old attempts that lack
// this optional pre-versioned field. Read every owner-scoped document first;
// validate the server snapshot and sort the complete, bounded result locally.
export async function readCompleteLegacyOwnerPage({
  ownerUid, attemptsCollection, query, where, limit, getDocsFromServer
}) {
  if (typeof ownerUid !== 'string' || !ownerUid ||
      typeof query !== 'function' || typeof where !== 'function' ||
      typeof limit !== 'function' || typeof getDocsFromServer !== 'function') {
    throw new TypeError('Invalid complete legacy history reader');
  }
  const snapshot = await getDocsFromServer(query(attemptsCollection,
    where('ownerUserId', '==', ownerUid), limit(HISTORY_SYNC_MAX_ROWS + 1)));
  assertHistorySnapshotSize(snapshot?.size);
  const rows = confirmedLegacyAttemptPage(snapshot, ownerUid);
  return sortLegacyHistoryNewestFirst(rows);
}
