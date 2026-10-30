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

// Two unfiltered collection-group counts detect common silent truncation and
// concurrent count changes. Matching counts are NOT a consistent snapshot:
// replacements or edits between reads can still go unnoticed.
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

    const before = await getCount();
    const result = await auditVersionedAttemptParents({
      scanAllV2: async function* () {
        const documents = query.stream();
        if (!documents || typeof documents[Symbol.asyncIterator] !== 'function') throw refused();
        for await (const snapshot of documents) {
          if (!snapshot || snapshot.exists !== true ||
              typeof snapshot.ref?.path !== 'string' || typeof snapshot.data !== 'function') throw refused();
          yield {path: snapshot.ref.path, data: snapshot.data()};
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
    const after = await getCount();
    if (before !== result.scanned || after !== result.scanned) throw refused();
    return result;
  } catch {
    // Admin errors can contain document paths, data or credentials. No partial
    // results or raw exceptions are returned to consumers.
    throw refused();
  }
}
