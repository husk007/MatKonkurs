import test from 'node:test';
import assert from 'node:assert/strict';
import { createExam, evaluateExam } from './questions.js';
import * as original from './generic-questions.js';
import { newSession, finishSession, restoreSession, toAttempt } from './session.js';
import { generateSourced, sourceContext, observation } from './source-profile.js';
import { ALFIK_VERSION } from './alfik-core.js';
const memory = () => {const rows=new Map();return {getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v),rows};};
const config=grade=>({contestId:'alfik',grade,mode:'full',seed:123});
test('all eight UI session routes give disjoint consecutive sheets in a long series',()=>{
 for(let grade=1;grade<=8;grade++){
  const store=memory(),a=newSession(createExam(config(grade)),'owner:child',1000,store),b=newSession(createExam(config(grade)),'owner:child',2000,store);
  assert(!a.exam.questions.some(q=>b.exam.questions.some(x=>x.template===q.template)));
  let prev=b;for(let i=0;i<8;i++){const c=newSession(createExam(config(grade)),'owner:child',3000+i,store);assert(!c.exam.questions.some(q=>prev.exam.questions.some(x=>x.template===q.template)));prev=c}
 }
});
test('owner/student scopes do not consume one another offline stocks',()=>{
 const store=memory(),a=newSession(createExam(config(3)),'a:c',1000,store),b=newSession(createExam(config(3)),'b:c',1000,store);
 assert.deepEqual(a.exam.questions.map(q=>q.template),b.exam.questions.map(q=>q.template));
});
test('AI provisional slots never consume local stock',()=>{
 const store=memory(),ex=createExam(config(3));ex.isDemoOffline=false;ex.generator={provider:'firebase-ai'};
 newSession(ex,'a:c',1000,store);assert.equal(store.rows.size,0);
});
test('published session scores correct, incorrect and skipped with source point rules',()=>{
 const s=newSession(createExam(config(3)),'guest',1000,memory());
 s.answers=Object.fromEntries(s.exam.questions.map(q=>[q.id,q.correct]));
 assert.equal(finishSession(s,2000).totalPoints,135);
 assert.equal(toAttempt(s,'child').rankingEligible,false);
 const q=s.exam.questions[0];const wrong=q.options.find(x=>x!==q.correct);
 const result=evaluateExam(s.exam,{[q.id]:wrong});assert.equal(result.earnedPoints,-q.points/4);assert.equal(result.skippedCount,26);
 const restored=restoreSession(JSON.parse(JSON.stringify(s)),'guest');assert(restored);assert.equal(restored.result.totalPoints,135);
});
test('unreviewed Puchacz variants continue to delegate to legacy generation',()=>{
 for(const grade of [1,2,3])for(const stage of ['1','2','3']){
  const cfg={contestId:'puchacz',grade,stage,mode:'full',seed:99};
  const a=createExam(cfg),b=original.createExam(cfg);delete a.id;delete b.id;
  assert.deepEqual(a,b);
 }
});
test('same-grade source context covers all available primary papers and has no answer templates',()=>{
 for(let grade=1;grade<=8;grade++){
  const p=createExam(config(grade)).profile, data=JSON.parse(sourceContext(p));
  assert.equal(data.grade,grade);assert.equal(data.sources.length,[6,11,11,10,10,10,8,7][grade-1]);assert(data.sources.every(s=>s.grade===grade));
  assert(!('families' in data));assert(!sourceContext(p).includes('correctAnswer'));assert(observation(p));
 }
});
test('source wrapper uses independent verification request without historical keys',async()=>{
 const ex=createExam({...config(3),mode:'short'}),prompts=[],store=memory();
 const q={prompt:'Oryginalne testowe pytanie o sume elementow.',template:'ai:sample-independent-method',skill:'dzialania'};
 const generator=async(e,request)=>{await request('GENERATOR');await request('BLIND');return {...e,questions:[q]};};
 const out=await generateSourced(ex,generator,async p=>{prompts.push(p);return ''},store,'alfik:test');
 assert(prompts[0].includes(ALFIK_VERSION));assert.equal(prompts[1],'BLIND');assert.equal(out.generator.sourceMatrixVersion,ALFIK_VERSION);
 await assert.rejects(generateSourced(ex,generator,async()=>'',store,'alfik:test'));
});
test('source wrapper rejects unsupported subject domains and keeps existing history',async()=>{
 const ex=createExam({...config(1),mode:'short'}),store=memory();
 await assert.rejects(generateSourced(ex,async e=>({...e,questions:[{prompt:'A new question',template:'method',skill:'astronomia'}]}),async()=>'',store,'alfik:test'));
 assert.equal(store.rows.size,0);
});
test('malformed persistent AI history cannot be silently discarded for Alfik',async()=>{
 const ex=createExam(config(3)),store=memory();store.setItem('alfik:test','{}');let calls=0;
 await assert.rejects(generateSourced(ex,async()=>{calls++;return ex},async()=>'',store,'alfik:test'));
 assert.equal(calls,0);assert.equal(store.getItem('alfik:test'),'{}');
});
