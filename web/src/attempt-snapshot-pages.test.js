import test from 'node:test';
import assert from 'node:assert/strict';
import {collectCompleteOwnerAttemptSnapshots} from './attempt-snapshot-pages.js';

const errorCode = async (fn, code = 'attempt/snapshot-incomplete') =>
  assert.rejects(fn, error => error.code === code && !/private|secret|token/.test(error.message));
const load = (overrides = {}) => collectCompleteOwnerAttemptSnapshots({
  ownerUid: 'parent', sessionIsCurrent: () => true,
  fetchLegacyPage: async () => ({rows: [], hasMore: false}),
  fetchVersionedPage: async () => ({rows: [], hasMore: false}), ...overrides
});

test('reads both complete owner-scoped sources and preserves separate records', async () => {
  const calls = [];
  const a = {id:'same',data:{ownerUserId:'parent',payload:{studentId:'a'}}};
  const b = {path:'students/b/attemptsV2/same',data:{ownerUserId:'parent',payload:{studentId:'b'}}};
  const result = await load({
    fetchLegacyPage: async ({ownerUid,cursor}) => {
      calls.push(['legacy',ownerUid,cursor]);
      return cursor === undefined ? {rows:[a],hasMore:true,cursor:'next'} : {rows:[],hasMore:false};
    },
    fetchVersionedPage: async ({ownerUid,cursor}) => {calls.push(['v2',ownerUid,cursor]);return {rows:[b],hasMore:false};}
  });
  assert.deepEqual(result, {legacyDocuments:[a],versionedDocuments:[b]});
  assert.deepEqual(calls,[['legacy','parent',undefined],['legacy','parent','next'],['v2','parent',undefined]]);
});

test('empty complete sources are valid', async () => {
  assert.deepEqual(await load(), {legacyDocuments:[], versionedDocuments:[]});
});

test('logout after first source prevents any v2 reads or partial result', async () => {
  let active = true, v2Calls = 0;
  await errorCode(() => load({
    sessionIsCurrent: () => active,
    fetchLegacyPage: async () => {active=false;return {rows:[{id:'private'}],hasMore:false};},
    fetchVersionedPage: async () => {v2Calls++;return {rows:[],hasMore:false};}
  }), 'session/changed');
  assert.equal(v2Calls,0);
});

test('relogin with the same UID but different Firebase user object also fails', async () => {
  const captured = {uid:'parent'};
  let current = captured;
  await errorCode(() => load({
    sessionIsCurrent: () => current === captured,
    fetchLegacyPage: async () => {current={uid:'parent'};return {rows:[],hasMore:false};}
  }), 'session/changed');
});

test('switch while v2 is pending rejects the entire snapshot', async () => {
  let active = true;
  await errorCode(() => load({
    sessionIsCurrent: () => active,
    fetchLegacyPage: async () => ({rows:[{id:'private'}],hasMore:false}),
    fetchVersionedPage: async () => {await Promise.resolve();active=false;return {rows:[],hasMore:false};}
  }), 'session/changed');
});

test('missing cursor, repeated cursor and empty nonfinal page fail closed', async () => {
  for (const page of [
    {rows:[1],hasMore:true},
    {rows:[],hasMore:true,cursor:'n'},
    {rows:[1],hasMore:true,cursor:null}
  ]) await errorCode(() => load({fetchLegacyPage:async()=>page}));
  let calls=0;
  await errorCode(() => load({fetchLegacyPage:async()=>{
    calls++;
    return {rows:[calls],hasMore:true,cursor:'same'};
  }}));
  assert.equal(calls,2);
});

test('invalid envelopes, oversized pages and nonboolean completion are refused', async () => {
  for (const page of [null, [], {}, {rows:[],hasMore:0}, {rows:Array(501).fill(0),hasMore:false},
    Object.defineProperty({},'rows',{get(){throw Error('private token');}}),
    {rows:[],hasMore:false,cursor:'irrelevant',get extra(){throw Error('should not read');}}]) {
    if (page?.hasMore === false && Array.isArray(page.rows) && page.rows.length === 0) {
      assert.deepEqual((await load({fetchLegacyPage:async()=>page})).legacyDocuments,[]);
    } else await errorCode(() => load({fetchLegacyPage:async()=>page}));
  }
});

test('page cap never returns truncated snapshots', async () => {
  let calls = 0;
  await errorCode(() => load({fetchLegacyPage:async()=>({rows:[++calls],hasMore:true,cursor:String(calls)})}));
  assert.equal(calls,100);
});


test('reviewed page budget can complete 101 pages while generic callers retain the 100-page default', async () => {
  let calls = 0;
  const result = await load({
    maxPagesPerSource: 102,
    fetchLegacyPage: async () => {
      calls++;
      return {rows: [{id: 'item-' + calls}], hasMore: calls < 101,
        ...(calls < 101 ? {cursor: 'page-' + calls} : {})};
    }
  });
  assert.equal(result.legacyDocuments.length, 101);
  assert.equal(calls, 101);
});

