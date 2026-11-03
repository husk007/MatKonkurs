// WP-09: server-only account erasure write fence. No destructive operation,
// Callable registration or automatic approval exists in this module.
const VERSION = '1.0';
const COLLECTION = 'accountDeletionJobs';
const validId = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 128 && !value.includes('/') && value !== '.' && value !== '..';

function requireStore(db) {
  if (!db || typeof db.collection !== 'function' ||
      typeof db.runTransaction !== 'function') {
    throw new TypeError('Trusted Admin Firestore required');
  }
}
function fenceRef(db, ownerUid) {
  if (!validId(ownerUid)) throw new TypeError('Invalid owner UID');
  return db.collection(COLLECTION).doc(ownerUid);
}

// MUST be called inside the same Firestore transaction as every backend
// owner-scoped write. A fence created concurrently causes a transaction retry.
// Any existing or unreadable marker blocks writes, including an unknown schema.
export async function assertAccountNotFenced({db, tx, ownerUid} = {}) {
  if (!tx || typeof tx.get !== 'function') throw new TypeError('Transaction required');
  const snapshot = await tx.get(fenceRef(db, ownerUid));
  if (typeof snapshot?.exists !== 'boolean' || snapshot.exists) {
    throw new Error('Account erasure fence blocks writes');
  }
}

// Only a read-only stop signal for a pending model stage. NOT a replacement
// for the transactional fence required before persisting a generated test.
export async function isAccountFenced({db, ownerUid} = {}) {
  const snapshot = await fenceRef(db, ownerUid).get();
  if (typeof snapshot?.exists !== 'boolean') {
    throw new Error('Account erasure fence state unavailable');
  }
  return snapshot.exists;
}

// Internal operator preparation ONLY, not a client Callable. A recorded manual
// approval reference is an audit aid, NOT proof that a human approved deletion.
// Placement does not remove any data, change Auth or clear Storage.
export function createAccountDeletionFence({db, clock = Date.now} = {}) {
  requireStore(db);
  if (typeof clock !== 'function') throw new TypeError('Clock required');
  return async function placeFence({ownerUid, operationId, manualApprovalId,
    operatorApproved = false} = {}) {
    const ref = fenceRef(db, ownerUid);
    if (!validId(operationId) || !validId(manualApprovalId) || operatorApproved !== true) {
      throw new Error('Explicit operator approval and operation identity required');
    }
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) throw new Error('Invalid timestamp');
    const updatedAt = new Date(now).toISOString();
    return db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      if (snapshot.exists) {
        const value = snapshot.data();
        if (value?.schemaVersion !== VERSION || value.ownerUid !== ownerUid ||
            value.operationId !== operationId ||
            value.manualApprovalId !== manualApprovalId || value.state !== 'fenced') {
          throw new Error('Account erasure fence conflict');
        }
        return {state:'fenced',created:false};
      }
      if (typeof snapshot?.exists !== 'boolean') throw new Error('Invalid fence state');
      tx.create(ref, {
        schemaVersion:VERSION, ownerUid, operationId, manualApprovalId,
        state:'fenced', checkpoint:{phase:'inventory',cursor:null},
        createdAt:updatedAt, updatedAt
      });
      return {state:'fenced',created:true};
    });
  };
}
