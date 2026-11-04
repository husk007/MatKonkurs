import test from 'node:test';
import assert from 'node:assert/strict';
import {createPublicTestRecoveryPort, createPublicTestRecoveryCallable,
  PUBLIC_TEST_RECOVERY_CALLABLE_OPTIONS} from '../src/public-test-recovery.mjs';

const paper = () => ({schemaVersion:'1.0',testId:'test-1',contestId:'kangur',editionId:'2026',
  grade:3,category:'Maluch',stage:null,mode:'practice',title:'Trening',durationMinutes:20,
  scoringModel:'kangur',profileVersion:'kangur-2026-v1',generatorVersion:'backend-core-v1',
  startPoints:0,maxPoints:3,generatedAt:'2026-11-04T06:00:00Z',instructions:[],isDemoOffline:false,
  questions:[{id:'q1',number:1,formatId:'numeric',prompt:'Oblicz 2 + 3.',options:[],
    statements:[],points:3,difficulty:1,skill:'dodawanie',subskills:[],visual:null}]});
function memory() {
  const docs=new Map(),reads=[];
  const doc=path=>({path,collection:name=>({doc:id=>doc(path+'/'+name+'/'+id)})});
  const db={collection:name=>({doc:id=>doc(name+'/'+id)}),
    async runTransaction(fn, opts) {
      assert.equal(opts.readOnly,true);
      return fn({get:async ref=>{reads.push(ref.path);return {
        exists:docs.has(ref.path),data:()=>structuredClone(docs.get(ref.path))
      };}});
    }};
  docs.set('students/pupil-1',{schemaVersion:'1.0',ownerUserId:'parent-A',studentId:'pupil-1'});
  docs.set('students/pupil-1/attemptsV2/attempt-1',{
    ownerUserId:'parent-A',payload:{schemaVersion:'1.0',studentId:'pupil-1',attemptId:'attempt-1',
      testId:'test-1',rankingKey:{schemaVersion:'1.0',contestId:'kangur',editionId:'2026',grade:3,
        category:'Maluch',stage:null,mode:'practice',scoringModel:'kangur',profileVersion:'kangur-2026-v1'},
      totalQuestions:1,startPoints:0,maxPoints:3}});
  docs.set('tests/test-1',{ownerUserId:'parent-A',schemaVersion:'1.0',payload:paper()});
  docs.set('privateAnswerKeys/test-1',{ownerUserId:'parent-A',payload:{correctAnswer:'SECRET'}});
  return {db,docs,reads};
}
class TestHttpsError extends Error {constructor(code,message){super(message);this.code=code;}}
function callable(db){let options;const handler=createPublicTestRecoveryCallable({db,
  HttpsError:TestHttpsError,onCall:(o,h)=>{options=o;return h;}});return {handler,options};}
const event=(data={schemaVersion:'1.0',studentId:'pupil-1',attemptId:'attempt-1'})=>({data,
  auth:{uid:'parent-A'},app:{appId:'a:1:test'}});

test('completed public test is recovered without reading private keys',async()=>{
 const m=memory(),{handler,options}=callable(m.db),result=await handler(event());
 assert.deepEqual(options,PUBLIC_TEST_RECOVERY_CALLABLE_OPTIONS);
 assert.equal(result.status,'ok');assert.equal(result.attemptId,'attempt-1');
 assert.deepEqual(result.publicTest,paper());
 assert.ok(!m.reads.some(x=>x.includes('privateAnswerKeys')));
 assert.ok(!JSON.stringify(result).includes('SECRET'));
});
test('current owner is required for student, attempt and test independently',async()=>{
 for(const path of ['students/pupil-1','students/pupil-1/attemptsV2/attempt-1','tests/test-1']) {
   const m=memory();m.docs.get(path).ownerUserId='former-owner';
   const result=await callable(m.db).handler(event());
   assert.equal(result.status,'not_found');assert.equal(Object.hasOwn(result,'publicTest'),false);
 }
});
test('missing records and mismatched ranking cannot disclose a paper',async()=>{
 for(const path of ['students/pupil-1','students/pupil-1/attemptsV2/attempt-1','tests/test-1']) {
   const m=memory();m.docs.delete(path);
   assert.deepEqual(await callable(m.db).handler(event()),{schemaVersion:'1.0',status:'not_found'});
 }
 const m=memory();m.docs.get('students/pupil-1/attemptsV2/attempt-1').payload.rankingKey.grade=4;
 assert.equal((await callable(m.db).handler(event())).status,'not_found');
});
test('account deletion fence disables recovery before any student reads',async()=>{
 const m=memory();m.docs.set('accountDeletionJobs/parent-A',{state:'fenced'});
 assert.equal((await callable(m.db).handler(event())).status,'not_found');
 assert.equal(m.reads.includes('students/pupil-1'),false);
});
test('private fields in public payload fail closed, including nested visual aliases',async()=>{
 for(const mutate of [p=>p.questions[0].correctAnswer='SECRET',
   p=>p.questions[0].visual={nested:{full_solution:'SECRET'}}]){
   const m=memory();mutate(m.docs.get('tests/test-1').payload);
   await assert.rejects(callable(m.db).handler(event()),e=>e.code==='internal' && !e.message.includes('SECRET'));
 }
});
test('client-provided auth or missing verified context fails before Firestore',async()=>{
 for(const bad of [{...event(),data:{...event().data,ownerUid:'parent-A'}},
   {...event(),data:{...event().data,studentId:'../other'}},
   {...event(),auth:null},{...event(),app:null},
   {...event(),app:{appId:'a',alreadyConsumed:true}}]){
   const m=memory();await assert.rejects(callable(m.db).handler(bad),e=>
     ['invalid-argument','unauthenticated','permission-denied'].includes(e.code));
   assert.equal(m.reads.length,0);
 }
});
test('Admin failures return a generic error message',async()=>{
 const m=memory();m.db.runTransaction=async()=>{throw Error('SECRET_DATABASE_PATH');};
 await assert.rejects(callable(m.db).handler(event()),e=>
   e.code==='internal'&&!e.message.includes('SECRET_DATABASE_PATH'));
});
test('factory requires trusted v2 Callable and Admin SDK dependencies',()=>{
 assert.throws(()=>createPublicTestRecoveryPort(),/Firestore Admin/);
 assert.throws(()=>createPublicTestRecoveryCallable(),/Firebase v2/);
});
