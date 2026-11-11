import { normalizeVisual } from './visual.js';
// Owner review 2026-11-11: a diagram must show exactly what the task states (true sizes, no clamping),
// never the answer or an intermediate step. When that is not possible, the task has no diagram.
const fits=(...xs)=>xs.every(x=>Number.isInteger(x)&&x>=2&&x<=8);
const cells=(rows,cols,fn)=>{const out=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)if(fn(r,c))out.push([r,c]);return out};
export function alfikVisual(item){
 const v=item.values||{},n=k=>Number(v[k]),f=item.family;let raw=null;
 if(f==='rectangular-dots'&&fits(n('a'),n('b')))raw={type:'grid',title:'Układ kropek',rows:n('a'),cols:n('b'),filledCells:cells(n('a'),n('b'),()=>true)};
 else if(f==='grid-hole'&&fits(n('rows'),n('cols')))raw={type:'grid',title:'Plansza przed usunięciem brzegu',rows:n('rows'),cols:n('cols'),filledCells:[]};
 else if(f==='odd-grid-weight'&&fits(n('side')))raw={type:'grid',title:'Czarne pola szachownicy',rows:n('side'),cols:n('side'),filledCells:cells(n('side'),n('side'),(r,c)=>(r+c)%2===0)};
 else if(f==='layer-removal'&&fits(n('a'),n('b')))raw={type:'grid',title:'Jedna warstwa (widok z góry)',rows:n('a'),cols:n('b'),filledCells:cells(n('a'),n('b'),()=>true)};
 else if(f==='cross-arm-count'&&Number.isInteger(n('a'))&&n('a')>=1&&n('a')<=3){const s=2*n('a')+1;raw={type:'grid',title:'Krzyżyk z pól',rows:s,cols:s,filledCells:cells(s,s,(r,c)=>r===n('a')||c===n('a'))}}
 else if(f==='next-square-array'&&fits(n('side')-1))raw={type:'grid',title:'Obecny kwadrat kropek',rows:n('side')-1,cols:n('side')-1,filledCells:cells(n('side')-1,n('side')-1,()=>true)};
 else if(f==='grid-new-row-column'&&fits(n('a')+1,n('b')+1))raw={type:'grid',title:'Stary prostokąt (zamalowany) i dodany rząd z kolumną',rows:n('a')+1,cols:n('b')+1,filledCells:cells(n('a')+1,n('b')+1,(r,c)=>r<n('a')&&c<n('b'))};
 else if(f==='rectangular-repeated-border'&&fits(n('side')))raw={type:'grid',title:'Kwadratowa plansza',rows:n('side'),cols:n('side'),filledCells:[]};
 else if(f==='equal-jumps')raw={type:'number_line',title:'Start i meta pionka',min:n('a'),max:n('end'),step:1,points:{start:n('a'),meta:n('end')}};
 else if(f==='four-side-frame')raw={type:'polygon',title:'Prostokątna ramka',shape:'rectangle',labels:{top:`${n('a')} cm`,left:`${n('b')} cm`}};
 else if(f==='opposite-equal-sides')raw={type:'polygon',title:'Prostokątna ramka',shape:'rectangle',labels:{top:`${n('a')} cm`,left:'? cm'}};
 else if(f==='gcd-tiling')raw={type:'polygon',title:'Prostokąt do wyklejenia',shape:'rectangle',labels:{top:`${n('width')} cm`,left:`${n('height')} cm`}};
 else if(f==='triangle-largest-integer')raw={type:'polygon',title:'Trzeci bok jest niewiadomą',shape:'triangle',labels:{top:`${n('a')} cm`,left:`${n('b')} cm`}};
 else if(f==='clock-angle-half-hour')raw={type:'clock',title:'Wskazanie zegara',hours:n('hour'),minutes:30};
 else if(f==='shared-square-chain'&&Number.isInteger(n('a'))&&n('a')>=1&&n('a')<=8)raw={type:'matchsticks',title:'Łańcuch kwadratów',text:'□'+'─□'.repeat(n('a')-1)};
 else if(f==='missing-die'||f==='three-dice-equal')raw={type:'table',title:'Dane z rzutów',headers:['Rzut / suma','Wartość'],rows:[['pierwszy rzut',String(n('a'))],['razem',String(n('sum'))],['szukany','?']]};
 else if(f==='known-pair-symbol')raw={type:'table',title:'Wartości symboli',headers:['Symbol','Wartość'],rows:[['gwiazda',String(n('a'))],['koło',String(n('b'))]]};
 else if(f==='two-balances')raw={type:'table',title:'Dwa ważenia',headers:['Na wadze','Masa'],rows:[['2 walce',`${n('aa')} g`],['walec + stożek',`${n('ab')} g`]]};
 else if(f==='recolor-equality')raw={type:'bar_chart',title:'Liczba pól przed przemalowaniem',categories:['czerwone','niebieskie'],values:[n('red'),n('a')],yMax:Math.max(n('red'),n('a'))};
 else if(f==='prism-edges')raw={type:'table',title:'Dane bryły',headers:['Parametr','Wartość'],rows:[['liczba boków podstawy',String(n('a'))]]};
 else if(f==='prism-vertices-faces')raw={type:'table',title:'Dane bryły',headers:['Parametr','Wartość'],rows:[['liczba ścian',String(n('faces'))]]};
 return raw?normalizeVisual(raw):null;
}
