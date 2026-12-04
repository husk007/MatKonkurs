import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,createExam} from './questions.js';
import {newSession} from './session.js';
import {contradictions} from './offline-arith-check.js';

// Owner requirement 2026-11-10: offline generation must work for every contest, grade and stage
// and keep producing correct papers in long series (no hard stop after two papers).
const memory=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
const stagesOf=id=>id==='puchacz'?['1','2','3']:id==='omj'?['1','open']:id==='olimpus'?['1','zima']:['1'];
const PAPERS=25;

test('every contest, grade and stage yields a long series of correct offline papers',()=>{
 let papers=0;
 for(const c of contests)for(const grade of c.grades)for(const stage of stagesOf(c.id)){
  const storage=memory();let previous=null;
  for(let i=0;i<PAPERS;i++){
   const label=`${c.id} kl.${grade} etap ${stage} arkusz ${i+1}`;
   const exam=createExam({contestId:c.id,grade,stage,mode:'full',seed:1000+i*7919+grade});
   const {exam:paper}=newSession(exam,'mass-test',1_800_000_000_000,storage);
   assert.equal(paper.questions.length,exam.questions.length,label);
   for(const q of paper.questions){
    const where=`${label} ${q.template}`;
    assert(!/[{}]/.test(q.prompt+' '+(q.explanation??'')),where);
    assert.deepEqual(contradictions(q.explanation),[],where);
    if(q.type==='single'){assert.equal(new Set(q.options.map(String)).size,q.options.length,where);assert.equal(q.options.filter(o=>String(o)===String(q.correct)).length,1,where)}
    if(q.type==='multi'&&Array.isArray(q.correct))assert(q.correct.every(k=>Number.isInteger(k)&&k>=0&&k<q.options.length),where);
    if(q.type==='tf')assert(q.correct.length===3&&q.correct.every(x=>x==='T'||x==='N'),where);
   }
   // Puchacz, Logika and Fenek banks are small by design: families repeat with new numbers.
   if(!['puchacz','logika','fenek'].includes(c.id)){const now=new Set(paper.questions.map(q=>q.template));
    if(previous)assert.equal([...now].filter(t=>previous.has(t)).length,0,`${label}: powtórka konstrukcji z poprzedniego arkusza`);
    previous=now}
   papers++;
  }
 }
 assert(papers>=48*PAPERS);
});
