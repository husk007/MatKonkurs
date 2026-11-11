import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,evaluateExam,profileFor} from './questions.js';
import {newSession} from './session.js';

// Audit 2026-11-10 (task 5): Olimpus winter session = 30 single-choice questions A-D, 80 min, start 30, +1/-1/0.
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
test('winter profile follows the 2026/27 regulations',()=>{
 for(let g=4;g<=8;g++){const p=profileFor('olimpus',g,'zima');assert.equal(p.count,30);assert.equal(p.minutes,80);assert.equal(p.type,'single');assert.equal(p.options,4);assert.equal(p.stage,'zima')}
 assert.equal(profileFor('olimpus',5,'1').type,'multi','autumn stays multiple choice');
});
test('winter papers have exactly one correct option and +1/-1/0 scoring from 30 points',()=>{
 for(let g=4;g<=8;g++)for(let seed=1;seed<=15;seed++){const st=mem();
  const s=newSession(createExam({contestId:'olimpus',grade:g,stage:'zima',mode:'full',seed}),'winter',1_800_000_000_000,st),e=s.exam;
  assert.equal(e.startPoints,30);assert.equal(e.maxPoints,60);
  for(const q of e.questions){assert.equal(q.type,'single');assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
   assert.equal(q.options.filter(o=>o===q.correct).length,1);assert.equal(q.correct,q.numericCorrect)}
  const right=Object.fromEntries(e.questions.map(q=>[q.id,q.correct])),wrong=Object.fromEntries(e.questions.map(q=>[q.id,q.options.find(o=>o!==q.correct)]));
  assert.equal(evaluateExam(e,right).totalPoints,60);assert.equal(evaluateExam(e,wrong).totalPoints,0);assert.equal(evaluateExam(e,{}).totalPoints,30);
  const positions=new Set(e.questions.map(q=>q.options.indexOf(q.correct)));assert(positions.size>=3,'key position varies')}
});

test('the web form configuration accepts the winter session (owner report 2026-11-11)',async()=>{
 const {resolveTestConfiguration,practiceConfigurationForRequest}=await import('./test-configuration.js');
 const {contests}=await import('./questions.js');
 const c=resolveTestConfiguration({contestId:'olimpus',grade:5,stage:'zima',mode:'full',difficulty:'mixed'},profileFor,contests);
 assert.equal(c.publicProfile.stage,'zima');assert.equal(practiceConfigurationForRequest(c).profile.stage,'zima');
 assert.throws(()=>resolveTestConfiguration({contestId:'kangur',grade:5,stage:'zima',mode:'full',difficulty:'mixed'},profileFor,contests));
});
