import test from 'node:test';
import assert from 'node:assert/strict';
import {assertValidFirestoreNow, MAX_FIRESTORE_TIMESTAMP_MS, boundedLeaseUntil,
  MAX_FIRESTORE_LEASE_MS, isRepresentableFirestoreLease, isActiveFirestoreLease}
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

test('rejects clocks outside the Firestore Timestamp range even when Date accepts them', () => {
  assert.equal(MAX_FIRESTORE_TIMESTAMP_MS, Date.UTC(9999, 11, 31, 23, 59, 59, 999));
  for (const now of [Date.UTC(10000, 0, 1), 8_640_000_000_000_000]) {
    assert.equal(Number.isFinite(new Date(now).getTime()), true);
    assert.throws(() => assertValidFirestoreNow(now), TypeError);
  }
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
    Number.MAX_SAFE_INTEGER, MAX_FIRESTORE_LEASE_MS + 1]) {
    assert.throws(() => boundedLeaseUntil(10, duration),
      /Invalid Firestore lease deadline/);
  }
  for (const now of [-1, 1.5, MAX_FIRESTORE_TIMESTAMP_MS + 1]) {
    assert.throws(() => boundedLeaseUntil(now, 30_000), /Invalid Firestore clock/);
  }
});

test('stored lease deadline must be representable, even if it is expired', () => {
  for (const accepted of [0, 100, MAX_FIRESTORE_TIMESTAMP_MS])
    assert.equal(isRepresentableFirestoreLease(accepted), true);
  for (const rejected of [-1, 1.5, NaN, Infinity, '100', null,
    MAX_FIRESTORE_TIMESTAMP_MS + 1, Date.UTC(10000, 0, 1), Number.MAX_SAFE_INTEGER])
    assert.equal(isRepresentableFirestoreLease(rejected), false);
});

test('active lease cannot be longer than the maximum configured service lease', () => {
  const now = 100_000;
  for (const duration of [1, 30_000, 90_000, MAX_FIRESTORE_LEASE_MS])
    assert.equal(isActiveFirestoreLease(now + duration, now), true);
  for (const deadline of [now, now - 1, -1, '100100', 1.5,
    now + MAX_FIRESTORE_LEASE_MS + 1, MAX_FIRESTORE_TIMESTAMP_MS + 1])
    assert.equal(isActiveFirestoreLease(deadline, now), false);
});

test('active lease check never trusts an invalid current clock', () => {
  for (const now of [-1, NaN, MAX_FIRESTORE_TIMESTAMP_MS + 1])
    assert.throws(() => isActiveFirestoreLease(1000, now), /Invalid Firestore clock/);
});
