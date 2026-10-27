import test from 'node:test';
import assert from 'node:assert/strict';
import {isPercentScalar, mismatchedPercentScalar}
  from '../src/percentage-scalar-guard.mjs';

test('recognizes client-scoreable percent-scalars, including unit spacing', () => {
  for (const value of ['5%', '5 %', ' 5% ', '5,0%', '5.0 %', '+5%', '-5 %', '0%.'])
    assert.equal(isPercentScalar(value), true, value);
});

test('does not mistake expressions, normal units or other formats for percentages', () => {
  for (const value of ['5', '5.', '5 cm', '5/100', '5%+1', '5‰', 'x%',
    '5%!', '5. %', '', null, undefined, 5, '5'.repeat(130) + '%'])
    assert.equal(isPercentScalar(value), false, String(value));
});

test('only a percentage-vs-nonpercentage match requires rejection', () => {
  for (const [left, right] of [['5%', '5'], ['5 %', '5.0'], ['-2%', '-2']]) {
    assert.equal(mismatchedPercentScalar(left, right), true);
    assert.equal(mismatchedPercentScalar(right, left), true);
  }
  for (const [left, right] of [['5%', '5.0 %'], ['5', '5.0'], ['A', 'B']])
    assert.equal(mismatchedPercentScalar(left, right), false);
});
