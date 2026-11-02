import { detachedPublicLegacyAttempt } from './legacy-history-server-snapshot.js';
import { assertOwnedStudentRosterRow } from './student-roster-identity.js';
// Active legacy history still uses attempts/{attemptId}. A historical owner
// field alone must not authorize a result for a removed/transferred pupil.
// This client-side gate does not replace Firestore Rules or a consistent read.
const MAX_STUDENTS = 200;
const MAX_HISTORY = 500;

function refused() {
  return Object.assign(new Error('Nie uda\u0142o si\u0119 bezpiecznie potwierdzi\u0107 historii. Dane lokalne pozostaj\u0105 bez zmian.'), {
    code: 'history/owner-review-required'
  });
}
function changed() {
  return Object.assign(new Error('Konto zosta\u0142o zmienione. Dane lokalne pozostaj\u0105 bez zmian.'), {
    code: 'session/changed'
  });
}
function assertCurrent(isCurrent) {
  let valid = false;
  try { valid = isCurrent() === true; } catch { /* Fail closed on Auth errors. */ }
  if (!valid) throw changed();
}

function studentIds(snapshot, ownerUid) {
  // Pin this one QuerySnapshot page; reading docs again could materialize a
  // different array or allow a mutable callback to replace later entries.
  const docs = snapshot?.docs;
  if (!Array.isArray(docs) || docs.length > MAX_STUDENTS ||
      !Number.isSafeInteger(snapshot.size) || snapshot.size !== docs.length ||
      snapshot.metadata?.fromCache !== false ||
      snapshot.metadata?.hasPendingWrites !== false) throw refused();

  // Check every document before calling data() on any of them.
  const ids = new Set();
  const verified = [];
  for (const doc of docs) {
    if (!doc || typeof doc.id !== 'string' || !doc.id ||
        doc.ref?.path !== 'students/' + doc.id || typeof doc.data !== 'function' ||
        doc.metadata?.fromCache !== false ||
        doc.metadata?.hasPendingWrites !== false ||
        ids.has(doc.id)) throw refused();
    ids.add(doc.id);
    verified.push({doc, id: doc.id, data: doc.data});
  }
  for (const {doc, id, data} of verified) {
    if (doc.id !== id || doc.ref?.path !== 'students/' + id ||
        doc.data !== data || doc.metadata?.fromCache !== false ||
        doc.metadata?.hasPendingWrites !== false) throw refused();
    const row = data.call(doc);
    assertOwnedStudentRosterRow(row, id, ownerUid);
  }

  // A later data() callback must not invalidate earlier server evidence,
  // change the roster identity, or replace a verified document.
  if (docs.length !== verified.length || snapshot.size !== verified.length ||
      snapshot.metadata?.fromCache !== false ||
      snapshot.metadata?.hasPendingWrites !== false) throw refused();
  for (let i = 0; i < verified.length; i++) {
    const {doc, id, data} = verified[i];
    if (docs[i] !== doc || doc.id !== id ||
        doc.ref?.path !== 'students/' + id || doc.data !== data ||
        doc.metadata?.fromCache !== false ||
        doc.metadata?.hasPendingWrites !== false) throw refused();
  }
  return ids;
}

// Reject accessor, inherited and unexpected options before running any SDK
// callback. Parameter destructuring happens before an async function's try/catch
// and could otherwise expose raw errors (including private SDK details).
const ENTRY_OPTIONS = ['ownerUid', 'isCurrent', 'fetchStudentRoster', 'fetchLegacyAttempts'];
function readEntryOptions(options) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw refused();
  const prototype = Object.getPrototypeOf(options);
  if (prototype !== Object.prototype && prototype !== null) throw refused();
  const descriptors = Object.getOwnPropertyDescriptors(options);
  if (Reflect.ownKeys(descriptors).length !== ENTRY_OPTIONS.length) throw refused();
  const safe = Object.create(null);
  for (const name of ENTRY_OPTIONS) {
    const descriptor = descriptors[name];
    if (!descriptor || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) throw refused();
    safe[name] = descriptor.value;
  }
  return safe;
}

// The two student lists come from owner-scoped getDocsFromServer queries.
// Do not expose any history, including partially loaded pages, unless every
// row belongs to a CURRENT pupil and the roster stayed identical across reads.
export async function readCurrentOwnerLegacyHistory(options = {}) {
  let isCurrent;
  try {
    const entry = readEntryOptions(options);
    const { ownerUid, fetchStudentRoster, fetchLegacyAttempts } = entry;
    isCurrent = entry.isCurrent;
    if (typeof ownerUid !== 'string' || !ownerUid ||
        typeof isCurrent !== 'function' ||
        typeof fetchStudentRoster !== 'function' ||
        typeof fetchLegacyAttempts !== 'function') throw refused();
    assertCurrent(isCurrent);
    const firstSnapshot = await fetchStudentRoster();
    assertCurrent(isCurrent);
    const original = studentIds(firstSnapshot, ownerUid);
    const rows = await fetchLegacyAttempts();
    assertCurrent(isCurrent);
    if (!Array.isArray(rows) || rows.length > MAX_HISTORY) throw refused();
    // Snapshot accepted public rows BEFORE the second asynchronous roster read.
    // Its callback (or other app code) can mutate the original array, records
    // or nested rankingKey while the await is pending.
    const accepted = [];
    for (let i = 0; i < rows.length; i++) {
      const item = Object.getOwnPropertyDescriptor(rows, String(i));
      if (!item || !Object.hasOwn(item, 'value') || !item.enumerable) throw refused();
      const clean = detachedPublicLegacyAttempt(item.value);
      if (typeof clean.studentId !== 'string' || !original.has(clean.studentId)) throw refused();
      accepted.push(clean);
    }
    const finalSnapshot = await fetchStudentRoster();
    assertCurrent(isCurrent);
    const latest = studentIds(finalSnapshot, ownerUid);
    if (latest.size !== original.size ||
        [...latest].some(id => !original.has(id))) throw refused();
    return accepted;
  } catch {
    // SDK errors can contain document paths and private data. Never inspect
    // their code or message, or return partially read student history.
    if (typeof isCurrent === 'function') assertCurrent(isCurrent);
    throw refused();
  }
}
