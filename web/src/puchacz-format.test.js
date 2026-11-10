import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,evaluateExam,puchaczFormat} from './generic-questions.js';

// Audit 2026-11-10 (task 4): Puchacz follows the archive format on both platforms.
test('Puchacz papers use the archive point schedule, numeric answers and deterministic scoring',()=>{
 for(const stage of ['1','2','3'])for(const grade of [1,2,3]){const plan=puchaczFormat.schedules[stage][String(grade)];
  const total=plan.reduce((a,b)=>a+b,0);assert(total>=33&&total<=68);assert(plan.every(p=>p>=2&&p<=12));
  for(let seed=1;seed<=30;seed++){const e=createExam({contestId:'puchacz',grade,stage,mode:'full',seed});
   assert.equal(e.profile.minutes,60);assert.deepEqual(e.questions.map(q=>q.points),plan);assert.equal(e.maxPoints,total);
   assert(e.questions.every(q=>q.type==='numeric'));
   const all=Object.fromEntries(e.questions.map(q=>[q.id,String(q.correct)]));assert.equal(evaluateExam(e,all).totalPoints,total);
   const none=Object.fromEntries(e.questions.map(q=>[q.id,String(q.correct+1)]));assert.equal(evaluateExam(e,none).totalPoints,0);
   const ids=e.questions.map(q=>q.template);
   if(grade===3){assert(ids.includes('fraction-of'),`fractions ${stage}/${seed}`);assert(ids.includes('roman-number'),`roman ${stage}/${seed}`)}
   if(grade===1)assert(!ids.some(t=>['fraction-of','roman-number'].includes(t)));}}
});
