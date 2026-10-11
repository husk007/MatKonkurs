import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,olimpusProfile,selectOlimpus,decisions,olimpusSourceContext,OLIMPUS_VERSION} from './olimpus-core.js';

test('ten supplied autumn papers cover grades 4-8 in 2024 and 2025',()=>{
  assert.equal(catalog.sources.length,10);assert.equal(catalog.audit.pages,20);assert.equal(catalog.audit.questionPositions,300);
  assert.equal(new Set(catalog.sources.map(s=>s.sha256)).size,10);
  for(let g=4;g<=8;g++){const rows=catalog.sources.filter(s=>s.grade===g);assert.deepEqual(rows.map(s=>s.year).sort(),[2024,2025]);assert(rows.every(s=>s.pages===2&&s.questionCount===30&&s.optionCount===4));}
});

test('current profile is 30 questions, four decisions, 80 minutes and 120 start points',()=>{
  for(let g=4;g<=8;g++){const p=olimpusProfile(g);assert.equal(p.count,30);assert.equal(p.optionCount,4);assert.equal(p.durationMinutes,80);assert.equal(p.startPoints,120);assert(p.eligibleFamilyCount>=60);}
  assert.throws(()=>olimpusProfile(3));assert.throws(()=>olimpusProfile(9));
});

test('decision generator covers none, one, several and all correct answers',()=>{
  const r=n=>0;assert.equal(decisions(10,0,r).correct.length,1);assert.equal(decisions(10,1,r).correct.length,3);assert.equal(decisions(10,5,r).correct.length,0);assert.equal(decisions(10,6,r).correct.length,4);
});

test('two full local sheets are disjoint and third full sheet is refused',()=>{
  for(let g=4;g<=8;g++){const a=selectOlimpus(g,30,100+g),b=selectOlimpus(g,30,200+g,[a.map(x=>x.family)]);assert.equal(new Set([...a,...b].map(x=>x.family)).size,60);assert.throws(()=>selectOlimpus(g,30,300+g,[[...a,...b].map(x=>x.family)]),/Brak nowych/);}
});

test('generated rows have four distinct decisions and complete authored solutions',()=>{
  for(let g=4;g<=8;g++)for(let seed=1;seed<=50;seed++)for(const q of selectOlimpus(g,30,seed)){
    assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert(q.correct.every(i=>Number.isInteger(i)&&i>=0&&i<4));assert(!q.prompt.includes('{'));assert(!q.solution.includes('{'));assert(q.prompt.length>10&&q.solution.length>5);
  }
});

test('source context is grade-scoped, abstract and contains current official topic scope',()=>{
  for(let g=4;g<=8;g++){const d=JSON.parse(olimpusSourceContext(g));assert.equal(d.grade,g);assert.equal(d.sources.length,2);assert.deepEqual(d.sources.map(s=>s.year).sort(),[2024,2025]);assert.equal(d.officialCurrent.questionCount,30);assert.equal(d.officialCurrent.zeroCorrectAllowed,true);assert(Array.isArray(d.officialTopics)&&d.officialTopics.length>5);assert(!JSON.stringify(d).includes('"bank"'));}
});

test('catalog resource bytes and version are canonical',()=>{
  const raw=readFileSync(new URL('../../shared/generation/olimpus.v1.json',import.meta.url),'utf8');
  assert.equal(raw,readFileSync(new URL('../../app/src/main/resources/olimpus.v1.json',import.meta.url),'utf8'));assert.equal(catalog.version,OLIMPUS_VERSION);
  for(const x of ['/mnt/data','studentName','correctAnswer','originalPath'])assert(!raw.includes(x));
});
