import test from 'node:test';
import assert from 'node:assert/strict';
import {createExam,profileFor} from './questions.js';
import {normalizeVisual,renderVisual} from './visual.js';
import {sourceVisual,visualKind,visualTargetFull} from './source-visual.js';

test('structured visual types normalize and render including cube net and trapezoid',()=>{
 const cases=[
  {type:'grid',rows:3,cols:4,filledCells:[[0,0],[1,2]]},
  {type:'clock',hours:9,minutes:35},
  {type:'number_line',min:-2,max:8,step:1,points:{A:0,B:5}},
  {type:'polygon',shape:'trapezoid',labels:{top:'4 cm',left:'6 cm'}},
  {type:'bar_chart',categories:['A','B'],values:[2,5],yMax:5},
  {type:'table',headers:['x','y'],rows:[['1','2']]},
  {type:'matchsticks',text:'VI + IV = X'},
  {type:'cube_net',faceLabels:['1','2','3','4','5','6']}
 ];
 for(const raw of cases){const n=normalizeVisual(raw);assert.equal(n.type,raw.type);const html=renderVisual(raw);assert(html.includes('question-visual'));assert(!html.includes('<script'))}
});

test('visual family mapper covers key source representation mechanisms',()=>{
 for(const [family,kind] of [
  ['clock-hour','clock'],['number-line-distance','number_line'],['grid-border','grid'],
  ['rectangle-perimeter','polygon'],['painted-cube','cube_net'],['shared-matchsticks','matchsticks'],
  ['data-difference','bar_chart'],['balance-sum','table']
 ]) assert.equal(visualKind(family),kind);
 assert(sourceVisual('kangur','clock-hour',{a:9},'Zegar pokazuje 9:00'));
});

test('full offline web papers meet audited visual minimums and every emitted visual renders',()=>{
 const cases=[];
 for(const g of [1,2,3,4,5,6,7,8])cases.push(['alfik',g,'1']);
 for(const g of [2,3,4,5,6,7,8])cases.push(['kangur',g,'1']);
 for(const g of [1,2,3,4,5,6,7,8])cases.push(['leon',g,'1']);
 for(const g of [4,5,6,7,8])cases.push(['olimpus',g,'1']);
 for(const g of [1,2,3])for(const st of ['1','2','3'])cases.push(['puchacz',g,st]);
 for(const g of [6,7,8])cases.push(['omj',g,'1']);
 for(const [contestId,grade,stage] of cases){
  const exam=createExam({contestId,grade,stage,mode:'full',seed:91000+grade*10+Number(stage||1)});
  const expected=visualTargetFull(contestId,grade,stage);
  const visuals=exam.questions.filter(q=>q.visual);
  assert(visuals.length>=expected,`${contestId} g${grade} s${stage}: ${visuals.length} < ${expected}`);
  for(const q of visuals){assert.doesNotThrow(()=>normalizeVisual(q.visual));assert(renderVisual(q.visual).length>20)}
  if(expected>0)assert(profileFor(contestId,grade,stage).visualTargetFull>=expected);
 }
});

test('OMJ current canonical profiles do not require an absent diagram',()=>{
 for(const g of [6,7,8])assert.equal(visualTargetFull('omj',g,'1'),0);
});

test('explicit visual references in generated full papers never point to a missing graphic',()=>{
 const re=/(na wykresie|w tabeli|na osi liczbowej|na zegarze|siatka|plansz[ay]|na rysunku|na planie)/i;
 const cases=[...Array.from({length:7},(_,i)=>['kangur',i+2,'1']),...Array.from({length:8},(_,i)=>['leon',i+1,'1']),...Array.from({length:5},(_,i)=>['olimpus',i+4,'1'])];
 for(const [contestId,grade,stage] of cases)for(let seed=1;seed<=8;seed++){
  const exam=createExam({contestId,grade,stage,mode:'full',seed:700000+seed*100+grade});
  for(const q of exam.questions)if(re.test(q.prompt))assert(q.visual,`${contestId} g${grade} missing visual for ${q.template}: ${q.prompt}`);
 }
});

test('Kangur grade 2 grid-complement illustrates the real 4x4 board',()=>{
 const v=sourceVisual('kangur','grid-complement',
  {a:2,b:5,n:4,removed:4,ans:12},
  'Kwadratową planszę podzielono na 4 wiersze i 4 kolumny. Wyjęto 4 pola.');
 assert.equal(v.rows,4);assert.equal(v.cols,4);assert.equal(v.filledCells.length,0);
});

test('overlapping clubs diagram uses Polish labels and never exposes answer',()=>{
 const v=sourceVisual('kangur','overlap-count',
  {a:2,b:3,c:1,first:3,second:4,both:1,ans:6},
  'Koło plastyczne liczy 3 osoby, a teatralne 4 osoby. Do obu kół należy 1 osoba.');
 assert.deepEqual(v.rows,[['Plastyczne','3'],['Teatralne','4'],['Oba koła','1']]);
 assert(!JSON.stringify(v).includes('"ans"'));
});

test('generic table and number line do not leak internal hidden variables',()=>{
 const t=sourceVisual('kangur','balance-sum',{a:4,b:2,ans:999},
  'Dwa jednakowe krążki i odważnik ważą 12 kg.');
 assert(t && !JSON.stringify(t).includes('999'));
 const line=sourceVisual('kangur','number-line',{a:3,b:4,ans:7},
  'Żabka stoi na liczbie 3 i skacze 4 pola w prawo.');
 assert.deepEqual(line.points,{start:3});
 const net=sourceVisual('kangur','painted-cube',{ans:999},'Ile ścian ma sześcian?');
 assert.deepEqual(net.faceLabels,['','','','','','']);
});
