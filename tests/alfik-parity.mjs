import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {catalog,instantiate,random32} from '../web/src/alfik-core.js';
let lines=[];
for(let grade=1;grade<=8;grade++)for(const f of catalog.families.filter(f=>f.grades.includes(grade)))for(const level of [-1,0,1])for(const seed of [1,17,99,2147483647,4294967295]){
 const q=instantiate(f,grade,f.tier+2,random32(seed),level);
 lines.push([grade,f.id,level,seed,q.answer,q.options.join(','),q.prompt,q.solution,q.difficulty].join('\t'));
}
assert.equal(lines.join('\n')+'\n',readFileSync(process.argv[2],'utf8'),'Android core / JS core divergence');
console.log('PASS',lines.length,'Kotlin/JavaScript parameter, text, options and answer parity cases');
const math=[];
for(let grade=1;grade<=8;grade++)for(const f of catalog.families.filter(f=>f.grades.includes(grade)))for(const level of [-1,0,1])for(let seed=1;seed<=50;seed++){
 const q=instantiate(f,grade,f.tier+2,random32(seed),level);math.push(JSON.stringify({family:q.family,prompt:q.prompt,answer:q.answer,grade,level,seed}));
}
writeFileSync(process.argv[3],math.join('\n')+'\n');
