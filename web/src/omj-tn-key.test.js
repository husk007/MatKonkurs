import test from 'node:test';
import assert from 'node:assert/strict';
import {selectOmjTest} from './omj-core.js';

// Audit 2026-11-10 (task 2): the OMJ T/N key was 70% "TNT"; a fixed guess scored ~12/15.
const mod=(x,d)=>((x%d)+d)%d;
function truthOf(text,ans){let m;
 if((m=/^Wynik jest równy (-?\d+)\.$/.exec(text)))return ans===Number(m[1]);
 if((m=/^Wynik jest większy od (-?\d+)\.$/.exec(text)))return ans>Number(m[1]);
 if((m=/^Wynik jest mniejszy od (-?\d+)\.$/.exec(text)))return ans<Number(m[1]);
 if(text==='Wynik jest liczbą parzystą.')return mod(ans,2)===0;
 if(text==='Wynik jest liczbą nieparzystą.')return mod(ans,2)===1;
 if((m=/^Wynik jest podzielny przez (\d+)\.$/.exec(text)))return mod(ans,Number(m[1]))===0;
 if((m=/^Reszta z dzielenia wyniku przez (\d+) jest równa (\d+)\.$/.exec(text)))return ans>=0&&ans%Number(m[1])===Number(m[2]);
 if((m=/^Suma cyfr wyniku wynosi (\d+)\.$/.exec(text)))return [...String(ans)].reduce((s,c)=>s+Number(c),0)===Number(m[1]);
 if(text==='Wynik jest liczbą pierwszą.'){if(ans<2)return false;for(let d=2;d*d<=ans;d++)if(ans%d===0)return false;return true}
 if(text==='Wynik jest kwadratem liczby całkowitej.')return ans>=0&&Number.isInteger(Math.sqrt(ans));
 throw Error('Nieznane stwierdzenie: '+text)}

test('every OMJ statement is true exactly when the key says T',()=>{
 for(let g=6;g<=8;g++)for(let seed=0;seed<300;seed++)for(const q of selectOmjTest(g,15,seed*31+g))
  q.statements.forEach((s,i)=>assert.equal(truthOf(s,q.answer),q.truth[i],`${q.family} ans=${q.answer}: ${s}`));
});

test('OMJ T/N patterns are balanced and no fixed guess pays off',()=>{
 const patterns=new Map(),kinds=new Set();let items=0,trues=[0,0,0];
 for(let g=6;g<=8;g++)for(let seed=0;seed<400;seed++)for(const q of selectOmjTest(g,15,seed*17+g)){
  items++;const key=q.truth.map(t=>t?'T':'N').join('');patterns.set(key,(patterns.get(key)||0)+1);
  q.truth.forEach((t,i)=>{if(t)trues[i]++});q.statements.forEach(s=>kinds.add(s.replace(/-?\d+/g,'#')))}
 assert.equal(patterns.size,8);
 for(const [k,n] of patterns)assert(n/items>0.10&&n/items<0.15,`${k}: ${(100*n/items).toFixed(1)}%`);
 for(const t of trues)assert(t/items>0.46&&t/items<0.54);
 // Best fixed strategy (most common pattern) now scores about 1/8 of full-credit items.
 assert(Math.max(...patterns.values())/items<0.15);
 assert(kinds.size>=10,'statements are varied');
});
