import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeletionExecutorGate,DELETION_STAGE_ORDER,
  DELETION_MANUAL_GATES} from '../src/account-deletion-executor-gate.mjs';
const uid='parent-a',operationId='operation-a',manualApprovalId='ticket-a';
const markerPath='accountDeletionJobs/'+uid;
const args={ownerUid:uid,operationId,manualApprovalId,operatorApproved:true};
const job=(fields={})=>({schemaVersion:'1.0',ownerUid:uid,operationId,
  manualApprovalId,state:'fenced',checkpoint:{phase:'inventory-review',
  version:'1.0',cursor:null,inventoryComplete:false},
  executionPreview:{version:'1.0',phase:'manual-gates-required',
  scannedPages:2,scannedPaths:35},...fields});
function store(initial=job()) {
  const docs=new Map(initial===null?[]:[[markerPath,structuredClone(initial)]]);
  let writes=0;
  const db={collection(name){return {doc(id){const path=name+'/'+id;
    return {path};}}},async runTransaction(callback){const tx={
      async get(ref){const data=docs.get(ref.path);
        return {exists:data!==undefined,data:()=>structuredClone(data)};},
      update(ref,patch){const value=docs.get(ref.path);
        docs.set(ref.path,{...value,...structuredClone(patch)});writes++;}
    };return callback(tx);}};
  return {db,docs,get writes(){return writes;}};
}
const create=s=>createAccountDeletionExecutorGate({db:s.db,clock:()=>1793730000000});

test('creates locked stage plan in strict Firestore > Storage > Auth order',async()=>{
  const s=store();const result=await create(s)(args);
  assert.deepEqual(result,{phase:'manual-gates-required',created:true,
    nextStage:'firestore',deletionEnabled:false,manualGates:[...DELETION_MANUAL_GATES]});
  const p=s.docs.get(markerPath).executionPlan;
  assert.deepEqual(p.stages.map(x=>x.stage),DELETION_STAGE_ORDER);
  assert.deepEqual(p.stages.map(x=>x.status),['blocked','blocked','blocked']);
  assert.deepEqual(p.stages.map(x=>x.cursor),[null,null,null]);
  assert.equal(p.deletionEnabled,false);assert.equal(s.writes,1);
});

test('retry is idempotent, and preserves original immutable checkpoint',async()=>{
  const s=store();const prepare=create(s);
  await prepare(args);const original=structuredClone(s.docs.get(markerPath).executionPlan);
  assert.equal((await prepare(args)).created,false);
  assert.deepEqual(s.docs.get(markerPath).executionPlan,original);
  assert.equal(s.writes,1);
});

test('mismatched owner, operation or operator reference fails closed',async()=>{
  const s=store();const prepare=create(s);
  for(const update of [{ownerUid:'other'},{ownerUid:'../other'},
    {operationId:'other'},{manualApprovalId:'other'},{operatorApproved:false},
    {ownerUid:''}]) await assert.rejects(prepare({...args,...update}),/refused/);
  assert.equal(s.writes,0);
});

test('requires completed ledger review but never assumes inventory completeness',async()=>{
  for(const value of [null,job({state:'complete'}),job({schemaVersion:'2.0'}),
    job({checkpoint:{phase:'inventory',cursor:null}}),
    job({checkpoint:{phase:'inventory-review',inventoryComplete:true}}),
    job({executionPreview:{version:'1.0',phase:'firestore-review',scannedPages:1,
      scannedPaths:2}}),job({executionPreview:null})]){
    const s=store(value);await assert.rejects(create(s)(args),/refused/);
    assert.equal(s.writes,0);
  }
});

test('forged completed manual flags cannot activate deletion',async()=>{
  const s=store(job({inventoryComplete:true,ownershipAuditComplete:true,
    backupApproved:true,retentionApproved:true,storageApproved:true,
    authApproved:true,operatorApproved:true,deletionEnabled:true}));
  const result=await create(s)(args);
  assert.equal(result.deletionEnabled,false);
  const p=s.docs.get(markerPath).executionPlan;
  assert.equal(p.deletionEnabled,false);
  assert.equal(p.stages.every(x=>x.status==='blocked'),true);
});

test('refuses tampered stage checkpoint, including skipped Auth and false DONE',async()=>{
  const s=store();await create(s)(args);s.docs.get(markerPath).executionPlan.stages[2].status='done';
  await assert.rejects(create(s)(args),/refused/);
  assert.equal(s.writes,1);
});

test('never exposes owner, keys, paths, answer materials in response',async()=>{
  const s=store();const response=JSON.stringify(await create(s)(args));
  assert.equal(response.includes(uid),false);
  assert.equal(response.includes(operationId),false);
  assert.equal(response.includes(manualApprovalId),false);
  assert.equal(response.includes('correctAnswer'),false);
});

test('no destructive API required or invoked, no callable registration',async()=>{
  let calls=0;const s=store();s.db.delete=()=>{calls++;throw Error('forbidden')};
  await create(s)(args);assert.equal(calls,0);
  assert.throws(()=>createAccountDeletionExecutorGate(),/Trusted Admin/);
});

test('clock and malformed preview counters are fail closed',async()=>{
  const s=store(job({executionPreview:{version:'1.0',phase:'manual-gates-required',
    scannedPages:1,scannedPaths:999}}));
  await assert.rejects(create(s)(args),/refused/);assert.equal(s.writes,0);
  const invalid=createAccountDeletionExecutorGate({db:s.db,clock:()=>NaN});
  await assert.rejects(invalid(args),/refused/);
});
