import test from 'node:test';
import assert from 'node:assert/strict';
import {QUOTA_RETENTION_HOURS, quotaExpiresAt} from '../src/quota-retention.mjs';
import {MAX_FIRESTORE_TIMESTAMP_MS} from '../src/firestore-clock.mjs';

const HOUR_MS = 3_600_000;
test('retention stays fixed at 72 hours after UTC quota hour closes', () => {
  assert.equal(QUOTA_RETENTION_HOURS, 72);
  for (const hour of [0, 1, 12, 498_000]) {
    const expiry = quotaExpiresAt(hour);
    assert.equal(expiry instanceof Date, true);
    assert.equal(expiry.getTime(), (hour + 1) * HOUR_MS + 72 * HOUR_MS);
    assert.equal(expiry.getUTCMinutes(), 0);
    assert.equal(expiry.getUTCSeconds(), 0);
  }
});

test('expiry does not depend on arrival time or quota increments', () => {
  const hour = Math.floor(Date.UTC(2026, 9, 22, 12, 45) / HOUR_MS);
  assert.equal(quotaExpiresAt(hour).toISOString(), '2026-10-25T13:00:00.000Z');
  assert.equal(quotaExpiresAt(hour).getTime(), quotaExpiresAt(hour).getTime());
});

test('different buckets expire one hour apart and never inside quota hour', () => {
  const hour = 500_000;
  assert.equal(quotaExpiresAt(hour + 1).getTime() - quotaExpiresAt(hour).getTime(), HOUR_MS);
  assert.ok(quotaExpiresAt(hour).getTime() > (hour + 1) * HOUR_MS);
});

test('a JavaScript Date in year 10000 is not a valid Firestore TTL Timestamp', () => {
  const latestHour = Math.floor(MAX_FIRESTORE_TIMESTAMP_MS / HOUR_MS) -
    1 - QUOTA_RETENTION_HOURS;
  const last = quotaExpiresAt(latestHour);
  assert.ok(last.getTime() <= MAX_FIRESTORE_TIMESTAMP_MS);
  const outside = (latestHour + 2 + QUOTA_RETENTION_HOURS) * HOUR_MS;
  assert.ok(outside > MAX_FIRESTORE_TIMESTAMP_MS);
  assert.equal(Number.isFinite(new Date(outside).getTime()), true);
  assert.throws(() => quotaExpiresAt(latestHour + 1),
    /Quota expiry outside supported timestamp range/);
});

test('invalid or overflowing hours fail closed', () => {
  for (const hour of [-1, NaN, Infinity, -Infinity, 1.3, '123', null, Number.MAX_SAFE_INTEGER]) {
    assert.throws(() => quotaExpiresAt(hour), TypeError);
  }
});
