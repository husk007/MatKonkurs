import test from 'node:test';
import assert from 'node:assert/strict';
import { sortLegacyHistoryNewestFirst } from './legacy-history-chronology.js';

test('newest-first order uses absolute UTC instants rather than timezone text', () => {
  const rows = [
    {attemptId: 'earlier', completedAt: '2026-11-01T10:00:00+02:00'},
    {attemptId: 'later', completedAt: '2026-11-01T09:00:00Z'}
  ];
  assert.strictEqual(sortLegacyHistoryNewestFirst(rows), rows);
  assert.deepEqual(rows.map(row => row.attemptId), ['later', 'earlier']);
});

test('fractional second precision survives pagination and timezone changes', () => {
  const rows = [
    {attemptId: 'older', completedAt: '2026-11-01T08:00:00.000000001Z'},
    {attemptId: 'newer', completedAt: '2026-11-01T09:00:00.000000002+01:00'}
  ];
  assert.deepEqual(sortLegacyHistoryNewestFirst(rows).map(row => row.attemptId), ['newer','older']);
});

test('missing dates remain last, without silently excluding older attempts', () => {
  const rows = [
    {attemptId:'undated-a'},
    {attemptId:'newer', completedAt:'2026-10-30T23:00:00Z'},
    {attemptId:'undated-b'},
    {attemptId:'older', completedAt:'2026-10-30T10:00:00Z'}
  ];
  assert.deepEqual(sortLegacyHistoryNewestFirst(rows).map(row=>row.attemptId),
    ['newer','older','undated-a','undated-b']);
});

test('equivalent timezone offsets and trailing zeroes keep stable input order', () => {
  const rows = [
    {attemptId:'z', completedAt:'2026-11-01T08:00:00.123Z'},
    {attemptId:'offset', completedAt:'2026-11-01T09:00:00.123000+01:00'}
  ];
  assert.deepEqual(sortLegacyHistoryNewestFirst(rows).map(row=>row.attemptId), ['z','offset']);
});

test('malformed timestamps cannot be reinterpreted by Date.parse', () => {
  assert.throws(() => sortLegacyHistoryNewestFirst([
    {completedAt:'2026-02-30T10:00:00Z'},
    {completedAt:'2026-03-01T10:00:00Z'}
  ]), TypeError);
});
