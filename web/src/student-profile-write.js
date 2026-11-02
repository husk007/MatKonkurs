// A rename must update an existing server document, never recreate a deleted
// or transferred pupil from a stale browser roster. This is not authorization:
// Firestore Rules enforce current ownership at commit time.
function refused() {
  return new TypeError('Nie udało się bezpiecznie zapisać profilu ucznia.');
}

function ownString(row, key, required = false) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw refused();
  const property = Object.getOwnPropertyDescriptor(row, key);
  if (!property) {
    if (required) throw refused();
    return '';
  }
  if (property.enumerable !== true || !Object.hasOwn(property, 'value') ||
      typeof property.value !== 'string' || (required && !property.value)) throw refused();
  return property.value;
}

// The SDK callbacks are supplied by firebase.js so this decision is testable
// without a Firebase project, credentials, or production data.
export async function persistStudentProfile({ownerUid, displayName, existing = null,
  now, generateId, create, update, checkSession = () => {}} = {}) {
  if (typeof ownerUid !== 'string' || !ownerUid ||
      typeof displayName !== 'string' || typeof now !== 'string' || !now ||
      typeof generateId !== 'function' || typeof create !== 'function' ||
      typeof update !== 'function' || typeof checkSession !== 'function') throw refused();
  const name = displayName.trim();
  if (!name || name.length > 80) throw new TypeError('Pseudonim musi mieć od 1 do 80 znaków.');

  const isRename = existing !== null;
  if (isRename) {
    const studentId = ownString(existing, 'studentId', true);
    if (studentId.includes('/') || studentId === '.' || studentId === '..' ||
        ownString(existing, 'ownerUserId', true) !== ownerUid) throw refused();
    const data = {
      studentId, ownerUserId: ownerUid, displayName: name,
      createdAt: ownString(existing, 'createdAt'),
      updatedAt: now, schemaVersion: ownString(existing, 'schemaVersion')
    };
    checkSession();
    // updateDoc is create-forbidden. A missing student must not be resurrected.
    // Keep server-owned identity, creation date, schema and other fields intact.
    await update(studentId, {displayName: name, updatedAt: now});
    checkSession();
    return data;
  }

  const studentId = generateId();
  if (typeof studentId !== 'string' || !studentId || studentId.includes('/') ||
      studentId === '.' || studentId === '..') throw refused();
  const data = {
    schemaVersion: '1.0', studentId, ownerUserId: ownerUid,
    displayName: name, createdAt: now, updatedAt: now
  };
  checkSession();
  await create(studentId, data);
  checkSession();
  return data;
}
