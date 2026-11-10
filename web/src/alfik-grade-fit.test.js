import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,instantiate,alfikProfile,random32,selectAlfik} from './alfik-core.js';

// Independent answer formulas for the Alfik grade 4-8 families (audit 2026-11-10, task 1).
const gcd=(x,y)=>y?gcd(y,x%y):x,lcm=(x,y)=>x*y/gcd(x,y);
const F={'even-between':(a,b)=>b-1,'rolls-price':(a,b,c)=>10*b*c,'minutes-to-seconds':(a,b)=>60*a+b,'rectangle-other-side':(a,b)=>b,
 'weekday-number':a=>(2+a)%7+1,'digit-sum-three':(a,b,c)=>a+b+c,'jug-cups':a=>a,'right-angle-split':a=>90-a,'bus-passengers':(a,b,c)=>c,
 'half-to-third':a=>2*a,'rectangle-square-same-perimeter':a=>a,'lunch-sets':(a,b,c)=>a*b*c,'truck-car-chase':(a,b,c)=>a*c,
 'division-with-remainder':(a,b,c)=>a*b+c,'train-departures':(a,b)=>(b-1)*a,'square-row-sticks':a=>3*a+1,'father-twice-older':(a,b)=>b,
 'even-two-digit-cards':a=>Math.floor(a/2)*(a-1),'cube-one-face':a=>6*a*a,'two-five-coins':a=>a,
 'clock-strikes':(a,b)=>{let s=0;for(let h=a;h<=a+b;h++)s+=h;return s},'false-statements':a=>a-1,'sequence-ten-sum':(a,b)=>10*a+45*b,
 'three-digit-rules':(a,b)=>100*a+10*(a+b)+2*a+b,'percent-of-number':(a,b,c)=>20*a*5*c/100,'negative-product':(a,b,c)=>c-a*b,
 'map-scale-km':(a,b)=>a*b,'bracket-equation':(a,b,c)=>b+c,'exterior-angle':(a,b)=>b,'ms-to-kmh':a=>5*a*3.6,'simple-interest':(a,b,c)=>a*b*c,
 'mean-of-four':(a,b,c)=>c,'pythagoras-leg':a=>Math.sqrt((13*a)**2-(5*a)**2),'apples-pears':a=>a,'isosceles-apex':a=>180-2*a,
 'price-before-raise':a=>5*a,'painters':(a,b)=>a*b,'term-twenty':(a,b)=>a+19*b,
 'divisible-or':(a,b,c)=>{const e=a+b,n=lcm(a,e)*c;let k=0;for(let i=1;i<=n;i++)if(i%a===0||i%e===0)k++;return k},
 'dice-sum-ways':a=>{let k=0;for(let x=1;x<=6;x++)for(let y=1;y<=6;y++)if(x+y===a)k++;return k},'triangular-dots':a=>a*(a+1)/2,
 'cuboid-space-diagonal':a=>Math.hypot(2*a,3*a,6*a),'salt-mixture':(a,b,c)=>b+c+10,'people-from-handshakes':a=>a,
 'three-buses':(a,b,c)=>lcm(lcm(a,b),c),'father-son-sum':(a,b,c)=>a+c,'trapezoid-midline':(a,b,c)=>a+c,
 'fewest-coins':a=>Math.floor(a/5)+Math.floor(a%5/2)+a%5%2};

test('Alfik grade 4-8 families have independently checked answers',()=>{
 const added=catalog.families.filter(f=>Object.hasOwn(F,f.id));assert.equal(added.length,48);
 for(const f of added)for(const g of f.grades){assert(alfikProfile(g).allowedFamilies.includes(f.id));
  for(const level of [-1,0,1])for(let s=0;s<15;s++){const q=instantiate(f,g,f.tier+2,random32(s*11+g),level),{a,b,c}=q.values;
   assert.equal(q.answer,Math.round(F[f.id](a,b,c)),`${f.id} ${JSON.stringify(q.values)}`);assert(!/[{}]/.test(q.prompt+q.solution))}}
});

test('Alfik grades 4-8 use mostly age-specific families, also in the 5-point block',()=>{
 const group=Object.fromEntries(catalog.families.map(f=>[f.id,f.group])),pts=Array.from({length:30},(_,i)=>3+Math.floor(i/10));
 for(let g=4;g<=8;g++){assert.equal(alfikProfile(g).allowedFamilies.filter(id=>group[id]==='common').length,12);
  for(let seed=0;seed<30;seed++){const qs=selectAlfik(g,pts,seed),own=qs.filter(q=>group[q.family]!=='common');
   assert(own.length>=18,`grade ${g} seed ${seed}: ${own.length}`)}}
});
