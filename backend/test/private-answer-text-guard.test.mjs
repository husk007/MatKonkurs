import test from 'node:test';
import assert from 'node:assert/strict';
import {hasReadablePrivateAnswer as readable} from '../src/private-answer-text-guard.mjs';

const good = () => ({correctAnswer:'5', solution:'2 + 3 = 5', rubric:null,
  distractorReasons:{A:'Ta liczba jest za mała.', B:'Dodano o jeden za dużo.'}});

test('keeps useful post-test explanations, scalar results and nullable rubric', () => {
  assert.equal(readable(good()), true);
  assert.equal(readable({...good(), correctAnswer:'0', solution:'0 jest liczbą.'}), true);
  assert.equal(readable({...good(), rubric:'Za tok rozumowania: 1 pkt.'}), true);
  assert.equal(readable({...good(), solution:'Linia 1\nLinia 2'}), true);
  assert.equal(readable({...good(), solution:'To działa 👍🏽 i 👨‍👩‍👧.'}), true);
  assert.equal(readable({...good(), distractorReasons:{}}), true);
});

test('rejects visually empty answer, solution, rubric and distractor explanations', () => {
  const mutations = [
    {correctAnswer:'\u200b'}, {solution:'\u2060'}, {solution:'\u0000'},
    {solution:'\u202emylący'}, {rubric:'\u200b'}, {rubric:'\u0007Za zadanie'},
    {distractorReasons:{A:'\u200b'}},
    {distractorReasons:{A:'\u202eOdwrócony tekst'}},
    {distractorReasons:{A:17}},
    {correctAnswer:null}, {solution:''}, {rubric:42}, {distractorReasons:null},
    {distractorReasons:[]}
  ];
  for (const mutation of mutations)
    assert.equal(readable({...good(), ...mutation}), false, JSON.stringify(mutation));
  assert.equal(readable(null),false);
  assert.equal(readable([]),false);
});

test('private explanation keys reject hidden, reserved and duplicate option names', () => {
  for (const names of [
    ['__proto__'], ['constructor'], ['sourceText'], ['student-id'],
    ['A\u200b'], ['A\u202e'], ['A', 'a'], ['A', 'Ａ']
  ]) {
    const reasons = Object.fromEntries(names.map(key => [key, 'Powód.']));
    assert.equal(readable({...good(), distractorReasons: reasons}), false, names.join('/'));
  }
  assert.equal(readable({...good(), distractorReasons:{A:'Powód.', B:'Inny powód.'}}), true);
});
