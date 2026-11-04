// A successful Firestore write is not proof that the current server roster
// can be shown. Select only a profile returned by the owner-scoped server read.
// The Firestore SDK and Rules, not this UI helper, authorize the operation.
function unconfirmed() {
  return Object.assign(new Error('Zapis wykonano, ale nie udało się potwierdzić profilu w aktualnej liście. Odśwież profile.'),
    {code: 'student/not-confirmed'});
}

export function selectConfirmedStudent(students, {
  ownerUid, currentId = '', storedId = '', confirmation = null,
  selectWritten = false
} = {}) {
  if (typeof ownerUid !== 'string' || !ownerUid || !Array.isArray(students) ||
      typeof currentId !== 'string' || typeof storedId !== 'string') throw unconfirmed();
  const ids = new Set();
  for (const row of students) {
    if (!row || typeof row.studentId !== 'string' || !row.studentId ||
        row.ownerUserId !== ownerUid || typeof row.displayName !== 'string' ||
        ids.has(row.studentId)) throw unconfirmed();
    ids.add(row.studentId);
  }
  if (selectWritten && confirmation === null) throw unconfirmed();
  if (confirmation !== null) {
    if (!confirmation || typeof confirmation.studentId !== 'string' ||
        typeof confirmation.displayName !== 'string' ||
        !students.some(row => row.studentId === confirmation.studentId &&
          row.displayName === confirmation.displayName)) throw unconfirmed();
    if (selectWritten) return confirmation.studentId;
  }
  if (ids.has(currentId)) return currentId;
  if (ids.has(storedId)) return storedId;
  return students[0]?.studentId ?? '';
}
