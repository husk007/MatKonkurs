import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const text=readFileSync(new URL('../../shared/generation/alfik.v1.json',import.meta.url),'utf8');
const data=JSON.parse(text);
const app=readFileSync(new URL('../../app/src/main/resources/alfik.v1.json',import.meta.url),'utf8');
const sources=data.sources,other=data.archiveMetadata;
const keys=row=>row.id+':'+row.sha256;

test('complete and unique 110-PDF inventory with preserved archive types',()=>{
 assert.equal(data.audit.archivePdfCount,110);assert.equal(data.audit.archiveUniquePdfCount,110);
 assert.equal(sources.length,73);assert.equal(other.length,37);
 assert.equal(other.filter(x=>x.documentType==='answer_key').length,10);
 assert.equal(other.filter(x=>x.documentType==='questions'&&x.school==='secondary').length,18);
 assert.equal(other.filter(x=>x.documentType==='questions'&&x.school==='gimnasium').length,9);
 assert.equal(new Set([...sources,...other].map(x=>x.sha256)).size,110);
 assert.equal(sources.reduce((n,x)=>n+x.questionCount,0),2130);
 assert.equal(other.reduce((n,x)=>n+x.questionCount,0),774);
 assert.equal(data.audit.allQuestionPositionsEnumerated,2904);
});
test('every primary grade consumes ALL matching source years and no other school level',()=>{
 for(let g=1;g<=8;g++){
  const p=data.profiles.find(x=>x.grade===g),actual=sources.filter(x=>x.grade===g);
  assert.equal(actual.length,[6,11,11,10,10,10,8,7][g-1]);
  assert.equal(actual.reduce((n,x)=>n+x.questionCount,0),[138,318,324,300,300,300,240,210][g-1]);
  assert.deepEqual(p.sourceIds,actual.map(x=>x.id));
  assert(actual.every(x=>x.school==='primary'&&!other.some(o=>o.sha256===x.sha256)));
  assert(p.sourceEditions.includes('2025-nov'));
  assert(p.sourceEditions.includes('2022-nov'));
  assert(Object.keys(p.topicWeights).length>=5);
  assert(p.allowedFamilies.length===60);
  assert(p.topicWeights&&Object.values(p.topicWeights).every(n=>Number.isInteger(n)&&n>=0&&n<5000));
  assert.equal(p.questionPositionsReviewed,actual.reduce((n,x)=>n+x.questionCount,0));
 }
});
test('edition and layout are not inferred from old folder names or mapped to current blindly',()=>{
 assert.equal(sources.filter(s=>s.editionId==='2021-feb').length,3);
 assert.equal(sources.filter(s=>s.editionId==='2021-nov').length,8);
 const first2022=sources.find(s=>s.grade===1&&s.editionId==='2022-nov');
 const first2025=sources.find(s=>s.grade===1&&s.editionId==='2025-nov');
 assert.equal(first2022.questionCount,24);assert.equal(first2025.questionCount,21);
 assert.equal(data.profiles.find(x=>x.grade===1).questionCount,21);
 assert.equal(data.profiles.find(x=>x.grade===1).optionCount,4);
 assert(data.profiles.every(p=>p.blocks.reduce((n,b)=>n+b.count,0)===p.questionCount));
});
test('each paper has a complete abstract question-index map and valid source blocks',()=>{
 for(const s of sources){
  assert.match(s.id,/^alfik-20\d{2}-(?:feb|nov)-sp[1-8]$/);
  assert.match(s.sha256,/^[a-f0-9]{64}$/);
  assert.equal(s.questionCount%3,0);
  assert.deepEqual(s.blocks.map(x=>x.points),[3,4,5]);
  assert.deepEqual(s.blocks.map(x=>x.count),[s.questionCount/3,s.questionCount/3,s.questionCount/3]);
  for(const list of Object.values(s.topics)){
   assert(Array.isArray(list));
   assert(list.every(n=>Number.isInteger(n)&&n>=1&&n<=s.questionCount));
  }
  for(const n of s.visualRiskQuestionNumbers)assert(Number.isInteger(n)&&n>=1&&n<=s.questionCount);
 }
 assert.equal(sources.reduce((n,s)=>n+s.visualRiskQuestionNumbers.length,0),285);
});
test('canonical byte-identical Android catalog and privacy boundary',()=>{
 assert.equal(app,text);assert.equal(data.version,'alfik-sources-2026-v3');
 for(const s of ['Sources/Alfik','Zadania-ALFIK-','AM-2025-','Klucz-ALFIK','/mnt/data/','sourceFilename','sourcePath','correctAnswer','PDF binary'])assert(!text.includes(s),s);
 assert(data.audit.fullyReviewedPapers===16);
 assert(data.audit.automaticallyIndexedAdditionalPapers===84);
 for(const s of sources)assert(s.classificationConfidence==='manually-reviewed'||s.classificationConfidence.includes('heuristic'));
 assert(data.sourcePolicy.includes('Machine-derived'));
});
test('no backend or central ranking claim in audited profiles',()=>{
 for(const p of data.profiles){assert(!('rankingEligible' in p));assert(p.limitations.some(x=>/heuristic|Machine/i.test(x)));}
 assert(!data.sourcePolicy.includes('official answer key'));
});

test('catalog version agrees with Android JVM constant and web API',()=>{
 const kotlin=readFileSync(new URL('../../app/src/main/java/com/example/data/generator/AlfikCore.kt',import.meta.url),'utf8');
 const javascript=readFileSync(new URL('./alfik-core.js',import.meta.url),'utf8');
 assert(kotlin.includes(`const val VERSION = "${data.version}"`));
 assert(javascript.includes(`export const ALFIK_VERSION = '${data.version}'`));
 assert(kotlin.includes('alfik-sources-2026-v3'));
});
