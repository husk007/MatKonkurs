import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,makeQuestions,score} from './questions.js';
test('każda klasa konkursu tworzy poprawne autorskie ćwiczenia',()=>{
  for(const contest of contests) for(const grade of contest.grades){
    const qs=makeQuestions(contest.id,grade,12,20260929);
    assert.equal(qs.length,12);
    qs.forEach(q=>{assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.correct));});
    assert.equal(score(qs,qs.map(q=>q.correct)),12);
    assert.equal(score(qs,[]),0);
  }
});
test('to samo ziarno daje ten sam zestaw',()=>assert.deepEqual(makeQuestions('kangur',3,5,42),makeQuestions('kangur',3,5,42)));
test('nieobsługiwana klasa jest odrzucana',()=>assert.throws(()=>makeQuestions('puchacz',8),/Nieobsługiwana/));

test('OMJ obejmuje klasy 6-8 zgodnie z profilem Android i macierzą źródeł',()=>{
  assert.equal(makeQuestions('omj',6,5,42).length,5);
});
