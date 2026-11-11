import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,instantiate,leonProfile,random32,selectLeon} from './leon-core.js';

// Independent answer formulas for the grade 4-8 families (audit 2026-11-10, task 1).
const gcd=(x,y)=>y?gcd(y,x%y):x;
const F={'multiply-two-digit':(a,b)=>a*b,'exact-division':a=>a,'order-operations-three':(a,b,c)=>a+b*c-b,
 'fraction-of-amount':a=>a,'three-quarters':a=>3*a,'km-to-m':(a,b)=>1000*a+b,'kg-to-g':(a,b)=>1000*a+b,
 'hours-to-minutes':(a,b)=>60*a+b,'zloty-to-grosze':(a,b)=>100*a+b,'rectangle-area':(a,b)=>a*b,
 'square-area-from-perimeter':a=>a*a,'multiples-in-range':(a,b,c)=>Math.floor((a*b+c)/a),'change-from-hundred':(a,b)=>100-a*b,
 'average-three':(a,b)=>((a-b)+(a+2*b)+(a-b))/3,'rectangle-missing-side':(a,b)=>b,
 'percent-discount':(a,b)=>10*a-10*a*b/10,'percent-increase':(a,b)=>10*a+10*a*b/10,'what-percent':(a,b)=>10*b,
 'lcm-two':(a,b)=>a*b/gcd(a,b),'triangle-third-angle':(a,b)=>180-a-b,'supplementary-angle':a=>180-a,
 'cuboid-volume':(a,b,c)=>a*b*c,'cube-surface':a=>6*a*a,'speed-distance':(a,b)=>a*b,'speed-time':(a,b)=>b,
 'scale-plan':(a,b)=>a*b,'linear-equation':(a,b,c)=>c,'expression-value':(a,b,c)=>c*a+b,'age-times':a=>a,
 'consecutive-three-sum':a=>a,'power-cube':a=>a**3,'negative-temperature':(a,b)=>b-a,'integer-sum':(a,b)=>b-a,
 'trapezoid-area':(a,b,c)=>(a+b)*c,'parallelogram-area':(a,b)=>a*b,'cuboid-edge-sum':(a,b,c)=>4*(a+b+c),
 'handshake-matches':a=>a*(a-1)/2,'direct-proportion':(a,b,c)=>b*c,'deposit-interest':(a,b)=>a*b,
 'inverse-proportion':(a,b,c)=>a*c,'mean-new-value':(a,b)=>(b+1)*(a+1)-a*b,'percent-whole':a=>10*a,
 'polygon-angle-sum':a=>(a-2)*180,'polygon-diagonals':a=>a*(a-3)/2,'square-root-perfect':a=>a,
 'arithmetic-nth-term':(a,b,c)=>a+(c-1)*b,'probability-percent':a=>5*a,'difference-of-squares':(a,b)=>a*a-b*b,
 'pythagoras-3-4-5':a=>Math.hypot(3*a,4*a),'pythagoras-5-12-13':a=>Math.hypot(5*a,12*a)};

test('grade 4-8 families have independently checked answers and clean Polish text',()=>{
 const added=catalog.bank.filter(f=>Object.hasOwn(F,f[0]));
 assert.equal(added.length,Object.keys(F).length);
 for(const f of added)for(let g=f[3];g<=8;g++){assert(f[3]>=4&&leonProfile(g).familyIds.includes(f[0]),`${f[0]} grade ${g}`);
  for(const level of [-1,0,1])for(let s=0;s<20;s++){const q=instantiate(f,g,random32(s*9+g),level),{a,b,c}=q.values;
   assert.equal(q.answer,F[f[0]](a,b,c),`${f[0]} ${JSON.stringify(q.values)}`);
   assert(!/[{}]/.test(q.prompt+q.solution));
   assert(!/\b([2-4]|[2-9][2-4]) (meczów|przekątnych|lat)\b/.test(q.prompt+q.solution),q.prompt+q.solution)}}
});

test('older LEON grades are built mostly from grade-appropriate families',()=>{
 const min=Object.fromEntries(catalog.bank.map(f=>[f[0],f[3]]));
 const floor={4:0.3,5:0.45,6:0.75,7:0.8,8:0.8};
 for(let g=4;g<=8;g++){assert(leonProfile(g).familyIds.filter(id=>min[id]>=4).length>=15);
  for(let seed=0;seed<40;seed++){const qs=selectLeon(g,leonProfile(g).count,seed);
   assert(qs.filter(q=>min[q.family]>=4).length/qs.length>=floor[g],`grade ${g} seed ${seed}`)}}
 for(const g of [1,2])assert(leonProfile(g).familyIds.every(id=>min[id]<=2));
 assert(leonProfile(3).familyIds.every(id=>min[id]<=3)&&leonProfile(3).familyIds.filter(id=>min[id]===3).length>=16);
});
