import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeArchivedHistory} from './history-score-text.js';

function attempt(extra = {}) {
  return {
    schemaVersion: '1.0', studentId: 'child-1', attemptId: 'attempt-1',
    testId: 'test-1', source: 'shared-v1', isDemoOffline: false,
    rankingEligible: false, completedAt: '2026-10-31T17:00:00Z',
    rankingKey: {schemaVersion: '1.0', contestId: 'kangur', editionId: null,
      grade: 4, category: 'Maluch', stage: null, mode: 'full',
      scoringModel: 'kangur-v1', profileVersion: 'p1'},
    startPoints: 0, earnedPoints: 4, totalPoints: 4, maxPoints: 10,
    percentage: 40, correctCount: 2, wrongCount: 3, skippedCount: 0,
    totalQuestions: 5, durationSeconds: 300, ...extra
  };
}
const choose = (local, remote) => mergeArchivedHistory([local], [remote])[0];

test('coherent local points cannot replace conflicting server score for same test', () => {
  const server = attempt();
  const local = attempt({earnedPoints: 9, totalPoints: 9, percentage: 90});
  assert.equal(choose(local, server), server);
});

test('same total with different starting/earned breakdown does not override server', () => {
  const server = attempt();
  const local = attempt({startPoints: 1, earnedPoints: 3});
  assert.equal(choose(local, server), server);
});

test('same total with changed counts or duration does not override server', () => {
  const server = attempt();
  for (const fields of [
    {correctCount: 3, wrongCount: 2},
    {durationSeconds: 301},
    {percentage: 39.6}
  ]) {
    const local = attempt(fields);
    assert.equal(choose(local, server), server);
  }
});

test('missing score fields in a partial restored archive do not displace complete server result', () => {
  const server = attempt();
  const local = attempt();
  delete local.startPoints;
  delete local.correctCount;
  assert.equal(choose(local, server), server);
});

test('identical scores preserve local precedence for a legitimate restored copy', () => {
  const server = attempt();
  const local = attempt({completedAt:'2026-10-31T18:00:00Z',
    rankingKey: Object.fromEntries(Object.entries(server.rankingKey).reverse())});
  assert.equal(choose(local, server), local);
});

test('good local result still recovers broken remote scoring', () => {
  const server = attempt({percentage: 99});
  const local = attempt({earnedPoints: 9, totalPoints: 9, percentage: 90});
  assert.equal(choose(local, server), local);
});

test('accessor on extra score metadata cannot execute while comparing two results', () => {
  const server = attempt();
  const local = attempt();
  let executed = 0;
  Object.defineProperty(local, 'durationSeconds', {
    enumerable: true, get() { executed++; throw Error('private/student.pdf'); }
  });
  assert.equal(choose(local, server), server);
  assert.equal(executed, 0);
});
