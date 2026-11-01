// Preparation only: no Firebase SDK, account access, writes or runtime wiring.
// The adapter must query only the authenticated parent's documents. Complete
// snapshots are inputs to reconcileAttemptHistoryDualRead, never UI records.
const MAX_PAGES_PER_SOURCE = 100;
const MAX_ROWS_PER_PAGE = 500;
const MAX_DOCUMENTS_PER_SOURCE = 10000;
const MAX_ADAPTER_PAGES = MAX_DOCUMENTS_PER_SOURCE + 201; // Up to 200 pupils and a final page.
const sessionErrors = new WeakSet();

function incomplete() {
  return Object.assign(new Error('Nie udało się pobrać całej historii. Dane lokalne pozostają bez zmian.'), {
    code: 'attempt/snapshot-incomplete'
  });
}

function changed() {
  const error = Object.assign(new Error('Konto zostało zmienione. Dane lokalne pozostają bez zmian.'), {
    code: 'session/changed'
  });
  sessionErrors.add(error);
  return error;
}

function assertCurrent(sessionIsCurrent) {
  let active = false;
  try { active = sessionIsCurrent() === true; } catch { /* Treat an unreadable session as changed. */ }
  if (!active) throw changed();
}

function pageEnvelope(response) {
  if (response === null || typeof response !== 'object' || Array.isArray(response)) throw incomplete();
  const proto = Object.getPrototypeOf(response);
  if (proto !== Object.prototype && proto !== null) throw incomplete();
  const fields = Object.getOwnPropertyDescriptors(response);
  for (const key of ['rows', 'hasMore']) {
    if (!Object.hasOwn(fields, key) || !Object.hasOwn(fields[key], 'value')) throw incomplete();
  }
  const rows = fields.rows.value;
  const hasMore = fields.hasMore.value;
  if (!Array.isArray(rows) || rows.length > MAX_ROWS_PER_PAGE || typeof hasMore !== 'boolean') throw incomplete();
  if (hasMore) {
    if (!rows.length || !Object.hasOwn(fields, 'cursor') ||
        !Object.hasOwn(fields.cursor, 'value') || fields.cursor.value == null) throw incomplete();
  }
  return { rows, hasMore, nextCursor: fields.cursor?.value };
}

async function readCompleteSource(fetchPage, ownerUid, sessionIsCurrent, maxPagesPerSource) {
  const documents = [];
  const seenCursors = new Set();
  let cursor;
  for (let index = 0; index < maxPagesPerSource; index++) {
    assertCurrent(sessionIsCurrent);
    const response = await fetchPage({ownerUid, cursor});
    assertCurrent(sessionIsCurrent);
    const page = pageEnvelope(response);
    if (documents.length + page.rows.length > MAX_DOCUMENTS_PER_SOURCE) throw incomplete();
    documents.push(...page.rows);
    if (!page.hasMore) return documents;
    if (Object.is(page.nextCursor, cursor) || seenCursors.has(page.nextCursor)) throw incomplete();
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  throw incomplete(); // Never present a truncated collection as complete.
}

// Caller must supply two *owner-scoped* SDK page functions and a session guard
// bound to the captured Firebase user object (not only its UID). Neither
// source can be silently skipped on denied access, timeout or index failure.
// Do not enable v2 reads until Rules Emulator, deployed Rules and rollout gate.
export async function collectCompleteOwnerAttemptSnapshots({
  ownerUid, sessionIsCurrent, fetchLegacyPage, fetchVersionedPage,
  maxPagesPerSource = MAX_PAGES_PER_SOURCE
} = {}) {
  try {
    if (typeof ownerUid !== 'string' || !ownerUid ||
        typeof sessionIsCurrent !== 'function' ||
        typeof fetchLegacyPage !== 'function' || typeof fetchVersionedPage !== 'function' ||
        !Number.isSafeInteger(maxPagesPerSource) || maxPagesPerSource < 1 ||
        maxPagesPerSource > MAX_ADAPTER_PAGES) throw incomplete();
    assertCurrent(sessionIsCurrent);
    const legacyDocuments = await readCompleteSource(fetchLegacyPage, ownerUid, sessionIsCurrent, maxPagesPerSource);
    assertCurrent(sessionIsCurrent);
    const versionedDocuments = await readCompleteSource(fetchVersionedPage, ownerUid, sessionIsCurrent, maxPagesPerSource);
    assertCurrent(sessionIsCurrent);
    return {legacyDocuments, versionedDocuments};
  } catch (error) {
    // A provider error can have an accessor/proxy for `code`; never inspect it.
    if (sessionErrors.has(error)) throw changed();
    if (typeof sessionIsCurrent === 'function') assertCurrent(sessionIsCurrent);
    throw incomplete(); // Never echo SDK error text, paths, or partial records.
  }
}
