// WP-09: read-only, privacy-minimizing preflight for a future server-driven
// account erasure. This module cannot delete data or Firebase Auth users.
// It is not exported from the deployable Functions runtime.
const SCHEMA = '1.0';
const MAX_ROWS = 200;
const MAX_AUTH_AGE_SECONDS = 5 * 60;
const COLLECTIONS = Object.freeze([
  ['students', 'ownerUserId'],
  ['attempts', 'ownerUserId'],
  ['skillStats', 'ownerUserId'],
  ['tests', 'ownerUserId'],
  ['privateAnswerKeys', 'ownerUserId'],
  ['generationJobs', 'ownerUid'],
  ['generationQuotaHours', 'ownerUid']
]);

class PreviewFailure extends Error {
  constructor(code) { super('Account deletion preview refused'); this.code = code; }
}
const refuse = code => { throw new PreviewFailure(code); };
const validId = value => typeof value === 'string' && value.length > 0 &&
  !value.includes('/') && value !== '.' && value !== '..';

function verifiedOwner(event, nowMs) {
  const uid = event?.auth?.uid;
  if (!validId(uid)) refuse('unauthenticated');
  if (typeof event?.app?.appId !== 'string' || !event.app.appId ||
      event.app.alreadyConsumed === true) refuse('permission-denied');
  const authTime = event?.auth?.token?.auth_time;
  const nowSeconds = Math.floor(nowMs / 1000);
  if (!Number.isSafeInteger(nowSeconds) || !Number.isSafeInteger(authTime) ||
      authTime > nowSeconds || nowSeconds - authTime > MAX_AUTH_AGE_SECONDS) {
    refuse('failed-precondition'); // Reauthenticate with Firebase Auth.
  }
  const data = event?.data;
  if (!data || Object.getPrototypeOf(data) !== Object.prototype ||
      Object.keys(data).length !== 1 || data.action !== 'preview') {
    refuse('invalid-argument'); // No delete action is accepted, ever.
  }
  return uid;
}

async function ownedRows(db, collection, ownerField, uid) {
  // Explicit cap: never claim a complete inventory from a truncated page.
  const query = db.collection(collection).where(ownerField, '==', uid).limit(MAX_ROWS + 1);
  const snap = await query.get();
  if (!Array.isArray(snap?.docs) || snap.docs.length > MAX_ROWS) refuse('resource-exhausted');
  return snap.docs.map(doc => {
    if (!validId(doc?.id) || typeof doc.data !== 'function') refuse('internal');
    const row = doc.data();
    if (!row || row[ownerField] !== uid) refuse('internal');
    return { id: doc.id, studentId: row.payload?.studentId, ownerUserId: row.ownerUserId };
  });
}

export const ACCOUNT_DELETION_PREVIEW_OPTIONS = Object.freeze({
  enforceAppCheck: true, timeoutSeconds: 60, memory: '256MiB', maxInstances: 2
});

// Only called behind Functions v2 onCall (verified auth & App Check).
// Does not write tombstones, delete documents, erase Auth or enumerate Storage.
// Until write-fencing, retention approval and a resumable audited executor exist,
// this endpoint is advisory and is NOT a complete deletion guarantee.
export function createAccountDeletionPreflight({db, clock = Date.now} = {}) {
  if (!db || typeof db.collection !== 'function' || typeof clock !== 'function') {
    throw new TypeError('Trusted Admin Firestore and clock required');
  }
  return async event => {
    const nowMs = clock();
    if (!Number.isSafeInteger(nowMs) || nowMs < 0) refuse('internal');
    const uid = verifiedOwner(event, nowMs);
    const counts = {};
    const knownStudents = new Set();
    let disconnectedStudentLinks = 0;
    for (const [collection, ownerField] of COLLECTIONS) {
      const rows = await ownedRows(db, collection, ownerField, uid);
      counts[collection] = rows.length;
      if (collection === 'students') for (const row of rows) knownStudents.add(row.id);
      if (collection === 'attempts' || collection === 'skillStats') {
        for (const row of rows) {
          if (!validId(row.studentId) || !knownStudents.has(row.studentId)) {
            disconnectedStudentLinks++;
          }
        }
      }
    }
    let nestedAttemptsV2 = 0;
    for (const studentId of knownStudents) {
      const rows = await ownedRows(db, 'students/' + studentId + '/attemptsV2',
        'ownerUserId', uid);
      for (const row of rows) {
        if (row.studentId !== studentId) disconnectedStudentLinks++;
      }
      nestedAttemptsV2 += rows.length;
    }
    counts.attemptsV2 = nestedAttemptsV2;
    const ownerDoc = await db.collection('users').doc(uid).get();
    counts.users = ownerDoc?.exists === true ? 1 : 0;
    // Never return child IDs, student names, attempt data, private answer
    // keys, paths, tokens or raw SDK errors to the callable client.
    return {
      schemaVersion: SCHEMA,
      status: 'manual-review-required',
      deletionEnabled: false,
      inventoryComplete: false,
      retentionApproved: false,
      counts,
      disconnectedStudentLinks
    };
  };
}

export function createAccountDeletionPreviewCallable({onCall, HttpsError, db, clock} = {}) {
  if (typeof onCall !== 'function' || typeof HttpsError !== 'function') {
    throw new TypeError('Verified v2 onCall and HttpsError required');
  }
  const preview = createAccountDeletionPreflight({db, clock});
  const permitted = new Set(['unauthenticated', 'permission-denied',
    'failed-precondition', 'invalid-argument', 'resource-exhausted']);
  return onCall({...ACCOUNT_DELETION_PREVIEW_OPTIONS}, async event => {
    try { return await preview(event); }
    catch (error) {
      const code = permitted.has(error?.code) ? error.code : 'internal';
      throw new HttpsError(code, 'Account deletion preview unavailable');
    }
  });
}
