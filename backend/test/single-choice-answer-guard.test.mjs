import test from 'node:test';
import assert from 'node:assert/strict';
import {hasUnambiguousSingleChoiceAnswer as accepts}
  from '../src/single-choice-answer-guard.mjs';

const options = () => [{id: 'A', text: 'cztery'}, {id: 'B', text: 'pięć'}];

test('a single-choice answer matching exactly one option ID is accepted', () => {
  assert.equal(accepts('single_choice', options(), 'B'), true);
  assert.equal(accepts('single_choice', options(), ' b '), true);
});

test('a single-choice answer matching exactly one visible option text is accepted', () => {
  assert.equal(accepts('single_choice', options(), ' PIĘĆ '), true);
  assert.equal(accepts('single_choice', [{id:'A',text:'5'}, {id:'B',text:'6'}], '5'), true);
});

test('unknown IDs, multiple IDs and unrelated text are rejected', () => {
  for (const answer of ['Z', 'A,B', 'Dwa', '', '\u200b', '5\u200b', null, 1]) {
    assert.equal(accepts('single_choice', options(), answer), false, String(answer));
  }
});

test('an ID that also identifies a different option text is ambiguous', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'3'}, {id:'B',text:'A'}], 'A'), false);
  assert.equal(accepts('single_choice', [{id:'A',text:'3'}, {id:'a',text:'4'}], 'A'), false);
});

test('visually equivalent choice text cannot manufacture a second answer', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'5'}, {id:'B',text:'５'}], '5'), false);
});

test('a Unicode lookalike is not considered score-equivalent to option text', () => {
  assert.equal(accepts('single_choice', [{id:'A',text:'５'}, {id:'B',text:'6'}], '5'), false);
  assert.equal(accepts('single_choice', [{id:'A',text:'５'}, {id:'B',text:'6'}], 'A'), true);
});

test('missing and malformed choice sets fail closed', () => {
  for(const values of [null, [], [{id:'A',text:'2'}], [{id:'A',text:'1'}, {id:null,text:'2'}]]) {
    assert.equal(accepts('single_choice', values, 'A'), false);
  }
});

test('other question formats preserve the existing answer protocol', () => {
  for(const format of ['numeric', 'multiple_choice', 'true_false_statements', 'short_text', 'open_reasoning']) {
    assert.equal(accepts(format, [], 'uninterpreted answer'), true);
  }
});
