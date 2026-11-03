import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeletionFence, assertAccountNotFenced, isAccountFenced}
  from '../src/account-deletion-fence.mjs';

const UID = 'parent-a';
function store() {
  const docs = new Map(), writes = [];
  const snap = ref => ({exists:docs.has(ref.key),data:()=>structuredClone(docs.get(ref.key))});
  const db = {
    collection(path) {return {doc(id) {const key=path+'/'+id;
      return {key,get:async()=>snap({key})};}};},
    async runTransaction(callback) {
      const staged = [];
      const tx = {get:async ref=>snap(ref),
        create:(ref,data)=>staged.push([ref,structuredClone(data)])};
      const result = await callback(tx);
      for (const [ref,data] of staged) {
        if (docs.has(ref.key)) throw Error('Already exists');
        docs.set(ref.key,data);writes.push(ref.key);
      }
      return result;
    }
  };
  return {db,docs,writes};
}
const request = {ownerUid:UID,operationId:'op-001',manualApprovalId:'ticket-123',operatorApproved:true};

test('fresh owner can write; placing marker only stores backend checkpoint',async()=>{
  const s=store();
  await s.db.runTransaction(tx=>assertAccountNotFenced({db:s.db,tx,ownerUid:UID}));
  assert.equal(await isAccountFenced({db:s.db,ownerUid:UID}),false);
  assert.deepEqual(await createAccountDeletionFence({db:s.db,clock:()=>0})(request),
    {state:'fenced',created:true});
  assert.deepEqual(s.writes,['accountDeletionJobs/parent-a']);
  assert.deepEqual(s.docs.get(s.writes[0]),{
    schemaVersion:'1.0',ownerUid:UID,operationId:'op-001',manualApprovalId:'ticket-123',
    state:'fenced',checkpoint:{phase:'inventory',cursor:null},
    createdAt:'1970-01-01T00:00:00.000Z',updatedAt:'1970-01-01T00:00:00.000Z'
  });
  assert.equal(await isAccountFenced({db:s.db,ownerUid:UID}),true);
  await assert.rejects(s.db.runTransaction(tx=>
    assertAccountNotFenced({db:s.db,tx,ownerUid:UID})),/blocks writes/);
});

test('same request replays without writes; unrelated approval cannot take over',async()=>{
  const s=store(),place=createAccountDeletionFence({db:s.db});
  await place(request);
  assert.deepEqual(await place(request),{state:'fenced',created:false});
  assert.equal(s.writes.length,1);
  for (const changed of [{operationId:'other'}, {manualApprovalId:'other'},
    {ownerUid:'parent-b',operatorApproved:false}]) {
    await assert.rejects(place({...request,...changed}));
  }
  assert.equal(s.docs.size,1);
});

test('no approval, malformed owner and missing transaction fail closed',async()=>{
  const s=store(),place=createAccountDeletionFence({db:s.db});
  for (const p of [{...request,operatorApproved:false},
    {...request,manualApprovalId:''},{...request,ownerUid:'../other'},
    {...request,operationId:''}]) await assert.rejects(place(p));
  await assert.rejects(assertAccountNotFenced({db:s.db,ownerUid:UID}),/Transaction/);
  assert.equal(s.writes.length,0);
});

test('corrupted or unknown fence state still blocks all backend writes',async()=>{
  const s=store();s.docs.set('accountDeletionJobs/parent-a',{schemaVersion:'v99',state:'???'});
  assert.equal(await isAccountFenced({db:s.db,ownerUid:UID}),true);
  await assert.rejects(s.db.runTransaction(tx=>
    assertAccountNotFenced({db:s.db,tx,ownerUid:UID})),/blocks writes/);
  await assert.rejects(createAccountDeletionFence({db:s.db})(request),/conflict/);
});

test('SDK read failures are not converted into write permission',async()=>{
  const s=store();s.db.collection=()=>({doc:()=>({get:async()=>{throw Error('unavailable');}})});
  await assert.rejects(isAccountFenced({db:s.db,ownerUid:UID}),/unavailable/);
  await assert.rejects(assertAccountNotFenced({db:s.db,tx:{get:async()=>({})},ownerUid:UID}),/blocks writes/);
});
