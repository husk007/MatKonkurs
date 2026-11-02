import test from 'node:test';
import assert from 'node:assert/strict';
import {persistStudentProfile} from './student-profile-write.js';

const start = () => ({
  ownerUid: 'parent-a', displayName: ' New ', now: '2026-11-02T12:00:00.000Z',
  generateId: () => 'new-uuid', create: async () => {}, update: async () => {}
});
const profile = () => ({studentId:'old-profile',ownerUserId:'parent-a',
  displayName:'Old',createdAt:'2026-01-01T00:00:00Z',schemaVersion:'1.0',updatedAt:'old'});

test('new profile uses create with a new ID and confirmed data, not update', async () => {
  let created, updated=0;
  const data=await persistStudentProfile({...start(),create:async(id,body)=>{created=[id,body];},
    update:async()=>{updated++;}});
  assert.equal(updated,0);
  assert.deepEqual(created,['new-uuid',data]);
  assert.equal(data.displayName,'New');
  assert.equal(data.createdAt,data.updatedAt);
});

test('rename is update-only; never overwrites owner, creation time or other fields', async () => {
  const old = profile(); let writes=[];
  const result=await persistStudentProfile({...start(),existing:old,
    generateId:()=>{throw Error('rename must not allocate a new ID');},
    create:async()=>{throw Error('rename must never create');},
    update:async (...args)=>{writes.push(args);}});
  assert.deepEqual(writes,[['old-profile',{displayName:'New',updatedAt:'2026-11-02T12:00:00.000Z'}]]);
  assert.deepEqual(result,{studentId:'old-profile',ownerUserId:'parent-a',displayName:'New',
    createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-11-02T12:00:00.000Z',schemaVersion:'1.0'});
  assert.equal(old.displayName,'Old');
});

test('missing and transferred profiles fail closed when SDK rejects update', async () => {
  for (const reason of ['not-found','permission-denied']) {
    let creates=0;
    await assert.rejects(persistStudentProfile({...start(), existing:profile(),
      create:async()=>{creates++;},
      update:async()=>{throw Object.assign(Error(reason),{code:reason});}}));
    assert.equal(creates,0);
  }
});

test('rejects foreign, missing or malformed existing ownership before SDK writes', async () => {
  const samples=[{...profile(),ownerUserId:'other'}, {...profile(),studentId:'a/b'},
    {...profile(),studentId:'..'}, {...profile(),ownerUserId:42},
    Object.create({studentId:'inherited',ownerUserId:'parent-a'})];
  for (const existing of samples) {
    let called=0;
    await assert.rejects(persistStudentProfile({...start(),existing,
      create:async()=>called++,update:async()=>called++}),TypeError);
    assert.equal(called,0);
  }
});

test('never invokes getter on existing owner, id or metadata', async () => {
  for (const key of ['ownerUserId','studentId','createdAt','schemaVersion']) {
    let getters=0; const existing=profile();
    Object.defineProperty(existing,key,{enumerable:true,get(){getters++;return 'parent-a';}});
    await assert.rejects(persistStudentProfile({...start(),existing}),TypeError);
    assert.equal(getters,0);
  }
});

test('fails before writes on invalid or empty display names or IDs', async () => {
  for (const displayName of ['   ','x'.repeat(81),null]) {
    let called=0;
    await assert.rejects(persistStudentProfile({...start(),displayName,
      create:async()=>called++,update:async()=>called++}),TypeError);
    assert.equal(called,0);
  }
  await assert.rejects(persistStudentProfile({...start(),generateId:()=> 'a/b'}),TypeError);
});

test('session is checked before write and after awaiting SDK', async () => {
  let checks=0,writes=0;
  await assert.rejects(persistStudentProfile({...start(),existing:profile(),
    checkSession:()=>{if(++checks===1)throw Error('session changed');},
    update:async()=>writes++}));
  assert.equal(writes,0);
  checks=0;
  await assert.rejects(persistStudentProfile({...start(),existing:profile(),
    checkSession:()=>{if(++checks===2)throw Error('session changed');},
    update:async()=>writes++}));
  assert.equal(writes,1);
});

test('missing old optional metadata remains compatible and never writes defaults', async () => {
  const data=profile(); delete data.createdAt; delete data.schemaVersion;
  let patch;
  const result=await persistStudentProfile({...start(), existing:data,
    update:async (_id,update)=>{patch=update;}});
  assert.equal(result.createdAt,'');
  assert.equal(result.schemaVersion,'');
  assert.deepEqual(Object.keys(patch).sort(),['displayName','updatedAt']);
});
