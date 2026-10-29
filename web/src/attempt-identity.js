// Attempt IDs may repeat across student profiles in restored/offline histories.
// Never use the attempt ID alone as a local deletion or sync acknowledgment key.
export function validAttemptIdentity(value) {
  try {
    const { attemptId, studentId } = value ?? {};
    return typeof attemptId === 'string' && attemptId.length > 0 &&
      attemptId.length <= 256 && !attemptId.includes('/') &&
      typeof studentId === 'string' && studentId.length > 0 &&
      studentId.length <= 128 && !studentId.includes('/');
  } catch { return false; }
}

export function sameAttemptIdentity(left, right) {
  try {
    return validAttemptIdentity(left) && validAttemptIdentity(right) &&
      left.studentId === right.studentId && left.attemptId === right.attemptId;
  } catch { return false; }
}

export function withoutAttemptIdentity(rows, identity) {
  return (Array.isArray(rows) ? rows : []).filter(row => !sameAttemptIdentity(row, identity));
}

// Firestore legacy documents still use attempts/{attemptId}. Reject another
// pupil's record before an overwrite/delete; Rules separately fence races.
export function assertAttemptDocumentIdentity(envelope, ownerUid, identity) {
  try {
    if (typeof ownerUid === 'string' && ownerUid.length > 0 &&
        envelope?.ownerUserId === ownerUid &&
        sameAttemptIdentity(envelope.payload, identity)) return;
  } catch { /* Untrusted payload: reject without exposing contents. */ }
  throw Object.assign(new Error('Ten identyfikator wyniku jest już zajęty przez inny profil. Dane lokalne pozostają zachowane.'), {
    code: 'attempt/collision'
  });
}
