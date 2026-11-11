import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,instantiate,kangurProfile,random32,selectKangur} from './kangur-core.js';

// Independent answer formulas for the Beniamin/Kadet families (audit 2026-11-10, task 1).
const gcd=(x,y)=>y?gcd(y,x%y):x,lcm=(x,y)=>x*y/gcd(x,y);
const F={'chocolate-part-left':(a,b)=>a*b-a,'hour-hands-angle':a=>30*a,'quadrilateral-missing-angle':(a,b,c)=>360-a-b-c,
 'small-cubes-in-cube':a=>a**3,'multiples-of-six':(a,b,c)=>Math.floor((6*a+c)/6),'ages-years-ago':(a,b,c)=>a+b+12-3*c,
 'codes-without-repeat':a=>a*(a-1),'speed-in-minutes':(a,b,c)=>12*a*15*c/60,'page-digits':a=>9+2*(a-9),
 'squares-row-perimeter':(a,b)=>2*a*(b+1),'consecutive-even-sum':a=>2*a+6,'pens-notebooks-price':a=>a,'gauss-sum':a=>a*(a+1)/2,
 'digit-sum-two-digit':a=>a,'two-digit-multiples':a=>Math.floor(99/a)-Math.floor(9/a),'both-colours-guarantee':(a,b)=>Math.max(a,b)+1,
 'two-pumps':(a,b,c)=>Math.round(1/(1/(c*(b+1))+1/(b*c*(b+1)))),'triangle-half-rectangle':(a,b)=>a*b,'painted-two-faces':a=>12*a,
 'mother-times-older':(a,b,c)=>(b*(a+c)-(a*b+c))/(b-1),'squares-in-board':a=>a*(a+1)*(2*a+1)/6,'knights-circle':a=>a,
 'squares-circles-scale':(a,b,c)=>3*c,'max-product':a=>a*a,'square-of-sum':(a,b)=>(a+b)**2,'rectangle-diagonal-345':a=>Math.hypot(3*a,4*a),
 'sum-difference-system':(a,b)=>a+b,'integers-between':(a,b)=>a+b-1,'square-area-from-diagonal':a=>(2*a)**2/2,'meeting-time':(a,b,c)=>c,
 'solution-percent':(a,b,c)=>100*a*c/(20*a),'rhombus-area':(a,b)=>a*b,'percent-twice':(a,b)=>100-(10-a)*(10-b),
 'regular-polygon-angle':(a,b)=>180-360/(3*b),'last-digit-power-three':(a,b,c)=>Number(3n**BigInt(4*a+c)%10n),'notch-perimeter':(a,b)=>2*(a+b),
 'reverse-digits-sum':(a,b)=>a+b,'train-tunnel':a=>a,'odd-numbers-sum':a=>a*a,'average-after-removal':(a,b,c)=>(b+2)*a-(b+1)*(a-c),
 'lattice-paths':(a,b)=>(b+2)*(b+1)/2,'midpoint-triangle-area':a=>a,
 'three-digit-digit-sum':a=>{let n=0;for(let x=100;x<1000;x++)if([...String(x)].reduce((s,d)=>s+Number(d),0)===a)n++;return n},
 'common-remainder':(a,b,c)=>{const l=lcm(a,a+b);for(let n=(c-1)*l+2;;n++)if(n%a===1&&n%(a+b)===1)return n},
 'half-past-angle':a=>Math.abs(30*a+15-180),'equation-both-sides':(a,b,c)=>c,'ratio-rectangle-area':(a,b)=>a*a*b,
 'factorial-zeros':a=>Math.floor(a/5)+Math.floor(a/25)};

test('Beniamin/Kadet families have independently checked answers',()=>{
 const added=catalog.bank.filter(f=>Object.hasOwn(F,f[0]));assert.equal(added.length,48);
 for(const f of added)for(let g=f[3];g<=8;g++){assert(kangurProfile(g).familyIds.includes(f[0]),`${f[0]} ${g}`);
  for(const level of [-1,0,1])for(let s=0;s<15;s++){const q=instantiate(f,g,f[1]+2,random32(s*13+g),level),{a,b,c}=q.values;
   assert.equal(q.answer,F[f[0]](a,b,c),`${f[0]} ${JSON.stringify(q.values)}`);assert(!/[{}]/.test(q.prompt+q.solution))}}
});

test('Beniamin and Kadet papers are mostly built from grade 5+ families',()=>{
 const min=Object.fromEntries(catalog.bank.map(f=>[f[0],f[3]])),pts=Array.from({length:30},(_,i)=>3+Math.floor(i/10));
 for(const g of [5,6,7,8])for(let seed=0;seed<30;seed++){const qs=selectKangur(g,pts,seed);
  assert(qs.filter(q=>min[q.family]>=5).length>=19,`grade ${g} seed ${seed}`);
  if(g>=7)assert(qs.filter(q=>min[q.family]>=7).length>=5,`kadet ${seed}`)}
 assert(kangurProfile(2).familyIds.every(id=>min[id]===2));
 for(const g of [3,4])assert(kangurProfile(g).familyIds.filter(id=>min[id]===3).length===24);
});
