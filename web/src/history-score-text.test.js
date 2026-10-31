import test from 'node:test';
import assert from 'node:assert/strict';
import {presentHistoryScore, summarizeHistoryScores, mergeArchivedHistory} from './history-score-text.js';

const valid = {totalPoints: 13.5, maxPoints: 20, percentage: 67.5};

test('valid fractional points remain readable', () => {
  assert.equal(presentHistoryScore(valid), '13.5 / 20 pkt (68%)');
});
test('legitimate negative penalties remain visible', () => {
  assert.equal(presentHistoryScore({totalPoints: -0.25, maxPoints: 10, percentage: 0}), '-0.25 / 10 pkt (0%)');
});
test('an injected local-history total is never reflected as markup', () => {
  const result = presentHistoryScore({...valid, totalPoints: '<img src=x onerror=alert(1)>'});
  assert.equal(result, 'Nieprawid\u0142owe dane punktacji');
  assert.doesNotMatch(result, /<img|onerror|<script/);
});
test('malformed maximum and percentage do not become display text', () => {
  for (const row of [
    {...valid,maxPoints:'<script>alert(1)</script>'},
    {...valid,percentage:Infinity},
    {...valid,percentage:-1},
    {...valid,percentage:101},
    {...valid,totalPoints:21},
    {...valid,totalPoints:NaN},
    {...valid,maxPoints:-2},
    {...valid,maxPoints:0}
  ]) assert.equal(presentHistoryScore(row), 'Nieprawid\u0142owe dane punktacji');
});
test('unsafe objects cannot run custom coercion or leak their diagnostics', () => {
  const dangerous = {toString: () => {throw new Error('/private/Sources/child.pdf token');}};
  assert.equal(presentHistoryScore({...valid,totalPoints:dangerous}), 'Nieprawid\u0142owe dane punktacji');
});
test('throwing getters fail closed', () => {
  const row = {...valid};
  Object.defineProperty(row,'totalPoints',{get(){throw new Error('secret');}});
  assert.equal(presentHistoryScore(row), 'Nieprawid\u0142owe dane punktacji');
});
test('missing history scores do not throw', () => {
  assert.equal(presentHistoryScore(null), 'Nieprawid\u0142owe dane punktacji');
  assert.equal(presentHistoryScore({}), 'Nieprawid\u0142owe dane punktacji');
});

test('inconsistent percentages cannot inflate the archived result', () => {
  assert.equal(presentHistoryScore({totalPoints: 2, maxPoints: 10, percentage: 99}), 'Nieprawidłowe dane punktacji');
  assert.equal(presentHistoryScore({totalPoints: 0, maxPoints: 10, percentage: 0}), '0 / 10 pkt (0%)');
});
test('older whole-percent rounded history remains readable', () => {
  assert.equal(presentHistoryScore({totalPoints: 12.5, maxPoints: 20, percentage: 63}), '12.5 / 20 pkt (63%)');
});
test('history summary ignores inconsistent rows without deleting them', () => {
  const bad = {totalPoints: 1, maxPoints: 10, percentage: 100};
  assert.deepEqual(summarizeHistoryScores([valid, bad, {totalPoints: -0.25, maxPoints: 10, percentage: 0}]), {
    total: 3, counted: 2, invalidCount: 1, best: 67.5, average: 33.75
  });
});
test('an entirely damaged history never reports fabricated averages', () => {
  assert.deepEqual(summarizeHistoryScores([{...valid,percentage:100}, null]), {
    total: 2, counted: 0, invalidCount: 2, best: 0, average: 0
  });
  assert.deepEqual(summarizeHistoryScores(null), {total:0,counted:0,invalidCount:0,best:0,average:0});
});
test('bad getters are excluded from aggregate results', () => {
  const row = new Proxy(valid, {get(){throw new Error('private source');}});
  assert.deepEqual(summarizeHistoryScores([valid,row]).invalidCount, 1);
});

const archived = (attemptId, completedAt, extra = {}) => ({
  attemptId, studentId: 'child', completedAt, rankingKey: {contestId:'kangur'},
  totalPoints: 4, maxPoints: 10, percentage: 40, ...extra
});

test('merged history is sorted by the actual UTC instant, not timestamp text', () => {
  const earlier = archived('earlier', '2026-10-31T10:30:00+02:00'); // 08:30Z
  const later = archived('later', '2026-10-31T09:15:00Z'); // 09:15Z
  assert.deepEqual(mergeArchivedHistory([earlier], [later]).map(x => x.attemptId),
    ['later', 'earlier']);
});

test('chronological merge respects sub-second precision across UTC offsets', () => {
  const earlier = archived('earlier', '2026-10-31T10:00:00.900000000+01:00');
  const later = archived('later', '2026-10-31T09:00:00.900000001Z');
  assert.deepEqual(mergeArchivedHistory([earlier, later], []).map(x => x.attemptId),
    ['later', 'earlier']);
});

test('malformed old timestamps are retained but do not precede verified instants', () => {
  const damaged = archived('damaged', '2026-02-30T11:00:00Z');
  const valid = archived('valid', '2025-01-01T12:00:00Z');
  assert.deepEqual(mergeArchivedHistory([damaged, valid], []).map(x => x.attemptId),
    ['valid', 'damaged']);
  assert.deepEqual(mergeArchivedHistory([damaged], []), [damaged]);
});

test('same attempt ID dedup still prefers coherent local history without modifying rows', () => {
  const remote = archived('same', '2026-10-31T10:00:00Z', {percentage:999});
  const local = archived('same', '2026-10-31T11:00:00+01:00');
  assert.deepEqual(mergeArchivedHistory([local], [remote]), [local]);
});
