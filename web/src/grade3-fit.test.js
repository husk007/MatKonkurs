import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam} from './questions.js';
import {newSession} from './session.js';
import {catalog as leon} from './leon-core.js';
import {catalog as kangur} from './kangur-core.js';
import {catalog as alfik} from './alfik-core.js';

// Owner report 2026-11-11: grade 3 papers looked like grade 1-2 and all contests felt alike.
const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
const g3=new Set([...leon.bank.filter(f=>f[3]===3).map(f=>'leon:'+f[0]),...kangur.bank.filter(f=>f[3]===3).map(f=>'kangur:'+f[0]),
 ...alfik.families.filter(f=>f.group==='grade3').map(f=>'alfik:'+f.id)]);
test('grade 3 full papers are built mostly from grade-3 families',()=>{
 for(const [c,min] of [['leon',0.45],['kangur',0.5],['alfik',0.6]])for(let seed=1;seed<=20;seed++){
  const e=newSession(createExam({contestId:c,grade:3,mode:'full',seed}),'g3',1_800_000_000_000,mem()).exam;
  const share=e.questions.filter(q=>g3.has(q.template)).length/e.questions.length;
  assert(share>=min,`${c} seed ${seed}: ${share.toFixed(2)}`)}
});
test('grade 3 short trainings of different contests share no task type',()=>{
 for(let seed=1;seed<=20;seed++){const seen=new Map();
  for(const c of ['leon','kangur','alfik']){const e=newSession(createExam({contestId:c,grade:3,mode:'short',seed}),'s'+c,1_800_000_000_000,mem()).exam;
   for(const q of e.questions){const key=q.template.split(':').pop();assert(!seen.has(key),`${c} repeats ${key} from ${seen.get(key)}`);seen.set(key,c)}}}
});
test('Puchacz grade 3 on the web starts from grade-3 arithmetic',()=>{
 for(const stage of ['1','2','3'])for(let seed=1;seed<=10;seed++){const e=createExam({contestId:'puchacz',grade:3,stage,mode:'full',seed});
  assert(e.questions.filter(q=>q.template.startsWith('g3-')).length>=5,`stage ${stage} seed ${seed}`)}
 assert(createExam({contestId:'puchacz',grade:1,mode:'full',seed:1}).questions.every(q=>!q.template.startsWith('g3-')));
});
