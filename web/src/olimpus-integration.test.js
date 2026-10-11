import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,profileFor,evaluateExam} from './questions.js';
import {newSession,selectAnswer} from './session.js';
import {sourceContext,observation,generateSourced} from './source-profile.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m}};
const exam=(g=4,seed=1)=>createExam({contestId:'olimpus',grade:g,mode:'full',seed});

test('public Olimpus profile uses current autumn mathematics format',()=>{
  for(let g=4;g<=8;g++){const p=profileFor('olimpus',g);assert.equal(p.count,30);assert.equal(p.options,4);assert.equal(p.minutes,80);assert.equal(p.type,'multi');assert.equal(p.scoring,'decisions');assert.equal(p.sourceIds.length,2);const e=exam(g,g);assert.equal(e.startPoints,120);assert.equal(e.maxPoints,240);assert(e.questions.every(q=>q.type==='multi'&&q.options.length===4&&q.points===4&&q.template.startsWith('olimpus:')));}
  assert.throws(()=>profileFor('olimpus',3));
});

test('none correct is an explicit answer and differs from whole-question abstention',()=>{
  const e=exam(4,44);const q=e.questions[0];q.correct=[];
  const answered={...e,questions:[q] ,startPoints:4,maxPoints:8};
  const a=evaluateExam(answered,{[q.id]:'NONE'});assert.equal(a.details[0].skipped,false);assert.equal(a.details[0].points,4);assert.equal(a.details[0].correct,true);assert.equal(a.totalPoints,8);
  const b=evaluateExam(answered,{});assert.equal(b.details[0].skipped,true);assert.equal(b.details[0].points,0);assert.equal(b.totalPoints,4);
  const s={version:e.version,scope:'x',exam:answered,answers:{},index:0,startedAt:1,finishedAt:null,result:null};assert.equal(selectAnswer(s,q.id,'NONE'),true);assert.equal(s.answers[q.id],'NONE');
});

test('two accepted full sessions are disjoint and third fails closed per pupil and grade',()=>{
  const s=store();for(let g=4;g<=8;g++){const a=newSession(exam(g,10+g),'pupil',1,s),b=newSession(exam(g,20+g),'pupil',2,s);assert(!a.exam.questions.some(x=>b.exam.questions.some(y=>x.template===y.template)));const before=[...s.m];assert.throws(()=>newSession(exam(g,30+g),'pupil',3,s),/Brak nowych/);assert.deepEqual([...s.m],before);}
});

test('different pupils and grades have isolated local history',()=>{const s=store();assert.doesNotThrow(()=>newSession(exam(4,1),'a',1,s));assert.doesNotThrow(()=>newSession(exam(4,1),'b',1,s));assert.doesNotThrow(()=>newSession(exam(5,1),'a',1,s));assert.equal(s.m.size,3)});

test('source observation is grade scoped and AI wrapper rejects unsupported skills',async()=>{
  for(let g=4;g<=8;g++){const d=JSON.parse(sourceContext(profileFor('olimpus',g)));assert.equal(d.sources.length,2);assert(d.sources.every(s=>s.grade===g));assert.equal(d.officialCurrent.questionCount,30);assert(observation(profileFor('olimpus',g)));}
  assert.equal(observation({contestId:'olimpus',grade:3,stage:'1'}),null);
  const e=createExam({contestId:'olimpus',grade:4,mode:'short',seed:1});const bad=async x=>({...x,questions:x.questions.map(q=>({...q,skill:'poza-matryca'}))});await assert.rejects(()=>generateSourced(e,bad,async()=>'',store(),'bad'),/Olimpus/);
});
