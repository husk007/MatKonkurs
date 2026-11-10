import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,createExam} from './questions.js';
import {newSession} from './session.js';
import {agreementErrors} from './numeral-agreement-check.js';
import * as leon from './leon-core.js';

// Audit 2026-11-10 (task 3): "4 wierszy", "Wyjęto 3 pól", "za 1 lata" etc. must not appear.
test('checker recognises the reported defects and accepts correct Polish',()=>{
 for(const bad of ['na 4 wierszy','Wyjęto 3 pól','jest 2 czerwonych klocków','za 1 lata','Ola ma 4 punktów','co 4 metrów'])assert.notDeepEqual(agreementErrors(bad),[],bad);
 for(const ok of ['na 4 wiersze','Wyjęto 3 pola','są 2 czerwone klocki','za 1 rok','Średnia 24 liczb','w ciągu 3 godzin','jedną z 4 zup','4 · 4 dniówek','5 pól'])assert.deepEqual(agreementErrors(ok),[],ok);
});
test('form-only tokens agree the verb with the number',()=>{
 assert.equal(leon.render('{~n|Jest|Są|Jest} {n|kratka|kratki|kratek}.',{n:1}),'Jest 1 kratka.');
 assert.equal(leon.render('{~n|Jest|Są|Jest} {n|kratka|kratki|kratek}.',{n:3}),'Są 3 kratki.');
 assert.equal(leon.render('{~n|Jest|Są|Jest} {n|kratka|kratki|kratek}.',{n:12}),'Jest 12 kratek.');
 assert.throws(()=>leon.render('{~n}',{n:2}));
});
test('generated offline papers of every contest use correct numeral agreement',()=>{
 const mem=()=>{const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
 for(const c of contests)for(const grade of c.grades)for(const stage of (c.id==='puchacz'?['1','2','3']:c.id==='omj'?['1','open']:['1'])){const st=mem();
  for(let i=0;i<12;i++){const s=newSession(createExam({contestId:c.id,grade,stage,mode:'full',seed:900+i*7919}),'num',1_800_000_000_000,st);
   for(const q of s.exam.questions)for(const t of [q.prompt,q.explanation])assert.deepEqual(agreementErrors(t),[],`${q.template}: ${t}`)}}
});
