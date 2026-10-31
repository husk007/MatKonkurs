import test from 'node:test';
import assert from 'node:assert/strict';
import {presentHistoryScore, summarizeHistoryScores, mergeArchivedHistory} from './history-score-text.js';

const valid = {totalPoints: 4, maxPoints: 10, percentage: 40};
const bad = {...valid, startPoints: 2, earnedPoints: 3};
const row = (id, extras = {}) => ({
  studentId: 'child', attemptId: id, rankingKey: {contestId: 'kangur'},
  completedAt: '2026-10-31T10:00:00Z', ...valid, ...extras
});

test('local restored history with contradictory components never displays a valid score', () => {
  assert.equal(presentHistoryScore(bad), 'Nieprawidłowe dane punktacji');
});
test('contradictory components do not inflate aggregate history metrics', () => {
  assert.deepEqual(summarizeHistoryScores([valid, bad]),
    {total: 2, counted: 1, invalidCount: 1, best: 40, average: 40});
});
test('a percentage-coherent but breakdown-corrupt local row cannot displace verified remote history', () => {
  const remote = row('same', {startPoints: 0, earnedPoints: 4});
  const restored = row('same', {startPoints: 2, earnedPoints: 3});
  assert.equal(mergeArchivedHistory([restored], [remote])[0], remote);
});
test('old partial history with no point breakdown remains visible', () => {
  assert.equal(presentHistoryScore(valid), '4 / 10 pkt (40%)');
});
test('valid negative penalties and binary floating point rounding are preserved', () => {
  assert.equal(presentHistoryScore({
    startPoints: 3, earnedPoints: -1.5, totalPoints: 1.5, maxPoints: 10, percentage: 15
  }), '1.5 / 10 pkt (15%)');
  assert.equal(presentHistoryScore({
    startPoints: 0.1, earnedPoints: 0.2, totalPoints: 0.3, maxPoints: 1, percentage: 30
  }), '0.3 / 1 pkt (30%)');
});
test('throwing score component getter never leaks diagnostics', () => {
  const getter = {...valid, earnedPoints: 4};
  Object.defineProperty(getter, 'startPoints', {
    enumerable: true, get() {throw Error('secret private.pdf');}
  });
  assert.equal(presentHistoryScore(getter), 'Nieprawidłowe dane punktacji');
});
