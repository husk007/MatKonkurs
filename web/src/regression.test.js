import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,VERSION,counted,profileFor,makeQuestions,createExam,score,normalNumber,evaluateExam,rankingKey} from './questions.js';
import {newSession,selectAnswer,finishSession,toAttempt,restoreSession,mergeHistory,readStored,writeStored} from './session.js';
import {printableHtml} from './print.js';
test('all contest/grade combinations, unique options; audited contests use their source format',()=>{
 for(const c of contests)for(const g of c.grades){const qs=makeQuestions(c.id,g,12,20260929);assert.equal(qs.length,12);if(c.id==='omj'){for(const q of qs){assert.equal(q.type,'tf');assert.equal(q.options.length,3);assert.equal(q.correct.length,3);}}else if(c.id==='olimpus'||c.id==='logika'||c.id==='fenek'){for(const q of qs){assert.equal(q.type,'multi');assert.equal(q.options.length,4);assert(Array.isArray(q.correct));assert(q.correct.every(i=>Number.isInteger(i)&&i>=0&&i<4));}}else{const count=['alfik','kangur'].includes(c.id)?profileFor(c.id,g).options:4;for(const q of qs){assert.equal(q.options.length,count);assert.equal(new Set(q.options).size,count);assert.ok(q.options.includes(q.correct));}}assert.equal(score(qs,qs.map(q=>q.correct)),12);assert.equal(score(qs,[]),0);}
});
test('seed is reproducible; invalid grade/count/mode/stage rejected',()=>{assert.deepEqual(makeQuestions('kangur',3,5,42),makeQuestions('kangur',3,5,42));assert.throws(()=>makeQuestions('puchacz',8));for(const n of [0,-1,31,1.5,NaN])assert.throws(()=>makeQuestions('leon',3,n));assert.throws(()=>createExam({contestId:'leon',grade:3,mode:'fake'}));assert.throws(()=>profileFor('leon',3,'3'));});
test('all full-length profiles contain distinct mechanisms and correct option shapes',()=>{
 for(const c of contests)for(const g of c.grades)for(const stage of c.id==='puchacz'?['1','2','3']:['1'])for(let seed=1;seed<35;seed++){
  const exam=createExam({contestId:c.id,grade:g,stage,mode:'full',seed});const qs=exam.questions;assert.equal(qs.length,exam.profile.count);assert.equal(new Set(qs.map(q=>q.template)).size,qs.length);assert.equal(new Set(qs.map(q=>q.prompt)).size,qs.length);
  for(const q of qs){assert.ok(q.prompt.trim());assert.ok(q.explanation.trim());if(q.type==='single'){assert.equal(q.options.length,exam.profile.options);assert.ok(q.options.includes(q.correct));}if(q.type==='tf')assert.equal(q.correct.length,3);if(q.type==='multi'){assert(Array.isArray(q.correct));if(c.id!=='olimpus'&&c.id!=='fenek')assert.ok(q.correct.length>0);}}
  const correct=Object.fromEntries(qs.map(q=>[q.id,(c.id==='olimpus'||c.id==='fenek')&&Array.isArray(q.correct)&&q.correct.length===0?'NONE':q.correct]));const result=evaluateExam(exam,correct);assert.equal(result.correctCount,qs.length);assert.equal(result.totalPoints,result.maxPoints);assert.equal(exam.rankingEligible,false);assert.equal(exam.isDemoOffline,true);
 }
});
test('successive short sessions avoid the previous mechanisms',()=>{const a=makeQuestions('leon',3,5,99);const recent=a.map(q=>q.template);const b=makeQuestions('leon',3,5,100,{recent});assert.equal(b.filter(q=>recent.includes(q.template)).length,0);});
test('counts match pinned profiles including Puchacz stages',()=>{assert.equal(profileFor('kangur',2).count,21);assert.equal(profileFor('kangur',3).count,24);assert.equal(profileFor('kangur',7).count,30);assert.equal(profileFor('alfik',1).options,4);assert.equal(profileFor('alfik',3).count,27);assert.equal(profileFor('olimpus',4).count,30);assert.equal(profileFor('olimpus',8).minutes,80);assert.throws(()=>profileFor('olimpus',3));assert.equal(profileFor('omj',6).count,15);assert.equal(profileFor('omj',7,'open').count,7);assert.equal(profileFor('omj',7,'open').minutes,100);assert.equal(profileFor('leon',1).count,25);assert.equal(profileFor('leon',3).count,26);assert.equal(profileFor('leon',8).count,29);assert.deepEqual([1,2,3].map(g=>profileFor('puchacz',g,'2').count),[9,8,10]);});
test('Polish inflection handles teen exceptions',()=>{for(const [n,word] of [[1,'kartke'],[2,'kartki'],[4,'kartki'],[5,'kartek'],[12,'kartek'],[14,'kartek'],[15,'kartek'],[21,'kartek'],[22,'kartki'],[112,'kartek'],[124,'kartki']])assert.equal(counted(n,'kartke','kartki','kartek'),`${n} ${word}`);});
test('regression: 15 books, 9 sheets per gap, last answer 126 saved and scored',()=>{
 const exam=createExam({contestId:'alfik',grade:3,seed:22});const q=exam.questions.at(-1);Object.assign(q,{type:'single',options:[127,124,129,126],correct:126,explanation:'(15 - 1) * 9 = 126'});
 const session=newSession(exam,'guest',1000);session.index=4;assert.equal(selectAnswer(session,q.id,'126'),true);const roundTrip=restoreSession(JSON.parse(JSON.stringify(session)),'guest');const result=finishSession(roundTrip,2000);assert.equal(result.details.at(-1).correct,true);assert.equal(roundTrip.answers[q.id],'126');assert.equal(finishSession(roundTrip,3000),result);assert.equal(selectAnswer(roundTrip,q.id,127),false);
});
test('normalization: blank is not zero; decimal comma; no expressions',()=>{assert.equal(normalNumber(' 126 '),126);assert.equal(normalNumber('1,50'),1.5);for(const x of ['',null,undefined,true,'1+2','1/2','12 kg','Infinity','0x10'])assert.equal(normalNumber(x),null);assert.equal(score([{correct:0}],['']),0);});
test('multi-answer is a set; tf is ordered and gets partial credit',()=>{const ex=createExam({contestId:'olimpus',grade:4,seed:33});const answers=Object.fromEntries(ex.questions.map(q=>[q.id,q.correct.length?[...q.correct].reverse():'NONE']));assert.equal(evaluateExam(ex,answers).correctCount,5);const tf=createExam({contestId:'omj',grade:6,seed:33});const q=tf.questions[0],a=[...q.correct];a[0]=a[0]==='T'?'N':'T';assert.equal(evaluateExam(tf,{[q.id]:a}).details[0].points,.5);});
test('restore rejects another account and corrupt version/index',()=>{const s=newSession(createExam({contestId:'leon',grade:3,seed:1}),'user-a:child',1000);assert.equal(restoreSession(s,'user-b:child'),null);assert.equal(restoreSession({...s,version:'old'},s.scope),null);assert.equal(restoreSession({...s,index:999},s.scope),null);});
test('shared v1 attempt is private and non-ranking, idempotent history merge',()=>{const s=newSession(createExam({contestId:'kangur',grade:3,mode:'full',seed:4}),'u:c',1000);assert.throws(()=>toAttempt(s,'c'));finishSession(s,4500);const p=toAttempt(s,'c');assert.equal(p.studentId,'c');assert.equal(p.durationSeconds,3);assert.equal(p.isDemoOffline,true);assert.equal(p.rankingEligible,false);assert.deepEqual(p.rankingKey,rankingKey(s.exam));assert.equal(mergeHistory([p],[p]).length,1);assert.ok(!('details'in p));});
test('PDF HTML never exports solutions from an active test',()=>{const s=newSession(createExam({contestId:'leon',grade:3,seed:7}),'guest',1000);assert.throws(()=>printableHtml(s,true));const html=printableHtml(s,false);assert.ok(html.includes('lang="pl"'));assert.ok(!html.includes('numericCorrect'));assert.ok(!html.includes('explanation'));assert.ok(!html.includes(s.exam.questions[0].explanation));finishSession(s,2000);assert.ok(printableHtml(s,true).includes('Rozwi'));
 s.exam.questions[0].prompt='<img src=x onerror=alert(1)>';const escaped=printableHtml(s,false);assert.ok(!escaped.includes('<img'));assert.ok(escaped.includes('&lt;img'));
});
test('storage failures are explicit and reads recover',()=>{const bad={getItem(){throw Error('denied')},setItem(){throw Error('full')}};assert.deepEqual(readStored(bad,'key',[]),[]);assert.equal(writeStored(bad,'key',{}),false);});

