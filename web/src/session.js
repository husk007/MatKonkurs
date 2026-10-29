import {VERSION,evaluateExam,rankingKey} from './questions.js';
import {validClientTimestamp, validatedAttemptResult} from './completed-attempt-guard.js';
import {commitAlfik} from './alfik-core.js';
import {commitKangur} from './kangur-core.js';
import {commitLeon} from './leon-core.js';
import {commitOmj} from './omj-core.js';
import {commitOlimpus} from './olimpus-core.js';
export const storageKey=(scope,kind)=>`matkonkurs-v2:${encodeURIComponent(scope)}:${kind}`;
export function readStored(storage,key,fallback){try{return JSON.parse(storage.getItem(key))??fallback;}catch{return fallback;}}
export function writeStored(storage,key,value){try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export function newSession(exam,scope,now=Date.now(),generationStorage=null){
 if(!validClientTimestamp(now)) throw Error('Nieprawidłowy czas rozpoczęcia testu.');
 if(['alfik','kangur','leon','omj','olimpus'].includes(exam.profile.contestId)&&exam.isDemoOffline===true){
  if(generationStorage===null&&typeof window!=='undefined'){
   try{generationStorage=window.localStorage}catch{throw Error('Brak dostepu do historii generatora. Nie rozpocz\u0119to testu.')}
  }
  if(generationStorage!==null)exam=exam.profile.contestId==='kangur'?commitKangur(exam,scope,generationStorage):exam.profile.contestId==='leon'?commitLeon(exam,scope,generationStorage):exam.profile.contestId==='omj'?commitOmj(exam,scope,generationStorage):exam.profile.contestId==='olimpus'?commitOlimpus(exam,scope,generationStorage):commitAlfik(exam,scope,generationStorage);
 }
 return {version:VERSION,scope,exam,answers:{},index:0,startedAt:now,finishedAt:null,result:null};
}
export function selectAnswer(session,questionId,value){
 if(session.finishedAt!==null) return false;
 const q=session.exam.questions.find(x=>x.id===questionId);
 if(!q) return false;
 if(q.type==='single'&&!q.options.some(x=>String(x)===String(value))) return false;
 if(q.type==='multi'&&value!=='NONE'&&(!Array.isArray(value)||value.some(x=>!Number.isInteger(x)||x<0||x>=q.options.length))) return false;
 if(q.type==='multi'&&value==='NONE'&&session.exam.profile.contestId!=='olimpus') return false;
 if(q.type==='tf'&&(!Array.isArray(value)||value.length!==3||value.some(x=>!['T','N',''].includes(x)))) return false;
 if(q.type==='numeric'&&(typeof value!=='string'||value.length>100)) return false;
 session.answers[questionId]=Array.isArray(value)?[...new Set(value)]:value;
 if(q.type==='tf') session.answers[questionId]=[...value];
 return true;
}
export function finishSession(session,now=Date.now()){
 if(session?.finishedAt!==null){
  validatedAttemptResult(session,evaluateExam);
  return session.result;
 }
 if(!validClientTimestamp(session.startedAt)||!validClientTimestamp(now)||
   now<session.startedAt)
   throw Error('Nieprawidłowy czas zakończenia testu.');
 const result=evaluateExam(session.exam,session.answers);
 // Validate before mutating the active session. A bad clock or malformed
 // scoring snapshot must not silently destroy its saved answers.
 validatedAttemptResult({...session,finishedAt:now,result},evaluateExam);
 session.result=result;
 session.finishedAt=now;
 return result;
}
export function toAttempt(session,studentId){
 const {details,...stats}=validatedAttemptResult(session,evaluateExam);
 return {schemaVersion:'1.0',attemptId:session.exam.id,studentId,testId:session.exam.id,rankingKey:rankingKey(session.exam),...stats,
 durationSeconds:Math.max(0,Math.floor((session.finishedAt-session.startedAt)/1000)),completedAt:new Date(session.finishedAt).toISOString(),isDemoOffline:session.exam.isDemoOffline,rankingEligible:false,source:'shared-v1'};
}
export function restoreSession(raw,scope){
 if(!raw||raw.version!==VERSION||raw.scope!==scope||!raw.exam||raw.exam.version!==VERSION||raw.exam.rankingEligible!==false) return null;
 if(raw.exam.isDemoOffline!==true&&!(raw.exam.isDemoOffline===false&&raw.exam.generator?.provider==='firebase-ai')) return null;
 const qs=raw.exam.questions;
 if(!Array.isArray(qs)||!qs.length||qs.length>30||!raw.answers||typeof raw.answers!=='object'||Array.isArray(raw.answers)) return null;
 if(!raw.exam.profile||!['unit','quarter','omj','decisions'].includes(raw.exam.profile.scoring)||!Number.isFinite(raw.exam.startPoints)||!Number.isFinite(raw.exam.maxPoints)||raw.exam.maxPoints<=0)return null;
 if(qs.some(q=>!q||typeof q.id!=='string'||typeof q.prompt!=='string'||!Array.isArray(q.options)||!Number.isFinite(q.points)||q.points<=0||!('correct'in q)||!['single','multi','numeric','tf'].includes(q.type))) return null;
 if(!Number.isInteger(raw.index)||raw.index<0||raw.index>=qs.length||!validClientTimestamp(raw.startedAt)) return null;
 if(raw.finishedAt!==null&&(!validClientTimestamp(raw.finishedAt)||raw.finishedAt<raw.startedAt)) return null;
 if(raw.finishedAt!==null) {
  // Ignore stale cached scoring but retain the original exam and answers.
  try {
   raw.result=evaluateExam(raw.exam,raw.answers);
   validatedAttemptResult(raw,evaluateExam);
  } catch {return null;}
 }
 return raw;
}
export function mergeHistory(local,remote){
 const unique=new Map();
 for(const row of [...remote,...local]) if(row&&typeof row.attemptId==='string'&&row.rankingKey&&typeof row.completedAt==='string'&&Number.isFinite(row.percentage)) unique.set(row.attemptId,row);
 return [...unique.values()].sort((a,b)=>b.completedAt.localeCompare(a.completedAt));
}
export function summary(history){
 const total=history.length;
 return {total,best:total?Math.max(...history.map(x=>x.percentage)):0,average:total?history.reduce((n,x)=>n+x.percentage,0)/total:0};
}
