import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeArchivedHistory} from './history-score-text.js';

function attempt(extra = {}) {
  return {
    schemaVersion: '1.0', studentId: 'student-a', attemptId: 'attempt-1',
    testId: 'test-1', source: 'shared-v1', isDemoOffline: false,
    rankingEligible: false, completedAt: '2026-10-31T18:10:00Z',
    rankingKey: {schemaVersion: '1.0', contestId: 'kangur', editionId: null,
      grade: 4, category: 'Maluch', stage: null, mode: 'full',
      scoringModel: 'kangur-v1', profileVersion: 'p1'},
    startPoints: 0, earnedPoints: 4, totalPoints: 4,
    maxPoints: 10, percentage: 40, correctCount: 2, wrongCount: 3,
    skippedCount: 0, totalQuestions: 5, ...extra
  };
}

const merged = (local, remote) => mergeArchivedHistory([local], [remote]);

test('same score and attempt ID cannot replace a remote result from another contest', () => {
  const remote = attempt();
  const local = attempt({rankingKey: {...remote.rankingKey, contestId: 'alfik'}});
  assert.equal(merged(local, remote)[0], remote);
});

test('different grade or profileVersion must not displace a coherent remote result', () => {
  const remote = attempt();
  for (const changed of [{grade: 5}, {profileVersion: 'p2'}, {scoringModel: 'other'}]) {
    const local = attempt({rankingKey: {...remote.rankingKey, ...changed}});
    assert.equal(merged(local, remote)[0], remote);
  }
});

test('a restored record with different test ID or provenance flags cannot masquerade as the remote attempt', () => {
  const remote = attempt();
  for (const change of [{testId: 'other-test'}, {source: 'android-room-v3'},
    {isDemoOffline: true}, {rankingEligible: true}]) {
    assert.equal(merged(attempt(change), remote)[0], remote);
  }
});

test('partial local metadata must not overwrite full remote provenance', () => {
  const remote = attempt();
  const old = attempt();
  delete old.source;
  delete old.rankingKey.profileVersion;
  assert.equal(merged(old, remote)[0], remote);
});

test('same metadata with a different property order keeps the historical local precedence', () => {
  const remote = attempt();
  const local = attempt({rankingKey: Object.fromEntries(Object.entries(remote.rankingKey).reverse()),
    completedAt: '2026-10-31T19:10:00Z'});
  assert.equal(merged(local, remote)[0], local);
});

test('coherent local history can still recover an incoherent server score', () => {
  const remote = attempt({percentage: 99});
  const local = attempt({rankingKey: {...remote.rankingKey, contestId: 'alfik'}});
  assert.equal(merged(local, remote)[0], local);
});

test('different pupils with the same attemptId remain independent', () => {
  const remote = attempt();
  const local = attempt({studentId:'student-b'});
  assert.deepEqual(new Set(merged(local, remote)), new Set([local, remote]));
});

test('a metadata accessor cannot silently replace a coherent remote result or leak diagnostics', () => {
  const remote = attempt();
  const local = attempt();
  Object.defineProperty(local.rankingKey, 'contestId', {
    enumerable: true, get() {throw Error('private/source.pdf TOKEN');}
  });
  assert.deepEqual(merged(local, remote), [remote]);
});
