import test from 'node:test';
import assert from 'node:assert/strict';
import {independentAnswersAgree as agree} from '../src/answer-equivalence.mjs';
const numeric = {formatId:'numeric'};

test('numeric equivalence matches Android scalar handling for decimal aliases and units', () => {
  for (const [left, right] of [
    ['5 cm', '5cm'], ['5 zł', '5 PLN'], ['1,50 m', '1.5m'],
    ['5.', '5'], ['5 litrów', '5 L'],
    ['2 minuty', '2 min'], ['3 godziny', '3 h']
  ]) {
    assert.equal(agree(numeric, left, right, 'kangur'), true, `${left} vs ${right}`);
    assert.equal(agree(numeric, right, left, 'kangur'), true, `${right} vs ${left}`);
  }
});

test('numeric equivalence rejects Unicode collisions, unsafe units and percentages', () => {
  for (const [left, right] of [
    ['５', '5'], ['Ⅳ', 'IV'], ['5 cm', '5 m'], ['5', '5 km'],
    ['5 cm²', '5 cm³'], ['1e3', '1000'], ['2+3', '5'],
    ['12%', '12 %'], ['12%', '12'], ['12%', '12%']
  ]) assert.equal(agree(numeric, left, right, 'kangur'), false, `${left} vs ${right}`);
});

test('non-numeric formats retain their existing independent comparison rules', () => {
  assert.equal(agree({formatId:'short_text'}, '5cm', '5 cm', 'kangur'), false);
  assert.equal(agree({formatId:'open_reasoning'}, '5 zł', '5 PLN', 'kangur'), false);
});
