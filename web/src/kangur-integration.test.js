import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,makeQuestions,profileFor} from './questions.js';
import {newSession,restoreSession} from './session.js';
import {sourceContext,generateSourced,observation} from './source-profile.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m}};
const exam=(grade=3,mode='short',seed=1)=>createExam({contestId:'kangur',grade,mode,seed});
test('Kangur public entry points route to category matrix and new bank',()=>{
 for(const g of [2,3,4,5,6,7,8])for(const mode of ['short','ten','full']){const e=exam(g,mode);assert.equal(e.questions.length,mode==='short'?5:mode==='ten'?10:g===2?21:g<5?24:30);assert(e.questions.every(q=>q.template.startsWith('kangur:')));assert.equal(e.startPoints,e.questions.length);assert.equal(e.rankingEligible,false);assert.equal(e.isDemoOffline,true);assert.equal(e.profile.sourceIds.length,3);assert.equal(e.profile.options,5)}
});
test('public constructors reject non-primary grade, invalid stage/count/mode',()=>{
 for(const args of [{grade:1},{grade:9},{grade:3,mode:'invalid'},{grade:3,stage:'2'}])assert.throws(()=>createExam({contestId:'kangur',...args}));
 assert.throws(()=>makeQuestions('kangur',3,100));
});
test('starting or printing local session commits exclusions, not merely creating AI slots',()=>{
 const s=store();const e=exam(3,'full',1);assert.equal(s.m.size,0);const a=newSession(e,'a',1000,s);const b=newSession(exam(4,'full',2),'a',2000,s);assert(!a.exam.questions.some(x=>b.exam.questions.some(y=>x.template===y.template)));const c=newSession(exam(3,'full',3),'a',3000,s);assert(!b.exam.questions.some(x=>c.exam.questions.some(y=>x.template===y.template)));
 const size=s.m.size;newSession({...e,isDemoOffline:false},'new-scope',1000,s);assert.equal(s.m.size,size);
});
test('all three source years only, with no unsupported junior/student or source keys',()=>{
 const d=JSON.parse(sourceContext(profileFor('kangur',7)));assert.equal(d.category,'k');assert.equal(d.sources.length,3);assert(d.sources.every(x=>x.school==='primary'&&x.year<2026));assert(!JSON.stringify(d).includes('"bank"'));assert.equal(observation({contestId:'kangur',grade:9}),null);
});
test('AI wrapper injects category source context once and blocks repeats',async()=>{
 const e=exam(),s=store(),prompts=[];let calls=0;
 const fake=async(e,request)=>{await request('generation');await request('independent verification');return{...e,isDemoOffline:false,generator:{provider:'firebase-ai'}}};
 const out=await generateSourced(e,fake,async p=>{calls++;prompts.push(p);return '{}'},s,'u:ai');
 assert.equal(calls,2);assert(prompts[0].includes('kangur-2023-m'));assert(!prompts[1].includes('kangur-2023-m'));assert.equal(out.generator.sourceMatrixVersion,'kangur-sources-2026-v1');assert.equal(s.m.size,1);
 await assert.rejects(()=>generateSourced(e,fake,async()=> '{}',s,'u:ai'),/powt/);
});
test('invalid AI topic, unavailable provider, corrupt history and account switch refuse safely',async()=>{
 const e=exam(),s=store();const fake=async e=>({...e,questions:e.questions.map(q=>({...q,skill:'unreviewed-subject'}))});
 await assert.rejects(()=>generateSourced(e,fake,async()=>'',s,'k'));assert.equal(s.m.size,0);
 await assert.rejects(()=>generateSourced(e,async()=>{throw Error('network')},async()=>'',s,'k'));assert.equal(s.m.size,0);
 s.setItem('k','bad');await assert.rejects(()=>generateSourced(e,async()=>e,async()=>'',s,'k'));assert.equal(s.getItem('k'),'bad');
 await assert.rejects(()=>generateSourced(e,async()=>e,async()=>'',s,'other',{isCurrent:()=>false}));
});