test('Olimpus zero-correct explicit NONE differs from abstention',()=>{const e=createExam({contestId:'olimpus',grade:4,mode:'short',seed:44}),q=e.questions[0],x={...e,questions:[{...q,correct:[]}],startPoints:4,maxPoints:8};const a=evaluateExam(x,{[q.id]:'NONE'});assert.equal(a.details[0].points,4);assert.equal(a.details[0].correct,true);assert.equal(a.totalPoints,8);const b=evaluateExam(x,{});assert.equal(b.details[0].skipped,true);assert.equal(b.totalPoints,4);});

test('invalid finish timestamp leaves a local attempt active and answers intact', () => {
 const exam=createExam({contestId:'alfik',grade:3,mode:'short',seed:49});
 const s=newSession(exam,'guest',1000),q=exam.questions[0];
 assert.equal(selectAnswer(s,q.id,String(q.options[0])),true);
 const oldAnswer=s.answers[q.id];
 for(const invalid of [999,NaN,Infinity,'2000',null]){
  assert.throws(()=>finishSession(s,invalid),/Nieprawidłowy czas/);
  assert.equal(s.finishedAt,null);
  assert.equal(s.result,null);
  assert.equal(s.answers[q.id],oldAnswer);
 }
 assert.equal(restoreSession(JSON.parse(JSON.stringify(s)),'guest')?.finishedAt,null);
 const result=finishSession(s,2000);
 assert.equal(s.finishedAt,2000);
 assert.equal(s.result,result);
 assert.equal(finishSession(s,3000),result);
});

