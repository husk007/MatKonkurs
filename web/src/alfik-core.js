import {rotating,rotatingUnion} from './offline-rotation.js';
import catalog from '../../shared/generation/alfik.v1.json' with { type: 'json' };
import { alfikVisual } from './alfik-visual.js';
export { catalog };
export const ALFIK_VERSION = 'alfik-sources-2026-v3';
export const exhausted = () => Error('Brak nowych wzorców Alfika w tej puli. Nie utworzono powtórki. Wybierz generowanie AI.');
const require = (ok, message = 'Nieprawidłowe dane generatora Alfik') => { if (!ok) throw Error(message); };
export function alfikProfile(grade) {
  require(Number.isInteger(grade) && grade >= 1 && grade <= 8);
  const p = catalog.profiles.find(p => p.grade === grade);
  require(p && p.sourceIds.length >= 2);
  return p;
}
export function random32(seed) {
  require(Number.isFinite(Number(seed)));
  let s = Number(seed) >>> 0;
  return n => { require(Number.isInteger(n) && n > 0); s = (Math.imul(s,1664525) + 1013904223) >>> 0; return Math.floor(s * n / 4294967296); };
}
export function shuffle(input,r) { const a=[...input]; for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]} return a; }
export function expression(text,values) {
  const tokens=text.split(' ').filter(Boolean),stack=[];
  require(tokens.length > 0 && tokens.length <= 80);
  const pop=()=>{require(stack.length>0);return stack.pop()};
  for(const token of tokens){
    let value;
    if(token==='abs') value=Math.abs(pop());
    else if(['+','-','*','/','%','min','max','gcd'].includes(token)){
      const b=pop(),a=pop();
      if(token==='+')value=a+b;
      else if(token==='-')value=a-b;
      else if(token==='*')value=a*b;
      else if(token==='/'){require(b!==0&&a%b===0);value=a/b}
      else if(token==='%'){require(b>0&&a>=0);value=a%b}
      else if(token==='min')value=Math.min(a,b);
      else if(token==='max')value=Math.max(a,b);
      else {let x=Math.abs(a),y=Math.abs(b);while(y){[x,y]=[y,x%y]}value=x}
    } else value=/^-?\d+$/.test(token)?Number(token):Object.hasOwn(values,token)?values[token]:NaN;
    require(Number.isSafeInteger(value)&&Math.abs(value)<=1e9);stack.push(value);
  }
  require(stack.length===1);return stack[0];
}
export function render(text,values){return text.replace(/\{([^{}]+)}/g,(_,token)=>{
  const p=token.split('|'),bare=p[0][0]==='~',n=values[bare?p[0].slice(1):p[0]];require(Number.isInteger(n)&&(p.length===1&&!bare||p.length===4));
  if(p.length===1)return String(n);
  const a=Math.abs(n),w=a===1?p[1]:a%10>=2&&a%10<=4&&!(a%100>=12&&a%100<=14)?p[2]:p[3];return bare?w:`${n} ${w}`;
});}
export function instantiate(f,grade,points,r,level=0){
  const p=alfikProfile(grade);require(f.grades.includes(grade)&&p.allowedFamilies.includes(f.id)&&p.sourceTopicIds.includes(f.topic)&&[-1,0,1].includes(level));
  require([3,4,5].includes(points));
  const values=Object.create(null);
  for(const name of ['a','b','c']){
    const range=f.params[name]||(name==='c'?(grade<=3?[1,3]:[2,6]):p.parameterRange);
    require(range.length===2&&range.every(Number.isInteger)&&range[0]<=range[1]&&range[1]-range[0]<=1000);
    const middle=Math.floor((range[0]+range[1])/2),low=level>0?middle:range[0],high=level<0?middle:range[1];
    values[name]=low+r(high-low+1);
  }
  for(const {name,expression:formula} of f.variables){require(/^[a-zA-Z][a-zA-Z0-9_]{0,30}$/.test(name)&&!Object.hasOwn(values,name));values[name]=expression(formula,values)}
  const answer=values.ans,options=new Set([answer]);let d=1;
  while(options.size<p.optionCount){for(const value of [answer-d,answer+d])if((answer<0||value>=0)&&options.size<p.optionCount)options.add(value);d++}
  return {family:f.id,topic:f.topic,prompt:render(f.prompt,values),answer,solution:render(f.solution,values),options:shuffle([...options],r),points,difficulty:Math.max(1,Math.min(5,f.tier+1+level)),values:{...values},visualKind:f.visualKind||null};
}
export function selectAlfik(grade,points,seed,recent=[],level=0){
  const p=alfikProfile(grade);require(points.length>=1&&points.length<=p.questionCount&&points.every(n=>[3,4,5].includes(n)));
  require(Array.isArray(recent)&&recent.length<=3&&recent.every(row=>Array.isArray(row)&&row.length<=30&&new Set(row).size===row.length&&row.every(id=>p.allowedFamilies.includes(id))));
  const r=random32(seed),excluded=new Set(recent.flat()),buckets=new Map();
  for(const tier of [1,2,3]){
    const pool=shuffle(catalog.families.filter(f=>p.allowedFamilies.includes(f.id)&&f.tier===tier&&!excluded.has(f.id)),r);
    if(pool.length<points.filter(n=>n===tier+2).length)throw exhausted();buckets.set(tier,pool);
  }
  // Match the JVM: source-evidence weights, sixfold diminishing returns,
  // stable seeded shuffle for ties; no random selection after preflight.
  const seen=new Map();
  const visualTarget=!p.visualTargetFull?0:Math.max(points.length>=5?1:0,Math.ceil(points.length*p.visualTargetFull/p.questionCount));
  let visualCount=0;
  return points.map((n,index)=>{
    const pool=buckets.get(n-2),remaining=points.length-index,needed=Math.max(0,visualTarget-visualCount);
    const visual=[...pool.keys()].filter(i=>pool[i].visualKind);
    if(needed>0&&remaining<=needed&&!visual.length)throw exhausted();
    const candidates=needed>0&&visual.length?visual:[...pool.keys()];
    // Owner report 2026-11-11: families written for fewer (older) grades beat the shared all-grade ones.
    let best=candidates[0],weight=f=>((p.topicWeights[f.topic]||0)+8)*(9-f.grades.length);
    for(const i of candidates.slice(1)){const candidate=pool[i],chosen=pool[best];const lhs=weight(candidate)*(1+6*(seen.get(chosen.topic)||0));const rhs=weight(chosen)*(1+6*(seen.get(candidate.topic)||0));if(lhs>rhs)best=i}
    const [family]=pool.splice(best,1);seen.set(family.topic,(seen.get(family.topic)||0)+1);if(family.visualKind)visualCount++;return instantiate(family,grade,n,r,level);
  });
}
export function alfikSourceContext(grade){
  const p=alfikProfile(grade),sources=catalog.sources.filter(s=>p.sourceIds.includes(s.id));
  require(sources.length===p.sourceIds.length&&sources.every(s=>s.grade===grade&&s.school==='primary'));
  // Never send authored offline solutions, key letters or source question text.
  return JSON.stringify({version:ALFIK_VERSION,grade,school:'primary',sourceCount:sources.length,sourceIds:p.sourceIds,
    sources:sources.map(s=>({id:s.id,sha256:s.sha256,editionId:s.editionId,grade:s.grade,questionCount:s.questionCount,classificationConfidence:s.classificationConfidence})),
    observedTopicCounts:p.topicWeights,observedMechanisms:p.methodObservations,visualRiskPositions:p.visualRiskPositions,visualConfirmedCandidates:p.visualConfirmedCandidates,visualMotifs:p.visualMotifs,visualTargetFull:p.visualTargetFull,
    instruction:'Every available primary-grade Alfik source is indexed, including all applicable editions. Topic frequencies remain heuristic. Every source page was scanned for visual structure; generated diagrams must use the supported structured visual schema and be original, not copied images. Generate new, grade-appropriate, unambiguous problems inspired by abstract skills only. Do not paraphrase real tasks or require an external or missing image. Honor current practice slots rather than older paper counts.',
    exclusions:p.exclusions,limitations:p.limitations});
}

