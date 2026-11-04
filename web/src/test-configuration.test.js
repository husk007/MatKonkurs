import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveTestConfiguration, practiceConfigurationForRequest} from './test-configuration.js';

const contests = [{id:'kangur',grades:[2,3,4]}, {id:'puchacz',grades:[1,2,3]}, {id:'omj',grades:[6,7,8]}];
const profile = (id,grade,stage) => ({contestId:id,grade,stage:id==='omj'?'test':stage,
  profileVersion:id+'-v1',editionId:'2026',category:id==='kangur'?'Maluch':`Klasa ${grade}`,
  count:id==='puchacz'?8:24,scoring:'practice',sourceIds:['private-sha-not-for-request']});
const choose = (patch={}) => ({contestId:'kangur',grade:3,stage:'1',mode:'full',difficulty:'mixed',...patch});
const resolve = s => resolveTestConfiguration(s,profile,contests);

test('canonical versioned grade/category/stage and full count',()=>{
  const cfg=resolve(choose());
  assert.equal(cfg.count,24); assert.equal(cfg.localLevel,0);
  assert.equal(cfg.fullCount,24); assert.equal(cfg.scoringModel,'practice');
  assert.deepEqual(practiceConfigurationForRequest(cfg),{mode:'full',difficulty:'mixed',profile:{
    contestId:'kangur',grade:3,stage:'1',editionId:'2026',category:'Maluch',profileVersion:'kangur-v1'}});
  assert.doesNotMatch(JSON.stringify(practiceConfigurationForRequest(cfg)),/sourceIds|private-sha|studentId|correctAnswer/);
});
test('short and ten use the versioned profile count; difficulty has one meaning',()=>{
  assert.equal(resolve(choose({mode:'short',difficulty:1})).count,5);
  assert.equal(resolve(choose({mode:'ten',difficulty:5})).count,10);
  assert.equal(resolve(choose({mode:'short',difficulty:3})).localLevel,3);
  assert.equal(resolve(choose({contestId:'puchacz',grade:2,stage:'3',mode:'ten'})).count,8);
});
test('OMJ metadata uses canonical test stage, never a forged UI stage',()=>{
  assert.equal(resolve(choose({contestId:'omj',grade:7})).publicProfile.stage,'test');
  assert.throws(()=>resolve(choose({contestId:'omj',grade:7,stage:'open'})),TypeError);
});
test('rejects unsupported or contradictory selections before generator call',()=>{
  for (const changed of [
    {grade:'3'}, {grade:4.1}, {grade:9}, {contestId:'unknown'},
    {stage:'3'}, {mode:'another'}, {difficulty:0}, {difficulty:6},
    {difficulty:'3'}, {difficulty:null}, {contestId:'puchacz',grade:2,difficulty:5}, {editionId:'forged'},
    {category:'forged'}, {studentId:'child'}, {profileVersion:'forged'}
  ]) assert.throws(()=>resolve(choose(changed)),TypeError);
});
test('rejects inconsistent resolver output and raw caller configuration',()=>{
  assert.throws(()=>resolveTestConfiguration(choose(),()=>({...profile('kangur',3,'1'),grade:4}),contests),TypeError);
  assert.throws(()=>resolveTestConfiguration(choose(),()=>({...profile('kangur',3,'1'),profileVersion:''}),contests),TypeError);
  assert.throws(()=>practiceConfigurationForRequest(choose()),TypeError);
});
