import {assertOwnedStudentRosterRow} from './student-roster-identity.js';

const MAX_STUDENTS = 200;

function refused() {
  return new TypeError('Nie udało się bezpiecznie potwierdzić listy uczniów.');
}

function ownString(row, field, required = false) {
  const descriptor = Object.getOwnPropertyDescriptor(row, field);
  if (!descriptor) {
    if (!required) return '';
    throw refused();
  }
  if (descriptor.enumerable !== true || !Object.hasOwn(descriptor, 'value') ||
      typeof descriptor.value !== 'string' || (required && !descriptor.value)) throw refused();
  return descriptor.value;
}

function confirmed(snapshot) {
  return snapshot?.metadata?.fromCache === false &&
    snapshot.metadata.hasPendingWrites === false;
}

// Account-scoped UI roster, not the migration/ownership audit. Never silently
// display a cached or partially confirmed pupil list after an ownership change.
// This is a client safety check, not a replacement for Firestore Rules.
export function projectConfirmedStudentList(snapshot, ownerUid) {
  if (typeof ownerUid !== 'string' || !ownerUid) throw refused();
  const docs = snapshot?.docs;
  if (!Array.isArray(docs) || !Number.isSafeInteger(snapshot.size) ||
      snapshot.size !== docs.length || docs.length > MAX_STUDENTS || !confirmed(snapshot)) throw refused();

  const seen = new Set();
  const verified = [];
  // Verify the complete result before accessing a single DocumentData payload.
  for (const doc of docs) {
    const id = doc?.id;
    if (typeof id !== 'string' || !id || seen.has(id) ||
        doc.ref?.path !== 'students/' + id || typeof doc.data !== 'function' ||
        !confirmed(doc)) throw refused();
    seen.add(id);
    verified.push({doc, id, data: doc.data});
  }

  const result = [];
  for (const {doc, id, data} of verified) {
    if (doc.id !== id || doc.ref?.path !== 'students/' + id ||
        doc.data !== data || !confirmed(doc)) throw refused();
    try {
      const row = data.call(doc);
      assertOwnedStudentRosterRow(row, id, ownerUid);
      const displayName = ownString(row, 'displayName', true);
      if (displayName.length > 80) throw refused();
      result.push({
        studentId: id, ownerUserId: ownerUid, displayName,
        createdAt: ownString(row, 'createdAt'),
        updatedAt: ownString(row, 'updatedAt'),
        schemaVersion: ownString(row, 'schemaVersion')
      });
    } catch { throw refused(); }
  }

  // Firestore may construct a fresh docs array for each getter invocation.
  // Recheck the captured page and metadata, never array reference equality.
  if (snapshot.size !== verified.length ||
      docs.length !== verified.length || !confirmed(snapshot)) throw refused();
  for (let i = 0; i < verified.length; i++) {
    const {doc, id, data} = verified[i];
    if (docs[i] !== doc || doc.id !== id || doc.ref?.path !== 'students/' + id ||
        doc.data !== data || !confirmed(doc)) throw refused();
  }
  return result.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
