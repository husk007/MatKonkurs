import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeArchivedHistory} from './history-score-text.js';

const attempt = () => ({
  schemaVersion: '1.0', attemptId: 'attempt-1', studentId: 'student-a',
  testId: 'test-1', source: 'shared-v1', isDemoOffline: false,
  rankingEligible: false, completedAt: '2026-10-31T10:00:00Z',
  rankingKey: {contestId:'kangur', grade:4, mode:'full'},
  startPoints: 0, earnedPoints: 4, totalPoints: 4, maxPoints: 10,
  percentage: 40, correctCount: 2, wrongCount: 3, skippedCount: 0,
  totalQuestions: 5, durationSeconds: 300
});

for (const field of ['attemptId','studentId','completedAt','rankingKey','percentage',
  'startPoints','earnedPoints','maxPoints','durationSeconds']) {
  test(`restored ${field} accessor is never executed while merging`, () => {
    const remote = attempt(), local = attempt();
    let calls = 0;
    const legitimate = local[field];
    Object.defineProperty(local, field, {enumerable: true, get() {
      calls++;
      return legitimate;
    }});
    assert.deepEqual(mergeArchivedHistory([local], [remote]), [remote]);
    assert.equal(calls, 0);
  });
}

test('malicious remote completion accessor is not executed and valid local survives', () => {
  const remote = attempt(), local = attempt();
  let calls = 0;
  Object.defineProperty(remote, 'completedAt', {enumerable: true, get() {
    calls++;
    throw new Error('private child information');
  }});
  assert.deepEqual(mergeArchivedHistory([local], [remote]), [local]);
  assert.equal(calls, 0);
});

test('an accessor-only standalone row is not presented as a trusted result', () => {
  const standalone = attempt();
  let calls = 0;
  Object.defineProperty(standalone, 'attemptId', {get() {calls++; return 'id';}});
  assert.deepEqual(mergeArchivedHistory([standalone], []), []);
  assert.equal(calls, 0);
});

test('plain, null-prototype and partial historic data remain readable', () => {
  const basic = attempt();
  const nullProto = Object.assign(Object.create(null), {...attempt(), attemptId: 'np'});
  const legacy = {studentId:'student-a', attemptId:'old', completedAt:'2026-10-31T10:00:00Z',
    rankingKey:{contestId:'kangur'},totalPoints:2,maxPoints:10,percentage:20};
  assert.deepEqual(new Set(mergeArchivedHistory([basic, nullProto, legacy], [])),
    new Set([basic, nullProto, legacy]));
});

test('identical local and remote plain records preserve local precedence', () => {
  const local = attempt(), remote = attempt();
  assert.equal(mergeArchivedHistory([local], [remote])[0], local);
});

test('a proxy reporting safe descriptors but different values cannot forge an attempt', () => {
  const remote = attempt();
  const forged = new Proxy(attempt(), {
    get(target, property, receiver) {
      if (property === 'attemptId') return 'different-attempt';
      return Reflect.get(target, property, receiver);
    }
  });
  assert.deepEqual(mergeArchivedHistory([forged], [remote]), [remote]);
});

test('inherited pupil getter is not executed for incomplete legacy history', () => {
  let calls = 0;
  const legacy = Object.assign(Object.create({get studentId() {
    calls++; throw new Error('private/student');
  }}), {attemptId:'legacy-1',completedAt:'2026-10-31T10:00:00Z',
    rankingKey:{contestId:'kangur'},totalPoints:2,maxPoints:10,percentage:20});
  assert.deepEqual(mergeArchivedHistory([legacy], []), [legacy]);
  assert.equal(calls, 0);
});
