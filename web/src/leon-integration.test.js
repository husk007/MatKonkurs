import test from 'node:test';import assert from 'node:assert/strict';
import {createExam,makeQuestions,profileFor,evaluateExam} from './questions.js';
import {newSession} from './session.js';import {sourceContext,generateSourced,observation} from './source-profile.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m}};
const exam=(g=3,mode='short',seed=1)=>createExam({contestId:'leon',grade:g,mode,seed});
test('LEON public profiles use exact source counts and A-D local subset',()=>{for(const g of [1,2,3,4,5,6,7,8]){const p=profileFor('leon',g);assert.equal(p.count,[25,25,26,25,29,29,29,29][g-1]);assert.equal(p.options,4);assert.equal(p.type,'multi');assert.equal(p.sourceIds.length,1);const e=exam(g,'full',g);assert.equal(e.questions.length,p.count);assert(e.questions.every(q=>q.template.startsWith('leon:')&&q.options.length===4));const answers=Object.fromEntries(e.questions.map(q=>[q.id,q.correct]));assert.equal(evaluateExam(e,answers).correctCount,p.count)}});
test('reserved LEON offline sheet keeps exactly one valid correct index',()=>{
 const s=newSession(exam(3,'full',7),'student',1000,store());
 assert(s.exam.questions.every(q=>q.type==='multi'&&Array.isArray(q.correct)&&q.correct.length===1&&
   Number.isInteger(q.correct[0])&&q.correct[0]>=0&&q.correct[0]<q.options.length));
 const answers=Object.fromEntries(s.exam.questions.map(q=>[q.id,[...q.correct]]));
 const result=evaluateExam(s.exam,answers);
 assert.equal(result.correctCount,s.exam.questions.length);
 assert.equal(result.wrongCount,0);
});
test('two accepted full sessions are disjoint and third rotates without repeating the second',()=>{const s=store(),a=newSession(exam(3,'full',1),'student',1000,s),b=newSession(exam(3,'full',2),'student',2000,s);assert(!a.exam.questions.some(x=>b.exam.questions.some(y=>x.template===y.template)));const c=newSession(exam(3,'full',3),'student',3000,s);assert(!b.exam.questions.some(x=>c.exam.questions.some(y=>x.template===y.template)))});
test('different grades and pupils have isolated history',()=>{const s=store();assert.doesNotThrow(()=>newSession(exam(1,'full',1),'a',1,s));assert.doesNotThrow(()=>newSession(exam(1,'full',1),'b',1,s));assert.doesNotThrow(()=>newSession(exam(2,'full',1),'a',1,s));assert.equal(s.m.size,3)});
test('source context is grade scoped, one paper and explicit about evidence limits',()=>{for(let g=1;g<=8;g++){const d=JSON.parse(sourceContext(profileFor('leon',g)));assert.equal(d.sources.length,1);assert.equal(d.sources[0].grade,g);assert.equal(d.sources[0].editionId,'2025-spring');assert(!JSON.stringify(d).includes('"bank"'));assert.match(d.instruction,/exactly one spring-2025 paper for this grade/i);assert.match(d.instruction,/not pretend these frequencies are statistically representative/i)}assert.equal(observation({contestId:'leon',grade:9}),null)});
test('AI wrapper receives source once, blocks unsupported skill and repeated method',async()=>{const e=exam(),s=store(),prompts=[];const fake=async(e,request)=>{await request('generation');await request('verification');return{...e,isDemoOffline:false,generator:{provider:'firebase-ai'}}};await generateSourced(e,fake,async p=>{prompts.push(p);return'{}'},s,'u:ai');assert(prompts[0].includes('leon-2025-spring-sp3'));assert(!prompts[1].includes('leon-2025-spring-sp3'));await assert.rejects(()=>generateSourced(e,fake,async()=> '{}',s,'u:ai'),/powt/);const bad=async e=>({...e,questions:e.questions.map(q=>({...q,skill:'poza-matryca'}))});await assert.rejects(()=>generateSourced(e,bad,async()=>'',store(),'bad'),/LEON/)});
test('corrupt history and cancelled generation fail closed',async()=>{const s=store();s.setItem('k','bad');await assert.rejects(()=>generateSourced(exam(),async()=>exam(),async()=>'',s,'k'));assert.equal(s.getItem('k'),'bad');await assert.rejects(()=>generateSourced(exam(),async()=>exam(),async()=>'',store(),'x',{isCurrent:()=>false}),/anulowana/)});
