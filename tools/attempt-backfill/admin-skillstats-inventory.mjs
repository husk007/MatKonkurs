import {isProxy} from 'node:util/types';
import {readAdminEntryOptions} from './admin-entry-options.mjs';

// Operator-only, read-only inventory for legacy skillStats/{statId}. A trusted
// caller provides an Admin Firestore instance. Importing performs no I/O.
// The two scans are NOT a transactionally consistent database snapshot.
const MAX_DOCUMENTS = 20000;
const FAILURE_CODE = 'skillstats/admin-inventory-incomplete';
function refused() {
  return Object.assign(new Error('Skill-stat ownership inventory requires further verification. No data was changed.'), {
    code: FAILURE_CODE
  });
}
function insist(ok) { if (!ok) throw refused(); }
function documentId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 256 &&
    id !== '.' && id !== '..' && !id.includes('/') && !/[\u0000-\u001f\u007f]/u.test(id);
}
function ownValues(record, names) {
  insist(record && typeof record === 'object' && !Array.isArray(record) && !isProxy(record) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(record)));
  const fields = Object.getOwnPropertyDescriptors(record);
  const values = Object.create(null);
  for (const name of names) {
    const field = fields[name];
    insist(field && Object.hasOwn(field, 'value') && field.enumerable === true);
    values[name] = field.value;
  }
  return values;
}
function revision(snapshot) {
  const time = snapshot?.updateTime;
  insist(time && Number.isSafeInteger(time.seconds) && Number.isInteger(time.nanoseconds) &&
    time.nanoseconds >= 0 && time.nanoseconds < 1_000_000_000);
  return time.seconds + ':' + time.nanoseconds;
}

// Returns COUNTS ONLY. Never return row payloads, student IDs, paths, owner IDs,
// skill descriptions or SDK errors. A mismatch signals manual review, not a
// recommendation to rewrite or delete an old stat record.
export async function inspectLegacySkillStatsAdminInventory(options = {}) {
  try {
    const {db} = readAdminEntryOptions(options, ['db']);
    insist(db && typeof db.collection === 'function' && typeof db.doc === 'function');
    const query = db.collection('skillStats');
    insist(query && typeof query.count === 'function' && typeof query.stream === 'function');

    async function count() {
      const aggregate = query.count();
      insist(aggregate && typeof aggregate.get === 'function');
      const result = await aggregate.get();
      insist(result && typeof result.data === 'function');
      const {count: n} = ownValues(result.data(), ['count']);
      insist(Number.isSafeInteger(n) && n >= 0 && n <= MAX_DOCUMENTS);
      return n;
    }

    async function parent(studentId) {
      insist(documentId(studentId));
      const path = 'students/' + studentId;
      const ref = db.doc(path);
      insist(ref && ref.path === path && typeof ref.get === 'function');
      const snapshot = await ref.get();
      insist(snapshot && snapshot.id === studentId && snapshot.ref?.path === path &&
        typeof snapshot.exists === 'boolean');
      if (!snapshot.exists) return {exists: false, owner: null, revision: null};
      insist(typeof snapshot.data === 'function');
      const data = ownValues(snapshot.data(), ['studentId', 'ownerUserId']);
      insist(data.studentId === studentId && typeof data.ownerUserId === 'string' && data.ownerUserId);
      return {exists: true, owner: data.ownerUserId, revision: revision(snapshot)};
    }

    const before = await count();
    const seen = new Map();
    const students = new Map();
    let scanned = 0, linked = 0, missingStudent = 0, ownerMismatch = 0;
    const first = query.stream();
    insist(first && typeof first[Symbol.asyncIterator] === 'function');
    for await (const snapshot of first) {
      insist(++scanned <= MAX_DOCUMENTS && snapshot && snapshot.exists === true &&
        documentId(snapshot.id) && snapshot.ref?.path === 'skillStats/' + snapshot.id &&
        typeof snapshot.data === 'function' && !seen.has(snapshot.ref.path));
      seen.set(snapshot.ref.path, revision(snapshot));
      const envelope = ownValues(snapshot.data(), ['ownerUserId', 'payload']);
      const payload = ownValues(envelope.payload, ['studentId']);
      insist(typeof envelope.ownerUserId === 'string' && envelope.ownerUserId &&
        documentId(payload.studentId));
      if (!students.has(payload.studentId)) students.set(payload.studentId, await parent(payload.studentId));
      const owner = students.get(payload.studentId);
      if (!owner.exists) missingStudent++;
      else if (owner.owner !== envelope.ownerUserId) ownerMismatch++;
      else linked++;
    }
    insist(scanned === before);

    const second = query.stream();
    insist(second && typeof second[Symbol.asyncIterator] === 'function');
    const checked = new Set();
    for await (const snapshot of second) {
      insist(snapshot && snapshot.exists === true && documentId(snapshot.id) &&
        snapshot.ref?.path === 'skillStats/' + snapshot.id &&
        seen.has(snapshot.ref.path) && !checked.has(snapshot.ref.path) &&
        revision(snapshot) === seen.get(snapshot.ref.path));
      checked.add(snapshot.ref.path);
    }
    insist(checked.size === scanned);
    for (const [studentId, expected] of students) {
      const current = await parent(studentId);
      insist(current.exists === expected.exists && current.owner === expected.owner &&
        current.revision === expected.revision);
    }
    insist(await count() === scanned);
    return {scanned, linked, missingStudent, ownerMismatch,
      reviewRequired: missingStudent > 0 || ownerMismatch > 0};
  } catch {
    // No raw SDK error messages or partial/private data can reach the caller.
    throw refused();
  }
}
