import test from 'node:test';
import assert from 'node:assert/strict';
import {assertValidFirestoreNow, MAX_FIRESTORE_TIMESTAMP_MS}
  from '../src/firestore-clock.mjs';

test('accepts bounded integral UTC milliseconds unchanged', () => {
  for (const now of [0, 1, 1_000, Date.now(), MAX_FIRESTORE_TIMESTAMP_MS])
    assert.equal(assertValidFirestoreNow(now), now);
});

test('rejects negative, fractional and nonnumeric clocks', () => {
  for (const now of [-1, -0.1, 1.5, NaN, Infinity, -Infinity, undefined, null,
    '100', 100n, {}, new Date(), MAX_FIRESTORE_TIMESTAMP_MS + 1]) {
    assert.throws(() => assertValidFirestoreNow(now), /Invalid Firestore clock/);
  }
});

test('rejects clocks that cannot represent JavaScript Date timestamps', () => {
  assert.throws(() => assertValidFirestoreNow(Number.MAX_SAFE_INTEGER), TypeError);
});
