import {readAdminEntryOptions} from './admin-entry-options.mjs';
import { versionedAttemptDocumentSegments } from '../../web/src/attempt-storage-v2.js';

// Privileged, read-only inventory checker, NOT an SDK adapter or a migration.
// The caller must enumerate ALL attemptsV2 collection-group documents with
// Admin SDK (including children of missing student documents). No client reads.
const MAX_V2_DOCUMENTS = 20000;

function refused() {
  return Object.assign(new Error('Audyt historii v2 wymaga ponownej weryfikacji. Dane nie zostały zmienione.'), {
    code: 'attempt/v2-parent-audit-incomplete'
  });
}
function requireRecord(value, required, exact = false) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw refused();
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) throw refused();
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (exact && Reflect.ownKeys(descriptors).length !== required.length) throw refused();
  for (const field of required) {
    if (!Object.hasOwn(descriptors, field) || !Object.hasOwn(descriptors[field], 'value')) throw refused();
  }
  return value;
}

// scanAllV2 MUST return an AsyncIterable that reaches exhaustion without error.
// getStudent(id) MUST be an Admin-backed lookup returning {id,data} or null.
// Only aggregate counts leave this function, never IDs, paths or raw records.
// A successful scan is not a transactionally consistent Firestore snapshot.
export async function auditVersionedAttemptParents(options = {}) {
  try {
    const {scanAllV2, getStudent} = readAdminEntryOptions(options, ['scanAllV2', 'getStudent']);
    if (typeof scanAllV2 !== 'function' || typeof getStudent !== 'function') throw refused();
    const stream = scanAllV2();
    if (!stream || typeof stream[Symbol.asyncIterator] !== 'function') throw refused();
    const seenPaths = new Set();
    const parentOwners = new Map();
    let scanned = 0, linked = 0, missingStudent = 0, ownerMismatch = 0;
    for await (const row of stream) {
      if (++scanned > MAX_V2_DOCUMENTS) throw refused();
      requireRecord(row, ['path', 'data']);
      const envelope = requireRecord(row.data, ['ownerUserId', 'payload'], true);
      const payload = requireRecord(envelope.payload, ['studentId', 'attemptId']);
      if (typeof envelope.ownerUserId !== 'string' || !envelope.ownerUserId) throw refused();
      const path = versionedAttemptDocumentSegments({
        studentId: payload.studentId, attemptId: payload.attemptId
      }).join('/');
      if (row.path !== path || seenPaths.has(path)) throw refused();
      seenPaths.add(path);
      if (!parentOwners.has(payload.studentId)) {
        const parent = await getStudent(payload.studentId);
        let owner = null;
        if (parent !== null) {
          requireRecord(parent, ['id', 'data']);
          const data = requireRecord(parent.data, ['studentId', 'ownerUserId']);
          if (parent.id !== payload.studentId || data.studentId !== parent.id ||
              typeof data.ownerUserId !== 'string' || !data.ownerUserId) throw refused();
          owner = data.ownerUserId;
        }
        parentOwners.set(payload.studentId, owner);
      }
      const owner = parentOwners.get(payload.studentId);
      if (owner === null) missingStudent++;
      else if (owner !== envelope.ownerUserId) ownerMismatch++;
      else linked++;
    }
    return {scanned, linked, missingStudent, ownerMismatch,
      reviewRequired: missingStudent > 0 || ownerMismatch > 0};
  } catch {
    // Never expose SDK exceptions or identifiers (including hostile getters).
    throw refused();
  }
}
