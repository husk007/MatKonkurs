import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('new numeric keys reject invisible Unicode controls and format marks', () => {
  for (const answer of [
    '5\u200b', 'x=5\u2060', '5\ufe0f', '5\u200dcm',
    '5\u202e+2', '5\u0000cm', '5\u009fcm', '1\u2066+2\u2069',
    '5\u034f', '5\u00adcm'
  ]) assert.equal(numeric(answer), false, JSON.stringify(answer));
});

test('normal spaces, text units and math symbols remain accepted', () => {
  for (const answer of [
    '5', '5 cm', '5\ncm', '5\tcm', 'x=5', '(2,3)',
    '\u221a(\u03c0)', '\u03c0+e', '5m\u00b2', '1 234'
  ]) assert.equal(numeric(answer), true, JSON.stringify(answer));
});
