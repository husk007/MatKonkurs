import test from 'node:test';
import assert from 'node:assert/strict';
import {presentHistoryScore, summarizeHistoryScores, mergeArchivedHistory} from './history-score-text.js';
import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';

const score = {totalPoints: 4, maxPoints: 10, percentage: 40};
const row = (extras = {}) => ({
  attemptId: 'attempt', studentId: 'child', rankingKey: {contestId: 'kangur'},
  completedAt: '2026-10-31T10:00:00Z', ...score, ...extras
});

test('a restored local result cannot show valid points with too many answers', () => {
  const bad = row({correctCount: 3, wrongCount: 1, totalQuestions: 2});
  assert.equal(isValidPublicLegacyAttemptShape(bad), false);
  assert.equal(presentHistoryScore(bad), 'Nieprawidłowe dane punktacji');
  assert.deepEqual(summarizeHistoryScores([bad]),
    {total: 1, counted: 0, invalidCount: 1, best: 0, average: 0});
});

test('a complete answer breakdown must exactly match the question total', () => {
  const bad = row({correctCount: 1, wrongCount: 0, skippedCount: 0, totalQuestions: 2});
  assert.equal(isValidPublicLegacyAttemptShape(bad), false);
  assert.equal(presentHistoryScore(bad), 'Nieprawidłowe dane punktacji');
});

test('invalid answer counter types are excluded from local statistics', () => {
  for (const incorrect of [2.5, -1, NaN, '3', Number.MAX_SAFE_INTEGER + 1]) {
    const bad = row({correctCount: incorrect});
    assert.equal(isValidPublicLegacyAttemptShape(bad), false);
    assert.equal(presentHistoryScore(bad), 'Nieprawidłowe dane punktacji');
  }
});

test('a locally corrupted count cannot displace a consistent server record', () => {
  const remote = row({correctCount: 1, wrongCount: 1, skippedCount: 0, totalQuestions: 2});
  const local = row({correctCount: 1, wrongCount: 1, skippedCount: 1, totalQuestions: 2});
  assert.equal(mergeArchivedHistory([local], [remote])[0], remote);
});

test('partial legacy counters remain readable and never get fabricated', () => {
  const partial = row({correctCount: 1, totalQuestions: 3});
  const absentTotal = row({correctCount: 1});
  assert.equal(isValidPublicLegacyAttemptShape(partial), true);
  assert.equal(presentHistoryScore(partial), '4 / 10 pkt (40%)');
  assert.equal(presentHistoryScore(absentTotal), '4 / 10 pkt (40%)');
  assert.equal(presentHistoryScore(score), '4 / 10 pkt (40%)');
  assert.equal(Object.hasOwn(partial,'skippedCount'), false);
});

test('valid complete counts, including skipped questions, remain readable', () => {
  const valid = row({correctCount: 1, wrongCount: 0, skippedCount: 2, totalQuestions: 3});
  assert.equal(isValidPublicLegacyAttemptShape(valid), true);
  assert.equal(presentHistoryScore(valid), '4 / 10 pkt (40%)');
});

test('throwing count accessor is contained without exposing private details', () => {
  const corrupt = row({totalQuestions: 3});
  Object.defineProperty(corrupt, 'correctCount', {enumerable: true, get() {throw Error('private Sources/child.pdf');}});
  assert.equal(presentHistoryScore(corrupt), 'Nieprawidłowe dane punktacji');
  assert.equal(summarizeHistoryScores([corrupt]).counted, 0);
});
