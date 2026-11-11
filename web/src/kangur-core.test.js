import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,kangurProfile,selectKangur,instantiate,random32,expression,render,kangurSourceContext,commitKangur,KANGUR_VERSION} from './kangur-core.js';
const pts=n=>Array.from({length:n},(_,i)=>3+Math.floor(i*3/n));
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),m}};
const paper=(grade,seed=1)=>({profile:{contestId:'kangur',grade},isDemoOffline:true,kangurSeed:seed,kangurLevel:0,questions:pts(kangurProfile(grade).count).map((points,i)=>({id:'x'+i,points}))});
test('all 22 documents inventoried; only 12 category-appropriate primary papers feed matrix',()=>{
 assert.equal(catalog.sources.length,22);assert.equal(new Set(catalog.sources.map(s=>s.sha256)).size,22);
 assert.equal(catalog.sources.filter(s=>s.kind==='paper').length,18);assert.equal(catalog.sources.filter(s=>s.school==='primary').length,12);
 assert.equal(catalog.sources.reduce((a,s)=>a+s.questionCount,0),495);
 assert.equal(catalog.sources.filter(s=>s.school==='primary').reduce((a,s)=>a+s.questionCount,0),315);
 assert.equal(catalog.sources.filter(s=>s.kind==='key').length,1);
 for(const s of catalog.sources.filter(s=>s.school==='primary')){assert.equal(Object.values(s.topics).flat().length,s.questionCount);assert.equal(new Set(Object.values(s.topics).flat()).size,s.questionCount);assert.equal(s.optionCount,5)}
});
test('four categories, seven grades and historical counts remain isolated',()=>{
 assert.deepEqual([2,3,4,5,6,7,8].map(g=>kangurProfile(g).category),['z','m','m','b','b','k','k']);
 for(const g of [2,3,4,5,6,7,8]){const p=kangurProfile(g);assert.equal(p.count,g===2?21:g<=4?24:30);assert.equal(p.sourceIds.length,3);assert.equal(p.familyIds.length,g<=4?48:g<=6?60:78)}
 for(const g of [1,9,0,3.5,'3'])assert.throws(()=>kangurProfile(g));
});
test('full sheets have exact scoring blocks, five distinct answers and a preserved answer',()=>{
 for(const g of [2,3,4,5,6,7,8])for(let seed=0;seed<30;seed++){
 const rows=selectKangur(g,pts(kangurProfile(g).count),seed);assert.equal(rows.length,kangurProfile(g).count);assert.equal(new Set(rows.map(q=>q.family)).size,rows.length);
 for(const q of rows){assert.equal(q.options.length,5);assert.equal(new Set(q.options).size,5);assert.equal(q.options.filter(x=>x===q.answer).length,1);assert(q.prompt.length>25);assert(!q.prompt.includes('{'));assert(!q.solution.includes('{'))}
 }
});
test('two full papers have no shared structural IDs; exhaustion never silently resets',()=>{
 for(const g of [2,3,4,5,6,7,8])for(let seed=0;seed<20;seed++){
 const p=pts(kangurProfile(g).count),a=selectKangur(g,p,seed),b=selectKangur(g,p,seed+1,[a.map(x=>x.family)]);
 assert(!a.some(x=>b.some(y=>y.family===x.family)));
 assert.throws(()=>selectKangur(g,p,seed+2,[b.map(x=>x.family),a.map(x=>x.family)]),/Brak nowych/);
 }
});
test('seed is deterministic and caller history is immutable',()=>{const h=[];assert.deepEqual(selectKangur(3,pts(5),1,h),selectKangur(3,pts(5),1,h));assert.deepEqual(h,[])});
test('unknown family, duplicate IDs, oversized or corrupt history rejected',()=>{
 for(const h of [[['unknown']],[['leftover','leftover']],null,{},[[],[],[],[]]])assert.throws(()=>selectKangur(3,pts(5),1,h));
 for(const p of [[],[2],[6],pts(31)])assert.throws(()=>selectKangur(3,p,1));
});
test('retired square-halving duplicate correct answer cannot reappear',()=>{
 const f=catalog.bank.find(x=>x[0]==='cut-perimeter');
 for(let seed=0;seed<1000;seed++){const q=instantiate(f,3,4,random32(seed));assert.equal(q.answer,3*q.values.side);assert.equal(q.options.filter(x=>x===3*q.values.side).length,1)}
});
test('young categories never use senior extensions',()=>{
 assert(catalog.bank.filter(f=>kangurProfile(2).familyIds.includes(f[0])).every(f=>f[3]===2));
 for(const g of [3,4])assert(catalog.bank.filter(f=>kangurProfile(g).familyIds.includes(f[0])).every(f=>f[3]<=3));
 assert.throws(()=>instantiate(catalog.bank.find(f=>f[0]==='painted-cube'),2,5,random32(1)));
});
test('same-category grade switch preserves exclusion history; different pupils stay independent',()=>{
 const s=store(),a=commitKangur(paper(3,2),'pupilA',s),b=commitKangur(paper(4,3),'pupilA',s);
 assert(!a.questions.some(q=>b.questions.some(r=>r.template===q.template)));
 const c=commitKangur(paper(3,4),'pupilA',s);assert(!b.questions.some(q=>c.questions.some(r=>r.template===q.template)),'rotation never repeats the previous sheet');
 assert.doesNotThrow(()=>commitKangur(paper(3,4),'pupilB',s));
});
test('preview and AI do not spend offline stock',()=>{
 const s=store(),p=paper(3,1);selectKangur(3,pts(24),1);assert.equal(s.m.size,0);
 assert.equal(commitKangur({...p,isDemoOffline:false},'u',s).isDemoOffline,false);assert.equal(s.m.size,0);
});
test('corrupt/denied storage refuses to start without clearing evidence',()=>{
 const s=store(),key='matkonkurs:kangur-offline:v1:u:m';s.setItem(key,'bad');assert.throws(()=>commitKangur(paper(3),'u',s));assert.equal(s.getItem(key),'bad');
 assert.throws(()=>commitKangur(paper(3),'u',{getItem:()=>null,setItem:()=>{throw Error('quota')}}));
 assert.throws(()=>commitKangur(paper(3),'u',{getItem:()=>null,setItem:()=>{}}),/potwierdzono/);
});
test('source context excludes archives and authored answers, covers all three years',()=>{
 for(const g of [2,3,4,5,6,7,8]){const t=kangurSourceContext(g),d=JSON.parse(t);assert.equal(d.sources.length,3);assert.deepEqual(d.sources.map(x=>x.year).sort(),[2023,2024,2025]);assert(d.sources.every(x=>x.category===kangurProfile(g).category));assert(!t.includes('"bank"'));assert(!t.includes(catalog.bank[0][7]));assert(!t.includes('answerKey'));assert(!d.sources.some(x=>x.year===2026))}
});
test('integer arithmetic, exact division, Polish inflection and injection boundary',()=>{
 assert.equal(expression('12 18 gcd',{}),6);assert.equal(expression('5 2 *',{}),10);
 for(const e of ['1 0 /','1 2 /','+','-1 2 %','process.exit()','1000000000 2 *'])assert.throws(()=>expression(e,{}));
 assert.equal(render('{n|rok|lata|lat}',{n:1}),'1 rok');assert.equal(render('{n|rok|lata|lat}',{n:3}),'3 lata');assert.equal(render('{n|rok|lata|lat}',{n:12}),'12 lat');
});
test('identical Android resource, version and no original PDF content',()=>{
 const raw=readFileSync(new URL('../../shared/generation/kangur.v1.json',import.meta.url),'utf8');
 assert.equal(raw,readFileSync(new URL('../../app/src/main/resources/kangur.v1.json',import.meta.url),'utf8'));assert.equal(catalog.version,KANGUR_VERSION);
 for(const text of ['Sources/Kangur','/mnt/data','correctAnswer','originalPath'])assert(!raw.includes(text));
});
