import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,evaluateExam,profileFor,contests} from './questions.js';
import {newSession} from './session.js';
import {catalog,logikaLevel} from './logika-core.js';

// Audit 2026-11-10 (task 6): Olimpus Logika per the 2026/27 rules.
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
test('Logika is a selectable contest for grades 1-8 in three levels',()=>{
 assert.deepEqual(contests.find(c=>c.id==='logika').grades,[1,2,3,4,5,6,7,8]);
 assert.deepEqual([1,2,3,4,5,6,7,8].map(logikaLevel),[1,1,1,2,2,2,3,3]);
 for(let g=1;g<=8;g++){const p=profileFor('logika',g);assert.equal(p.count,26);assert.equal(p.minutes,45);assert.equal(p.options,4);assert.equal(p.type,'multi')}
});
test('every question has 1-4 true statements; scoring 104 + decisions, max 208',()=>{
 for(let g=1;g<=8;g++)for(let seed=1;seed<=10;seed++){
  const e=newSession(createExam({contestId:'logika',grade:g,mode:'full',seed}),'lg',1_800_000_000_000,mem()).exam;
  assert.equal(e.startPoints,104);assert.equal(e.maxPoints,208);
  for(const q of e.questions){assert.equal(q.options.length,4);assert(q.correct.length>=1&&q.correct.length<=4);
   const level=catalog.bank.find(f=>'logika:'+f[0]===q.template)[1];assert(level<=logikaLevel(g))}
  const right=Object.fromEntries(e.questions.map(q=>[q.id,q.correct])),wrong=Object.fromEntries(e.questions.map(q=>[q.id,[0,1,2,3].filter(i=>!q.correct.includes(i))]));
  assert.equal(evaluateExam(e,right).totalPoints,208);assert.equal(evaluateExam(e,wrong).totalPoints,104-4*e.questions.filter(q=>q.correct.length<4).length,'an empty answer is a skip');assert.equal(evaluateExam(e,{}).totalPoints,104);
 }
});
test('older pupils get their own level first',()=>{
 for(const g of [7,8])for(let seed=1;seed<=10;seed++){const e=createExam({contestId:'logika',grade:g,mode:'full',seed});
  const levels=e.questions.map(q=>catalog.bank.find(f=>'logika:'+f[0]===q.template)[1]);assert.equal(levels.filter(l=>l===3).length,10)}
});
