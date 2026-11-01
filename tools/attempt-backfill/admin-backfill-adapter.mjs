import {isProxy} from 'node:util/types';
import {readAdminEntryOptions} from './admin-entry-options.mjs';
import {createAtomicOwnerFencedV2Writer} from './atomic-owner-fenced-create.mjs';
import {versionedAttemptDocumentSegments} from '../../web/src/attempt-storage-v2.js';

// Operator-only bridge for a supplied, trusted Firebase Admin Firestore db.
// Import/factory construction performs no network access, enumeration or writes.
// Pass this to copyLegacyAttemptsCreateOnly only after independent approvals.
function refuse() {
  return Object.assign(new Error('Migracja historii wymaga przegladu. Nie potwierdzono zapisu.'), {
    code: 'attempt/backfill-review-required'
  });
}
function ensure(value) { if (!value) throw refuse(); }

function documentPath(id, kind) {
  // The same canonical Firestore segment gate applies to reads and tx writes.
  const studentId = kind === 'student' ? id : 'placeholder-student';
  const attemptId = kind === 'attempt' ? id : 'placeholder-attempt';
  versionedAttemptDocumentSegments({studentId, attemptId});
  return kind === 'student' ? 'students/' + id : 'attempts/' + id;
}
function targetPath(path) {
  ensure(typeof path === 'string');
  const parts = path.split('/');
  ensure(parts.length === 4 && parts[0] === 'students' && parts[2] === 'attemptsV2');
  ensure(versionedAttemptDocumentSegments({studentId:parts[1],attemptId:parts[3]}).join('/') === path);
  return path;
}
function refFor(db, path) {
  const ref = db.doc(path);
  ensure(ref && ref.path === path && typeof ref.get === 'function');
  return ref;
}
async function getSnapshot(db, path, id) {
  const snapshot = await refFor(db,path).get();
  ensure(snapshot && typeof snapshot.exists === 'boolean' && snapshot.id === id &&
    snapshot.ref?.path === path);
  return snapshot;
}
function ownData(value, field) {
  ensure(!isProxy(value) && value && typeof value === 'object' && !Array.isArray(value));
  const proto = Object.getPrototypeOf(value);
  ensure(proto === Object.prototype || proto === null);
  const descriptor = Object.getOwnPropertyDescriptor(value, field);
  ensure(descriptor && Object.hasOwn(descriptor, 'value'));
  return descriptor.value;
}

export function createOwnerFencedAdminBackfillAdapter(options) {
  try {
    const {db} = readAdminEntryOptions(options, ['db']);
    ensure(db && typeof db.doc === 'function' && typeof db.runTransaction === 'function');
    const createV2 = createAtomicOwnerFencedV2Writer(db);
    return Object.freeze({
      async getLegacy(attemptId) {
        try {
          const path = documentPath(attemptId,'attempt');
          const snapshot = await getSnapshot(db,path,attemptId);
          if (!snapshot.exists) return null;
          ensure(typeof snapshot.data === 'function');
          return {id:attemptId, data:snapshot.data()};
        } catch { throw refuse(); }
      },
      async getStudentOwner(studentId) {
        try {
          const path = documentPath(studentId,'student');
          const snapshot = await getSnapshot(db,path,studentId);
          if (!snapshot.exists) return null;
          ensure(typeof snapshot.data === 'function');
          const student = snapshot.data();
          ensure(ownData(student,'studentId') === studentId);
          const owner = ownData(student,'ownerUserId');
          ensure(typeof owner === 'string' && owner.length > 0);
          return owner;
        } catch { throw refuse(); }
      },
      async getV2(path) {
        try {
          targetPath(path);
          const parts = path.split('/');
          const snapshot = await getSnapshot(db,path,parts[3]);
          // Only presence matters. Do not copy v2 payload or private fields.
          return snapshot.exists ? {exists:true} : null;
        } catch { throw refuse(); }
      },
      createV2
    });
  } catch { throw refuse(); }
}
