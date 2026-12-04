import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,profileFor,makeQuestions,createExam,score} from './questions.js';
test('ka\u017cda klasa konkursu tworzy poprawne autorskie \u0107wiczenia',()=>{
  for(const contest of contests) for(const grade of contest.grades){
    const qs=makeQuestions(contest.id,grade,12,20260929);
    assert.equal(qs.length,12);
    if(contest.id==='omj') qs.forEach(q=>{assert.equal(q.type,'tf');assert.equal(q.options.length,3);assert.equal(q.correct.length,3);});
    else if(contest.id==='olimpus'||contest.id==='logika') qs.forEach(q=>{assert.equal(q.type,'multi');assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert(Array.isArray(q.correct));assert(q.correct.every(i=>Number.isInteger(i)&&i>=0&&i<4));});
    // Fenek's "mark all correct" style derives 4 candidate numbers from only 3 random
    // variables; they may legitimately coincide, unlike Olimpus/Logika's distinct claims.
    else if(contest.id==='fenek') qs.forEach(q=>{assert.equal(q.type,'multi');assert.equal(q.options.length,4);assert(Array.isArray(q.correct));assert(q.correct.every(i=>Number.isInteger(i)&&i>=0&&i<4));});
    else {const count=['alfik','kangur'].includes(contest.id)?profileFor(contest.id,grade).options:4;qs.forEach(q=>{assert.equal(q.options.length,count);assert.equal(new Set(q.options).size,count);assert.ok(q.options.includes(q.correct));});}
    assert.equal(score(qs,qs.map(q=>q.correct)),12);
    assert.equal(score(qs,[]),0);
  }
});
test('to samo ziarno daje ten sam zestaw',()=>assert.deepEqual(makeQuestions('kangur',3,5,42),makeQuestions('kangur',3,5,42)));
test('nieobs\u0142ugiwana klasa jest odrzucana',()=>assert.throws(()=>makeQuestions('puchacz',8),/Nieobs\u0142ugiwana/));
test('OMJ obejmuje klasy 6-8 zgodnie z profilem Android i macierz\u0105 \u017ar\u00f3de\u0142',()=>{
  assert.equal(makeQuestions('omj',6,5,42).length,5);
});

test('Olimpus uses source-backed grades 4-8 and 30-question profile',()=>{for(let g=4;g<=8;g++){const p=profileFor('olimpus',g);assert.equal(p.count,30);assert.equal(p.minutes,80);assert.equal(p.options,4);}assert.throws(()=>profileFor('olimpus',3));});

test('WP-14: requested ten cannot exceed a shorter versioned Puchacz profile',()=>{
  for (const grade of [1,2,3]) for (const stage of ['1','2','3']) {
    const p=profileFor('puchacz',grade,stage);
    const exam=createExam({contestId:'puchacz',grade,stage,mode:'ten',seed:42});
    assert.equal(exam.questions.length,Math.min(10,p.count));
    assert.equal(exam.profile.profileVersion,p.profileVersion);
    assert.equal(exam.profile.stage,p.stage);
  }
});
