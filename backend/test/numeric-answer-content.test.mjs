import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('word-only numeric keys are rejected', () => {
  for (const answer of ['owoc', 'OWOC', 'prawda', 'brak', 'x', 'cm', '', ' \n ', 'tak'])
    assert.equal(numeric(answer), false, answer);
  for (const answer of [null, 0, {}, '7'.repeat(2049)])
    assert.equal(numeric(answer), false);
});

test('numerical values, units, fractions and coordinates are possible', () => {
  for (const answer of ['5', '  -5,00  ', '5 cm', '5m\u00b2', '1/2', '(2,3)', '3:1', '0.05', '1 234', '\u221a2', '5 PLN', '10.'])
    assert.equal(numeric(answer), true, answer);
});

test('standalone symbolic constants remain possible', () => {
  for (const answer of ['\u03c0', ' -\u03c0 ', 'e', '\u221e'])
    assert.equal(numeric(answer), true, answer);
  for (const answer of ['pi', 'owoc \u03c0', 'brak \u221e', 'xyz e'])
    assert.equal(numeric(answer), false, answer);
});

test('numerals buried in ordinary words are not numeric answers', () => {
  for (const answer of ['owoc5', 'OWOC 5', 'odpowiedz: 5', 'brak 1',
      'NaN5', 'wynik to 2', 'abc=5', '\u221aowoc5', 'pi2'])
    assert.equal(numeric(answer), false, answer);
});

test('numeric-leading expressions and single-variable assignments still work', () => {
  for (const answer of ['5', '-5', '(2,3)', '(-1,2)', '[1,2]', '1/2',
      '\u221a2', '\u03c0/2', 'e^2', 'x=5', 'Y = -2', 'a = \u221a2',
      '5 cm', '5 jab\u0142ek', '1 234', '5m\u00b2'])
    assert.equal(numeric(answer), true, answer);
});

test('unbalanced or mismatched numeric delimiters are rejected', () => {
  for (const answer of ['(2,3', '[2,3', '(2,3]', '[2,3)', '5)', '5]',
      '(1+[2*3)', 'x=(5', 'x=[1,2)', '5+(3]', '5+(2))'])
    assert.equal(numeric(answer), false, answer);
});

test('balanced nested numeric delimiters preserve valid answers', () => {
  for (const answer of ['(2,3)', '[1,2]', '(1+[2*3])',
      'x=5', '5+(3)', '5 cm', '\u221a2'])
    assert.equal(numeric(answer), true, answer);
});
