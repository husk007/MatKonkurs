// Ogólnopolski Konkurs Przedmiotowy Fenek — offline practice per the publicly described 2026/27
// regulamin and format: 24 closed A-D questions, 45 minutes, start 0, max 24. Most questions have
// one correct option; some ask to mark all correct options among A-D (zero, one, several or all
// four may be correct). A point is earned only by selecting exactly the correct option(s) — any
// extra wrong option, or no selection at all, earns 0. Same catalog and rules as
// app/src/main/java/com/example/data/generator/FenekCore.kt.
import catalog from '../../shared/generation/fenek.v1.json' with {type:'json'};
export {catalog};
export const FENEK_VERSION=catalog.version;
const ensure=(ok,message='Nieprawidłowe dane generatora Fenka')=>{if(!ok)throw Error(message)};
export function random32(seed){ensure(Number.isSafeInteger(seed));let s=seed>>>0;return n=>{ensure(Number.isInteger(n)&&n>0);s=(Math.imul(1664525,s)+1013904223)>>>0;return Math.floor(s*n/4294967296)}}
function shuffle(xs,r){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function expression(text,v){const s=[],ts=text.split(' ').filter(Boolean);ensure(ts.length&&ts.length<=80);const pop=()=>{ensure(s.length);return s.pop()};
 for(const t of ts){let x;if(['+','-','*','/','%','min','max','pow'].includes(t)){const b=pop(),a=pop();
  if(t==='+')x=a+b;else if(t==='-')x=a-b;else if(t==='*')x=a*b;else if(t==='/'){ensure(b!==0&&a%b===0);x=a/b}else if(t==='%'){ensure(b>0&&a>=0);x=a%b}
  else if(t==='min')x=Math.min(a,b);else if(t==='max')x=Math.max(a,b);else{ensure(b>=0&&b<=10);x=1;for(let i=0;i<b;i++)x*=a}}
  else x=/^-?\d+$/.test(t)?Number(t):Object.hasOwn(v,t)?v[t]:NaN;ensure(Number.isSafeInteger(x)&&Math.abs(x)<=1e9);s.push(x)}
 ensure(s.length===1);return s[0]}
const ROMAN=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
export function toRoman(n){ensure(Number.isInteger(n)&&n>=1&&n<=3999);let rest=n,out='';for(const[v,sym]of ROMAN)while(rest>=v){out+=sym;rest-=v}return out}
export function render(text,v){return text.replace(/\{([^{}]+)}/g,(_,token)=>{
 if(token.startsWith('R:'))return toRoman(v[token.slice(2)]);
 const p=token.split('|'),bare=p[0][0]==='~',n=v[bare?p[0].slice(1):p[0]];ensure(Number.isInteger(n)&&(p.length===1&&!bare||p.length===4));
 if(p.length===1)return String(n);const a=Math.abs(n),w=a===1?p[1]:a%10>=2&&a%10<=4&&!(a%100>=12&&a%100<=14)?p[2]:p[3];return bare?w:`${n} ${w}`})}
function checkKind(kind,candidate,ans){
 if(kind==='even')return candidate%2===0; if(kind==='odd')return candidate%2!==0;
 if(kind==='gt')return candidate>ans; if(kind==='lt')return candidate<ans;
 if(kind==='div')return ans>0&&candidate%ans===0;
 if(kind==='digits2')return candidate>=10&&candidate<=99;
 if(kind==='digits3')return candidate>=100&&candidate<=999;
 throw Error('Unknown kind '+kind)}
export function instantiate(f,grade,r){
 const[id,minGrade,topic,style,kind,params,rpn,prompt,solution,optTemplate]=f;
 ensure(grade>=1&&grade<=4&&grade>=minGrade);
 const ranges=Object.fromEntries(params.split(',').filter(Boolean).map(e=>{const a=e.split(':');ensure(a.length===3);return[a[0],a.slice(1).map(Number)]})),v=Object.create(null);
 for(const[name,rg]of Object.entries(ranges)){ensure(rg.length===2&&rg[0]<=rg[1]&&rg[1]-rg[0]<=2000);v[name]=rg[0]+r(rg[1]-rg[0]+1)}
 for(const e of rpn.split(';').filter(Boolean)){const a=e.split('=');ensure(a.length===2&&!Object.hasOwn(v,a[0]));v[a[0]]=expression(a[1],v)}
 if(kind==='div'){
  // A plain candidate is a multiple of `ans` with probability only 1/ans, so this almost
  // always produced zero correct options once `ans` grew past ~4 (owner report 2026-12:
  // whole papers of "mark all divisible by N" questions with no correct answer among the
  // four). Force a random 1-3 of the v0..v3 slots to be genuine multiples near their
  // original magnitude, and nudge the rest off any accidental multiple, so the question
  // always has a real, non-trivial answer to find. This mutates `v` itself, before
  // rendering, so the prompt's inline list of numbers and the A-D options always show the
  // identical, consistent values. Same fix as FenekCore.kt.
  const divAns=v.ans,slots=new Set(shuffle([0,1,2,3],r).slice(0,1+r(3)));
  for(let i=0;i<4;i++){
   const key='v'+i,x0=v[key],x=x0===0?1:x0,rem=x%divAns;
   v[key]=slots.has(i)?(rem===0?x:(x-rem>=divAns?x-rem:x+(divAns-rem))):(rem===0?x+1:x);
  }
 }
 const renderedPrompt=render(prompt,v),renderedSolution=render(solution,v),ans=v.ans;
 if(style==='single'){
  const opts=new Set([ans]);let d=1;while(opts.size<4){for(const x of[ans-d,ans+d])if(x>=1&&opts.size<4)opts.add(x);d++}
  const shuffled=shuffle([...opts],r);
  const fmt=kind==='roman'?toRoman:String;
  return{family:id,topic,minGrade,style,prompt:renderedPrompt,answer:ans,solution:renderedSolution,options:shuffled.map(fmt),correct:[shuffled.indexOf(ans)]};
 }
 if(style==='claims'){
  ensure(optTemplate&&optTemplate.includes('|'));
  const opts=optTemplate.split('|').map(t=>render(t,v));
  ensure(opts.length===4);
  const correct=[0,1,2,3].filter(i=>v[`shown${i}`]===v[`true${i}`]);
  return{family:id,topic,minGrade,style,prompt:renderedPrompt,answer:ans,solution:renderedSolution,options:opts,correct};
 }
 const candidates=[v.v0,v.v1,v.v2,v.v3];
 const correct=candidates.flatMap((c,i)=>checkKind(kind,c,ans)?[i]:[]);
 return{family:id,topic,minGrade,style,prompt:renderedPrompt,answer:ans,solution:renderedSolution,options:candidates.map(String),correct};
}
/** Prefers grade-specific families and avoids the previous paper where the bank allows; cumulative by grade. */
export function selectFenek(grade,count,seed,previous=[]){
 ensure(grade>=1&&grade<=4&&Number.isInteger(count)&&count>=1&&count<=catalog.profile.questionCount);
 const r=random32(seed),prev=new Set(previous),pool=shuffle(catalog.bank.filter(f=>f[1]<=grade),r);
 ensure(pool.length>=count,'Brak konstrukcji Fenka dla tej klasy.');
 const key=f=>(grade-f[1])*2+(prev.has(f[0])?1:0);
 return shuffle(pool.sort((x,y)=>key(x)-key(y)).slice(0,count),r).map(f=>instantiate(f,grade,r));
}
export function commitFenek(exam,scope,storage){
 if(exam.profile.contestId!=='fenek'||exam.isDemoOffline!==true)return exam;
 ensure(storage&&typeof storage.getItem==='function'&&typeof storage.setItem==='function','Brak dostępu do historii Fenka.');
 const key=`matkonkurs:fenek-offline:v1:${encodeURIComponent(scope)}:${exam.profile.grade}`;let previous;
 try{const raw=storage.getItem(key);previous=raw===null?[]:JSON.parse(raw)}catch{throw Error('Nie odczytano historii Fenka. Nie rozpoczęto arkusza.')}
 ensure(Array.isArray(previous));
 const rows=selectFenek(exam.profile.grade,exam.questions.length,exam.fenekSeed,previous),text=JSON.stringify(rows.map(x=>x.family));
 storage.setItem(key,text);ensure(storage.getItem(key)===text,'Nie potwierdzono zapisu historii Fenka. Nie rozpoczęto arkusza.');
 return{...exam,questions:rows.map((x,i)=>({...exam.questions[i],type:'multi',prompt:x.prompt,options:x.options,correct:x.correct,
  numericCorrect:x.answer,explanation:x.solution,skill:x.topic,template:`fenek:${x.family}`,points:1}))};
}
