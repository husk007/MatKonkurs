export const VISUAL_KIND_BY_FAMILY = Object.freeze({
 grid:new Set(['grid-complement','row-stripe','cross-stripes','staircase-total','periodic-symbol','grid-rectangles','grid-two-dimensional','grid-count','rectangle-tiles','border-stones','square-tiles-area','grid-cells','frame-area','growing-rectangle','triangular-rows','grid-border','equal-rows','hidden-layer','grid','cycle','sequence','borders','staircase']),
 polygon:new Set(['cut-perimeter','isosceles-angle','perimeter-rectangle','rectangle-perimeter','rectangle-area','rectangle-missing-side','square-side-from-perimeter','triangle-perimeter','triangle-angle','triangle-area','square-perimeter','triangle-sides-total','rectangle-cut','perimeter','square','triangle-count','symmetric','geo-triangle-angle','geo-rect-perimeter','geo-rect-area','geo-triangle-area','geo-iso-base','geo-square-perimeter','geo-square-area','geo-pythag345','geo-pythag512','open-triangle-angle','open-midsegment','open-parallelogram-diagonals','open-rectangle-diagonals','open-triangle-inequality','open-vertical-angles','open-similar-perimeter']),
 cube_net:new Set(['painted-cube','cube-layers','cube-edges','cuboid-edge-sum','cuboid-vertices','sp-cube-edges','sp-cuboid-volume','sp-cuboid-edge-sum','sp-shared-faces','sp-cube-volume','open-cube-opposite','open-cuboid-diagonal','open-cube-faces','open-box-edge-sum']),
 clock:new Set(['clock-hour','cyclic-clock','clock-drift','elapsed-minutes','time-duration-hours','time-end-hour','clock-offset','nt-clock','clock']),
 number_line:new Set(['reflection-position','number-line','number-line-distance','nt-distance-multiples','temperature-difference','fence-posts-segments']),
 matchsticks:new Set(['shared-matchsticks']),bar_chart:new Set(['data-difference']),
 table:new Set(['balance','route','cycle-count','balance-sum','pair-weights','shared-centre','inverse-pyramid','table-coordinate','route-branches','route-displacement','path-choice','two-step-machine','weighted-shares','equalise-transfer','heads-legs','overlap-count','token-value','nested-cups','displaced-water','symbol-value','machine-double-plus','same-total-transfer','table-total','route-choices','order-cards','pair-sums','fence-intervals','scale-map','route-manhattan','arithmetic-sequence-next','arithmetic-sequence-missing','doubling-sequence','set-union','favourable-count'])
});
export function visualKind(family){const f=String(family||'').toLowerCase();for(const[k,set]of Object.entries(VISUAL_KIND_BY_FAMILY))if(set.has(f))return k;if(f.includes('clock'))return'clock';if(f.includes('number-line'))return'number_line';if(f.includes('matchstick'))return'matchsticks';if(f.startsWith('grid-'))return'grid';if(f.includes('table')||f.includes('balance'))return'table';return null}
export const isVisualFamily=f=>visualKind(f)!==null;
export function visualTargetFull(contestId,grade,stage='1'){grade=Number(grade);contestId=String(contestId);if(contestId==='alfik')return grade>=1&&grade<=3?3:grade>=4&&grade<=8?2:0;if(contestId==='kangur')return grade===2?8:grade<=4?10:grade<=6?10:grade<=8?9:0;if(contestId==='leon')return({1:3,2:2,3:1,6:2})[grade]||0;if(contestId==='olimpus')return({4:11,5:9,6:10,7:3,8:2})[grade]||0;if(contestId==='puchacz'){const s=(String(stage).match(/[123]/)||['1'])[0],rows={1:{1:5,2:6,3:5},2:{1:5,2:7,3:5},3:{1:6,2:4,3:2}};return rows[s]?.[grade]||0}return 0}
export function scaledVisualTarget(contestId,grade,stage,count,fullCount){if(count<5||!fullCount)return 0;const full=visualTargetFull(contestId,grade,stage);return full?Math.max(1,Math.min(count,Math.ceil(count*full/fullCount))):0}
const nums=s=>[...String(s||'').matchAll(/-?\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(',','.'))).filter(Number.isFinite).slice(0,8);
const clean=n=>Number.isInteger(n)?String(n):String(n);
// Owner review 2026-11-11: only diagrams that faithfully draw what the task states and do not reveal the
// answer. Generic fillers (lists of numbers from the text, blank shapes, cube nets, matchstick text,
// grids with guessed or clamped sizes, axes spanning the result) were misleading and are gone.
export function sourceVisual(contestId,family,values={},prompt=''){const kind=visualKind(family);if(!kind)return null;
 const v=values||{},num=k=>Number(v[k]),text=String(prompt||''),fits=(...xs)=>xs.every(x=>Number.isInteger(x)&&x>=2&&x<=8);
 const time=text.match(/(\d{1,2}):(\d{2})/);
 if(kind==='clock'){
  if(time)return{type:'clock',title:'Godzina podana w zadaniu',hours:Number(time[1]),minutes:Number(time[2])};
  const ns=nums(text);
  if(family==='clock-offset'&&ns.length>=2)return{type:'table',title:'Odchylenia obu zegarów',headers:['Zegar','Odchylenie'],rows:[['Pierwszy','+'+clean(ns[0])+' min'],['Drugi','-'+clean(ns[1])+' min']]};
  return null;
 }
 if(family==='grid-complement'&&fits(num('n')))return{type:'grid',title:'Plansza przed wyjęciem pól',rows:num('n'),cols:num('n'),filledCells:[]};
 if(family==='cross-stripes'&&fits(num('r'),num('col')))return{type:'grid',title:'Plansza przed zamalowaniem',rows:num('r'),cols:num('col'),filledCells:[]};
 if(family==='grid-two-dimensional'&&fits(num('r'),num('c2')))return{type:'grid',title:'Siatka z treści zadania',rows:num('r'),cols:num('c2'),filledCells:[]};
 if(family==='number-line'){const m=text.match(/stoi na liczbie (\d+)\. Przesunięto go o (\d+)/);if(!m)return null;const a=Number(m[1]),b=Number(m[2]);
  return{type:'number_line',title:'Pozycja startowa pionka',min:0,max:a+b+1,step:1,points:{start:a}}}
 if(family==='reflection-position'&&Number.isInteger(num('x'))&&Number.isInteger(num('mirror'))){const x=num('x'),m=num('mirror');
  return{type:'number_line',title:'Punkt A i środek odbicia',min:0,max:2*m-x+1,step:1,points:{A:x,'środek':m}}}
 if(family==='number-line-distance'&&Number.isInteger(num('x'))&&Number.isInteger(num('y')))
  return{type:'number_line',title:'Punkty A i B na osi',min:num('x')-1,max:num('y')+1,step:1,points:{A:num('x'),B:num('y')}};
 if(family==='table-sum'&&['a','b','c'].every(k=>Number.isInteger(num(k))))
  return{type:'table',title:'Tabela z treści zadania',headers:['Wartość','Liczba'],rows:[['pierwsza',String(num('a'))],['druga',String(num('b'))],['trzecia',String(num('c'))]]};
 if(family==='data-difference'&&Number.isInteger(num('high'))&&Number.isInteger(num('a')))
  return{type:'bar_chart',title:'Wykres z treści zadania',categories:['pierwsza','druga'],values:[num('high'),num('a')],yMax:num('high')};
 if(family==='overlap-count'&&Number.isInteger(num('first'))&&Number.isInteger(num('second'))&&Number.isInteger(num('both'))&&/plastyczn/i.test(text)&&/teatraln/i.test(text))
  return{type:'table',title:'Liczebność kół zainteresowań',headers:['Koło','Liczba osób'],rows:[['Plastyczne',String(num('first'))],['Teatralne',String(num('second'))],['Oba koła',String(num('both'))]]};
 return null;
}
