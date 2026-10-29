import test from 'node:test';
import assert from 'node:assert/strict';
import {MAX_CLIENT_TIMESTAMP_MS, validClientTimestamp, validatedAttemptResult} from './completed-attempt-guard.js';

const evaluate = (exam, answers) => {
  const q = exam.questions[0];
  const answer = answers[q.id] ?? null;
  const correct = answer === '5';
  const skipped = answer === null;
  const points = skipped ? 0 : correct ? q.points : -q.points / 4;
  const totalPoints = exam.startPoints + points;
  return {
    details: [{id: q.id, answer, correct, skipped, points}],
    startPoints: exam.startPoints, earnedPoints: points, totalPoints,
    maxPoints: exam.maxPoints,
    percentage: Math.max(0, Math.min(100, 100 * totalPoints / exam.maxPoints)),
    correctCount: correct ? 1 : 0, skippedCount: skipped ? 1 : 0,
    wrongCount: !correct && !skipped ? 1 : 0, totalQuestions: 1
  };
};
const session = (answer = '5') => {
  const s = {
    startedAt: 1000, finishedAt: 2000,
    exam: {startPoints: 1, maxPoints: 4, questions: [{id: 'q1', points: 3}]},
    answers: {q1: answer}, result: null
  };
  s.result = evaluate(s.exam, s.answers);
  return s;
};

test('valid completion returns recomputed score without mutating the session', () => {
  const s = session();
  const old = structuredClone(s);
  assert.deepEqual(validatedAttemptResult(s, evaluate), s.result);
  assert.deepEqual(s, old);
});

test('a missing or invalid completion time is never evidence for exporting history', () => {
  assert.equal(validClientTimestamp(MAX_CLIENT_TIMESTAMP_MS), true);
  assert.equal(validClientTimestamp(MAX_CLIENT_TIMESTAMP_MS + 1), false);
  for (const value of [null, undefined, 0, -1, 999, '2000', NaN, Infinity,
    MAX_CLIENT_TIMESTAMP_MS + 1, 8_640_000_000_000_001]) {
    const s = session();
    s.finishedAt = value;
    assert.throws(() => validatedAttemptResult(s, evaluate), /Nieprawidlowy/, String(value));
  }
});

test('a previously completed score must match current saved answers', () => {
  const s = session();
  s.answers.q1 = '6';
  assert.throws(() => validatedAttemptResult(s, evaluate), /Nieprawidlowy/);
  s.answers.q1 = '5';
  s.result.details[0].answer = '6';
  assert.throws(() => validatedAttemptResult(s, evaluate), /Nieprawidlowy/);
});

test('corrupt totals, counters and detailed flags cannot be exported', () => {
  const mutations = [
    s => {s.result.earnedPoints = 10;},
    s => {s.result.totalPoints = 10;},
    s => {s.result.percentage = 50;},
    s => {s.result.correctCount = 0;},
    s => {s.result.details[0].points = 0;},
    s => {s.result.details[0].skipped = true;},
    s => {s.result.details[0].id = 'another';},
    s => {s.result.details = [];},
    s => {s.result = {};}
  ];
  for (const mutate of mutations) {
    const s = session();
    mutate(s);
    assert.throws(() => validatedAttemptResult(s, evaluate), /Nieprawidlowy/);
  }
});

test('invalid question identifiers and inconsistent maxima fail closed', () => {
  for (const mutate of [
    s => {s.exam.maxPoints = 5;},
    s => {s.exam.questions[0].points = NaN;},
    s => {s.exam.questions[0].id = '';},
    s => {s.exam.questions.push({...s.exam.questions[0]});}
  ]) {
    const s = session();
    mutate(s);
    assert.throws(() => validatedAttemptResult(s, evaluate), /Nieprawidlowy/);
  }
});

test('legitimate negative and partial scores keep their accounting intact', () => {
  const wrong = session('6');
  assert.equal(validatedAttemptResult(wrong, evaluate).earnedPoints, -0.75);
  const skipped = session(null);
  assert.equal(validatedAttemptResult(skipped, evaluate).skippedCount, 1);
});
