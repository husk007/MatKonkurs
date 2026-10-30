import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacyAttemptAdminInventory} from './admin-legacy-inventory.mjs';

const rev = (seconds = 100, nanoseconds = 1) => ({seconds, nanoseconds});
const row = (id, studentId = 'kid', owner = 'parent', updateTime = rev()) => ({
  id, exists: true, ref: {path: `attempts/${id}`}, updateTime,
  data: () => ({ownerUserId:owner, payload:{studentId,attemptId:id,secret:'private-answer'}})
});
const pupil = (id, owner = 'parent') => ({studentId:id,ownerUserId:owner,displayName:'private-child'});
function fixture({rows = [], secondRows = rows, parents = {}, nextParents = parents,
  parentRevs = {}, nextParentRevs = parentRevs, counts = [rows.length,rows.length],
  fail = null} = {}) {
  const calls = [];
  let countReads = 0, scans = 0;
  const parentReads = new Map();
  const query = {
    count() {return {get: async () => {
      calls.push('count');
      if (fail === 'count') throw Error('secret-token');
      return {data: () => ({count: counts[countReads++]})};
    }};},
    stream() {calls.push('stream');return (async function* () {
      for (const item of (++scans === 1 ? rows : secondRows)) {
        if (fail === 'stream') throw Error('Sources/private.pdf');
        yield item;
      }
    })();},
    where() {throw Error('must not filter out old owner');}
  };
  const db = {
    collection(name) {calls.push('collection:'+name);if(name!=='attempts')throw Error('wrong collection');return query;},
    doc(path) {calls.push('doc:'+path);return {path,get:async()=>{
      if (fail === 'parent') throw Error('secret-token');
      const id = path.split('/')[1];
      const read = parentReads.get(id) ?? 0; parentReads.set(id,read+1);
      const source = read === 0 ? parents : nextParents;
      const revisions = read === 0 ? parentRevs : nextParentRevs;
      const exists = Object.hasOwn(source,id);
      return {id,exists,ref:{path},...(exists ? {updateTime: Object.hasOwn(revisions,id) ? revisions[id] : rev(300)} : {}),
        data:() => source[id]};
    }};},
    set() {throw Error('writes forbidden');},
    update() {throw Error('writes forbidden');},
    delete() {throw Error('writes forbidden');}
  };
  return {db,calls};
}
const denied = fn => assert.rejects(fn, e => e?.code === 'attempt/legacy-admin-inventory-incomplete' &&
  !/private-child|private-answer|secret-token|Sources|students\//.test(e.message));

test('empty complete inventory returns zero counters and never writes', async () => {
  const f=fixture();
  assert.deepEqual(await inspectLegacyAttemptAdminInventory({db:f.db}),
    {scanned:0,linked:0,missingStudent:0,ownerMismatch:0,reviewRequired:false});
  assert.deepEqual(f.calls,['collection:attempts','count','stream','stream','count']);
});
test('reports only aggregates for current, transferred and deleted pupils', async () => {
  const f=fixture({rows:[row('a'),row('b','transferred','former'),row('c','deleted')],
    parents:{kid:pupil('kid'),transferred:pupil('transferred','new-owner')}});
  assert.deepEqual(await inspectLegacyAttemptAdminInventory({db:f.db}),
    {scanned:3,linked:1,missingStudent:1,ownerMismatch:1,reviewRequired:true});
});
test('reuses student lookups within one scan and rechecks them afterwards', async () => {
  const f=fixture({rows:[row('a'),row('b')],parents:{kid:pupil('kid')}});
  assert.equal((await inspectLegacyAttemptAdminInventory({db:f.db})).linked,2);
  assert.equal(f.calls.filter(x=>x==='doc:students/kid').length,2);
});
test('truncated, changing, malformed or oversized counts refuse', async () => {
  for (const counts of [[2,2],[1,2],[undefined,undefined],[-1,-1],[1.5,1.5],['1','1'],[20001,20001]]) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[row('a')],counts}).db}));
  }
});
test('same-count replacement, revision update, duplicates and truncation refuse', async () => {
  for (const secondRows of [[row('b')],[row('a','kid','parent',rev(100,2))],[],[row('a'),row('a')]]) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[row('a')],secondRows,parents:{kid:pupil('kid')}}).db}));
  }
});
test('wrong paths, payload identity and malformed envelopes refuse', async () => {
  for (const bad of [
    {...row('a'),ref:{path:'attempts/wrong'}},
    {...row('a'),data:()=>({ownerUserId:'parent',payload:{studentId:'kid',attemptId:'b'}})},
    row('a','../bad'),
    {...row('a'),data:()=>({ownerUserId:'parent',payload:null})},
    {...row('a'),exists:false}
  ]) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[bad]}).db}));
  }
});
test('accessors, malformed timestamps and SDK exceptions do not leak', async () => {
  const evil=row('a');
  evil.data=()=>Object.defineProperty({},'payload',{get(){throw Error('secret-token');}});
  for (const bad of [evil,{...row('a'),updateTime:null},
    {...row('a'),updateTime:rev(1,1e9)}]) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[bad]}).db}));
  }
  for (const fail of ['count','stream','parent']) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[row('a')],fail}).db}));
  }
});
test('parent reassignment, deletion, recreation and revision invalidate audit', async () => {
  const base={rows:[row('a')],parents:{kid:pupil('kid')}};
  for (const changed of [
    {nextParents:{}},
    {nextParents:{kid:pupil('kid','other')}},
    {nextParentRevs:{kid:rev(301)}},
    {nextParentRevs:{kid:null}}
  ]) {
    await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({...base,...changed}).db}));
  }
  await denied(()=>inspectLegacyAttemptAdminInventory({db:fixture({rows:[row('a')],
    parents:{},nextParents:{kid:pupil('kid')}}).db}));
});
test('invalid Admin entrypoint and stream protocol refuse', async () => {
  await denied(()=>inspectLegacyAttemptAdminInventory());
  const f=fixture();
  await denied(()=>inspectLegacyAttemptAdminInventory({db:{...f.db,collection:()=>({
    count:()=>({get:async()=>({data:()=>({count:0})})}),stream:()=>[]
  })}}));
});

test('direct operator entry rejects accessor options before executing them', async () => {
  let executed = 0;
  const hostile = Object.defineProperty({}, 'db', {get() {
    executed++;
    throw new Error('private-child-secret-token');
  }});
  await denied(() => inspectLegacyAttemptAdminInventory(hostile));
  assert.equal(executed, 0);
  // An inherited accessor must not be read either.
  await denied(() => inspectLegacyAttemptAdminInventory(Object.create(hostile)));
  assert.equal(executed, 0);
  // Only the declared own data fields are allowed.
  await denied(() => inspectLegacyAttemptAdminInventory({db: {}, debug: true}));
});
