import {rotating,rotatingUnion} from './offline-rotation.js';
import {isVisualFamily,sourceVisual,scaledVisualTarget} from './source-visual.js';
import catalog from '../../shared/generation/olimpus.v1.json' with {type:'json'};
export {catalog};
export const OLIMPUS_VERSION='olimpus-sources-2026-v1';
export const OLIMPUS_AI_SKILLS=Object.freeze([...catalog.generationPolicy.aiSkills]);
const ensure=(ok,msg='Nieprawidłowe dane generatora Olimpus')=>{if(!ok)throw Error(msg)};
export function olimpusProfile(grade){
 ensure(Number.isInteger(grade)&&grade>=4&&grade<=8);
 const p=catalog.profiles.find(x=>x.grade===grade);ensure(p&&p.count===30&&p.optionCount===4&&p.durationMinutes===80&&p.startPoints===120);
 const eligible=catalog.bank.filter(f=>f[3]<=grade);ensure(eligible.length===p.eligibleFamilyCount&&eligible.length>=60);
 return p;
}
export function random32(seed){ensure(Number.isSafeInteger(seed));let s=seed>>>0;return n=>{ensure(Number.isInteger(n)&&n>0);s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor(s*n/4294967296)}}
function shuffle(xs,r){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function expression(text,v){
 const st=[],tokens=String(text).split(' ').filter(Boolean);ensure(tokens.length&&tokens.length<=120);const pop=()=>{ensure(st.length);return st.pop()};
 for(const t of tokens){let x;
  if(t==='abs')x=Math.abs(pop());
  else if(['+','-','*','/','%','min','max','gcd','lcm','pow'].includes(t)){
   const b=pop(),a=pop();
   if(t==='+')x=a+b; else if(t==='-')x=a-b; else if(t==='*')x=a*b;
   else if(t==='/'){ensure(b!==0&&a%b===0);x=a/b}
   else if(t==='%'){ensure(b>0&&a>=0);x=a%b}
   else if(t==='min')x=Math.min(a,b); else if(t==='max')x=Math.max(a,b);
   else if(t==='gcd'){let u=Math.abs(a),w=Math.abs(b);while(w)[u,w]=[w,u%w];x=u}
   else if(t==='lcm'){let u=Math.abs(a),w=Math.abs(b),aa=u,bb=w;while(w)[u,w]=[w,u%w];x=u===0?0:aa/u*bb}
   else {ensure(b>=0&&b<=10);x=1;for(let i=0;i<b;i++){x*=a;ensure(Math.abs(x)<=1e9)}}
  } else x=/^-?\d+$/.test(t)?Number(t):Object.hasOwn(v,t)?v[t]:NaN;
  ensure(Number.isSafeInteger(x)&&Math.abs(x)<=1e9);st.push(x)
 }
 ensure(st.length===1);return st[0]
}
export function render(text,v){return String(text).replace(/\{([^{}]+)\}/g,(_,token)=>{const p=token.split('|'),bare=p[0][0]==='~',n=v[bare?p[0].slice(1):p[0]];ensure(Number.isInteger(n)&&(p.length===1&&!bare||p.length===4));if(p.length===1)return String(n);const a=Math.abs(n),w=a===1?p[1]:a%10>=2&&a%10<=4&&!(a%100>=12&&a%100<=14)?p[2]:p[3];return bare?w:`${n} ${w}`})}
export function decisions(answer,style,r){
 ensure(Number.isSafeInteger(answer)&&Number.isInteger(style)&&style>=0&&style<=6);
 let rows;
 if(style===0) rows=[[String(answer),true],[String(answer+1),false],[String(answer-1),false],[String(answer+2),false]];
 else if(style===1) rows=[[String(answer),true],[`${answer+1} - 1`,true],[`${answer*2} : 2`,true],[String(answer+2),false]];
 else if(style===2) rows=[[`Wynik jest parzysty.`,answer%2===0],[`Wynik jest podzielny przez 3.`,answer%3===0],[`Wynik jest dodatni.`,answer>0],[`Wynik jest większy niż ${answer-1}.`,true]];
 else if(style===3) rows=[[`Wynik jest równy ${answer}.`,true],[`Wynik jest większy niż ${answer-1}.`,true],[`Wynik jest mniejszy niż ${answer}.`,false],[`Wynik jest co najmniej ${answer+1}.`,false]];
 else if(style===4) rows=[[`Reszta z dzielenia wyniku przez 2 wynosi ${((answer%2)+2)%2}.`,true],[`Wynik jest podzielny przez 5.`,answer%5===0],[`Wynik jest podzielny przez 3.`,answer%3===0],[`Wynik nie przekracza ${answer}.`,true]];
 else if(style===5) rows=[[`Wynik jest równy ${answer+1}.`,false],[`Wynik jest mniejszy niż ${answer-1}.`,false],[`Wynik jest większy niż ${answer+1}.`,false],[`Wynik jest równy ${answer-2}.`,false]];
 else rows=[[`Wynik jest równy ${answer}.`,true],[`Wynik jest co najmniej ${answer}.`,true],[`Wynik jest co najwyżej ${answer}.`,true],[`Wynik leży między ${answer-1} i ${answer+1}.`,true]];
 rows=shuffle(rows,r);ensure(rows.length===4&&new Set(rows.map(x=>x[0])).size===4);
 return {options:rows.map(x=>x[0]),correct:rows.flatMap((x,i)=>x[1]?[i]:[])};
}
export function instantiate(f,grade,r,level=0){
 ensure(Array.isArray(f)&&f.length===9&&grade>=f[3]&&grade>=4&&grade<=8&&[-1,0,1].includes(level));
 const ranges=Object.fromEntries(String(f[4]).split(',').filter(Boolean).map(e=>{const a=e.split(':');ensure(a.length===3);return[a[0],a.slice(1).map(Number)]}));
 const v=Object.create(null);
 for(const name of ['a','b','c']){if(!ranges[name])continue;const rg=ranges[name];ensure(rg.every(Number.isInteger)&&rg[0]<=rg[1]&&rg[1]-rg[0]<=1000);const mid=Math.floor((rg[0]+rg[1])/2),lo=level>0?mid:rg[0],hi=level<0?mid:rg[1];v[name]=lo+r(hi-lo+1)}
 for(const entry of String(f[5]).split(';').filter(Boolean)){const a=entry.split('=');ensure(a.length===2&&/^[a-zA-Z][a-zA-Z0-9_]*$/.test(a[0])&&!Object.hasOwn(v,a[0]));v[a[0]]=expression(a[1],v)}
 const answer=v.ans;ensure(Number.isSafeInteger(answer));const d=decisions(answer,f[8],r);
 return{family:f[0],topic:f[2],prompt:render(f[6],v),answer,solution:render(f[7],v),options:d.options,correct:d.correct,points:4,difficulty:Math.max(1,Math.min(5,f[1]+level)),values:{...v}};
}
function weighted(pool,count,r,weights){const seen=new Map(),out=[];for(let k=0;k<count;k++){let best=0;for(let i=1;i<pool.length;i++){const a=pool[i],b=pool[best],ta=a[2],tb=b[2],lhs=((weights[ta]||0)+2)*(1+5*(seen.get(tb)||0)),rhs=((weights[tb]||0)+2)*(1+5*(seen.get(ta)||0));if(lhs>rhs)best=i}const[f]=pool.splice(best,1);seen.set(f[2],(seen.get(f[2])||0)+1);out.push(f)}return out}
/** Winter session: exactly one correct numeric option among four, distractors on both sides. */
export function olimpusSingleChoice(answer,seed){ensure(Number.isSafeInteger(answer));const r=random32(Number(seed)>>>0),pool=shuffle([-3,-2,-1,1,2,3].map(d=>answer+d).filter(x=>answer<0||x>=0),r).slice(0,3),options=shuffle([...pool,answer],r);return{options,correct:answer}}
export function selectOlimpus(grade,count,seed,recent=[],level=0){
 const p=olimpusProfile(grade);ensure(Number.isInteger(count)&&count>=1&&count<=p.count&&Array.isArray(recent)&&recent.length<=3&&[-1,0,1].includes(level));
 const eligible=catalog.bank.filter(f=>f[3]<=grade),ids=new Set(eligible.map(f=>f[0]));
 ensure(recent.every(row=>Array.isArray(row)&&row.length<=catalog.bank.length&&new Set(row).size===row.length&&row.every(x=>ids.has(x))));
 const excluded=new Set(recent.flat()),r=random32(seed),pool=shuffle(eligible.filter(f=>!excluded.has(f[0])),r);if(pool.length<count)throw Error('Brak nowych konstrukcji Olimpus dla tej klasy. Nie utworzono kosmetycznej powtórki. Wybierz AI.');
 const target=scaledVisualTarget('olimpus',grade,'1',count,p.count),seen=new Map(),picked=[];let visualCount=0;
 for(let k=0;k<count;k++){const preferred=visualCount<target?[...pool.keys()].filter(i=>isVisualFamily(pool[i][0])):[...pool.keys()].filter(i=>!isVisualFamily(pool[i][0])),candidates=preferred.length?preferred:[...pool.keys()];let best=candidates[0];for(const i of candidates.slice(1)){const a=pool[i],b=pool[best],ta=a[2],tb=b[2],lhs=((p.topicWeights[ta]||0)+2)*(1+5*(seen.get(tb)||0)),rhs=((p.topicWeights[tb]||0)+2)*(1+5*(seen.get(ta)||0));if(lhs>rhs)best=i}const[f]=pool.splice(best,1);seen.set(f[2],(seen.get(f[2])||0)+1);if(isVisualFamily(f[0]))visualCount++;picked.push(f)}
 if(visualCount<target)throw Error('Brak wystarczającej liczby nowych konstrukcji obrazkowych Olimpus. Wybierz AI.');
 return picked.map(f=>instantiate(f,grade,r,level));
}
export function olimpusSourceContext(grade){
 const p=olimpusProfile(grade),sources=catalog.sources.filter(s=>p.sourceIds.includes(s.id));ensure(sources.length===2&&sources.every(s=>s.grade===grade));
 return JSON.stringify({matrixVersion:OLIMPUS_VERSION,grade,sourceCount:sources.length,sourceIds:p.sourceIds,sources,officialCurrent:catalog.officialProfile,topicWeights:p.topicWeights,officialTopics:catalog.officialTopics[String(grade)]||catalog.officialTopics[grade],visualTargetFull:p.visualTargetFull,aiSkills:OLIMPUS_AI_SKILLS,instruction:catalog.generationPolicy.instruction,limitations:catalog.generationPolicy.offlineLimitations,note:'Archiwalne PDF-y 2024 i 2025 dostarczają obserwacji treści i reprezentacji. Bieżące 30 pytań / 4 decyzje / 80 minut / 120 punktów startowych pochodzą z osobno przypiętego oficjalnego regulaminu 2026.'});
}
export function commitOlimpus(exam,scope,storage){
 if(exam.profile.contestId!=='olimpus'||exam.isDemoOffline!==true)return exam;ensure(storage&&typeof storage.getItem==='function'&&typeof storage.setItem==='function','Brak dostępu do historii Olimpus.');
 const grade=exam.profile.grade,key=`matkonkurs:olimpus-offline:v1:${encodeURIComponent(scope)}:${grade}`;let recent;
 try{const raw=storage.getItem(key);recent=raw===null?[]:JSON.parse(raw)}catch{throw Error('Nie odczytano historii Olimpus. Nie rozpoczęto arkusza.')}
 const used=Array.isArray(recent?.[0])?recent[0]:[],[rows,base]=rotatingUnion(used,exam.questions.length,u=>selectOlimpus(grade,exam.questions.length,exam.olimpusSeed,[u],exam.olimpusLevel||0));
 const text=JSON.stringify([[...new Set([...base,...rows.map(x=>x.family)])]]);storage.setItem(key,text);ensure(storage.getItem(key)===text,'Nie potwierdzono zapisu historii Olimpus. Nie rozpoczęto arkusza.');
 if(exam.profile.stage==='zima')return{...exam,questions:rows.map((x,i)=>({...exam.questions[i],type:'single',prompt:x.prompt,visual:sourceVisual('olimpus',x.family,x.values,x.prompt),...olimpusSingleChoice(x.answer,exam.olimpusSeed+i),numericCorrect:x.answer,explanation:x.solution,skill:x.topic,template:`olimpus:${x.family}`,points:1}))};
 return{...exam,questions:rows.map((x,i)=>({...exam.questions[i],type:'multi',prompt:x.prompt,visual:sourceVisual('olimpus',x.family,x.values,x.prompt),options:x.options,correct:x.correct,numericCorrect:x.answer,explanation:x.solution,skill:x.topic,template:`olimpus:${x.family}`,points:4}))};
}
