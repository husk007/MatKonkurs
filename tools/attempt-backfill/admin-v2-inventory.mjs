import {readAdminEntryOptions} from './admin-entry-options.mjs';
import { auditVersionedAttemptParents } from './audit-v2-parents.mjs';

// Operator-only, read-only Firebase Admin Firestore adapter. The caller must
// supply an already authenticated, trusted Admin Firestore instance. Importing
// this module never initializes credentials, starts a scan or changes data.
const MAX_DOCUMENTS = 20000;
const ERROR_CODE = 'attempt/v2-admin-inventory-incomplete';
function refused() {
  return Object.assign(new Error('Inwentaryzacja historii v2 wymaga ponownej weryfikacji. Dane nie zostaly zmienione.'), {
    code: ERROR_CODE
  });
}

function documentRevision(snapshot) {
  const timestamp = snapshot?.updateTime;
  if (!timestamp || !Number.isSafeInteger(timestamp.seconds) ||
      !Number.isInteger(timestamp.nanoseconds) || timestamp.nanoseconds < 0 ||
      timestamp.nanoseconds >= 1000000000) throw refused();
  return `${timestamp.seconds}:${timestamp.nanoseconds}`;
}

// Counts and two complete metadata scans detect truncation, same-count
// replacements and writes observed between passes. This remains a best-effort
// inventory, NOT a transactionally consistent Firestore snapshot.
export async function inspectAttemptV2AdminInventory(options = {}) {
  try {
    const {db} = readAdminEntryOptions(options, ['db']);
    if (!db || typeof db.collectionGroup !== 'function' || typeof db.doc !== 'function') throw refused();
    const query = db.collectionGroup('attemptsV2');
    if (!query || typeof query.count !== 'function' || typeof query.stream !== 'function') throw refused();

    const getCount = async () => {
      const aggregate = query.count();
      if (!aggregate || typeof aggregate.get !== 'function') throw refused();
      const snapshot = await aggregate.get();
      if (!snapshot || typeof snapshot.data !== 'function') throw refused();
      const count = snapshot.data()?.count;
      if (!Number.isSafeInteger(count) || count < 0 || count > MAX_DOCUMENTS) throw refused();
      return count;
    };

    // Recheck existing and missing parent documents after verifying attempts.
    // Owner changes or parent deletion/recreation invalidate an inventory.
    const parentRevisions = new Map();
    const readParent = async studentId => {
      const path = 'students/' + studentId;
      const ref = db.doc(path);
      if (!ref || ref.path !== path || typeof ref.get !== 'function') throw refused();
      const snapshot = await ref.get();
      if (!snapshot || snapshot.ref?.path !== path || snapshot.id !== studentId ||
          typeof snapshot.exists !== 'boolean') throw refused();
      if (!snapshot.exists) return {id:studentId, exists:false, revision:null, data:null};
      if (typeof snapshot.data !== 'function') throw refused();
      return {id:studentId, exists:true, revision:documentRevision(snapshot), data:snapshot.data()};
    };

    const revisions = new Map();
    const before = await getCount();
    const result = await auditVersionedAttemptParents({
      scanAllV2: async function* () {
        const documents = query.stream();
        if (!documents || typeof documents[Symbol.asyncIterator] !== 'function') throw refused();
        for await (const snapshot of documents) {
          if (!snapshot || snapshot.exists !== true ||
              typeof snapshot.ref?.path !== 'string' || typeof snapshot.data !== 'function') throw refused();
          const path = snapshot.ref.path;
          if (revisions.has(path)) throw refused();
          revisions.set(path, documentRevision(snapshot));
          yield {path, data: snapshot.data()};
        }
      },
      getStudent: async studentId => {
        const parent = await readParent(studentId);
        parentRevisions.set(studentId, {exists:parent.exists, revision:parent.revision,
          ownerUserId:parent.data?.ownerUserId ?? null});
        if (!parent.exists) return null;
        return {id:parent.id, data:parent.data};
      }
    });
    // Equal counts can hide a delete+insert or an edit. Verify the precise
    // path set and server update timestamps in a second read-only stream.
    const confirmation = query.stream();
    if (!confirmation || typeof confirmation[Symbol.asyncIterator] !== 'function') throw refused();
    const confirmed = new Set();
    for await (const snapshot of confirmation) {
      if (!snapshot || snapshot.exists !== true ||
          typeof snapshot.ref?.path !== 'string') throw refused();
      const path = snapshot.ref.path;
      if (!revisions.has(path) || confirmed.has(path) ||
          revisions.get(path) !== documentRevision(snapshot)) throw refused();
      confirmed.add(path);
    }
    if (confirmed.size !== revisions.size || revisions.size !== result.scanned) throw refused();
    // Reading parents only once can falsely report a clean inventory when an
    // owner is changed or a student disappears during the attempt scans.
    for (const [studentId, expected] of parentRevisions) {
      const current = await readParent(studentId);
      if (current.exists !== expected.exists || current.revision !== expected.revision ||
          (current.exists && (current.data?.studentId !== studentId ||
            current.data?.ownerUserId !== expected.ownerUserId))) throw refused();
    }
    const after = await getCount();
    if (before !== result.scanned || after !== result.scanned) throw refused();
    return result;
  } catch {
    // Admin errors can contain document paths, data or credentials. No partial
    // results or raw exceptions are returned to consumers.
    throw refused();
  }
}
