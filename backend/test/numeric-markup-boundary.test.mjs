import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('new numeric answers reject nonmathematical markup and pictographs', () => {
  for (const value of [
    '5<iframe>', '5<img src=x>', '5>4', '5@admin', '5#1',
    '5😀', '5\\frac{1}{2}', '5"cm"', "5'", '5{1}', '5`cm`'
  ]) assert.equal(numeric(value), false, JSON.stringify(value));
});

test('valid numeric expression, human quantity and math notation are retained', () => {
  for (const value of [
    '5', '-5,00', '5 cm', '5 jabłek', '5m²', '5°', '1/2',
    '(2,3)', '[1,2]', '3:1', '5+π', '√(π)', 'π+e',
    'x=π', 'x=5', '5;6', '1 234', '10.'
  ]) assert.equal(numeric(value), true, JSON.stringify(value));
});
