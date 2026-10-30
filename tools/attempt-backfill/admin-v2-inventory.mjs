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
export async function inspectAttemptV2AdminInventory({db} = {}) {
  try {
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
        const path = 'students/' + studentId;
        const ref = db.doc(path);
        if (!ref || ref.path !== path || typeof ref.get !== 'function') throw refused();
        const snapshot = await ref.get();
        if (!snapshot || snapshot.ref?.path !== path || snapshot.id !== studentId ||
            typeof snapshot.exists !== 'boolean') throw refused();
        if (!snapshot.exists) return null;
        if (typeof snapshot.data !== 'function') throw refused();
        return {id: snapshot.id, data: snapshot.data()};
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
    const after = await getCount();
    if (before !== result.scanned || after !== result.scanned) throw refused();
    return result;
  } catch {
    // Admin errors can contain document paths, data or credentials. No partial
    // results or raw exceptions are returned to consumers.
    throw refused();
  }
}
