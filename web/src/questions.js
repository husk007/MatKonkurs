// Keep other contests unchanged during the sequential audit. Only Alfik is routed here.
import * as legacy from './generic-questions.js';
import {catalog,alfikProfile,selectAlfik,ALFIK_VERSION} from './alfik-core.js';
export {VERSION,contests,counted,normalNumber,sameAnswer,score,evaluateExam,rankingKey} from './generic-questions.js';
export function profileFor(contestId,grade,stage='1'){
  const profile=legacy.profileFor(contestId,grade,stage);
  if(contestId!=='alfik')return profile;
  const p=alfikProfile(Number(grade));
  return {...profile,count:p.questionCount,options:p.optionCount,minutes:p.durationMinutes,
    profileVersion:ALFIK_VERSION,editionId:p.edition,
    notice:'Alfik: trening oparty na wszystkich dostępnych arkuszach szkoły podstawowej z właściwej klasy, z rozdzieleniem roczników. Aktualny format 2026/27. Bank lokalny jest skończony; po wykorzystaniu nowych wzorców wybierz AI. Nie odtwarza wszystkich rysunkowych zadań konkursu.',
    sourceIds:p.sourceIds};
}
function pointsFor(count){return Array.from({length:count},(_,i)=>3+Math.min(2,Math.floor(i*3/count)))}
export function makeQuestions(contestId,grade,count=5,seed=Date.now(),settings={}){
  if(contestId!=='alfik')return legacy.makeQuestions(contestId,grade,count,seed,settings);
  const p=profileFor(contestId,grade,settings.stage||'1');
  if(!Number.isInteger(count)||count<1||count>p.count)throw Error('Nieprawidłowa liczba zadań Alfika.');
  const hints=(settings.recent||[]).map(x=>String(x).replace(/^alfik:/,''));
  const validHints=[...new Set(hints)].filter(id=>catalog.profiles.find(x=>x.grade===Number(grade)).allowedFamilies.includes(id));
  const rows=selectAlfik(Number(grade),pointsFor(count),seed,validHints.length?[validHints]:[],settings.level||0);
  return rows.map((r,i)=>({id:`${ALFIK_VERSION}-${Number(seed)}-${i}`,type:'single',points:r.points,template:'alfik:'+r.family,
    skill:r.topic,prompt:r.prompt,correct:r.answer,numericCorrect:r.answer,options:r.options,explanation:r.solution}));
}
export function createExam(config){
  if(config.contestId!=='alfik')return legacy.createExam(config);
  const {grade,mode='short',stage='1',seed=Date.now(),level=0}=config;
  if(!['short','ten','full'].includes(mode))throw Error('Nieobsługiwany tryb');
  const profile=profileFor('alfik',grade,stage),count=mode==='full'?profile.count:mode==='ten'?10:5;
  // Provisional slots also serve AI. Persistent offline history is applied by newSession,
  // only AFTER the source has been selected, so generating AI never consumes offline stock.
  const questions=makeQuestions('alfik',Number(grade),count,seed,{stage,level});
  return {id:globalThis.crypto?.randomUUID?.()||`${seed}-${Math.random()}`,version:legacy.VERSION,profile,mode,
    questions,startPoints:count,maxPoints:count+questions.reduce((sum,q)=>sum+q.points,0),rankingEligible:false,
    isDemoOffline:true,alfikSeed:Number(seed),alfikLevel:level};
}
