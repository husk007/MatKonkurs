import { prepareOwnerAttemptSdkPageReaders } from './attempt-firestore-pages.js';
import { collectCompleteOwnerAttemptSnapshots } from './attempt-snapshot-pages.js';
import { reconcileAttemptHistoryDualRead } from './attempt-dual-read.js';

// Prepared only; never import this helper into firebase.js before the WP-07
// Rules Emulator, backup, deployed Rules and compatibility/rollback gates.
// Only validated Attempt v1 fields may cross this boundary into a caller.
function refused() {
  return Object.assign(new Error('Nie udało się bezpiecznie zweryfikować historii. Dane lokalne pozostają bez zmian.'), {
    code: 'attempt/verified-read-failed'
  });
}

function changed() {
  return Object.assign(new Error('Konto zostało zmienione. Dane lokalne pozostają bez zmian.'), {
    code: 'session/changed'
  });
}

function assertCurrent(sessionIsCurrent) {
  let current = false;
  try { current = sessionIsCurrent() === true; } catch { /* Never trust a failed Auth guard. */ }
  if (!current) throw changed();
}

// Auth supplies ownerUid and a guard bound to the *captured user object*, not
// just its UID. This helper is not an authorization mechanism or a consistent
// multi-query Firestore transaction; Security Rules and App Check remain gates.
// It performs no writes and never returns raw documents on partial failure.
export async function collectValidatedOwnerAttemptHistory(options = {}) {
  let sessionIsCurrent;
  try {
    const { db, sdk, ownerUid, pageSize = 100, legacyReadScope = 'all-owner' } = options;
    sessionIsCurrent = options.sessionIsCurrent;
    if (typeof sessionIsCurrent !== 'function') throw refused();
    assertCurrent(sessionIsCurrent);
    const readers = await prepareOwnerAttemptSdkPageReaders({
      db, sdk, ownerUid, sessionIsCurrent, pageSize, legacyReadScope
    });
    assertCurrent(sessionIsCurrent);
    const { legacyDocuments, versionedDocuments } = await collectCompleteOwnerAttemptSnapshots({
      ownerUid, sessionIsCurrent, ...readers
    });
    assertCurrent(sessionIsCurrent);
    const validated = reconcileAttemptHistoryDualRead({
      ownerUid, legacyDocuments, versionedDocuments
    });
    assertCurrent(sessionIsCurrent);
    // A legacy result with the old owner's UID is not trustworthy when its
    // pupil has since been removed or transferred to another owner's roster.
    await readers.confirmStudentRoster(validated.records.map(record => record.studentId));
    assertCurrent(sessionIsCurrent);
    return validated;
  } catch {
    // Avoid inspecting provider exceptions or their potentially hostile
    // code/message getters. Only the trusted captured session guard is read.
    if (typeof sessionIsCurrent === 'function') assertCurrent(sessionIsCurrent);
    throw refused();
  }
}
