import test from 'node:test';
import assert from 'node:assert/strict';
import { isIndexError, readHistoryWithFallback, assertHistorySnapshotSize, HISTORY_SYNC_MAX_ROWS, errorMessage, synchronizeAccount } from './cloud-utils.js';
const indexError = Object.assign(new Error('The query requires an index. create_composite=...'), { code: 'failed-precondition' });
test('generic failed-precondition is not diagnosed as a missing index', () => {
 assert.equal(isIndexError({code:'failed-precondition',message:'The database does not exist'}),false);
 assert.equal(isIndexError(indexError),true);
 assert.equal(isIndexError({code:'permission-denied',message:'index missing'}),false);
 assert.match(errorMessage({code:'failed-precondition'}), /Sam kod/);
});
test('indexed history does not trigger extra reads', async () => {
 let pages=0; const expected=[{id:1}];
 assert.equal(await readHistoryWithFallback({indexed:async()=>expected,page:()=>{pages++;}}),expected);
 assert.equal(pages,0);
});
test('index fallback paginates owner-scoped results and sorts by completion time', async () => {
 const cursors=[]; let notices=0;
 const rows=await readHistoryWithFallback({indexed:async()=>{throw indexError;},onFallback:()=>notices++,page:async cursor=>{
  cursors.push(cursor);
  return cursor===undefined?{rows:[{completedAt:'2026-01-01T00:00:00Z'}],cursor:'A',hasMore:true}:{rows:[{completedAt:'2026-10-09T00:00:00Z'}],cursor:'B',hasMore:false};
 }});
 assert.deepEqual(cursors,[undefined,'A']); assert.equal(rows[0].completedAt,'2026-10-09T00:00:00Z'); assert.equal(notices,1);
});
test('permission and general precondition errors never broaden the query', async () => {
 for(const code of ['permission-denied','failed-precondition','unavailable']) {
  let called=false;const error={code,message:'not an index error'};
  await assert.rejects(()=>readHistoryWithFallback({indexed:async()=>{throw error;},page:async()=>{called=true;}}), e=>e===error);
  assert.equal(called,false);
 }
});
test('fallback aborts when account changes', async () => {
 let current=true;
 await assert.rejects(()=>readHistoryWithFallback({indexed:async()=>{throw indexError;},stillCurrent:()=>current,page:async()=>{current=false;return {rows:[],hasMore:false};}}),{code:'session/changed'});
});
test('large or invalid pagination is explicit, never a silently incomplete result', async () => {
 await assert.rejects(()=>readHistoryWithFallback({indexed:async()=>{throw indexError;},maxPages:2,page:async cursor=>({rows:[],cursor:(cursor||0)+1,hasMore:true})}),{code:'history/index-required'});
 await assert.rejects(()=>readHistoryWithFallback({indexed:async()=>{throw indexError;},page:async()=>({rows:[],hasMore:true})}));
});
function harness(overrides={}) {
 const out={statuses:[],acked:[],merged:[],saved:[]};
 const args={isCurrent:()=>true,pending:()=>[{attemptId:'1'},{attemptId:'2'}],save:async row=>out.saved.push(row),acknowledge:row=>out.acked.push(row.attemptId),load:async()=>[{attemptId:'remote'}],merge:rows=>out.merged.push(...rows),status:s=>out.statuses.push(s),...overrides};
 return {out,args};
}
test('sync finishes its busy state and acknowledges saved attempts',async()=>{
 const {out,args}=harness();await synchronizeAccount(args);assert.deepEqual(out.acked,['1','2']);assert.equal(out.statuses.at(-1),'zsynchronizowano');
});
test('sync acknowledgment receives complete student identity for colliding attempt IDs', async () => {
 const recorded=[];
 await synchronizeAccount({isCurrent:()=>true,pending:()=>[{attemptId:'a',studentId:'s1'},{attemptId:'a',studentId:'s2'}],save:async()=>{},acknowledge:row=>recorded.push([row.studentId,row.attemptId]),load:async()=>[],merge:()=>{},status:()=>{}});
 assert.deepEqual(recorded,[['s1','a'],['s2','a']]);
});
test('failed upload retains pending item but still loads remote history',async()=>{
 const {out,args}=harness({save:async row=>{if(row.attemptId==='1')throw Error('offline');}});
 await assert.rejects(()=>synchronizeAccount(args));assert.deepEqual(out.acked,['2']);assert.equal(out.merged.length,1);assert.notEqual(out.statuses.at(-1),'synchronizowanie');
});
test('failed read does not overwrite local data and exits synchronizing',async()=>{
 const {out,args}=harness({load:async()=>{throw indexError;}});await assert.rejects(()=>synchronizeAccount(args));assert.deepEqual(out.merged,[]);assert.notEqual(out.statuses.at(-1),'synchronizowanie');
});
test('logout during a write cannot acknowledge or render data to the new account',async()=>{
 let active=true;const {out,args}=harness({isCurrent:()=>active,save:async()=>{active=false;}});await synchronizeAccount(args);assert.deepEqual(out.acked,[]);assert.deepEqual(out.merged,[]);
});
test('App Check failure is explicit and no debug token is printed',()=>{
 const s=errorMessage({code:'appCheck/fetch-status-error',message:'secret-token-123'});assert.match(s,/App Check/);assert.doesNotMatch(s,/secret-token/);
});

