import test from 'node:test';
import assert from 'node:assert/strict';
import {hasAmbiguousScalarBang} from '../src/factorial-scalar-guard.mjs';

test('numeric factorial-like output is not harmless punctuation', () => {
  for (const value of ['5!', ' 5 ! ', '+5!', '-5!', '5,0!', '5.0!', '0005!']) {
    assert.equal(hasAmbiguousScalarBang(value), true, value);
  }
});

test('legacy scalar optional unit and bang is also ambiguous', () => {
  for (const value of ['5 cm!', '5cm!', ' 5 PLN ! ', '5 m²!', '5%!', '5 zł!']) {
    assert.equal(hasAmbiguousScalarBang(value), true, value);
  }
});

test('ordinary numbers and mathematical expressions are unaffected', () => {
  for (const value of ['5', '5.', '5cm', '5 m²', 'n!', '5!!', '5+1!', 'x²',
    '5!+1', 'Pięć!', '!', '', null, undefined, 5]) {
    assert.equal(hasAmbiguousScalarBang(value), false, String(value));
  }
});