export function commitAlfik(exam,scope,storage){
  if(exam.profile.contestId!=='alfik'||exam.isDemoOffline!==true)return exam;
  require(storage&&typeof storage.getItem==='function'&&typeof storage.setItem==='function','Brak pamięci na historię generatora. Nie rozpoczęto testu.');
  // History is keyed to stable family IDs, not changing corpus versions. Keep v1 key
  // when upgrading the grade source matrix so installed users retain exclusions.
  const key=`matkonkurs:alfik-offline:alfik-sources-2026-v1:${encodeURIComponent(scope)}:${exam.profile.grade}`;
  let recent;
  try{const raw=storage.getItem(key);recent=raw===null?[]:JSON.parse(raw)}catch{throw Error('Nie odczytano historii Alfika. Nie rozpoczęto testu ani nie wyczyszczono historii.')}
  const rows=rotating(recent,r=>selectAlfik(exam.profile.grade,exam.questions.map(q=>q.points),exam.alfikSeed,r,exam.alfikLevel||0));
  const text=JSON.stringify([rows.map(x=>x.family),...recent].slice(0,3));
  // Store BEFORE handing out questions, including print-only sessions.
  storage.setItem(key,text);require(storage.getItem(key)===text,'Nie potwierdzono zapisu historii Alfika. Nie rozpoczęto testu.');
  return {...exam,questions:rows.map((r,i)=>({...exam.questions[i],prompt:r.prompt,correct:r.answer,numericCorrect:r.answer,options:r.options,explanation:r.solution,skill:r.topic,template:`alfik:${r.family}`,visual:alfikVisual(r)}))};
}
