import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {approvedPracticeProfileId, projectApprovedPracticeCalibration, loadApprovedPracticeCalibration, approvedCalibrationNotice} from './approved-practice-profile.js';

const config = Object.freeze({publicProfile: Object.freeze({contestId:'kangur',grade:3,stage:'1',editionId:'2026',category:'Maluch',profileVersion:'kangur-v1'}), fullCount:24, scoringModel:'kangur'});
const server = () => ({approved:true, profileVersion:'kangur-v1', payload:{schemaVersion:'1.0',contestId:'kangur',profileVersion:'kangur-v1',editionId:'2026',category:'Maluch',stage:'1',grades:[2,3],scoringModel:'kangur',questionFormats:['single_choice'],sourceHashes:['deadbeef'],features:{difficultyDistribution:{easy:0.25,medium:0.5,hard:0.25}}},policy:{title:'Kangur',questionCount:24,points:Array(24).fill(1),startPoints:0,maxPoints:24,durationMinutes:75}});

test('profile document ID uses exactly backend SHA-256 identity',async()=>{
  const id=await approvedPracticeProfileId(config);
  assert.equal(id,createHash('sha256').update(JSON.stringify(['kangur','kangur-v1'])).digest('hex'));
});
test('approved, matching payload yields only bounded public calibration',()=>{
  const result=projectApprovedPracticeCalibration(config,server());
  assert.equal(result.status,'approved');assert.equal(result.questionCount,24);
  assert.equal(result.difficulty.medium,0.5);
  assert.doesNotMatch(JSON.stringify(result),/sourceHashes|deadbeef|policy|rubric|answer|student|correct/);
  assert.match(approvedCalibrationNotice(result),/pozostają lokalne/);
});
test('unapproved, missing and mismatched versions fail closed',()=>{
  for(const bad of [null,{...server(),approved:false},{...server(),profileVersion:'another'},
    {...server(),payload:{...server().payload,grades:[4]}},
    {...server(),payload:{...server().payload,scoringModel:'other'}},
    {...server(),policy:{...server().policy,maxPoints:99}}]){
    assert.equal(projectApprovedPracticeCalibration(config,bad).status,'fallback');
  }
});
test('server cannot inject answer keys via policy and cannot claim incompatible question count',()=>{
  assert.equal(projectApprovedPracticeCalibration(config,{...server(),policy:{...server().policy,correctAnswer:3}}).status,'fallback');
  assert.equal(projectApprovedPracticeCalibration(config,{...server(),policy:{...server().policy,questionCount:20}}).status,'fallback');
  assert.equal(projectApprovedPracticeCalibration(config,{...server(),payload:{...server().payload,features:{difficultyDistribution:{easy:1,medium:1,hard:1}}}}).status,'fallback');
});
test('server-only read never accepts stale cache; denied/missing/offline all share fallback',async()=>{
  let called='';const approved=await loadApprovedPracticeCalibration(config,async id=>{called=id;return server()});
  assert.equal(called,await approvedPracticeProfileId(config));assert.equal(approved.status,'approved');
  for(const read of [async()=>null,async()=>{throw Error('permission denied')}, async()=>{throw Error('offline')} ]){
    const result=await loadApprovedPracticeCalibration(config,read);
    assert.equal(result.status,'fallback');assert.match(approvedCalibrationNotice(result),/lokalny profil/);
  }
});
