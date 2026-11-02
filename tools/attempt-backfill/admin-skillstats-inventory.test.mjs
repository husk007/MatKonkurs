import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacySkillStatsAdminInventory as inventory} from './admin-skillstats-inventory.mjs';

const rev = (seconds = 100, nanoseconds = 1) => ({seconds, nanoseconds});
const stat = (id = 's1', studentId = 'child', owner = 'parent', updateTime = rev()) => ({
  id, exists: true, ref: {path: 'skillStats/' + id}, updateTime,
  data: () => ({ownerUserId: owner, payload: {studentId, skillId:'private-skill', correct: 1}})
});
const student = (id = 'child', owner = 'parent') => ({studentId: id, ownerUserId: owner,
  displayName: 'private-child'});
function fixture({rows = [], again = rows, parents = {}, nextParents = parents,
  parentRevs = {}, nextParentRevs = parentRevs, counts = [rows.length, rows.length], fail = null} = {}) {
  const calls = []; let countReads = 0, scans = 0;
  const parentsRead = new Map();
  const query = {
    count() { calls.push('count'); return {get: async () => {
      if (fail === 'count') throw Error('private-token');
      return {data: () => ({count: counts[countReads++]})};
    }}; },
    stream() { calls.push('stream'); return (async function* () {
      for (const row of (++scans === 1 ? rows : again)) {
        if (fail === 'stream') throw Error('Sources/secret.pdf');
        yield row;
      }
    })(); },
    where() {throw Error('must not filter old owners');}
  };
  const db = {
    collection(name) {calls.push('collection:'+name); if (name !== 'skillStats') throw Error('wrong collection'); return query;},
    doc(path) {calls.push('doc:'+path); return {path, get: async () => {
      if (fail === 'parent') throw Error('private-child');
      const id = path.split('/')[1], n = parentsRead.get(id) || 0;
      parentsRead.set(id, n+1);
      const source = n === 0 ? parents : nextParents;
      const times = n === 0 ? parentRevs : nextParentRevs;
      const exists = Object.hasOwn(source, id);
      return {id, ref:{path}, exists,
        ...(exists ? {updateTime: Object.hasOwn(times,id) ? times[id] : rev(300)} : {}),
        data: () => source[id]};
    }};},
    set() {throw Error('write prohibited');}, update() {throw Error('write prohibited');},
    delete() {throw Error('write prohibited');}
  };
  return {db, calls};
}
const denied = fn => assert.rejects(fn, error => error?.code === 'skillstats/admin-inventory-incomplete' &&
  !/private-|Sources|students\/|skillStats\/|token/.test(error.message));

test('empty complete scan is aggregate-only and read-only', async () => {
  const f=fixture();
  assert.deepEqual(await inventory({db:f.db}),
    {scanned:0,linked:0,missingStudent:0,ownerMismatch:0,reviewRequired:false});
  assert.deepEqual(f.calls,['collection:skillStats','count','stream','stream','count']);
});
test('current, former and deleted pupils are counted without exposing identities', async () => {
  const f=fixture({rows:[stat('a'),stat('b','transfer','former'),stat('c','missing')],
    parents:{child:student(),transfer:student('transfer','new-owner')}});
  const report=await inventory({db:f.db});
  assert.deepEqual(report,{scanned:3,linked:1,missingStudent:1,ownerMismatch:1,reviewRequired:true});
  assert.ok(!/private-|transfer|former|child|skillStats|students\//.test(JSON.stringify(report)));
});
test('repeated pupil is read once and checked after final scan', async () => {
  const f=fixture({rows:[stat('a'),stat('b')],parents:{child:student()}});
  assert.equal((await inventory({db:f.db})).linked,2);
  assert.equal(f.calls.filter(x=>x==='doc:students/child').length,2);
});
test('truncated stream, changed count or invalid count fail closed', async () => {
  for(const counts of [[2,2],[1,2],[undefined,undefined],['1','1'],[-1,-1],[1.5,1.5],[20001,20001]]) {
    await denied(()=>inventory({db:fixture({rows:[stat()],counts}).db}));
  }
});
test('same-count replacement, changing revision, duplicates and omitted row refuse', async () => {
  for(const again of [[stat('b')],[stat('s1','child','parent',rev(100,2))],[],[stat(),stat()]]) {
    await denied(()=>inventory({db:fixture({rows:[stat()],again,parents:{child:student()}}).db}));
  }
});
test('invalid document paths, payload identities, envelope and timestamps refuse', async () => {
  for(const bad of [
    {...stat(), ref:{path:'skillStats/other'}},
    {...stat(), data:()=>({ownerUserId:'parent',payload:{}})},
    {...stat(), data:()=>({ownerUserId:'parent',payload:{studentId:'../escape'}})},
    {...stat(), data:()=>({ownerUserId:'parent',payload:null})},
    {...stat(), updateTime:null}, {...stat(), updateTime:rev(1,1e9)},
    {...stat(), exists:false}
  ]) await denied(()=>inventory({db:fixture({rows:[bad]}).db}));
});
test('accessor fields and thrown SDK errors never expose secrets', async () => {
  let calls=0;
  const evil={...stat(), data:()=>Object.defineProperty({},'payload',{enumerable:true,get(){
    calls++;throw Error('private-token');
  }})};
  await denied(()=>inventory({db:fixture({rows:[evil]}).db}));
  assert.equal(calls,0);
  for(const fail of ['count','stream','parent']) {
    await denied(()=>inventory({db:fixture({rows:[stat()],fail}).db}));
  }
});
test('parent transfer, deletion, recreation and revision invalidate audit', async () => {
  const base={rows:[stat()],parents:{child:student()}};
  for(const change of [
    {nextParents:{}}, {nextParents:{child:student('child','new-parent')}},
    {nextParentRevs:{child:rev(301)}}, {nextParentRevs:{child:null}}
  ]) await denied(()=>inventory({db:fixture({...base,...change}).db}));
  await denied(()=>inventory({db:fixture({rows:[stat()],parents:{},nextParents:{child:student()}}).db}));
});
test('invalid operator input, getters, inherited options and proxies fail before reads', async () => {
  await denied(()=>inventory());
  let calls=0;
  const hostile=Object.defineProperty({},'db',{get(){calls++;throw Error('private-token');}});
  await denied(()=>inventory(hostile));
  await denied(()=>inventory(Object.create(hostile)));
  await denied(()=>inventory(new Proxy({db:{}},{getPrototypeOf(){calls++;throw Error('private-token');}})));
  await denied(()=>inventory({db:{},verbose:true}));
  assert.equal(calls,0);
});
