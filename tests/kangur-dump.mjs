import {catalog,instantiate,random32} from '../web/src/kangur-core.js';
// One hundred seeds per category, every admitted recipe, all three requested levels.
for(const grade of [2,3,5,7])for(const level of [-1,0,1])for(let seed=0;seed<100;seed++)
 for(const f of catalog.bank.filter(x=>grade>=x[3])){
 const q=instantiate(f,grade,3+f[1]-1,random32(seed),level);
 console.log(JSON.stringify({grade,level,seed,...q}));
 }
