// Olimpus Logika (Olimpiada Zadań Logicznych) — offline practice per the 2026/27 rules:
// 26 multiple-choice questions, 4 statements A-D with one to four true, 45 minutes, start 104, max 208.
import catalog from '../../shared/generation/logika.v1.json' with {type:'json'};
export {catalog};
export const LOGIKA_VERSION=catalog.version;
const ensure=(ok,message='Nieprawidłowe dane generatora Logiki')=>{if(!ok)throw Error(message)};
export function logikaLevel(grade){ensure(Number.isInteger(grade)&&grade>=1&&grade<=8);return Number(Object.entries(catalog.profile.levels).find(([,gs])=>gs.includes(grade))[0])}
export function random32(seed){ensure(Number.isSafeInteger(seed));let s=seed>>>0;return n=>{ensure(Number.isInteger(n)&&n>0);s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor(s*n/4294967296)}}
function shuffle(xs,r){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function expression(text,v){const s=[],ts=text.split(' ').filter(Boolean);ensure(ts.length&&ts.length<=80);const pop=()=>{ensure(s.length);return s.pop()};
 for(const t of ts){let x;if(['+','-','*','/','%','min','max','pow'].includes(t)){const b=pop(),a=pop();
  if(t==='+')x=a+b;else if(t==='-')x=a-b;else if(t==='*')x=a*b;else if(t==='/'){ensure(b!==0&&a%b===0);x=a/b}else if(t==='%'){ensure(b>0&&a>=0);x=a%b}
  else if(t==='min')x=Math.min(a,b);else if(t==='max')x=Math.max(a,b);else{ensure(b>=0&&b<=10);x=1;for(let i=0;i<b;i++)x*=a}}
  else x=/^-?\d+$/.test(t)?Number(t):Object.hasOwn(v,t)?v[t]:NaN;ensure(Number.isSafeInteger(x)&&Math.abs(x)<=1e9);s.push(x)}
 ensure(s.length===1);return s[0]}
export function render(text,v){return text.replace(/\{([^{}]+)}/g,(_,token)=>{const p=token.split('|'),bare=p[0][0]==='~',n=v[bare?p[0].slice(1):p[0]];ensure(Number.isInteger(n)&&(p.length===1&&!bare||p.length===4));if(p.length===1)return String(n);const a=Math.abs(n),w=a===1?p[1]:a%10>=2&&a%10<=4&&!(a%100>=12&&a%100<=14)?p[2]:p[3];return bare?w:`${n} ${w}`})}
const digitSum=x=>[...String(Math.abs(x))].reduce((s,c)=>s+Number(c),0);
const isPrime=x=>{if(x<2)return false;for(let d=2;d*d<=x;d++)if(x%d===0)return false;return true};
const isSquare=x=>x>=0&&Math.round(Math.sqrt(x))**2===x;
const KINDS={1:['eq','gt','lt','parity'],2:['eq','gt','lt','parity','div','rem','digits'],3:['eq','gt','lt','parity','div','rem','digits','prime','square']};
function claim(kind,ans,want,r){
 if(kind==='eq')return`Wynik jest równy ${want?ans:ans+(r(2)?1:-1)*(1+r(3))}.`;
 if(kind==='gt')return`Wynik jest większy od ${want?ans-1-r(5):ans+r(5)}.`;
 if(kind==='lt')return`Wynik jest mniejszy od ${want?ans+1+r(5):ans-r(5)}.`;
 if(kind==='parity')return`Wynik jest liczbą ${(want===(ans%2===0))?'parzystą':'nieparzystą'}.`;
 if(kind==='div'){const ds=[3,4,5,6,7,9].filter(d=>(ans%d===0)===want);return ds.length?`Wynik jest podzielny przez ${ds[r(ds.length)]}.`:null}
 if(kind==='rem'){const d=3+r(5),real=ans%d;return`Reszta z dzielenia wyniku przez ${d} jest równa ${want?real:(real+1+r(d-1))%d}.`}
 if(kind==='digits'){const s=digitSum(ans);return`Suma cyfr wyniku wynosi ${want?s:s+1+r(3)}.`}
 if(kind==='prime')return isPrime(ans)===want?'Wynik jest liczbą pierwszą.':null;
 if(kind==='square')return isSquare(ans)===want?'Wynik jest kwadratem liczby całkowitej.':null;
 return null}
/** Four statements about a non-negative result; 1-4 of them true, each non-empty pattern equally likely. */
export function statements(ans,level,r){ensure(Number.isSafeInteger(ans)&&ans>=0);const pattern=1+r(15),truth=[0,1,2,3].map(i=>Boolean(pattern>>i&1)),used=new Set(),out=[];
 for(const want of truth){let text=null;for(const k of shuffle(KINDS[level].filter(k=>!used.has(k)),r)){text=claim(k,ans,want,r);if(text){used.add(k);break}}ensure(text);out.push(text)}
 return{options:out,correct:truth.flatMap((t,i)=>t?[i]:[])}}
export function instantiate(f,grade,r){const level=logikaLevel(grade);ensure(Array.isArray(f)&&f.length===7&&f[1]<=level);
 const ranges=Object.fromEntries(f[3].split(',').filter(Boolean).map(e=>{const a=e.split(':');ensure(a.length===3);return[a[0],a.slice(1).map(Number)]})),v=Object.create(null);
 for(const name of ['a','b','c']){const rg=ranges[name]||(name==='c'?[1,3]:[2,9]);ensure(rg[0]<=rg[1]&&rg[1]-rg[0]<=1000);v[name]=rg[0]+r(rg[1]-rg[0]+1)}
 for(const e of f[4].split(';')){const a=e.split('=');ensure(a.length===2&&/^[a-zA-Z][a-zA-Z0-9_]*$/.test(a[0])&&!Object.hasOwn(v,a[0]));v[a[0]]=expression(a[1],v)}
 const answer=v.ans,{options,correct}=statements(answer,level,r);
 return{family:f[0],topic:f[2],level:f[1],prompt:render(f[5],v),answer,solution:render(f[6],v),options,correct,points:4,values:{...v}}}
/** Prefers families of the paper's own level and avoids the previous paper where the bank allows. */
export function selectLogika(grade,count,seed,previous=[]){const level=logikaLevel(grade);ensure(Number.isInteger(count)&&count>=1&&count<=catalog.profile.questionCount&&Array.isArray(previous));
 const r=random32(seed),prev=new Set(previous),pool=shuffle(catalog.bank.filter(f=>f[1]<=level),r);ensure(pool.length>=count,'Brak konstrukcji Logiki dla tej klasy.');
 const key=f=>(level-f[1])*2+(prev.has(f[0])?1:0);
 return shuffle(pool.sort((x,y)=>key(x)-key(y)).slice(0,count),r).map(f=>instantiate(f,grade,r))}
export function commitLogika(exam,scope,storage){if(exam.profile.contestId!=='logika'||exam.isDemoOffline!==true)return exam;
 ensure(storage&&typeof storage.getItem==='function'&&typeof storage.setItem==='function','Brak dostępu do historii Logiki.');
 const key=`matkonkurs:logika-offline:v1:${encodeURIComponent(scope)}:${logikaLevel(exam.profile.grade)}`;let previous;
 try{const raw=storage.getItem(key);previous=raw===null?[]:JSON.parse(raw)}catch{throw Error('Nie odczytano historii Logiki. Nie rozpoczęto arkusza.')}
 ensure(Array.isArray(previous));const rows=selectLogika(exam.profile.grade,exam.questions.length,exam.logikaSeed,previous),text=JSON.stringify(rows.map(x=>x.family));
 storage.setItem(key,text);ensure(storage.getItem(key)===text,'Nie potwierdzono zapisu historii Logiki. Nie rozpoczęto arkusza.');
 return{...exam,questions:rows.map((x,i)=>({...exam.questions[i],type:'multi',prompt:x.prompt,options:x.options,correct:x.correct,numericCorrect:x.answer,explanation:x.solution,skill:x.topic,template:`logika:${x.family}`,points:4}))}}
