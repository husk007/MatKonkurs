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
export function sourceVisual(contestId,family,values={},prompt=''){const kind=visualKind(family);if(!kind)return null;const ns=nums(prompt),vs=Object.values(values||{}).filter(Number.isFinite).map(Number),title='Autorski schemat do zadania';
 if(kind==='clock'){
  const m=String(prompt).match(/(\d{1,2}):(\d{2})/);
  if(m)return{type:'clock',title:'Godzina podana w zadaniu',hours:Number(m[1]),minutes:Number(m[2])};
  if(family==='clock-offset'&&ns.length>=2)return{type:'table',title:'Odchylenia obu zegarów',headers:['Zegar','Odchylenie'],rows:[['Pierwszy','+'+clean(ns[0])+' min'],['Drugi','-'+clean(ns[1])+' min']]};
  return{type:'polygon',title:'Symbol zegara bez wymyślonej godziny',shape:'circle',labels:{}};
}
 if(kind==='number_line'){
  const all=[...new Set([...vs,...ns])].slice(0,6);
  const lo=Math.floor(Math.min(...(all.length?all:[0]))-1),hi=Math.ceil(Math.max(...(all.length?all:[10]))+1);
  const start=String(prompt).match(/(?:zaczynamy w punkcie|stoi na liczbie|od liczby)\s*(-?\d+(?:[.,]\d+)?)/iu);
  const n=start?Number(start[1].replace(',','.')):null;
  return{type:'number_line',title:'Oś liczbowa',min:lo,max:hi<=lo?lo+10:hi,step:1,
    points:n!==null&&n>=lo&&n<=hi?{start:n}:{}};
}
 if(kind==='grid'){
  const pick=(...keys)=>keys.map(k=>Number(values?.[k])).find(Number.isInteger);
  const bound=n=>Math.max(2,Math.min(8,n||4));
  const rows=family==='growing-rectangle'?3:family==='grid-complement'?
    bound(pick('n')):bound(pick('r','rows','a')||Math.trunc(ns[0]));
  const cols=family==='growing-rectangle'?4:family==='grid-complement'||family==='triangular-rows'?
    rows:bound(pick('col','cols','c2','b')||Math.trunc(ns[1])||rows);
  const filled=[];
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){
    const show=family==='grid-border'?(r===0||k===0||r===rows-1||k===cols-1):
      family==='growing-rectangle'?true:family==='triangular-rows'?k<=r:false;
    if(show)filled.push([r,k]);
  }
  const caption=family==='grid-complement'?'Plansza przed usunięciem pól':
    family==='grid-border'?'Pola na brzegu planszy':
    family==='growing-rectangle'?'Trzeci przykład: 3 rzędy po 4 pola':
    family==='triangular-rows'?'Układ trójkątny':'Siatka pomocnicza bez zaznaczonych pól';
  return{type:'grid',title:caption,rows,cols,filledCells:filled};
}
 if(kind==='polygon'){
  const f=String(family),shape=f.includes('triangle')||f.includes('iso')||f.includes('pythag')?'triangle':
    f.includes('square')?'square':'rectangle',labels={};
  if(f==='rectangle-perimeter'){if(ns.length)labels.top=clean(ns[0])+' cm';labels.left='? cm';}
  else if(f==='rectangle-cut'){if(ns[0]!=null)labels.top=clean(ns[0])+' cm';if(ns[1]!=null)labels.left=clean(ns[1])+' cm';}
  return{type:'polygon',title,shape,labels};
}
 if(kind==='cube_net')return{type:'cube_net',title:'Pomocnicza siatka sześcianu',faceLabels:['','','','','','']};
 if(kind==='bar_chart'){if(!ns.length)return null;const vals=ns.slice(0,6).map(Math.abs);return{type:'bar_chart',title,categories:vals.map((_,i)=>String.fromCharCode(65+i)),values:vals,yMax:Math.max(1,...vals)}}
 if(kind==='matchsticks')return{type:'matchsticks',title,text:String(prompt||'□ □ □').slice(0,100)};
 if(family==='overlap-count'&&Number.isInteger(Number(values.first))&&Number.isInteger(Number(values.second))&&Number.isInteger(Number(values.both))&&/plastyczn/i.test(prompt)&&/teatraln/i.test(prompt)){
  return{type:'table',title:'Liczebność kół zainteresowań',headers:['Koło','Liczba osób'],
    rows:[['Plastyczne',String(values.first)],['Teatralne',String(values.second)],['Oba koła',String(values.both)]]};
 }
 const rows=[...new Set(ns)].slice(0,6).map((v,i)=>['Liczba z treści '+(i+1),clean(v)]);
 return rows.length?{type:'table',title:'Liczby podane w treści',headers:['Dane','Wartość'],rows}:null;
}