test('invalid or unbounded custom page budgets fail before invoking callbacks', async () => {
  let calls = 0;
  for (const maxPagesPerSource of [null, 0, -1, 1.5, NaN, Infinity, 10202]) {
    await errorCode(() => load({
      maxPagesPerSource,
      fetchLegacyPage: async () => {calls++; return {rows: [], hasMore: false};}
    }));
  }
  assert.equal(calls, 0);
  await errorCode(() => load({
    maxPagesPerSource: 3,
    fetchLegacyPage: async () => ({
      rows: [++calls], hasMore: true, cursor: 'cursor-' + calls
    })
  }));
  assert.equal(calls, 3); // Rejected instead of returning an incomplete history.
});

test('SDK errors including hostile code accessors do not leak private paths or tokens', async () => {
  await errorCode(() => load({fetchLegacyPage:async()=>{throw Error('private token /Sources/pupil.pdf');}}));
  await errorCode(() => load({fetchVersionedPage:async()=>{throw Error('private token');}}));
  await errorCode(() => load({fetchLegacyPage:async()=>{
    const error = Error('private token');
    Object.defineProperty(error, 'code', {get(){throw Error('secret getter');}});
    throw error;
  }}));
});

test('document count above hard cap is never presented as a complete snapshot', async () => {
  let calls=0;
  await errorCode(() => load({fetchLegacyPage:async()=>({rows:Array(500).fill({id:++calls}),hasMore:true,cursor:String(calls)})}));
  assert.equal(calls,21);
});

test('invalid owner or missing dependencies perform no reads', async () => {
  let called = false;
  await errorCode(() => load({ownerUid:'',fetchLegacyPage:async()=>{called=true;}}));
  await errorCode(() => load({sessionIsCurrent:null,fetchLegacyPage:async()=>{called=true;}}));
  assert.equal(called,false);
});


test('an SDK callback cannot rewrite the first source while a second source loads', async () => {
  const legacy = {id:'legacy', data:{ownerUserId:'parent',payload:{
    studentId:'pupil-1',attemptId:'legacy',rankingKey:{contestId:'alfik'},totalPoints:7
  }}};
  const rows = [legacy];
  const result = await load({
    fetchLegacyPage: async () => ({rows,hasMore:false}),
    fetchVersionedPage: async () => {
      legacy.id = 'replaced';
      legacy.data.payload.studentId = 'former-pupil';
      legacy.data.payload.rankingKey.contestId = 'other';
      legacy.data.payload.totalPoints = 999;
      rows[0] = {id:'injected'};
      return {rows:[],hasMore:false};
    }
  });
  assert.deepEqual(result.legacyDocuments,[{id:'legacy',data:{
    ownerUserId:'parent',payload:{studentId:'pupil-1',attemptId:'legacy',
      rankingKey:{contestId:'alfik'},totalPoints:7}
  }}]);
  assert.notStrictEqual(result.legacyDocuments[0], legacy);
  assert.notStrictEqual(result.legacyDocuments[0].data, legacy.data);
});

test('nested getters and sparse/accessor page arrays fail without executing their getters', async () => {
  let executed = 0;
  const nested = {id:'row',data:{payload:{studentId:'pupil'}}};
  Object.defineProperty(nested.data.payload,'private',{enumerable:true,get(){
    executed++;throw Error('secret from getter');
  }});
  const indexed = [1];
  Object.defineProperty(indexed,'0',{enumerable:true,configurable:true,get(){
    executed++;throw Error('private array getter');
  }});
  for(const rows of [[nested], indexed, Array(1)]) {
    await errorCode(()=>load({fetchLegacyPage:async()=>({rows,hasMore:false})}));
  }
  assert.equal(executed,0);
});

test('unsupported cyclic and custom-prototype rows fail before returning partial history', async () => {
  const cyclic = {id:'a'};cyclic.self = cyclic;
  const exotic = Object.assign(Object.create({inherited:'private'}),{id:'b'});
  for(const row of [cyclic, exotic]) {
    await errorCode(()=>load({fetchLegacyPage:async()=>({rows:[row],hasMore:false})}));
  }
});

test('versioned source is also detached from its mutable adapter data', async () => {
  const v2={path:'students/p/attemptsV2/id',data:{ownerUserId:'parent',
    payload:{studentId:'p',attemptId:'id'}}};
  const result=await load({
    fetchVersionedPage:async()=>({rows:[v2],hasMore:false})
  });
  v2.data.payload.studentId='former';
  assert.equal(result.versionedDocuments[0].data.payload.studentId,'p');
  assert.notStrictEqual(result.versionedDocuments[0],v2);
});
