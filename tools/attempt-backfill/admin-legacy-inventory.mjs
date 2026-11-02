import {isProxy} from 'node:util/types';
import {readAdminEntryOptions} from './admin-entry-options.mjs';
// Read-only, operator-only audit of legacy attempts/{attemptId} documents.
// Caller supplies a trusted, preconfigured Firebase Admin Firestore instance.
// Importing this module neither obtains credentials nor reads/writes Firestore.
const MAX_DOCUMENTS = 20000;
const FAILURE_CODE = 'attempt/legacy-admin-inventory-incomplete';

function refuse() {
  return Object.assign(new Error('Audyt historii legacy wymaga ponownej weryfikacji. Dane pozostaly bez zmian.'), {
    code: FAILURE_CODE
  });
}
function ensure(value) { if (!value) throw refuse(); }
function ownData(record, names) {
  // Inspect only data descriptors; Proxy traps and accessors must not become
  // evidence of ownership, even through a synthetic Admin SDK adapter.
  ensure(record && typeof record === 'object' && !Array.isArray(record) && !isProxy(record));
  const proto = Object.getPrototypeOf(record);
  ensure(proto === Object.prototype || proto === null);
  const descriptors = Object.getOwnPropertyDescriptors(record);
  const values = Object.create(null);
  for (const key of names) {
    const field = descriptors[key];
    ensure(field && Object.hasOwn(field, 'value') && field.enumerable === true);
    values[key] = field.value;
  }
  return values;
}
function documentId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 256 &&
    id !== '.' && id !== '..' && !id.includes('/') && !/[\u0000-\u001f\u007f]/u.test(id);
}
function revision(snapshot) {
  const time = snapshot?.updateTime;
  ensure(time && Number.isSafeInteger(time.seconds) &&
    Number.isInteger(time.nanoseconds) && time.nanoseconds >= 0 && time.nanoseconds < 1e9);
  return `${time.seconds}:${time.nanoseconds}`;
}

// Count/stream/parent rechecks detect many incomplete or concurrent inventories,
// but cannot provide transactional isolation. Report is aggregate-only.
export async function inspectLegacyAttemptAdminInventory(options = {}) {
  try {
    const {db} = readAdminEntryOptions(options, ['db']);
    ensure(db && typeof db.collection === 'function' && typeof db.doc === 'function');
    const query = db.collection('attempts');
    ensure(query && typeof query.count === 'function' && typeof query.stream === 'function');
    const count = async () => {
      const aggregate = query.count();
      ensure(aggregate && typeof aggregate.get === 'function');
      const result = await aggregate.get();
      ensure(result && typeof result.data === 'function');
      const {count: n} = ownData(result.data(), ['count']);
      ensure(Number.isSafeInteger(n) && n >= 0 && n <= MAX_DOCUMENTS);
      return n;
    };
    const readStudent = async id => {
      ensure(documentId(id));
      const path = `students/${id}`;
      const ref = db.doc(path);
      ensure(ref && ref.path === path && typeof ref.get === 'function');
      const snapshot = await ref.get();
      ensure(snapshot && snapshot.id === id && snapshot.ref?.path === path &&
        typeof snapshot.exists === 'boolean');
      if (!snapshot.exists) return {exists: false, revision: null, owner: null};
      ensure(typeof snapshot.data === 'function');
      const data = ownData(snapshot.data(), ['studentId', 'ownerUserId']);
      ensure(data.studentId === id && typeof data.ownerUserId === 'string' && data.ownerUserId);
      return {exists: true, revision: revision(snapshot), owner: data.ownerUserId};
    };
    const before = await count();
    const paths = new Map();
    const parents = new Map();
    let scanned = 0, linked = 0, missingStudent = 0, ownerMismatch = 0;
    const rows = query.stream();
    ensure(rows && typeof rows[Symbol.asyncIterator] === 'function');
    for await (const snapshot of rows) {
      ensure(++scanned <= MAX_DOCUMENTS && snapshot && snapshot.exists === true &&
        documentId(snapshot.id) && snapshot.ref?.path === `attempts/${snapshot.id}` &&
        typeof snapshot.data === 'function');
      const path = snapshot.ref.path;
      ensure(!paths.has(path));
      paths.set(path, revision(snapshot));
      const envelope = ownData(snapshot.data(), ['ownerUserId', 'payload']);
      const payload = ownData(envelope.payload, ['studentId', 'attemptId']);
      ensure(typeof envelope.ownerUserId === 'string' && envelope.ownerUserId &&
        documentId(payload.studentId) && payload.attemptId === snapshot.id);
      if (!parents.has(payload.studentId)) {
        parents.set(payload.studentId, await readStudent(payload.studentId));
      }
      const parent = parents.get(payload.studentId);
      if (!parent.exists) missingStudent++;
      else if (parent.owner !== envelope.ownerUserId) ownerMismatch++;
      else linked++;
    }
    ensure(scanned === before);
    // Recheck the complete ID/revision set to catch same-count replacement.
    const confirmation = query.stream();
    ensure(confirmation && typeof confirmation[Symbol.asyncIterator] === 'function');
    const checked = new Set();
    for await (const snapshot of confirmation) {
      ensure(snapshot && snapshot.exists === true && documentId(snapshot.id) &&
        snapshot.ref?.path === `attempts/${snapshot.id}`);
      const path = snapshot.ref.path;
      ensure(paths.has(path) && !checked.has(path) && paths.get(path) === revision(snapshot));
      checked.add(path);
    }
    ensure(checked.size === scanned);
    for (const [studentId, expected] of parents) {
      const current = await readStudent(studentId);
      ensure(current.exists === expected.exists && current.revision === expected.revision &&
        current.owner === expected.owner);
    }
    ensure(await count() === scanned);
    return {scanned, linked, missingStudent, ownerMismatch,
      reviewRequired: missingStudent > 0 || ownerMismatch > 0};
  } catch {
    // No raw Admin errors, paths, UIDs, pupil details, or partial results.
    throw refuse();
  }
}
