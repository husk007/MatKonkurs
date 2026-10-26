import test from 'node:test';
import assert from 'node:assert/strict';
import {assertValidFirestoreNow, MAX_FIRESTORE_TIMESTAMP_MS, boundedLeaseUntil}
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

test('calculates ordinary lease expiry without changing the clock', () => {
  for (const now of [0, 1_000, Date.now()]) {
    assert.equal(boundedLeaseUntil(now, 30_000), now + 30_000);
    assert.equal(boundedLeaseUntil(now, 90_000), now + 90_000);
  }
});

test('accepts the final representable lease deadline', () => {
  assert.equal(boundedLeaseUntil(MAX_FIRESTORE_TIMESTAMP_MS - 30_000, 30_000),
    MAX_FIRESTORE_TIMESTAMP_MS);
});

test('rejects otherwise valid clocks whose lease extension overflows', () => {
  for (const leaseMs of [30_000, 90_000, 300_000]) {
    assert.throws(() => boundedLeaseUntil(MAX_FIRESTORE_TIMESTAMP_MS - leaseMs + 1, leaseMs),
      /Invalid Firestore lease deadline/);
  }
});

test('refuses invalid lease durations and malformed clocks', () => {
  for (const duration of [0, -1, 1.5, NaN, Infinity, null, '30000', 30000n,
    Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => boundedLeaseUntil(10, duration),
      /Invalid Firestore lease deadline/);
  }
  for (const now of [-1, 1.5, MAX_FIRESTORE_TIMESTAMP_MS + 1]) {
    assert.throws(() => boundedLeaseUntil(now, 30_000), /Invalid Firestore clock/);
  }
});
