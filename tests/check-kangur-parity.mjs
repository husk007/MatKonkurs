import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {catalog,instantiate,random32} from '../web/src/kangur-core.js';
let n=0;
for(const line of readFileSync(process.argv[2],'utf8').trim().split('\n')){
 const [g,l,s,id,a,o,p,sol]=line.split('\t');const f=catalog.bank.find(f=>f[0]===id),q=instantiate(f,+g,f[1]+2,random32(+s),+l);
 assert.equal(q.answer,+a);assert.equal(q.options.join(','),o);assert.equal(q.prompt,p);assert.equal(q.solution,sol);n++;
}
console.log(`PASS ${n} Kotlin/JavaScript parity cases: answers, choices, prompts and solutions`);
