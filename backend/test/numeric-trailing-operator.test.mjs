import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('unfinished trailing arithmetic operators fail closed', () => {
  for (const answer of ['5+', '5 -', '5*', '5/', '5^', '5:', 'x=5=', '(2,3)+',
    '[1,2] /', '5+   ', '6\u00d7', '8\u00f7', '2\u00b7'])
    assert.equal(numeric(answer), false, answer);
});

test('complete arithmetic forms and decimal punctuation remain possible', () => {
  for (const answer of ['5+3', '5 - 2', '5*2', '5/2', '2^3', '3:1', 'x=5',
    '(2,3)', '[1,2]', '6\u00d74', '8\u00f72', '2\u00b73', '10.', '5 cm'])
    assert.equal(numeric(answer), true, answer);
});
