import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,evaluateExam} from './questions.js';
import {newSession} from './session.js';
import {catalog,leonProfile} from './leon-core.js';

// Audit 2026-11-10 (task 7): LEON 2026/27 allows open tasks and 2-point tasks.
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
test('full LEON papers end with three open 2-point tasks scored automatically',()=>{
 for(let g=1;g<=8;g++)for(let seed=1;seed<=10;seed++){
  const e=newSession(createExam({contestId:'leon',grade:g,mode:'full',seed}),'leon-open',1_800_000_000_000,mem()).exam,n=leonProfile(g).count;
  const open=e.questions.slice(-3),closed=e.questions.slice(0,-3);
  assert(open.every(q=>q.type==='numeric'&&q.points===2&&q.options.length===0&&Number.isInteger(q.correct)));
  assert(closed.every(q=>q.type==='multi'&&q.points===1&&q.options.length===4));
  assert.equal(e.maxPoints,n+3);
  const diff=f=>catalog.bank.find(x=>'leon:'+x[0]===f.template)[1];
  assert(Math.min(...open.map(diff))>=Math.max(...closed.map(diff)),'hardest families are open');
  const all=Object.fromEntries(e.questions.map(q=>[q.id,q.type==='numeric'?String(q.correct):q.correct]));
  assert.equal(evaluateExam(e,all).totalPoints,n+3);
 }
 assert(createExam({contestId:'leon',grade:3,mode:'short',seed:1}).questions.every(q=>q.type==='multi'),'short training stays closed');
});
