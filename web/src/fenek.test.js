import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,evaluateExam,profileFor,contests} from './questions.js';
import {newSession} from './session.js';
import {catalog,render} from './fenek-core.js';

// Audit 2026-12-04 (task 10): Fenek per the publicly described 2026/27 regulamin and format.
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};

test('Fenek is a selectable contest for grades 1-4',()=>{
 assert.deepEqual(contests.find(c=>c.id==='fenek').grades,[1,2,3,4]);
 for(let g=1;g<=4;g++){const p=profileFor('fenek',g);assert.equal(p.count,24);assert.equal(p.minutes,45);assert.equal(p.options,4);assert.equal(p.type,'multi');assert.equal(p.scoring,'fenek')}
});

test('every paper has 24 closed A-D questions; subset-credit scoring, start 0, max 24',()=>{
 for(let g=1;g<=4;g++)for(let seed=1;seed<=10;seed++){
  const e=newSession(createExam({contestId:'fenek',grade:g,mode:'full',seed}),'fk',1_800_000_000_000,mem()).exam;
  assert.equal(e.startPoints,0);assert.equal(e.maxPoints,24);assert.equal(e.questions.length,24);
  for(const q of e.questions){
   assert.equal(q.options.length,4);
   assert(q.correct.length>=0&&q.correct.length<=4);
   assert(!q.prompt.includes('{')&&!q.explanation.includes('{'));
   const family=catalog.bank.find(f=>f[0]===q.template.replace('fenek:',''));
   assert(family,`unknown family for ${q.template}`);assert(family[1]<=g);
  }
  const right=Object.fromEntries(e.questions.map(q=>[q.id,q.correct.length===0?'NONE':q.correct]));
  const wrong=Object.fromEntries(e.questions.map(q=>[q.id,q.correct.length===0?[0]:'NONE']));
  assert.equal(evaluateExam(e,right).totalPoints,24);
  assert.equal(evaluateExam(e,wrong).totalPoints,0);
  assert.equal(evaluateExam(e,{}).totalPoints,0,'an empty answer is a skip');
 }
});

test('subset-credit scoring matches the regulamin',()=>{
 const exam={startPoints:0,maxPoints:1,profile:{scoring:'fenek'},questions:[{id:'x',points:1,correct:[1,3]}]};
 assert.equal(evaluateExam(exam,{x:[1]}).totalPoints,1);
 assert.equal(evaluateExam(exam,{x:[3]}).totalPoints,1);
 assert.equal(evaluateExam(exam,{x:[1,3]}).totalPoints,1);
 assert.equal(evaluateExam(exam,{x:[1,0]}).totalPoints,0,'any wrong option included loses the point');
 assert.equal(evaluateExam(exam,{x:[0]}).totalPoints,0);
 assert.equal(evaluateExam(exam,{x:'NONE'}).totalPoints,0);
 const examNone={startPoints:0,maxPoints:1,profile:{scoring:'fenek'},questions:[{id:'x',points:1,correct:[]}]};
 assert.equal(evaluateExam(examNone,{x:'NONE'}).totalPoints,1,'deliberately selecting nothing earns the point when nothing is correct');
 assert.equal(evaluateExam(examNone,{x:[0]}).totalPoints,0);
});

test('roman numerals render correctly',()=>{
 assert.equal(render('{R:a}',{a:14}),'XIV');
 assert.equal(render('{R:a}',{a:90}),'XC');
 assert.equal(render('{R:a}',{a:1}),'I');
 assert.equal(render('{R:a}',{a:150}),'CL');
});

test('eligible family pool grows with grade',()=>{
 assert.equal(catalog.bank.filter(f=>f[1]<=1).length,24);
 assert.equal(catalog.bank.filter(f=>f[1]<=2).length,32);
 assert.equal(catalog.bank.filter(f=>f[1]<=3).length,40);
 assert.equal(catalog.bank.filter(f=>f[1]<=4).length,48);
 assert.equal(new Set(catalog.bank.map(f=>f[0])).size,48);
});
