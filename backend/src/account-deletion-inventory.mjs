// WP-09: durable, read-only Firestore inventory pages for a fenced owner.
// NOT a deletion executor. No callable export, deployment, or automatic approval.
const VERSION = '1.0';
const PAGE_SIZE = 50;
const MAX_PAGES_PER_SCOPE = 40;
const SCOPES = Object.freeze([
  {name:'students',ownerField:'ownerUserId'},
  {name:'attempts',ownerField:'ownerUserId'},
  {name:'skillStats',ownerField:'ownerUserId'},
  {name:'tests',ownerField:'ownerUserId'},
  {name:'privateAnswerKeys',ownerField:'ownerUserId'},
  {name:'generationJobs',ownerField:'ownerUid'},
  {name:'generationQuotaHours',ownerField:'ownerUid'},
  {name:'attemptsV2',ownerField:'ownerUserId',group:true},
  {name:'users',singleton:true}
]);
const validId = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 128 && value !== '.' && value !== '..' && !value.includes('/');
const validPath = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 1500 && !value.startsWith('/') && !value.endsWith('/') &&
  value.split('/').every(validId);
const stop = () => {throw new Error('Account inventory refused');};

function readCheckpoint(checkpoint) {
  if (!checkpoint || checkpoint.phase !== 'inventory') stop();
  if (checkpoint.cursor === null && checkpoint.scopeIndex === undefined &&
      checkpoint.page === undefined) return {scopeIndex:0,page:0,cursor:null};
  if (checkpoint.version !== VERSION || !Number.isSafeInteger(checkpoint.scopeIndex) ||
      checkpoint.scopeIndex < 0 || checkpoint.scopeIndex >= SCOPES.length ||
      !Number.isSafeInteger(checkpoint.page) || checkpoint.page < 0 ||
      checkpoint.page > MAX_PAGES_PER_SCOPE ||
      !(checkpoint.cursor === null || validPath(checkpoint.cursor))) stop();
  if ((checkpoint.page === 0) !== (checkpoint.cursor === null)) stop();
  return checkpoint;
}
function documentPath(scope, path, ownerUid) {
  if (!validPath(path)) stop();
  const parts = path.split('/');
  if (scope.singleton) {if (path !== 'users/' + ownerUid) stop();}
  else if (scope.group) {
    if (parts.length < 4 || parts.length % 2 !== 0 ||
        parts.at(-2) !== scope.name) stop();
  } else if (parts.length !== 2 || parts[0] !== scope.name) stop();
  return path;
}
function buildQuery(db, scope, ownerUid, cursor) {
  if (scope.singleton) return null;
  const collection = scope.group ? db.collectionGroup(scope.name) : db.collection(scope.name);
  let query = collection.where(scope.ownerField,'==',ownerUid)
    .orderBy('__name__').limit(PAGE_SIZE);
  if (cursor !== null) query = query.startAfter(db.doc(cursor));
  return query;
}

export function createAccountDeletionInventoryWorker({db, clock = Date.now} = {}) {
  if (!db || typeof db.collection !== 'function' ||
      typeof db.collectionGroup !== 'function' || typeof db.doc !== 'function' ||
      typeof db.runTransaction !== 'function' || typeof clock !== 'function') {
    throw new TypeError('Trusted Admin Firestore and clock required');
  }
  return async function inventoryPage({ownerUid, operationId, manualApprovalId,
    operatorApproved = false} = {}) {
    if (![ownerUid,operationId,manualApprovalId].every(validId) ||
        operatorApproved !== true) stop();
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) stop();
    const timestamp = new Date(now).toISOString();
    const ref = db.collection('accountDeletionJobs').doc(ownerUid);
    return db.runTransaction(async tx => {
      const marker = await tx.get(ref);
      if (marker?.exists !== true) stop();
      const job = marker.data();
      if (job?.schemaVersion !== VERSION || job.ownerUid !== ownerUid ||
          job.operationId !== operationId || job.manualApprovalId !== manualApprovalId ||
          job.state !== 'fenced') stop();
      if (job.checkpoint?.phase === 'inventory-review') {
        return {phase:'inventory-review',advanced:false,inventoryComplete:false};
      }
      const checkpoint = readCheckpoint(job.checkpoint);
      const scope = SCOPES[checkpoint.scopeIndex];
      if (checkpoint.cursor !== null) documentPath(scope, checkpoint.cursor, ownerUid);
      if (checkpoint.page > MAX_PAGES_PER_SCOPE) stop();
      let docs;
      if (scope.singleton) {
        const snapshot = await tx.get(db.collection('users').doc(ownerUid));
        docs = snapshot?.exists === true ? [snapshot] : [];
      } else {
        const snapshot = await tx.get(buildQuery(db,scope,ownerUid,checkpoint.cursor));
        if (!Array.isArray(snapshot?.docs) || snapshot.docs.length > PAGE_SIZE) stop();
        docs = snapshot.docs;
      }
      const paths = [];
      for (const doc of docs) {
        const path = documentPath(scope,doc?.ref?.path,ownerUid);
        if (scope.singleton) {
          if (doc.exists !== true) stop();
        } else if (typeof doc.data !== 'function' ||
            doc.data()?.[scope.ownerField] !== ownerUid) stop();
        if (checkpoint.cursor !== null && path <= checkpoint.cursor) stop();
        if (paths.includes(path)) stop();
        paths.push(path);
      }
      if (checkpoint.page === MAX_PAGES_PER_SCOPE && paths.length > 0) stop();
      const more = !scope.singleton && paths.length === PAGE_SIZE;
      const nextIndex = more ? checkpoint.scopeIndex : checkpoint.scopeIndex + 1;
      const next = nextIndex >= SCOPES.length ?
        {phase:'inventory-review',version:VERSION,cursor:null,inventoryComplete:false} :
        {phase:'inventory',version:VERSION,scopeIndex:nextIndex,
          page:more ? checkpoint.page + 1 : 0,cursor:more ? paths.at(-1) : null};
      if (paths.length > 0) {
        const pageId = String(checkpoint.scopeIndex).padStart(2,'0') + '-' +
          String(checkpoint.page).padStart(4,'0');
        const pageRef = ref.collection('inventoryPages').doc(pageId);
        tx.create(pageRef, {schemaVersion:VERSION,ownerUid,operationId,
          scope:scope.name,page:checkpoint.page,paths,createdAt:timestamp});
      }
      tx.update(ref,{checkpoint:next,updatedAt:timestamp});
      return {phase:next.phase,advanced:true,scope:scope.name,count:paths.length,
        inventoryComplete:false};
    });
  };
}