test('local history export refuses inconsistent completion, but restore recomputes the score', () => {
 const exam=createExam({contestId:'alfik',grade:3,mode:'short',seed:72});
 assert.throws(()=>newSession(exam,'u:child',Infinity),/Nieprawidłowy czas rozpoczęcia/);
 const active=newSession(exam,'u:child',1000);
 for(const finishedAt of [undefined,'2000',NaN,253402300800000]){
  const corrupt=structuredClone(active);
  corrupt.finishedAt=finishedAt;
  assert.equal(restoreSession(corrupt,'u:child'),null);
 }
 assert.throws(()=>finishSession(active,253402300800000),/Nieprawidłowy czas zakończenia/);
 assert.equal(active.finishedAt,null);
 const result=finishSession(active,2000);
 const expectedTotal=result.totalPoints;
 const exported=toAttempt(active,'child');
 assert.equal(exported.totalPoints,expectedTotal);
 assert.equal(exported.rankingEligible,false);
 active.result.totalPoints+=1;
 assert.throws(()=>toAttempt(active,'child'),/Nieprawidłowy zapis/);
 assert.throws(()=>finishSession(active,3000),/Nieprawidłowy zapis/);
 // Restoring a local snapshot may safely recompute its score from saved answers.
 const restored=restoreSession(structuredClone(active),'u:child');
 assert.ok(restored);
 assert.equal(toAttempt(restored,'child').totalPoints,expectedTotal);
 restored.answers[exam.questions[0].id]='altered';
 assert.throws(()=>toAttempt(restored,'child'),/Nieprawidłowy zapis/);
});
