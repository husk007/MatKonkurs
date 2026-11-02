// Preparation only: no Firebase SDK, account access, writes or runtime wiring.
// The adapter must query only the authenticated parent's documents. Complete
// snapshots are inputs to reconcileAttemptHistoryDualRead, never UI records.
const MAX_PAGES_PER_SOURCE = 100;
const MAX_ROWS_PER_PAGE = 500;
const MAX_DOCUMENTS_PER_SOURCE = 10000;
// Aggregate bound across every page of BOTH sources, not just each row.
// UTF-16 code units are counted conservatively before allocating snapshots.
const MAX_TOTAL_SNAPSHOT_CHARACTERS = 32 * 1024 * 1024;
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


/**
 * A page from the trusted SDK adapter must be detached before awaiting the
 * second collection. The underlying SDK/mock callback may reuse mutable row
 * objects; later changes must never rewrite previously accepted history.
 * Copy only bounded, plain, descriptor-backed JSON-like data. Accessors,
 * sparse arrays and exotic prototypes fail closed; this is not a browser
 * Proxy sandbox or a substitute for Firestore Rules and final reconciliation.
 */
function detachSnapshotValue(value, budget, depth = 0) {
  if (++budget.nodes > 256 || depth > 12) throw incomplete();
  if (value === null || value === undefined || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw incomplete();
    return value;
  }
  if (typeof value === 'string') {
    budget.characters += value.length;
    budget.total.characters += value.length;
    if (value.length > 100000 || budget.characters > 100000 ||
        budget.total.characters > MAX_TOTAL_SNAPSHOT_CHARACTERS) throw incomplete();
    return value;
  }
  if (typeof value !== 'object' || budget.seen.has(value)) throw incomplete();
  budget.seen.add(value);
  const array = Array.isArray(value);
  const proto = Object.getPrototypeOf(value);
  if (!array && proto !== Object.prototype && proto !== null) throw incomplete();
  const fields = Object.getOwnPropertyDescriptors(value);
  const names = Reflect.ownKeys(fields);
  if (array) {
    if (value.length > 500 || names.length !== value.length + 1) throw incomplete();
    const copy = [];
    for (let i = 0; i < value.length; i++) {
      const field = fields[String(i)];
      if (!field || field.enumerable !== true || !Object.hasOwn(field, 'value'))
        throw incomplete();
      copy.push(detachSnapshotValue(field.value, budget, depth + 1));
    }
    return copy;
  }
  if (names.length > 100) throw incomplete();
  const copy = Object.create(proto);
  for (const name of names) {
    if (typeof name !== 'string' || name.length > 128) throw incomplete();
    const field = fields[name];
    if (!field || field.enumerable !== true || !Object.hasOwn(field, 'value'))
      throw incomplete();
    Object.defineProperty(copy, name, {
      value: detachSnapshotValue(field.value, budget, depth + 1),
      enumerable: true, writable: true, configurable: true
    });
  }
  return copy;
}

function detachPageRows(rows, totalBudget) {
  // Array#map and spreading silently skip holes or evaluate indexed getters.
  // Validate the entire index set before reading any row values.
  const fields = Object.getOwnPropertyDescriptors(rows);
  if (Reflect.ownKeys(fields).length !== rows.length + 1) throw incomplete();
  const copy = [];
  for (let i = 0; i < rows.length; i++) {
    const field = fields[String(i)];
    if (!field || field.enumerable !== true || !Object.hasOwn(field, 'value'))
      throw incomplete();
    copy.push(detachSnapshotValue(field.value, {
      nodes: 0, characters: 0, seen: new WeakSet(), total: totalBudget
    }));
  }
  return copy;
}

async function readCompleteSource(fetchPage, ownerUid, sessionIsCurrent, maxPagesPerSource, totalBudget) {
  const documents = [];
  const seenCursors = new Set();
  let cursor;
  for (let index = 0; index < maxPagesPerSource; index++) {
    assertCurrent(sessionIsCurrent);
    const response = await fetchPage({ownerUid, cursor});
    assertCurrent(sessionIsCurrent);
    const page = pageEnvelope(response);
    if (documents.length + page.rows.length > MAX_DOCUMENTS_PER_SOURCE) throw incomplete();
    const detached = detachPageRows(page.rows, totalBudget);
    assertCurrent(sessionIsCurrent);
    documents.push(...detached);
    if (!page.hasMore) return documents;
    if (Object.is(page.nextCursor, cursor) || seenCursors.has(page.nextCursor)) throw incomplete();
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  throw incomplete(); // Never present a truncated collection as complete.
}

function readSnapshotOptions(options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) throw incomplete();
  const proto = Object.getPrototypeOf(options);
  if (proto !== Object.prototype && proto !== null) throw incomplete();
  // Do not evaluate user-provided getters while collecting SDK callbacks,
  // account identity or page budgets. A Proxy can still trap reflection in
  // a browser; this only fences ordinary objects and their descriptors.
  const descriptors = Object.getOwnPropertyDescriptors(options);
  const read = (key, fallback) => {
    const field = descriptors[key];
    if (!field) return fallback;
    if (field.enumerable !== true || !Object.hasOwn(field, 'value')) throw incomplete();
    return field.value;
  };
  const pageLimit = read('maxPagesPerSource', MAX_PAGES_PER_SOURCE);
  return {
    ownerUid: read('ownerUid'),
    sessionIsCurrent: read('sessionIsCurrent'),
    fetchLegacyPage: read('fetchLegacyPage'),
    fetchVersionedPage: read('fetchVersionedPage'),
    maxPagesPerSource: pageLimit === undefined ? MAX_PAGES_PER_SOURCE : pageLimit
  };
}

// Caller must supply two *owner-scoped* SDK page functions and a session guard
// bound to the captured Firebase user object (not only its UID). Neither
// source can be silently skipped on denied access, timeout or index failure.
// Do not enable v2 reads until Rules Emulator, deployed Rules and rollout gate.
export async function collectCompleteOwnerAttemptSnapshots(options = {}) {
  let sessionIsCurrent;
  try {
    const resolved = readSnapshotOptions(options);
    const {ownerUid, fetchLegacyPage, fetchVersionedPage, maxPagesPerSource} = resolved;
    sessionIsCurrent = resolved.sessionIsCurrent;
    if (typeof ownerUid !== 'string' || !ownerUid ||
        typeof sessionIsCurrent !== 'function' ||
        typeof fetchLegacyPage !== 'function' || typeof fetchVersionedPage !== 'function' ||
        !Number.isSafeInteger(maxPagesPerSource) || maxPagesPerSource < 1 ||
        maxPagesPerSource > MAX_ADAPTER_PAGES) throw incomplete();
    assertCurrent(sessionIsCurrent);
    const totalBudget = {characters: 0};
    const legacyDocuments = await readCompleteSource(fetchLegacyPage, ownerUid, sessionIsCurrent, maxPagesPerSource, totalBudget);
    assertCurrent(sessionIsCurrent);
    const versionedDocuments = await readCompleteSource(fetchVersionedPage, ownerUid, sessionIsCurrent, maxPagesPerSource, totalBudget);
    assertCurrent(sessionIsCurrent);
    return {legacyDocuments, versionedDocuments};
  } catch (error) {
    // A provider error can have an accessor/proxy for `code`; never inspect it.
    if (sessionErrors.has(error)) throw changed();
    if (typeof sessionIsCurrent === 'function') assertCurrent(sessionIsCurrent);
    throw incomplete(); // Never echo SDK error text, paths, or partial records.
  }
}
