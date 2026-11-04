import test from 'node:test';
import assert from 'node:assert/strict';
import { assertSharedAttemptV1 } from './attempt-contract.mjs';

const makeAttempt = () => ({
  schemaVersion: '1.0', attemptId: 'attempt-1', studentId: 'pupil-1', testId: 'test-1',
  rankingKey: { schemaVersion: '1.0', contestId: 'kangur', editionId: null, grade: 3,
    category: null, stage: '1', mode: 'short', scoringModel: 'practice-unit', profileVersion: 'v1' },
  startPoints: 0, earnedPoints: 2, totalPoints: 2, maxPoints: 3,
  percentage: 66.66667, correctCount: 2, wrongCount: 1, skippedCount: 0,
  totalQuestions: 3, durationSeconds: 15, completedAt: '2026-11-04T09:00:00.000Z',
  isDemoOffline: true, rankingEligible: false, source: 'shared-v1'
});

test('accepts v1 practice attempt and returns exact payload', () => {
  const attempt = makeAttempt();
  assert.equal(assertSharedAttemptV1(attempt), attempt);
});

test('rejects unversioned, future, malformed and incomplete payloads', () => {
  for (const mutation of [
    x => { delete x.schemaVersion; },
    x => { x.schemaVersion = '2.0'; },
    x => { x.studentId = ''; },
    x => { x.correctCount = -1; },
    x => { x.percentage = Infinity; },
    x => { x.completedAt = 'yesterday'; },
    x => { x.rankingKey.grade = 100; },
    x => { x.source = 'untrusted'; }
  ]) {
    const item = makeAttempt(); mutation(item);
    assert.throws(() => assertSharedAttemptV1(item), TypeError);
  }
});

test('rejects private answer fields and extra nested compatibility keys', () => {
  for (const mutation of [
    x => { x.correctAnswer = 'A'; },
    x => { x.solution = 'secret'; },
    x => { x.rubric = {}; },
    x => { x.rankingKey.answerKey = 'A'; }
  ]) {
    const item = makeAttempt(); mutation(item);
    assert.throws(() => assertSharedAttemptV1(item), TypeError);
  }
});

test('rejects prototype-shaped and incorrectly typed payloads', () => {
  for (const candidate of [[], null, Object.create(null), { ...makeAttempt(), rankingKey: [] },
    { ...makeAttempt(), rankingEligible: 'false' }]) {
    assert.throws(() => assertSharedAttemptV1(candidate), TypeError);
  }
});
