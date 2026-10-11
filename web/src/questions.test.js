import test from 'node:test';
import assert from 'node:assert/strict';
import {contests,profileFor,makeQuestions,score} from './questions.js';
test('ka\u017cda klasa konkursu tworzy poprawne autorskie \u0107wiczenia',()=>{
  for(const contest of contests) for(const grade of contest.grades){
    const qs=makeQuestions(contest.id,grade,12,20260929);
    assert.equal(qs.length,12);
    if(contest.id==='omj') qs.forEach(q=>{assert.equal(q.type,'tf');assert.equal(q.options.length,3);assert.equal(q.correct.length,3);});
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