test('unrecognized errors and synthetic index failures never echo private error payloads', () => {
 const secret = '/private/Sources/child-988.pdf bearer-secret-example';
 for (const error of [
  new Error(secret),
  {message: secret},
  {code: 'unknown/' + secret, message: secret},
  {code: 'ai/' + secret, message: secret},
  {code: 'vertexAI/' + secret, message: secret},
  {code: '__proto__', message: secret},
  {code: 'constructor', message: secret},
  {code: 'toString', message: secret},
  {code: 'history/index-required', message: secret}
 ]) {
  const description = errorMessage(error);
  assert.doesNotMatch(description, /child-988|bearer-secret-example|\/private\/Sources/);
  assert.equal(typeof description, 'string');
  assert.ok(description.length > 20);
 }
 assert.match(errorMessage({code: 'history/index-required'}), /indeksu Firestore/);
 assert.match(errorMessage({code: 'permission-denied', message: secret}), /Firestore/);
 assert.match(errorMessage({code: 'auth/network-request-failed', message: secret}), /połączenia/);
});

test('indexed history refuses 501 records instead of returning a partial history', async () => {
 const indexed=async()=>Array.from({length:501},(_,id)=>({attemptId:String(id)}));
 await assert.rejects(()=>readHistoryWithFallback({indexed,page:async()=>{throw Error('must not page');}}),{code:'history/too-large'});
});
test('unfiltered indexed sentinel is checked even if one document would be filtered out', () => {
 assert.equal(HISTORY_SYNC_MAX_ROWS,500);
 assert.doesNotThrow(()=>assertHistorySnapshotSize(500));
 assert.throws(()=>assertHistorySnapshotSize(501),{code:'history/too-large'});
 assert.throws(()=>assertHistorySnapshotSize(NaN),{code:'history/too-large'});
 assert.match(errorMessage({code:'history/too-large'}),/limit/);
});
test('fallback preserves exactly 500 records without slicing and refuses the 501st', async () => {
 const indexed=async()=>{throw indexError;};
 let n=0;
 const page=async()=>{
   const index=n++;
   return {rows:Array.from({length:index<5?100:1},(_,i)=>({attemptId:String(index*100+i)})),
     cursor:String(index),hasMore:index<5};
 };
 await assert.rejects(()=>readHistoryWithFallback({indexed,page}),{code:'history/too-large'});
 let calls=0;
 const rows=await readHistoryWithFallback({indexed,page:async()=>{
   const i=calls++;return {rows:Array.from({length:100},(_,j)=>({attemptId:String(i*100+j)})),cursor:String(i),hasMore:i<4};
 }});
 assert.equal(rows.length,500);
 assert.equal(calls,5);
});
test('malformed fallback page cannot silently complete the history', async () => {
 await assert.rejects(()=>readHistoryWithFallback({indexed:async()=>{throw indexError;},page:async()=>({rows:[],hasMore:'false'})}),{code:'history/too-large'});
});

test('fallback orders RFC3339 instants, not timezone text, and preserves undated history', async () => {
 const attempts=[{attemptId:'earlier',completedAt:'2026-11-01T10:00:00+02:00'},
   {attemptId:'undated'},{attemptId:'later',completedAt:'2026-11-01T09:00:00Z'}];
 const result=await readHistoryWithFallback({indexed:async()=>{throw indexError;},
   page:async()=>({rows:attempts,hasMore:false})});
 assert.deepEqual(result.map(row=>row.attemptId),['later','earlier','undated']);
});
test('fallback compares fractional timestamps across pages', async () => {
 let reads=0;
 const pages=[
   {rows:[{attemptId:'earlier',completedAt:'2026-11-01T08:00:00.000000001Z'}],cursor:'A',hasMore:true},
   {rows:[{attemptId:'later',completedAt:'2026-11-01T09:00:00.000000002+01:00'}],hasMore:false}
 ];
 const result=await readHistoryWithFallback({indexed:async()=>{throw indexError;},page:async()=>pages[reads++]});
 assert.equal(reads,2);
 assert.deepEqual(result.map(row=>row.attemptId),['later','earlier']);
});
