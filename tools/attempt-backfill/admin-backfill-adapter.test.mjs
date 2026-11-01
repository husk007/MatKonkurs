import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerFencedAdminBackfillAdapter} from './admin-backfill-adapter.mjs';

const path = 'students/pupil-1/attemptsV2/attempt-1';
const row = () => ({ownerUserId:'parent-1',payload:{
  schemaVersion:'1.0', studentId:'pupil-1', attemptId:'attempt-1', testId:'test-1',
  rankingKey:{schemaVersion:'1.0',contestId:'kangur',editionId:null,grade:3,
    category:null,stage:null,mode:'training',scoringModel:'kangur-v1',profileVersion:'1.0'},
  startPoints:0,earnedPoints:2,totalPoints:2,maxPoints:10,percentage:20,
  correctCount:1,wrongCount:0,skippedCount:1,totalQuestions:2,
  durationSeconds:90,completedAt:'2026-10-29T18:00:00Z',
  isDemoOffline:true,rankingEligible:false,source:'web-history-v0'
}});
function fakeDb() {
  const docs = new Map([
    ['students/pupil-1',{studentId:'pupil-1',ownerUserId:'parent-1',displayName:'Alias'}],
    ['attempts/attempt-1',row()]
  ]);
  const events = [];
  let beforeTx = () => {};
  let wrongSnapshot = false;
  let fail = null;
  let rawSnapshots = false;
  const snapshot = p => ({
    id:wrongSnapshot ? 'different-id' : p.split('/').at(-1),
    ref:{path:wrongSnapshot ? 'students/other' : p},
    exists:docs.has(p),
    data() {events.push('data:'+p);return rawSnapshots ? docs.get(p) : structuredClone(docs.get(p));}
  });
  const db = {
    doc(p) {events.push('doc:'+p);return {path:p, async get() {
      events.push('get:'+p);
      if (fail) throw Error(fail);
      return snapshot(p);
    }};},
    async runTransaction(callback) {
      events.push('transaction'); beforeTx();
      const writes = [];
      const tx = {
        async get(ref) {events.push('txget:'+ref.path);return snapshot(ref.path);},
        create(ref, data) {
          events.push('txcreate:'+ref.path);
          if (docs.has(ref.path)) throw Error('private collision');
          writes.push([ref.path,structuredClone(data)]);
        }
      };
      await callback(tx);
      for (const [p,value] of writes) docs.set(p,value);
    }
  };
  return {db, docs, events, setBeforeTx(f) {beforeTx=f;}, setBadSnapshot(v) {wrongSnapshot=v;},
    setFailure(v) {fail=v;}, setRawSnapshots(v) {rawSnapshots=v;}};
}
const refuse = promise => assert.rejects(promise,
  error => error.code === 'attempt/backfill-review-required' &&
    !error.message.includes('pupil-1') && !error.message.includes('private'));

test('constructor is inert and yields the exact four read/write operations', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  assert.equal(f.events.length,0);
  assert.deepEqual(Object.keys(adapter).sort(), ['createV2','getLegacy','getStudentOwner','getV2']);
  assert.equal(Object.isFrozen(adapter),true);
});

test('read methods use canonical document paths and only return necessary data', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  assert.deepEqual(await adapter.getLegacy('attempt-1'),{id:'attempt-1',data:row()});
  assert.equal(await adapter.getStudentOwner('pupil-1'),'parent-1');
  assert.equal(await adapter.getV2(path),null);
  assert.equal(f.events.some(x=>x==='data:'+path),false);
  assert.deepEqual(f.events.filter(x=>x.startsWith('get:')),[
    'get:attempts/attempt-1','get:students/pupil-1','get:'+path]);
});

test('missing legacy, student and already-present v2 are explicit and never written', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  f.docs.delete('attempts/attempt-1');
  assert.equal(await adapter.getLegacy('attempt-1'),null);
  f.docs.delete('students/pupil-1');
  assert.equal(await adapter.getStudentOwner('pupil-1'),null);
  f.docs.set(path,{privateAnswerKey:'must never be read'});
  assert.deepEqual(await adapter.getV2(path),{exists:true});
  assert.equal(f.events.some(e=>e==='data:'+path),false);
});

