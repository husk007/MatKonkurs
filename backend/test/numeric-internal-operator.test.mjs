import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNumericAnswerContent as numeric} from '../src/numeric-answer-content.mjs';

test('malformed interior operator pairs cannot certify numeric keys', () => {
  for (const value of ['5*/2', '5 + * 2', '5//2', '5^/2', '5==2', '5×÷2', 'x=5/:2'])
    assert.equal(numeric(value), false, value);
});

test('plain prose after an arithmetic operator is not a numeric operand', () => {
  for (const value of ['5+owoc', '5 - jabłka', '2/sekret', 'x=5+odpowiedź', '5×nic', '2:zero'])
    assert.equal(numeric(value), false, value);
});

test('unary signs, symbols, units, function-like notation and coordinates survive', () => {
  for (const value of ['5+-2', '5--2', '2^-3', '5/-2', '5+π', '5+x', '2+sin(1)',
    '5 cm', '5 jabłek', 'x=5', 'x=5+2', '(2,3)', '[1,2]', 'e^2', 'π/2', '10.'])
    assert.equal(numeric(value), true, value);
});
