import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,ALFIK_VERSION,alfikProfile,selectAlfik,instantiate,random32,expression,render,commitAlfik,alfikSourceContext} from './alfik-core.js';
const store=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),dump:()=>JSON.stringify([...m])}};
const paper=(grade=3,seed=1)=>{const p=alfikProfile(grade),points=p.blocks.flatMap(b=>Array(b.count).fill(b.points));return{alfikSeed:seed,profile:{contestId:'alfik',grade},isDemoOffline:true,questions:selectAlfik(grade,points,seed).map((q,i)=>({id:'q'+i,points:q.points}))}};
test('canonical shared data and Android classpath resource identical',()=>assert.equal(readFileSync(new URL('../../shared/generation/alfik.v1.json',import.meta.url),'utf8'),readFileSync(new URL('../../app/src/main/resources/alfik.v1.json',import.meta.url),'utf8')));
test('complete 110 PDF classification, 73 source papers and 2130 SP task anchors',()=>{
 assert.deepEqual(catalog.audit.headerClassification,{primaryPapers:73,otherSchoolPapers:27,answerKeys:10});
 assert.equal(catalog.sources.length,73);assert.equal(catalog.sources.reduce((n,s)=>n+s.questionCount,0),2130);
 assert.equal(new Set(catalog.sources.map(s=>s.sha256)).size,73);assert.equal(catalog.archiveMetadata.length,37);assert.equal(catalog.audit.allQuestionPositionsEnumerated,2904);assert.equal(catalog.audit.primarySuspectedVisualPositions,285);
 for(const s of catalog.sources){assert.equal(s.school,'primary');assert.match(s.sha256,/^[a-f0-9]{64}$/);assert.equal(s.pages,2)}
});
test('historical layouts are not silently pooled with current edition',()=>{
 assert.deepEqual(catalog.sources.filter(s=>s.edition===2022).map(s=>s.questionCount),[24,30,30,30,30,30,30,30]);
 assert.deepEqual(catalog.profiles.map(s=>s.questionCount),[21,24,27,30,30,30,30,30]);
 assert.equal(alfikProfile(1).optionCount,4);assert.equal(alfikProfile(2).optionCount,5);
});
test('every allowed family has same-grade observed abstract topic evidence',()=>{
 for(const p of catalog.profiles)for(const id of p.allowedFamilies){
  const f=catalog.families.find(f=>f.id===id);assert(f.grades.includes(p.grade));
  assert(catalog.sources.some(s=>p.sourceIds.includes(s.id)&&s.topics[f.topic]?.length));
 }
});
test('level and tier selection stays within grade; no old all-grade mean/powers',()=>{
 for(const g of [1,2,3])assert(alfikProfile(g).allowedFamilies.every(id=>!['weighted-average','floor-negative','percentage-composition'].includes(id)));
 for(const g of [1,2,3,4,5,6,7,8])assert.equal(alfikProfile(g).allowedFamilies.length,60);
});
test('a single full sheet never reuses a structural family',()=>{
 for(let g=1;g<=8;g++){const p=alfikProfile(g);for(let seed=0;seed<30;seed++){const q=selectAlfik(g,p.blocks.flatMap(b=>Array(b.count).fill(b.points)),seed);assert.equal(new Set(q.map(x=>x.family)).size,p.questionCount)}}
});
test('two accepted full sheets disjoint; later sheets rotate and never repeat the previous one',()=>{
 const s=store(),a=commitAlfik(paper(8,1),'owner:student',s),b=commitAlfik(paper(8,2),'owner:student',s);
 assert.equal(new Set([...a.questions,...b.questions].map(q=>q.template)).size,60);
 let prev=b;for(let i=3;i<=12;i++){const c=commitAlfik(paper(8,i),'owner:student',s);assert(c.questions.every(q=>!prev.questions.some(x=>x.template===q.template)));prev=c}
});
test('scopes isolate pupils, and reload reads previous completed-or-print-only generation',()=>{
 const s=store(),a=commitAlfik(paper(),'a',s),b=commitAlfik(paper(),'b',s);assert.deepEqual(a.questions,b.questions);
 const c=commitAlfik(paper(3,2),'a',s);assert(c.questions.every(q=>!a.questions.some(x=>x.template===q.template)));
});
test('AI generation never consumes or depends on offline stock',()=>{
 const s=store(),a={...paper(),isDemoOffline:false};assert.equal(commitAlfik(a,'x',s),a);assert.equal(s.dump(),'[]');
});
test('storage read/write failure and corrupt exclusion record do not start a paper',()=>{
 const p=paper();assert.throws(()=>commitAlfik(p,'x',{getItem:()=>'{bad',setItem:()=>{}}));
 assert.throws(()=>commitAlfik(p,'x',{getItem:()=>null,setItem:()=>{throw Error('quota')}}));
 assert.throws(()=>commitAlfik(p,'x',{getItem:()=>null,setItem:()=>{}}));
});
test('prototype strings, division by zero and overflow are not executable formulas',()=>{
 for(const value of ['process.exit(0)','__proto__','1 0 /','1 2 /','1000000000 1000000000 *','1 2'])assert.throws(()=>expression(value,{}));
 assert.equal(expression('12 18 gcd',{}),6);
});
test('Polish numeral forms include one, few, teens and compound numerals',()=>{
 for(const [n,w] of [[1,'rok'],[2,'lata'],[12,'lat'],[14,'lat'],[21,'lat'],[22,'lata'],[112,'lat']])assert.equal(render('{n|rok|lata|lat}',{n}),`${n} ${w}`);
});
test('AI context is source evidence, never offline questions or proposed answers',()=>{
 const text=alfikSourceContext(3),data=JSON.parse(text);assert.equal(data.grade,3);assert.equal(data.version,ALFIK_VERSION);
 assert.equal(data.sources.length,11);assert.equal(data.observedTopicCounts.czas>0,true);assert(!text.includes(catalog.families[0].prompt));assert(!text.includes('fullSolution'));
 assert.throws(()=>alfikSourceContext(9));
});
test('invalid grade, quota, foreign history or level rejected',()=>{
 for(const g of [0,9,NaN,1.5])assert.throws(()=>alfikProfile(g));
 assert.throws(()=>selectAlfik(1,Array(22).fill(3),1));
 assert.throws(()=>selectAlfik(1,[3],1,[['foreign']]));
 assert.throws(()=>instantiate(catalog.families[0],1,3,random32(1),5));
});
test('all generated distractors are distinct and include exactly one correct number',()=>{
 for(const f of catalog.families)for(let seed=1;seed<30;seed++){
  const q=instantiate(f,f.grades[0],f.tier+2,random32(seed));assert.equal(new Set(q.options).size,q.options.length);assert.equal(q.options.filter(v=>v===q.answer).length,1);
 }
});

test('corpus v2 upgrade keeps v1 offline history key so users do not receive previously used patterns',()=>{
 const s=store(),scope='existing-student',p=paper(3,99),key=`matkonkurs:alfik-offline:alfik-sources-2026-v1:${encodeURIComponent(scope)}:3`;
 const old=selectAlfik(3,p.questions.map(q=>q.points),99,[]);
 s.setItem(key,JSON.stringify([old.map(q=>q.family)]));
 const next=commitAlfik(p,scope,s);
 assert.equal(new Set(next.questions.map(q=>q.template.replace('alfik:','')).filter(x=>old.some(a=>a.family===x))).size,0);
 assert.equal(JSON.parse(s.getItem(key)).length,2);
});
