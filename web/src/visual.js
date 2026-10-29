export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Refuse implicit numeric coercion: null, booleans and empty text are not coordinates.
const finite=(n,min,max)=>{
 const valid=typeof n==='number'||(typeof n==='string'&&
   /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(n.trim()));
 if(!valid)return null;
 const value=Number(n);
 return Number.isFinite(value)&&value>=min&&value<=max?value:null;
};
// Labels are model output: never turn null, objects or booleans into visible text.
const visualLabel=(value,max,required=false,allowNumber=false)=>{
 if(typeof value!=='string'&&!(allowNumber&&typeof value==='number'&&Number.isFinite(value)))
  throw Error('Nieprawidłowy opis grafiki.');
 const text=String(value);
 if(text.length>max)throw Error('Za długi opis grafiki.');
 if(required&&!text.trim())throw Error('Pusty opis grafiki.');
 return text;
};
export function normalizeVisual(raw){
 if(raw==null)return null;if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Nieprawidłowa grafika zadania.');
 const type=String(raw.type||'');if(!['grid','clock','number_line','polygon','bar_chart','table','matchsticks','cube_net'].includes(type))throw Error('Nieobsługiwany typ grafiki.');
 const allowed={
  grid:['type','title','rows','cols','filledCells'],clock:['type','title','hours','minutes'],
  number_line:['type','title','min','max','step','points'],polygon:['type','title','shape','labels'],
  bar_chart:['type','title','categories','values','yMax'],table:['type','title','headers','rows'],
  matchsticks:['type','title','text'],cube_net:['type','title','faceLabels']
 }[type];
 if(Object.keys(raw).some(k=>!allowed.includes(k)))throw Error('Niedozwolone pole grafiki.');
 const title=raw.title===undefined?'':visualLabel(raw.title,120);const out={type,title};
 if(type==='grid'){
  const rows=finite(raw.rows,2,8),cols=finite(raw.cols,2,8);if(!Number.isInteger(rows)||!Number.isInteger(cols))throw Error('Nieprawidłowa siatka.');
  if(raw.filledCells!==undefined&&!Array.isArray(raw.filledCells))throw Error('Nieprawidłowe pola siatki.');const cells=raw.filledCells??[];if(cells.length>64)throw Error('Za duża siatka.');
  out.rows=rows;out.cols=cols;out.filledCells=cells.map(c=>{if(!Array.isArray(c)||c.length!==2||!Number.isInteger(c[0])||!Number.isInteger(c[1])||c[0]<0||c[0]>=rows||c[1]<0||c[1]>=cols)throw Error('Nieprawidłowe pole.');return[c[0],c[1]]});
 } else if(type==='clock'){
  const hours=finite(raw.hours,0,23),minutes=finite(raw.minutes,0,59);if(!Number.isInteger(hours)||!Number.isInteger(minutes))throw Error('Nieprawidłowy zegar.');out.hours=hours;out.minutes=minutes;
 } else if(type==='number_line'){
  const min=finite(raw.min,-10000,10000),max=finite(raw.max,-10000,10000),step=finite(raw.step,0.0001,10000);if(min===null||max===null||step===null||max<=min)throw Error('Nieprawidłowa oś.');out.min=min;out.max=max;out.step=step;
  if(raw.points!==undefined&&(!raw.points||typeof raw.points!=='object'||Array.isArray(raw.points)))throw Error('Nieprawidłowe punkty osi.');const pts=raw.points??{};out.points={};for(const [k,v] of Object.entries(pts)){if(Object.keys(out.points).length>=8)throw Error('Za dużo punktów.');const n=finite(v,min,max);if(n===null||!String(k).trim()||String(k).length>20||['__proto__','constructor','prototype'].includes(k))throw Error('Nieprawidłowy punkt.');out.points[String(k)]=n}
 } else if(type==='polygon'){
  const shape=String(raw.shape||'');if(!['rectangle','triangle','square','trapezoid','circle'].includes(shape))throw Error('Nieprawidłowy wielokąt.');out.shape=shape;out.labels={};if(raw.labels!==undefined&&(!raw.labels||typeof raw.labels!=='object'||Array.isArray(raw.labels)))throw Error('Nieprawidłowe opisy wielokąta.');const labels=raw.labels??{};if(Object.keys(labels).some(k=>!['top','left'].includes(k)))throw Error('Nieprawidłowy opis wielokąta.');for(const k of ['top','left'])if(Object.hasOwn(labels,k))out.labels[k]=visualLabel(labels[k],40);
 } else if(type==='bar_chart'){
  if(!Array.isArray(raw.categories)||!Array.isArray(raw.values)||raw.categories.length!==raw.values.length||raw.values.length<1||raw.values.length>8)throw Error('Nieprawidłowy wykres.');out.categories=raw.categories.map(x=>visualLabel(x,30,true));out.values=raw.values.map(x=>{const n=finite(x,0,100000);if(n===null)throw Error('Nieprawidłowy słupek.');return n});const requestedYMax=raw.yMax===undefined?1:finite(raw.yMax,0.001,100000);
  if(requestedYMax===null)throw Error('Nieprawidłowy zakres wykresu.');
  out.yMax=Math.max(...out.values,requestedYMax);
 } else if(type==='table'){
  if(!Array.isArray(raw.headers)||!Array.isArray(raw.rows)||raw.headers.length<1||raw.headers.length>5||raw.rows.length>8)throw Error('Nieprawidłowa tabela.');out.headers=raw.headers.map(x=>visualLabel(x,60,true));out.rows=raw.rows.map(row=>{if(!Array.isArray(row)||row.length!==out.headers.length)throw Error('Nieprawidłowy wiersz.');return row.map(x=>visualLabel(x,80,false,true))});
 } else if(type==='cube_net'){if(raw.faceLabels!==undefined&&!Array.isArray(raw.faceLabels))throw Error('Nieprawidłowe opisy ścian.');const labels=raw.faceLabels??[];if(labels.length>6)throw Error('Nieprawidłowa siatka sześcianu.');out.faceLabels=labels.map(x=>visualLabel(x,20));} else { out.text=visualLabel(raw.text,120,true).trim();if(!out.text)throw Error('Pusta grafika patyczkowa.'); }
 return out;
}
function svgGrid(v){const s=28,w=v.cols*s,h=v.rows*s,cells=new Set(v.filledCells.map(c=>c.join(',')));let x=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(v.title||'Siatka')}">`;for(let r=0;r<v.rows;r++)for(let c=0;c<v.cols;c++)x+=`<rect x="${c*s+1}" y="${r*s+1}" width="${s-2}" height="${s-2}" fill="${cells.has(r+','+c)?'#315c6b':'#fff'}" stroke="#17313b"/>`;return x+'</svg>'}
function svgClock(v){const cx=80,cy=80,r=68,ma=(v.minutes*6-90)*Math.PI/180,ha=((v.hours%12+v.minutes/60)*30-90)*Math.PI/180;let t=`<svg viewBox="0 0 160 160" role="img" aria-label="${esc(v.title||'Zegar')}"><circle cx="80" cy="80" r="68" fill="#fff" stroke="#17313b" stroke-width="3"/>`;for(let i=0;i<12;i++){const a=(i*30-90)*Math.PI/180;t+=`<line x1="${cx+58*Math.cos(a)}" y1="${cy+58*Math.sin(a)}" x2="${cx+66*Math.cos(a)}" y2="${cy+66*Math.sin(a)}" stroke="#17313b"/>`;}return t+`<line x1="80" y1="80" x2="${cx+36*Math.cos(ha)}" y2="${cy+36*Math.sin(ha)}" stroke="#17313b" stroke-width="5"/><line x1="80" y1="80" x2="${cx+52*Math.cos(ma)}" y2="${cy+52*Math.sin(ma)}" stroke="#315c6b" stroke-width="3"/><circle cx="80" cy="80" r="4" fill="#17313b"/></svg>`}
export function renderVisual(raw){if(raw==null)return'';const v=normalizeVisual(raw);let body='';if(v.type==='grid')body=svgGrid(v);else if(v.type==='clock')body=svgClock(v);else if(v.type==='number_line'){const px=x=>20+(x-v.min)/(v.max-v.min)*280;body=`<svg viewBox="0 0 320 90" role="img" aria-label="${esc(v.title||'Oś liczbowa')}"><line x1="20" y1="45" x2="300" y2="45" stroke="#17313b" stroke-width="2"/>${Object.entries(v.points).map(([k,n])=>`<circle cx="${px(n)}" cy="45" r="5" fill="#315c6b"/><text x="${px(n)}" y="70" text-anchor="middle">${esc(k)}</text>`).join('')}</svg>`}else if(v.type==='polygon'){const label=`<text x="110" y="20" text-anchor="middle">${esc(v.labels.top||'')}</text><text x="23" y="82">${esc(v.labels.left||'')}</text>`;body=v.shape==='triangle'?`<svg viewBox="0 0 220 150"><polygon points="110,12 205,135 15,135" fill="#e8eff1" stroke="#17313b" stroke-width="3"/>${label}</svg>`:v.shape==='circle'?`<svg viewBox="0 0 220 150"><circle cx="110" cy="78" r="58" fill="#e8eff1" stroke="#17313b" stroke-width="3"/>${label}</svg>`:v.shape==='trapezoid'?`<svg viewBox="0 0 220 150"><polygon points="65,25 155,25 200,130 20,130" fill="#e8eff1" stroke="#17313b" stroke-width="3"/>${label}</svg>`:`<svg viewBox="0 0 220 150"><rect x="${v.shape==='square'?55:20}" y="25" width="${v.shape==='square'?110:180}" height="105" fill="#e8eff1" stroke="#17313b" stroke-width="3"/>${label}</svg>`}else if(v.type==='bar_chart'){const max=v.yMax;body=`<svg viewBox="0 0 320 160">${v.values.map((n,i)=>{const h=110*n/max;return`<rect x="${30+i*(260/v.values.length)}" y="${130-h}" width="${Math.min(45,220/v.values.length)}" height="${h}" fill="#315c6b"/><text x="${50+i*(260/v.values.length)}" y="150" text-anchor="middle">${esc(v.categories[i])}</text>`}).join('')}</svg>`}else if(v.type==='table')body=`<table class="visual-table"><thead><tr>${v.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;else if(v.type==='cube_net'){const labels=[...v.faceLabels,'1','2','3','4','5','6'].slice(0,6),cells=new Map([['0-1',0],['1-0',1],['1-1',2],['1-2',3],['1-3',4],['2-1',5]]);body='<table class="visual-table cube-net">'+[0,1,2].map(r=>'<tr>'+[0,1,2,3].map(c=>{const i=cells.get(r+'-'+c);return i===undefined?'<td></td>':'<td>'+esc(labels[i])+'</td>'}).join('')+'</tr>').join('')+'</table>'}else body=`<div class="matchsticks">${esc(v.text)}</div>`;return`<figure class="question-visual"><figcaption>${esc(v.title)}</figcaption>${body}</figure>`}