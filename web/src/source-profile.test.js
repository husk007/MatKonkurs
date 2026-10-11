import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matrix, observation, sourceContext, digest, history, assertUnseen, generateSourced } from './source-profile.js';
const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}};
const exam={profile:{contestId:'puchacz',grade:3,stage:'1',notice:''},questions:[]};
const q={prompt:'Piotrek kupil zabawke za 60 zl. Sprzedal ja za 70 zl.',template:'ai:two transaction profit'};
const verified=async(e,request)=>{await request('GENERATE');await request('VERIFY WITHOUT KEY');return {...e,questions:[q],generator:{provider:'mock'}}};
test('exact stage and grade only; no invented Sources coverage',()=>{
 assert.equal(observation(exam.profile).questionCount,9);assert.equal(observation({...exam.profile,stage:'2'}).questionCount,10);
 assert.equal(observation({...exam.profile,grade:2}),null);assert.equal(observation({...exam.profile,contestId:'olimpus'}),null);
});
test('source weights agree with independently visible counts',()=>{
 assert.deepEqual(matrix.observations.map(x=>[x.questionCount,x.sourcePoints.length,x.sourcePoints.reduce((a,b)=>a+b,0)]),[[9,9,51],[10,10,53],[11,11,56]]);
});
test('Android mirror is byte-identical to canonical shared JSON',()=>{
 assert.equal(readFileSync(new URL('../../shared/generation/source-matrix.v1.json',import.meta.url),'utf8'),readFileSync(new URL('../../app/src/main/assets/source-matrix.v1.json',import.meta.url),'utf8'));
});
test('source context preserves provenance without original tasks',()=>{const text=sourceContext(exam.profile);assert(text.includes(matrix.matrixVersion));assert(!text.includes('kupi'));assert(text.includes('POOL')||text.includes('pool')||text.includes('topicPool'))});
test('name/number cosmetic variants have same hash',async()=>assert.equal(await digest(q.prompt),await digest('Weronika kupil zabawke za 80 zl. Sprzedal ja za 90 zl.')));
test('only generator request receives source features; independent verifier does not',async()=>{
 const prompts=[];const out=await generateSourced(exam,verified,async p=>{prompts.push(p);return ''},memory(),'scope');
 assert(prompts[0].includes(matrix.matrixVersion));assert.equal(prompts[1],'VERIFY WITHOUT KEY');assert.equal(out.generator.sourceMatrixVersion,matrix.matrixVersion);
});
test('print-only generation records recent methods before solving',async()=>{
 const s=memory();await generateSourced(exam,verified,async()=>'',s,'scope');assert.equal(history(s,'scope').length,1);
 await assert.rejects(generateSourced(exam,verified,async()=>'',s,'scope'),/powt/);
});
test('within-sheet same-mechanism rejection',()=>assert.throws(()=>assertUnseen([{hash:'a',mechanism:'m'},{hash:'b',mechanism:'m'}],[])));
test('provider failure does not record fake generation or fallback',async()=>{
 const s=memory();await assert.rejects(generateSourced(exam,verified,async()=>{throw Error('offline')},s,'scope'));assert.equal(s.getItem('scope'),null);
});
test('account change aborts saving',async()=>{
 const s=memory();let active=true;await assert.rejects(generateSourced(exam,async()=>{active=false;return{...exam,questions:[q]}},async()=>'',s,'scope',{isCurrent:()=>active}));assert.equal(s.getItem('scope'),null);
});
test('storage failure is explicit, not silently lost history',async()=>{
 await assert.rejects(generateSourced(exam,verified,async()=>'',{getItem:()=>null,setItem:()=>{throw Error('quota')}},'scope'),/historii/);
});
test('corrupt and unbounded history is ignored',()=>{
 const s=memory();s.setItem('scope','{"bad":true}');assert.deepEqual(history(s,'scope'),[]);s.setItem('scope',JSON.stringify([[],[],[],[]]));assert.deepEqual(history(s,'scope'),[]);
});

test('OMJ source context is audited, mode-specific and common across grades',()=>{const t=observation({contestId:'omj',grade:6,stage:'test',omjMode:'test'}),o=observation({contestId:'omj',grade:8,stage:'open',omjMode:'open'});assert.equal(t.questionCount,15);assert.equal(t.durationMinutes,75);assert.equal(o.questionCount,7);assert.equal(o.durationMinutes,100);const text=sourceContext({contestId:'omj',grade:7,stage:'test',omjMode:'test'});assert(text.includes('omj-sources-2026-v1'));assert(!text.includes('Oblicz największy wspólny dzielnik'));});

test('Olimpus source context is grade-scoped and current profile is separate from archive observations',()=>{for(let g=4;g<=8;g++){const p={contestId:'olimpus',grade:g,stage:'1'},o=observation(p),d=JSON.parse(sourceContext(p));assert.equal(o.count,30);assert.equal(o.durationMinutes,80);assert.equal(d.sources.length,2);assert(d.sources.every(x=>x.grade===g));assert.equal(d.officialCurrent.questionCount,30);assert.equal(d.officialCurrent.zeroCorrectAllowed,true);assert(Array.isArray(d.officialTopics)&&d.officialTopics.length>5);}assert.equal(observation({contestId:'olimpus',grade:3,stage:'1'}),null);});
