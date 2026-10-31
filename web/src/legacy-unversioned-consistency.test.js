import test from 'node:test';
import assert from 'node:assert/strict';
import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';

test('unversioned history cannot contradict a complete score triple', () => {
  for (const row of [
    {studentId:'s', totalPoints:2, maxPoints:10, percentage:99},
    {studentId:'s', totalPoints:12, maxPoints:10, percentage:100},
    {studentId:'s', totalPoints:0, maxPoints:0, percentage:0}
  ]) assert.equal(isValidPublicLegacyAttemptShape(row), false, JSON.stringify(row));
});

test('unversioned history cannot claim more points than its maximum without percentage', () => {
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', totalPoints:12, maxPoints:10}), false);
});

test('unversioned history rejects impossible answer counts, even with partial counts', () => {
  for (const row of [
    {studentId:'s', correctCount:2, wrongCount:2, skippedCount:0, totalQuestions:2},
    {studentId:'s', correctCount:1, wrongCount:0, skippedCount:0, totalQuestions:2},
    {studentId:'s', correctCount:3, totalQuestions:2}
  ]) assert.equal(isValidPublicLegacyAttemptShape(row), false, JSON.stringify(row));
});

test('valid incomplete archives are not required to invent missing data', () => {
  for (const row of [
    {studentId:'s', totalPoints:2, maxPoints:10},
    {studentId:'s', correctCount:1, totalQuestions:3},
    {studentId:'s', totalPoints:2, maxPoints:10, percentage:20},
    {studentId:'s', totalPoints:-1, maxPoints:10, percentage:0},
    {studentId:'s', correctCount:1, wrongCount:1, skippedCount:1, totalQuestions:3},
    {studentId:'s', source:'web-history-v0', isDemoOffline:true, rankingEligible:false}
  ]) assert.equal(isValidPublicLegacyAttemptShape(row), true, JSON.stringify(row));
});

test('a bad accessor remains an invalid legacy record without propagating a private error', () => {
  const row = {studentId:'s', totalPoints:1, maxPoints:10};
  Object.defineProperty(row, 'percentage', {enumerable:true, get() {throw Error('private child data');}});
  assert.equal(isValidPublicLegacyAttemptShape(row), false);
});
