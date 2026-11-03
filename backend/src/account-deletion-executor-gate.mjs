// WP-09: persistent, operator-only execution HANDOFF. This is intentionally
// not an erasure worker. There are no delete APIs, activation flags or Callable
// exports; none of the preceding bounded audits are an authorization to erase.
const VERSION = '1.0';
export const DELETION_STAGE_ORDER = Object.freeze(['firestore', 'storage', 'auth']);
export const DELETION_MANUAL_GATES = Object.freeze([
  'complete-owner-audit', 'consistent-inventory', 'all-writers-fenced',
  'restorable-backup', 'retention-approved', 'storage-object-audit',
  'auth-identity-audit', 'independent-operator-approval', 'emulator-two-accounts'
]);
const validId = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 128 && value !== '.' && value !== '..' && !value.includes('/');
const refuse = () => { throw new Error('Account deletion executor handoff refused'); };
const plannedStages = () => DELETION_STAGE_ORDER.map(stage =>
  ({stage, status:'blocked', processed:0, cursor:null}));

function validPreview(preview) {
  return preview?.version === VERSION &&
    preview.phase === 'manual-gates-required' &&
    Number.isSafeInteger(preview.scannedPages) && preview.scannedPages >= 0 &&
    Number.isSafeInteger(preview.scannedPaths) && preview.scannedPaths >= 0 &&
    preview.scannedPaths <= preview.scannedPages * 50;
}
function validExistingPlan(plan, ownerUid, operationId) {
  return plan?.schemaVersion === VERSION && plan.ownerUid === ownerUid &&
    plan.operationId === operationId && plan.phase === 'manual-gates-required' &&
    plan.deletionEnabled === false && plan.nextStage === 'firestore' &&
    Array.isArray(plan.stages) && plan.stages.length === DELETION_STAGE_ORDER.length &&
    plan.stages.every((entry,index) => entry?.stage === DELETION_STAGE_ORDER[index] &&
      entry.status === 'blocked' && entry.processed === 0 && entry.cursor === null) &&
    Array.isArray(plan.manualGates) && plan.manualGates.length === DELETION_MANUAL_GATES.length &&
    plan.manualGates.every((name,index) => name === DELETION_MANUAL_GATES[index]);
}

// Output is a stable stage contract/checkpoint handoff, not an execution grant.
// The only possible phase is manual-gates-required. The module does not accept
// adapter callbacks, trust user-supplied approval booleans, or execute deletions.
export function createAccountDeletionExecutorGate({db, clock=Date.now}={}) {
  if (!db || typeof db.collection !== 'function' ||
      typeof db.runTransaction !== 'function' || typeof clock !== 'function') {
    throw new TypeError('Trusted Admin Firestore and clock required');
  }
  return async function prepare({ownerUid,operationId,manualApprovalId,
    operatorApproved=false}={}) {
    if (![ownerUid,operationId,manualApprovalId].every(validId) ||
        operatorApproved !== true) refuse();
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) refuse();
    const ref = db.collection('accountDeletionJobs').doc(ownerUid);
    return db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      const job = snap?.exists === true ? snap.data() : null;
      if (job?.schemaVersion !== VERSION || job.ownerUid !== ownerUid ||
          job.operationId !== operationId || job.manualApprovalId !== manualApprovalId ||
          job.state !== 'fenced' || job.checkpoint?.phase !== 'inventory-review' ||
          job.checkpoint?.inventoryComplete !== false ||
          !validPreview(job.executionPreview)) refuse();
      if (job.executionPlan !== undefined) {
        if (!validExistingPlan(job.executionPlan,ownerUid,operationId)) refuse();
        return {phase:'manual-gates-required',created:false,nextStage:'firestore',
          deletionEnabled:false,manualGates:[...DELETION_MANUAL_GATES]};
      }
      // These are *unverified* human/operational gates; even forged "true"
      // properties on the job never turn them into completed stages.
      const plan = {
        schemaVersion:VERSION,ownerUid,operationId,
        phase:'manual-gates-required',deletionEnabled:false,
        nextStage:'firestore',stages:plannedStages(),
        manualGates:[...DELETION_MANUAL_GATES],
        createdAt:new Date(now).toISOString()
      };
      tx.update(ref,{executionPlan:plan,updatedAt:plan.createdAt});
      return {phase:'manual-gates-required',created:true,nextStage:'firestore',
        deletionEnabled:false,manualGates:[...DELETION_MANUAL_GATES]};
    });
  };
}