test('complete compose path: current owner and exact source allow only transactional create', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  const source = await adapter.getLegacy('attempt-1');
  assert.equal(await adapter.getStudentOwner(source.data.payload.studentId),source.data.ownerUserId);
  assert.equal(await adapter.getV2(path),null);
  assert.equal(await adapter.createV2(path,source.data),true);
  assert.deepEqual(f.docs.get(path),row());
  assert.deepEqual(f.events.filter(e=>e.startsWith('txget:')||e.startsWith('txcreate:')),
    ['txget:students/pupil-1','txget:attempts/attempt-1','txget:'+path,'txcreate:'+path]);
});

test('owner changed after preflight is refused by transaction without v2 write', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  assert.equal(await adapter.getStudentOwner('pupil-1'),'parent-1');
  f.setBeforeTx(()=>f.docs.set('students/pupil-1',{studentId:'pupil-1',ownerUserId:'new-parent'}));
  await refuse(adapter.createV2(path,row()));
  assert.equal(f.docs.has(path),false);
});

test('legacy source changed after preflight is refused without v2 write', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  assert.deepEqual((await adapter.getLegacy('attempt-1')).data,row());
  f.setBeforeTx(()=>{let changed=row();changed.payload.totalPoints=10;f.docs.set('attempts/attempt-1',changed);});
  await refuse(adapter.createV2(path,row()));
  assert.equal(f.docs.has(path),false);
});

test('target created after read is never overwritten by transaction', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  assert.equal(await adapter.getV2(path),null);
  f.setBeforeTx(()=>f.docs.set(path,{ownerUserId:'other'}));
  await refuse(adapter.createV2(path,row()));
  assert.deepEqual(f.docs.get(path),{ownerUserId:'other'});
});

test('invalid IDs, paths, spoofed snapshot metadata and failed reads refuse neutrally', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  for (const input of ['../x','a/b','__private__','\\u0000','\\ud800']) {
    await refuse(adapter.getLegacy(input));
    await refuse(adapter.getStudentOwner(input));
  }
  for (const invalid of ['attempts/attempt-1', 'students/../attemptsV2/attempt-1',
    'students/pupil-1/attemptsV2/../attempt-1']) await refuse(adapter.getV2(invalid));
  f.setBadSnapshot(true);
  await refuse(adapter.getLegacy('attempt-1'));
  f.setBadSnapshot(false);
  f.setFailure('private path and secret');
  await refuse(adapter.getLegacy('attempt-1'));
  assert.equal(f.docs.has(path),false);
});

test('student getters and Proxy are not executed on owner lookup', async () => {
  const f = fakeDb(), adapter = createOwnerFencedAdminBackfillAdapter({db:f.db});
  let count=0;
  const parent={studentId:'pupil-1'};
  Object.defineProperty(parent,'ownerUserId',{enumerable:true,get(){count++;throw Error('private value');}});
  f.docs.set('students/pupil-1',parent);
  // Return the raw simulated SDK data so the adapter itself sees the accessor.
  f.setRawSnapshots(true);
  await refuse(adapter.getStudentOwner('pupil-1'));
  assert.equal(count,0);
});

test('invalid operator options and SDK constructor fail before any Firestore call', async () => {
  const f=fakeDb();
  let called=0;
  const untrusted={}; Object.defineProperty(untrusted,'db',{get(){called++;return f.db;}});
  assert.throws(()=>createOwnerFencedAdminBackfillAdapter(untrusted),
    e=>e.code==='attempt/backfill-review-required');
  assert.equal(called,0);
  assert.throws(()=>createOwnerFencedAdminBackfillAdapter({db:f.db,write:true}),
    e=>e.code==='attempt/backfill-review-required');
  assert.throws(()=>createOwnerFencedAdminBackfillAdapter({db:{doc(){}}}),
    e=>e.code==='attempt/backfill-review-required');
  assert.equal(f.events.length,0);
});
