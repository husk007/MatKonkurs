// WP-09: resumable operator-only DRY RUN of the deletion ledger.
// There are deliberately NO Firestore/Storage/Auth delete calls or Callable exports.
// The existing inventory and ownership audits never authorize real deletion.
const VERSION = '1.0';
const MAX_PAGES_PER_SCOPE = 40;
const PAGE_SIZE = 50;
const SCOPES = Object.freeze([
  'students', 'attempts', 'skillStats', 'tests', 'privateAnswerKeys',
  'generationJobs', 'generationQuotaHours', 'attemptsV2', 'users'
]);
const validId = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 128 && value !== '.' && value !== '..' && !value.includes('/');
const validPageId = value => typeof value === 'string' && /^\d{2}-\d{4}$/.test(value);
const refuse = () => { throw new Error('Account deletion execution preview refused'); };

function validatePath(scopeIndex, path, ownerUid) {
  if (typeof path !== 'string' || !path.length || path.length > 1500) refuse();
  const parts = path.split('/');
  if (!parts.every(validId)) refuse();
  if (scopeIndex === 8) {
    if (path !== 'users/' + ownerUid) refuse();
  } else if (scopeIndex === 7) {
    if (parts.length < 4 || parts.length % 2 !== 0 || parts.at(-2) !== 'attemptsV2') refuse();
  } else if (parts.length !== 2 || parts[0] !== SCOPES[scopeIndex]) refuse();
}
function checkpointOf(value) {
  if (value === undefined) return {phase:'firestore-review',cursor:null,
    scopeIndex:-1,page:-1,lastPath:null,scannedPages:0,scannedPaths:0};
  if (!value || value.version !== VERSION ||
      !['firestore-review','manual-gates-required'].includes(value.phase) ||
      !Number.isSafeInteger(value.scannedPages) || value.scannedPages < 0 ||
      value.scannedPages > SCOPES.length * MAX_PAGES_PER_SCOPE ||
      !Number.isSafeInteger(value.scannedPaths) || value.scannedPaths < 0 ||
      value.scannedPaths > SCOPES.length * MAX_PAGES_PER_SCOPE * PAGE_SIZE ||
      !Number.isInteger(value.scopeIndex) || value.scopeIndex < -1 ||
      value.scopeIndex >= SCOPES.length || !Number.isInteger(value.page) ||
      value.page < -1 || value.page >= MAX_PAGES_PER_SCOPE ||
      !(value.lastPath === null || typeof value.lastPath === 'string') ||
      !(value.cursor === null || validPageId(value.cursor))) refuse();
  const initial = value.scopeIndex === -1 && value.page === -1 &&
    value.lastPath === null && value.scannedPages === 0 && value.scannedPaths === 0;
  if ((value.cursor === null) !== initial) refuse();
  if (value.cursor !== null) {
    const expected = String(value.scopeIndex).padStart(2,'0') + '-' +
      String(value.page).padStart(4,'0');
    if (expected !== value.cursor || typeof value.lastPath !== 'string' ||
        value.scannedPages < 1 || value.scannedPaths < 1) refuse();
  }
  return value;
}
function validatePage(doc, expectedOwner, expectedOperation, previous) {
  const id = doc?.id;
  if (!validPageId(id) || doc?.ref?.path !==
      'accountDeletionJobs/' + expectedOwner + '/inventoryPages/' + id ||
      typeof doc.data !== 'function') refuse();
  const value = doc.data();
  const index = Number(id.slice(0,2)), page = Number(id.slice(3));
  if (index >= SCOPES.length || page >= MAX_PAGES_PER_SCOPE ||
      value?.schemaVersion !== VERSION || value.ownerUid !== expectedOwner ||
      value.operationId !== expectedOperation || value.scope !== SCOPES[index] ||
      value.page !== page || !Array.isArray(value.paths) ||
      value.paths.length < 1 || value.paths.length > PAGE_SIZE) refuse();
  if (previous.scopeIndex === index) {
    if (page !== previous.page + 1) refuse();
  } else if (index <= previous.scopeIndex || page !== 0) refuse();
  let earlier = previous.scopeIndex === index ? previous.lastPath : null;
  for (const path of value.paths) {
    validatePath(index,path,expectedOwner);
    if (earlier !== null && path <= earlier) refuse();
    earlier = path;
  }
  return {index,page,lastPath:earlier,count:value.paths.length};
}

export function createAccountDeletionExecutionPreview({db,clock=Date.now}={}) {
  if (!db || typeof db.collection !== 'function' ||
      typeof db.runTransaction !== 'function' || typeof clock !== 'function') {
    throw new TypeError('Trusted Admin Firestore and clock required');
  }
  return async function preview({ownerUid,operationId,manualApprovalId,
    operatorApproved=false}={}) {
    if (![ownerUid,operationId,manualApprovalId].every(validId) ||
        operatorApproved !== true) refuse();
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) refuse();
    const ref = db.collection('accountDeletionJobs').doc(ownerUid);
    return db.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      const job = snapshot?.exists === true ? snapshot.data() : null;
      if (job?.schemaVersion !== VERSION || job.ownerUid !== ownerUid ||
          job.operationId !== operationId || job.manualApprovalId !== manualApprovalId ||
          job.state !== 'fenced' || job.checkpoint?.phase !== 'inventory-review' ||
          job.checkpoint?.inventoryComplete !== false) refuse();
      const prev = checkpointOf(job.executionPreview);
      if (prev.phase === 'manual-gates-required') return {phase:prev.phase,
        advanced:false,scannedPages:prev.scannedPages,scannedPaths:prev.scannedPaths,
        deletionEnabled:false};
      let query = ref.collection('inventoryPages').orderBy('__name__').limit(1);
      if (prev.cursor !== null) query = query.startAfter(prev.cursor);
      const result = await tx.get(query);
      if (!Array.isArray(result?.docs) || result.docs.length > 1) refuse();
      const record = result.docs.length === 1 ?
        validatePage(result.docs[0],ownerUid,operationId,prev) : null;
      const next = {version:VERSION,
        phase:record ? 'firestore-review' : 'manual-gates-required',
        cursor:record ? result.docs[0].id : prev.cursor,
        scopeIndex:record ? record.index : prev.scopeIndex,
        page:record ? record.page : prev.page,
        lastPath:record ? record.lastPath : prev.lastPath,
        scannedPages:prev.scannedPages + (record ? 1 : 0),
        scannedPaths:prev.scannedPaths + (record ? record.count : 0)};
      if (next.scannedPages > SCOPES.length * MAX_PAGES_PER_SCOPE ||
          next.scannedPaths > SCOPES.length * MAX_PAGES_PER_SCOPE * PAGE_SIZE) refuse();
      tx.update(ref,{executionPreview:next,updatedAt:new Date(now).toISOString()});
      return {phase:next.phase,advanced:true,scannedPages:next.scannedPages,
        scannedPaths:next.scannedPaths,deletionEnabled:false};
    });
  };
}
