import test from 'node:test';
import assert from 'node:assert/strict';
import {createAtomicOwnerFencedV2Writer} from './atomic-owner-fenced-create.mjs';

const path='students/pupil-1/attemptsV2/attempt-1';
const record=()=>({ownerUserId:'parent-1',payload:{
  schemaVersion:'1.0',studentId:'pupil-1',attemptId:'attempt-1',testId:'test-1',
  rankingKey:{schemaVersion:'1.0',contestId:'kangur',editionId:null,grade:3,
    category:null,stage:null,mode:'training',scoringModel:'kangur-v1',profileVersion:'1.0'},
  startPoints:0,earnedPoints:2,totalPoints:2,maxPoints:10,percentage:20,
  correctCount:1,wrongCount:0,skippedCount:1,totalQuestions:2,
  durationSeconds:90,completedAt:'2026-10-29T18:00:00Z',
  isDemoOffline:true,rankingEligible:false,source:'web-history-v0'
}});
function dbFor(currentStudent){
  const writes=[];
  const db={doc:p=>({path:p}),async runTransaction(fn){await fn({
    get:async ref=>({exists:ref.path!==path,data:()=>ref.path==='students/pupil-1'?currentStudent:
      ref.path==='attempts/attempt-1'?record():undefined}),
    create:(ref,doc)=>writes.push([ref.path,doc])
  });}};
  return {db,writes};
}
const refuse=promise=>assert.rejects(promise,e=>e.code==='attempt/backfill-review-required');
test('matching own studentId and current owner permits a create',async()=>{
  const {db,writes}=dbFor({studentId:'pupil-1',ownerUserId:'parent-1'});
  assert.equal(await createAtomicOwnerFencedV2Writer(db)(path,record()),true);
  assert.equal(writes.length,1);
});
test('same owner but wrong studentId refuses',async()=>{
  const {db,writes}=dbFor({studentId:'pupil-OTHER',ownerUserId:'parent-1'});
  await refuse(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(writes.length,0);
});
test('missing studentId refuses',async()=>{
  const {db,writes}=dbFor({ownerUserId:'parent-1'});
  await refuse(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(writes.length,0);
});
test('owner getter cannot run in Firestore parent snapshot',async()=>{
  let triggered=0;
  const parent={studentId:'pupil-1'};
  Object.defineProperty(parent,'ownerUserId',{get(){triggered++;return 'parent-1';}});
  const {db,writes}=dbFor(parent);
  await refuse(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(triggered,0);
  assert.equal(writes.length,0);
});
test('parent Proxy traps are not executed',async()=>{
  let triggered=0;
  const parent=new Proxy({studentId:'pupil-1',ownerUserId:'parent-1'},
    {get(){triggered++;throw Error('private');},getOwnPropertyDescriptor(){triggered++;throw Error('private');}});
  const {db,writes}=dbFor(parent);
  await refuse(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(triggered,0);
  assert.equal(writes.length,0);
});
test('plain null-prototype parent is supported',async()=>{
  const parent=Object.assign(Object.create(null),{studentId:'pupil-1',ownerUserId:'parent-1'});
  const {db,writes}=dbFor(parent);
  assert.equal(await createAtomicOwnerFencedV2Writer(db)(path,record()),true);
  assert.equal(writes.length,1);
});
