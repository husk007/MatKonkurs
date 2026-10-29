import test from 'node:test';
import assert from 'node:assert/strict';
import { versionedAttemptDocumentSegments, planLegacyAttemptBackfill } from './attempt-storage-v2.js';

const row = (studentId, attemptId = 'same-id', owner = 'parent') => ({
  id: attemptId,
  data: { ownerUserId: owner, payload: { schemaVersion: '1.0', studentId, attemptId, rankingEligible: false, privateData: 'never-return-me' } }
});
const path = (studentId, attemptId = 'same-id') => ['students', studentId, 'attemptsV2', attemptId].join('/');

test('same attemptId for two pupils results in separate versioned paths', () => {
  assert.deepEqual(versionedAttemptDocumentSegments(row('pupil-1').data.payload), ['students', 'pupil-1', 'attemptsV2', 'same-id']);
  assert.notEqual(path('pupil-1'), path('pupil-2'));
  // A real legacy Firestore collection cannot hold both colliding IDs.
  const plan = planLegacyAttemptBackfill([row('pupil-1', 'a'), row('pupil-2', 'b')], [], 'parent');
  assert.deepEqual(plan.toCreate, [
    { legacyId: 'a', targetPath: path('pupil-1', 'a') },
    { legacyId: 'b', targetPath: path('pupil-2', 'b') },
  ]);
  assert.deepEqual(plan.needsReview, []);
});

test('existing v2 target is preserved and flagged for review, never silently overwritten', () => {
  const old = row('pupil-1');
  const current = { path: path('pupil-1'), data: { ...old.data, payload: { ...old.data.payload, totalPoints: 99 } } };
  const plan = planLegacyAttemptBackfill([old], [current], 'parent');
  assert.deepEqual(plan.toCreate, []);
  assert.deepEqual(plan.needsReview, [{ legacyId: 'same-id', targetPath: path('pupil-1') }]);
});

test('preflight does not echo private attempt contents or mutate originals', () => {
  const source = row('pupil-1');
  const snapshot = JSON.stringify(source);
  const output = planLegacyAttemptBackfill([source], [], 'parent');
  assert.doesNotMatch(JSON.stringify(output), /privateData|never-return-me|rankingEligible/);
  assert.equal(JSON.stringify(source), snapshot);
});

test('Firestore-invalid paths are refused without a lossy normalization', () => {
  for (const id of ['.', '..', '__reserved__', 'a/b', 'with\u0000zero', '\ud800', '']) {
    assert.throws(() => versionedAttemptDocumentSegments({ studentId: 'pupil-1', attemptId: id }), { code: 'attempt/migration-preflight' });
    assert.throws(() => versionedAttemptDocumentSegments({ studentId: id, attemptId: 'normal' }), { code: 'attempt/migration-preflight' });
  }
  assert.deepEqual(versionedAttemptDocumentSegments({ studentId: 'uczeń-🦊', attemptId: 'próba 1' }), ['students', 'uczeń-🦊', 'attemptsV2', 'próba 1']);
});

test('legacy ID mismatch, duplicate target and foreign owner fail closed', () => {
  assert.throws(() => planLegacyAttemptBackfill([{ ...row('pupil-1'), id: 'different' }], [], 'parent'), { code: 'attempt/migration-preflight' });
  assert.throws(() => planLegacyAttemptBackfill([row('pupil-1'), row('pupil-1')], [], 'parent'), { code: 'attempt/migration-preflight' });
  assert.throws(() => planLegacyAttemptBackfill([row('pupil-1'), row('pupil-2')], [], 'parent'), { code: 'attempt/migration-preflight' });
  assert.throws(() => planLegacyAttemptBackfill([row('pupil-1', 'same-id', 'another-parent')], [], 'parent'), { code: 'attempt/migration-preflight' });
});

test('bad existing v2 identity or another owner never passes the review gate', () => {
  const old = row('pupil-1');
  assert.throws(() => planLegacyAttemptBackfill([old], [
    { path: path('pupil-1'), data: row('pupil-2').data }
  ], 'parent'), { code: 'attempt/migration-preflight' });
  assert.throws(() => planLegacyAttemptBackfill([old], [
    { path: path('pupil-1'), data: row('pupil-1', 'same-id', 'other').data }
  ], 'parent'), { code: 'attempt/migration-preflight' });
});

test('malformed snapshots, getters, proxies and missing owner fail safely', () => {
  const evil = { id: 'same-id', data: { ownerUserId: 'parent', payload: {get studentId(){throw Error('secret/path');}, attemptId:'same-id'} } };
  const revoked = Proxy.revocable(row('pupil-1'), {});
  revoked.revoke();
  for (const bad of [evil, revoked.proxy, null]) {
    assert.throws(() => planLegacyAttemptBackfill([bad], [], 'parent'), e => e.code === 'attempt/migration-preflight' && !e.message.includes('secret/path'));
  }
  assert.throws(() => planLegacyAttemptBackfill([], [], ''), { code: 'attempt/migration-preflight' });
});

test('preflight never modifies a v2 record even if source differs', () => {
  const source = row('pupil-1');
  const newer = { path: path('pupil-1'), data: row('pupil-1').data };
  const original = JSON.stringify(newer);
  planLegacyAttemptBackfill([source], [newer], 'parent');
  assert.equal(JSON.stringify(newer), original);
});
