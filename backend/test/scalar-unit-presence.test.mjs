import test from 'node:test';
import assert from 'node:assert/strict';
import {mismatchedScalarUnitPresence as mismatch} from '../src/scalar-unit-presence.mjs';

test('a dimensional answer and its bare number are different', () => {
  for (const [a, b] of [
    ['5 cm', '5'], ['5', '5cm'], ['+5,00 zl', '+5'],
    ['12 m\u00b2', '12'], ['4%', '4'], ['5', '5 PLN'],
    ['-2 h.', '-2'], ['5 kg', '5.0']
  ]) {
    assert.equal(mismatch(a, b), true, 'dimensioned-to-bare scalar');
    assert.equal(mismatch(b, a), true, 'bare-to-dimensioned scalar');
  }
});

test('equivalent unit spellings and bare numeric spellings remain possible', () => {
  for (const [a, b] of [
    ['5cm', '5,00 cm'], ['5 zl', '5 PLN'], ['2 m\u00b2', '2m\u00b2'],
    ['5', '5.0'], ['5.', '5'], ['5cm.', '5 cm'],
    ['1/2', '1/2'], ['five', '5'], ['5 kg', '6 m']
  ]) {
    assert.equal(mismatch(a, b), false, 'no inferred missing unit');
  }
});

test('unknown non-scalar inputs never create an independent equivalence', () => {
  for (const value of [null, 5, '', '5+0 cm', '5e1 cm', 'x'.repeat(129)]) {
    assert.equal(mismatch(value, '5'), false);
    assert.equal(mismatch('5', value), false);
  }
});
