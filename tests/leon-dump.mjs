import {catalog,instantiate,random32} from '../web/src/leon-core.js';
for(const grade of [1,2,5,8])for(const level of [-1,0,1])for(let seed=0;seed<100;seed++)
 for(const f of catalog.bank.filter(x=>grade>=x[3])) console.log(JSON.stringify({grade,level,seed,...instantiate(f,grade,random32(seed),level)}));
