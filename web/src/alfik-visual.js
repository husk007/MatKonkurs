import { normalizeVisual } from './visual.js';
export function alfikVisual(item){
 const v=item.values||{},n=(k,d=0)=>Number(v[k]??d),kind=item.visualKind;
 const cells=(rows,cols,fn)=>{const out=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(fn(r,c))out.push([r,c]);return out};
 let raw=null;
 if(kind==='grid-rectangle'){const rows=Math.max(2,Math.min(8,n('a'))),cols=Math.max(2,Math.min(8,n('b')));raw={type:'grid',title:'Układ kropek',rows,cols,filledCells:cells(rows,cols,()=>true)}}
 else if(kind==='grid-hole'){const rows=Math.max(3,Math.min(8,n('rows'))),cols=Math.max(3,Math.min(8,n('cols')));raw={type:'grid',title:'Po usunięciu zewnętrznego brzegu',rows,cols,filledCells:cells(rows,cols,(r,c)=>r>0&&c>0&&r<rows-1&&c<cols-1)}}
 else if(kind==='checkerboard'){const s=Math.max(3,Math.min(7,n('side')));raw={type:'grid',title:'Czarne pola planszy',rows:s,cols:s,filledCells:cells(s,s,(r,c)=>(r+c)%2===0)}}
 else if(kind==='layer-grid'){const rows=Math.max(2,Math.min(8,n('a'))),cols=Math.max(2,Math.min(8,n('b')));raw={type:'grid',title:'Jedna pozostawiona warstwa',rows,cols,filledCells:cells(rows,cols,()=>true)}}
 else if(kind==='cross-grid'){const arm=Math.max(1,Math.min(3,n('a'))),s=arm*2+1;raw={type:'grid',title:'Krzyż z pól',rows:s,cols:s,filledCells:cells(s,s,(r,c)=>r===arm||c===arm)}}
 else if(kind==='square-grid'){const s=Math.max(2,Math.min(8,n('side')));raw={type:'grid',title:'Powiększony kwadrat kropek',rows:s,cols:s,filledCells:cells(s,s,()=>true)}}
 else if(kind==='expanded-grid'){const rows=Math.max(2,Math.min(8,n('a')+1)),cols=Math.max(2,Math.min(8,n('b')+1));raw={type:'grid',title:'Stary prostokąt i nowy rząd z kolumną',rows,cols,filledCells:cells(rows,cols,(r,c)=>r<rows-1&&c<cols-1)}}
 else if(kind==='border-grid'){const s=Math.max(3,Math.min(8,n('side')));raw={type:'grid',title:'Pola na zewnętrznym brzegu',rows:s,cols:s,filledCells:cells(s,s,(r,c)=>r===0||c===0||r===s-1||c===s-1)}}
 else if(kind==='number-line')raw={type:'number_line',title:'Dwa jednakowe skoki',min:n('a'),max:n('end'),step:(n('end')-n('a'))/2,points:{start:n('a'),koniec:n('end')}};
 else if(kind==='rectangle')raw={type:'polygon',title:'Prostokąt z danych',shape:'rectangle',labels:{top:`${n('a',n('width',2))} cm`,left:`${n('b',n('height',2))} cm`}};
 else if(kind==='triangle')raw={type:'polygon',title:'Trzeci bok jest niewiadomą',shape:'triangle',labels:{top:`${n('a')} cm`,left:`${n('b')} cm`}};
 else if(kind==='clock')raw={type:'clock',title:'Wskazanie zegara',hours:Math.max(1,Math.min(12,n('hour',1))),minutes:30};
 else if(kind==='matchsticks')raw={type:'matchsticks',title:'Łańcuch kwadratów',text:'□'+ '─□'.repeat(Math.max(1,Math.min(8,n('a'))))};
 else if(kind==='dice-table')raw={type:'table',title:'Dane z rzutów',headers:['Rzut / suma','Wartość'],rows:[['pierwszy',String(n('a'))],['łącznie',String(n('sum'))],['szukany','?']]};
 else if(kind==='symbol-table')raw={type:'table',title:'Wartości symboli',headers:['Dane','Wartość'],rows:[['pierwszy parametr',String(n('a'))],['drugi parametr',String(n('b'))]]};
 else if(kind==='balance-table')raw={type:'table',title:'Dwa ważenia',headers:['Układ','Masa'],rows:[['2 walce',`${n('aa')} g`],['walec + stożek',`${n('ab')} g`]]};
 else if(kind==='color-bars')raw={type:'bar_chart',title:'Liczba pól przed przemalowaniem',categories:['czerwone','niebieskie'],values:[n('red'),n('a')],yMax:Math.max(n('red'),n('a'))};
 else if(kind==='polygon')raw={type:'polygon',title:'Schemat wielokąta',shape:'triangle',labels:{top:`${n('a')} boków`}};
 else if(kind==='table')raw={type:'table',title:'Dane bryły',headers:['Parametr','Wartość'],rows:[['liczba boków podstawy',String(n('a'))],['liczba ścian',n('faces')?String(n('faces')):'—']]};
 return raw?normalizeVisual(raw):null;
}