import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalDecimalAnswer, equivalentPlainDecimals as equals}
  from '../src/numeric-answer-equivalence.mjs';
import {independentAnswersAgree as agree} from '../src/answer-equivalence.mjs';

test('finite decimal spellings are equivalent without floating-point rounding', () => {
  for (const [left, right] of [
    ['2,50', '2.5'], ['+00012,300', '12.3'], ['-0,000', '+0'],
    ['000.00100', '0,001'], ['999999999999999999999,0', '999999999999999999999'],
    ['-00042.020', '-42,02']
  ]) {
    assert.equal(equals(left, right), true, left + " versus " + right);
    assert.equal(equals(right, left), true, right + " versus " + left);
  }
  assert.equal(canonicalDecimalAnswer(' -00042,0200 '), '-42.02');
});

test('different numbers and unsafe shorthand are not declared equivalent', () => {
  for (const [left, right] of [
    ['2,50', '2,05'], ['-1', '1'], ['0.001', '0.01'],
    ['1/2', '0,5'], ['1e3', '1000'], ['2+3', '5'],
    ['.5', '0.5'], ['2.', '2'], ['1 000', '1000'],
    ['2 cm', '2 m'], ['Infinity', 'Infinity'], ['NaN', 'NaN']
  ]) assert.equal(equals(left, right), false, left + " versus " + right);
  for (const value of [null, undefined, 4, '', 'x'.repeat(129)])
    assert.equal(canonicalDecimalAnswer(value), null);
});

test('only numeric answer format permits conservative decimal equivalence', () => {
  assert.equal(agree({formatId:'numeric'}, '2,50', '2.5', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '+00012,30', '12.3', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '2,50', '2,05', 'kangur'), false);
  assert.equal(agree({formatId:'numeric'}, '1/2', '0.5', 'kangur'), false);
  assert.equal(agree({formatId:'numeric'}, '2 cm', '2 m', 'kangur'), false);
  assert.equal(agree({formatId:'short_text'}, '2,50', '2.5', 'kangur'), false);
  assert.equal(agree({formatId:'open_reasoning'}, '2,50', '2.5', 'kangur'), false);
});

test('existing strict normalized fallback remains for non-decimal answers', () => {
  assert.equal(agree({formatId:'numeric'}, ' 5 ', ' 5 ', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '  5 m ', '5 m', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '1/2', '1/2', 'kangur'), true);
  assert.equal(agree({formatId:'numeric'}, '5', null, 'kangur'), false);
  assert.equal(agree(null, '5', '5', 'kangur'), false);
});

test('blind numeric verification rejects 5! as equivalent to 5', () => {
  const q = {formatId: 'numeric'};
  for (const [privateAnswer, verifiedAnswer] of [
    ['5', '5!'], ['5!', '5'], ['5!', '5!'],
    ['5 cm', '5 cm!'], ['5 cm!', '5 cm']
  ]) {
    assert.equal(agree(q, privateAnswer, verifiedAnswer, 'kangur'), false,
      `${privateAnswer} versus ${verifiedAnswer}`);
  }
  assert.equal(agree(q, '5', '5.', 'kangur'), true,
    'ordinary final dot stays compatible with Android scoring');
  assert.equal(agree(q, '120', '120', 'kangur'), true);
});

test('new numeric verifier requires explicit dimensional units on both sides', () => {
  const q = {formatId:'numeric'};
  for (const [dimensioned,bare] of [['5 cm','5'],['1,5 m','1.5'],['2 zł','2'],['12 m²','12']]) {
    assert.equal(agree(q,dimensioned,bare,'kangur'),false);
    assert.equal(agree(q,bare,dimensioned,'kangur'),false);
  }
  assert.equal(agree(q,'5cm','5 cm','kangur'),true);
  assert.equal(agree(q,'5 zł','5 PLN','kangur'),true);
  assert.equal(agree(q,'5','5.0','kangur'),true);
});
