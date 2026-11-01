import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeArchivedHistory } from './history-score-text.js';

function archived(completedAt = '2026-10-31T10:00:00Z', extra = {}) {
  return {
    schemaVersion: '1.0', attemptId: 'attempt-1', studentId: 'student-a',
    testId: 'test-1', source: 'shared-v1', isDemoOffline: false,
    rankingEligible: false, completedAt,
    rankingKey: {schemaVersion:'1.0', contestId:'kangur', editionId:null,
      grade:4, category:'Maluch', stage:null, mode:'full',
      scoringModel:'v1', profileVersion:'p1'},
    startPoints:0, earnedPoints:4, totalPoints:4, maxPoints:10,
    percentage:40, correctCount:2, wrongCount:3, skippedCount:0,
    totalQuestions:5, durationSeconds:300, ...extra
  };
}
const choose = (local, remote) => mergeArchivedHistory([local], [remote])[0];

test('newer local completion instant cannot change a committed server result', () => {
  const remote = archived(), local = archived('2026-10-31T20:00:00Z');
  assert.equal(choose(local,remote),remote);
});
test('older local completion instant cannot change a committed server result', () => {
  const remote = archived(), local = archived('2026-10-30T20:00:00Z');
  assert.equal(choose(local,remote),remote);
});
test('a malformed restored timestamp cannot displace a valid server record', () => {
  const remote = archived(), local = archived('2026-02-30T10:00:00Z');
  assert.equal(choose(local,remote),remote);
});
test('even different timezone text for the same instant uses server authority', () => {
  const remote = archived(), local = archived('2026-10-31T11:00:00+01:00');
  assert.equal(choose(local,remote),remote);
});
test('identical timestamps and metadata keep local precedence for legitimate restore', () => {
  const remote = archived(), local = archived();
  local.rankingKey = Object.fromEntries(Object.entries(local.rankingKey).reverse());
  assert.equal(choose(local,remote),local);
});
test('coherent local result can still recover an invalid remote score', () => {
  const remote = archived('2026-10-31T10:00:00Z', {percentage:99});
  const local = archived('2026-10-31T11:00:00Z');
  assert.equal(choose(local,remote),local);
});
test('malicious completion date accessor cannot overwrite remote or execute at all', () => {
  const remote = archived(), local = archived();
  let calls = 0;
  Object.defineProperty(local, 'completedAt', {enumerable:true,
    get() {calls++; if(calls>1)throw Error('private child record');return remote.completedAt;}});
  assert.equal(choose(local,remote),remote);
  assert.equal(calls,0);
});
test('distinct student histories stay independent after conservative timestamp checking', () => {
  const remote = archived(), local = archived('2026-10-31T20:00:00Z', {studentId:'student-b'});
  assert.deepEqual(new Set(mergeArchivedHistory([local],[remote])),new Set([local,remote]));
});
