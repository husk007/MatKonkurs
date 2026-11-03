import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAccountDeletionPreflight, createAccountDeletionPreviewCallable,
  ACCOUNT_DELETION_PREVIEW_OPTIONS
} from '../src/account-deletion-preflight.mjs';

const NOW = 1_793_714_400_000;
const UID = 'parent-a';
const student = (id, ownerUserId = UID) => ({id, ownerUserId});
const record = (id, studentId, ownerUserId = UID) =>
  ({id, ownerUserId, payload:{studentId, correctAnswer:'PRIVATE_ANSWER'}});
function fakeDb(records = {}) {
  let writes = 0;
  const reads = [];
  const db = {
    collection(path) {
      return {
        where(field, operator, uid) {
          assert.equal(operator, '==');
          let cap = null;
          let after = null;
          const query = {
            orderBy(key) {assert.equal(key, '__name__');return query;},
            limit(value) {assert.equal(value, 100);cap=value;return query;},
            startAfter(lastDocument) {
              assert.equal(typeof lastDocument?.id, 'string');
              after=lastDocument.id;return query;
            },
            async get() {
              reads.push({path, field, uid, after});
              const rows = (records[path] || []).filter(r => r[field] === uid)
                .sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
                .filter(r => after === null || r.id > after);
              return {docs:rows.slice(0,cap).map(row => ({id:row.id,data:()=>row}))};
            }
          };
          return query;
        },
        doc(id) {
          assert.equal(path, 'users');
          return {async get() {reads.push({path, id}); return {
            exists: !!records.users?.some(row => row.id === id)
          };}};
        },
        add() {writes++; throw Error('unexpected write');},
        delete() {writes++; throw Error('unexpected delete');}
      };
    }
  };
  return {db, reads, get writes() {return writes;}};
}
const event = (uid = UID) => ({
  auth: {uid, token:{auth_time: Math.floor(NOW/1000)-30}},
  app: {appId:'1:demo:android:test'}, data:{action:'preview'}
});
function subject(records) {
  const fake = fakeDb(records);
  return {...fake, preview:createAccountDeletionPreflight({db:fake.db,clock:()=>NOW})};
}
test('never enables deletion, returns counts only and inventories nested attempts', async () => {
  const s = subject({
    students:[student('s1'),student('s2')],
    attempts:[record('a1','s1')],
    skillStats:[record('skill1','s2')],
    tests:[record('t1','s1')],
    privateAnswerKeys:[record('t1','s1')],
    generationJobs:[{id:'g1',ownerUid:UID, response:{solution:'SECRET'}}],
    generationQuotaHours:[{id:'q1',ownerUid:UID}],
    'students/s1/attemptsV2':[record('new1','s1')],
    users:[{id:UID}]
  });
  const actual=await s.preview(event());
  assert.deepEqual(actual, {
    schemaVersion:'1.0', status:'manual-review-required', deletionEnabled:false,
    inventoryComplete:false, retentionApproved:false,
    counts:{students:2, attempts:1, skillStats:1, tests:1,
      privateAnswerKeys:1, generationJobs:1, generationQuotaHours:1,
      attemptsV2:1, users:1},
    disconnectedStudentLinks:0
  });
  assert.equal(s.writes,0);
  assert.ok(!JSON.stringify(actual).includes('PRIVATE_ANSWER'));
  assert.ok(!JSON.stringify(actual).includes('SECRET'));
  assert.ok(!JSON.stringify(actual).includes(UID));
});
test('two owners with equal pseudonyms remain isolated', async () => {
  const s=subject({students:[{...student('s1'),displayName:'Ada'},
    {...student('s2','parent-b'),displayName:'Ada'}]});
  const result=await s.preview(event());
  assert.equal(result.counts.students,1);
  assert.equal(s.reads.find(x=>x.path==='students').uid,UID);
});
test('orphan or transferred student links are flagged, never silently erased', async () => {
  const s=subject({students:[student('s1')],attempts:[record('a1','other-student')],
    'students/s1/attemptsV2':[record('v1','other-student')]});
  assert.equal((await s.preview(event())).disconnectedStudentLinks,2);
});
test('requires verified onCall auth and non-consumed App Check', async () => {
  const s=subject();
  for(const mutation of [e=>{delete e.auth;},e=>{e.auth.uid='';},
    e=>{delete e.app;},e=>{e.app.alreadyConsumed=true;}]) {
    const e=event();mutation(e);
    await assert.rejects(s.preview(e));
  }
  assert.equal(s.reads.length,0);
});
test('recent reauthentication is compulsory and rejects future auth_time', async () => {
  const s=subject();
  for(const timestamp of [undefined,0,Math.floor(NOW/1000)-301,
    Math.floor(NOW/1000)+1]) {
    const e=event();e.auth.token.auth_time=timestamp;
    await assert.rejects(s.preview(e), err=>err.code==='failed-precondition');
  }
  assert.equal(s.reads.length,0);
});
test('client cannot request deletion or inject target owner', async () => {
  const s=subject();
  for (const data of [{action:'delete'}, {action:'preview',uid:'parent-b'},
    {}, {action:'preview',confirmDeletion:true}]) {
    const e=event();e.data=data;
    await assert.rejects(s.preview(e),err=>err.code==='invalid-argument');
  }
  assert.equal(s.reads.length,0);
});
test('pagination counts multiple pages without leaking IDs or keys', async () => {
  const s = subject({
    students:Array.from({length:205},(_,i)=>student('s'+String(i).padStart(4,'0'))),
    attempts:Array.from({length:231},(_,i)=>record('a'+String(i).padStart(4,'0'),'s0000')),
    generationJobs:Array.from({length:210},(_,i)=>({id:'j'+String(i).padStart(4,'0'),ownerUid:UID})),
    'students/s0000/attemptsV2':Array.from({length:205},(_,i)=>
      record('v'+String(i).padStart(4,'0'),'s0000'))
  });
  const result=await s.preview(event());
  assert.equal(result.counts.students,205);
  assert.equal(result.counts.attempts,231);
  assert.equal(result.counts.generationJobs,210);
  assert.equal(result.counts.attemptsV2,205);
  assert.equal(result.inventoryComplete,false);
  assert.equal(s.writes,0);
  assert.ok(s.reads.some(read=>read.path==='students' && read.after!==null));
  assert.ok(!JSON.stringify(result).includes(UID));
});
test('over 2000 owner-scoped documents fails closed instead of counting a truncated inventory', async () => {
  const s=subject({students:Array.from({length:2001},(_,i)=>student('s'+String(i).padStart(5,'0')))});
  await assert.rejects(s.preview(event()),err=>err.code==='resource-exhausted');
});
test('callable enforces App Check and sanitizes all internal errors', async () => {
  let options,handler;
  class HttpsError extends Error {
    constructor(code,message) {super(message);this.code=code;}
  }
  createAccountDeletionPreviewCallable({
    onCall:(o,h)=>{options=o;handler=h;return h;},
    HttpsError,db:{collection(){throw Error('PRIVATE_DATABASE_PATH');}},
    clock:()=>NOW
  });
  assert.deepEqual(options,ACCOUNT_DELETION_PREVIEW_OPTIONS);
  await assert.rejects(handler(event()),err=>
    err.code==='internal' && !err.message.includes('PRIVATE_DATABASE_PATH'));
});
test('invalid Admin SDK input is rejected before registering callable', () => {
  assert.throws(()=>createAccountDeletionPreflight(),/Admin Firestore/);
  assert.throws(()=>createAccountDeletionPreviewCallable(),/onCall/);
});
