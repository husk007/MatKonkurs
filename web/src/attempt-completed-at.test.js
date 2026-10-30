import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidAttemptCompletedAt, compareAttemptCompletedAt } from './attempt-completed-at.js';

test('accepts UTC and offset dates, leap days and fractional seconds', () => {
  for (const value of [
    '2026-10-30T10:00:00Z', '2026-10-30T11:00:00+01:00',
    '2024-02-29T23:59:59.123456789Z', '2026-10-30t10:00:00z',
    '0001-01-01T00:00:00Z', '9999-12-31T23:59:59Z'
  ]) assert.equal(isValidAttemptCompletedAt(value), true, value);
});

test('rejects invalid calendar dates, missing offsets and non-ISO text', () => {
  for (const value of [
    null, '', 0, '2026-02-29T12:00:00Z', '2024-02-30T12:00:00Z',
    '2026-04-31T12:00:00Z', '2026-00-01T12:00:00Z',
    '2026-10-30T24:00:00Z', '2026-10-30T12:60:00Z',
    '2026-10-30T12:00:60Z', '2026-10-30T12:00:00',
    '2026-10-30T12:00:00+24:00', '0000-01-01T00:00:00Z',
    '2026-10-30T12:00:00Z private answer',
    '2026-10-30T12:00:00.' + '9'.repeat(70) + 'Z'
  ]) assert.equal(isValidAttemptCompletedAt(value), false, String(value));
});

test('orders by instant rather than displayed offset or local clock', () => {
  assert.equal(compareAttemptCompletedAt('2026-10-30T12:00:00+02:00',
    '2026-10-30T11:30:00Z'), -1);
  assert.equal(compareAttemptCompletedAt('2026-10-30T09:00:00-02:00',
    '2026-10-30T10:30:00Z'), 1);
  assert.equal(compareAttemptCompletedAt('2026-10-30T10:00:00Z',
    '2026-10-30T11:00:00+01:00'), 0);
});

test('preserves sub-millisecond ordering and equal trailing zeros', () => {
  assert.equal(compareAttemptCompletedAt('2026-10-30T10:00:00.123456789Z',
    '2026-10-30T10:00:00.123456790Z'), -1);
  assert.equal(compareAttemptCompletedAt('2026-10-30T10:00:00.123Z',
    '2026-10-30T10:00:00.123000000Z'), 0);
  assert.throws(() => compareAttemptCompletedAt('garbage', '2026-10-30T10:00:00Z'), TypeError);
});
