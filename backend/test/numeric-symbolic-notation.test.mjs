import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('simple radical and symbolic-constant answers are numerical evidence', () => {
  for (const value of ['\u221a(2)', '\u221a(2,5)', '\u221a(\u03c0)', '\u221a\u03c0',
    '-\u221ae', 'x=\u03c0', 'Y=e', 'x=\u03c0+e', '\u03c0+e', '\u03c0^e', 'e/\u03c0',
    'x=\u221a(2)', 'x=\u221a(\u03c0)'])
    assert.equal(numeric(value), true, value);
});

test('symbolic notation never treats ordinary text as a numeric answer', () => {
  for (const value of ['\u221a(owoc)', '\u221a(2)owoc', '\u221a(2)secret',
    '\u03c0+owoc', '\u03c0+', 'x=owoc', '\u03c0//e', '5*/2', '5+owoc',
    'x=\u03c0+secret', 'x=\u221a(2)extra', '\u221a(2+3)', '\u03c0 e',
    '5+', 'x=5=', 'owoc5'])
    assert.equal(numeric(value), false, value);
});

test('legacy numeric preflight examples stay unchanged', () => {
  for (const value of ['5', '5 cm', 'x=5', '(2,3)', '1/2', '2+sin(1)',
    '5+-2', '5+x', '\u03c0/2', '\u221a2'])
    assert.equal(numeric(value), true, value);
  for (const value of ['owoc', 'owoc5', '5/', '(2,3', '5+odpowied\u017a',
    'x=5+', '5^/2'])
    assert.equal(numeric(value), false, value);
});
