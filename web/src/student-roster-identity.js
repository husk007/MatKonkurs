// Firestore DocumentData should expose the two ownership coordinates as own
// enumerable data fields, never through inherited values or accessors.
// Check only these coordinates: valid Student v1 carries other public fields.
// Callers map this neutral TypeError to their existing user-facing refusal.
export function assertOwnedStudentRosterRow(row, studentId, ownerUid) {
  if (typeof studentId !== 'string' || !studentId ||
      typeof ownerUid !== 'string' || !ownerUid ||
      !row || typeof row !== 'object' || Array.isArray(row)) {
    throw new TypeError('Invalid student roster identity');
  }
  const prototype = Object.getPrototypeOf(row);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('Invalid student roster identity');
  }
  for (const [name, expected] of [['studentId', studentId], ['ownerUserId', ownerUid]]) {
    const field = Object.getOwnPropertyDescriptor(row, name);
    if (!field || field.enumerable !== true ||
        !Object.hasOwn(field, 'value') || field.value !== expected) {
      throw new TypeError('Invalid student roster identity');
    }
  }
  return studentId;
}
