import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// Real Admin SDK / Firestore Emulator acceptance for the INACTIVE v1 -> v2
// migration. Never run this against a real Firebase project or real pupils.
// The dedicated emulator suite is deliberately not part of npm test.
const projectId = process.env.GCLOUD_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT;
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (projectId !== 'demo-matkonkurs-backend' ||
    !/^(?:127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/.test(host ?? '')) {
  throw new Error('WP-07 backfill acceptance requires a loopback Firestore emulator and demo-matkonkurs-backend');
}

// The environment gate must run before loading SDK or privileged migration code.
const {createAtomicOwnerFencedV2Writer} = await import('../../tools/attempt-backfill/atomic-owner-fenced-create.mjs');
const {createOwnerFencedAdminBackfillAdapter} = await import('../../tools/attempt-backfill/admin-backfill-adapter.mjs');
const {initializeApp, deleteApp} = await import('firebase-admin/app');
const {getFirestore} = await import('firebase-admin/firestore');
const app = initializeApp({projectId}, `wp07-backfill-${randomUUID()}`);
const db = getFirestore(app);
after(() => deleteApp(app));

function attemptData(studentId, attemptId, ownerUserId) {
  return {ownerUserId, payload: {
    schemaVersion: '1.0', studentId, attemptId, testId: `test-${attemptId}`,
    rankingKey: {schemaVersion: '1.0', contestId: 'kangur', editionId: null,
      grade: 3, category: null, stage: null, mode: 'training',
      scoringModel: 'kangur-v1', profileVersion: '1.0'},
    startPoints: 0, earnedPoints: 2, totalPoints: 2, maxPoints: 10,
    percentage: 20, correctCount: 1, wrongCount: 0, skippedCount: 1,
    totalQuestions: 2, durationSeconds: 90, completedAt: '2026-10-29T18:00:00Z',
    isDemoOffline: true, rankingEligible: false, source: 'web-history-v0'
  }};
}

async function fixture(t) {
  const unique = randomUUID();
  const studentId = `wp07-pupil-${unique}`;
  const attemptId = `wp07-attempt-${unique}`;
  const ownerUserId = `wp07-parent-${unique}`;
  const student = db.doc(`students/${studentId}`);
  const source = db.doc(`attempts/${attemptId}`);
  const target = db.doc(`students/${studentId}/attemptsV2/${attemptId}`);
  // Cleanup only the exact synthetic docs created by this test, in child-first
  // order. Do not enumerate or recursively delete arbitrary collections.
  t.after(async () => {
    const failures = [];
    for (const ref of [target, source, student]) {
      failures.push(await Promise.resolve().then(() => ref.delete()).then(
        () => ({status: 'fulfilled'}), () => ({status: 'rejected'})
      ));
    }
    assert.equal(failures.filter(item => item.status === 'rejected').length, 0,
      'synthetic emulator fixture cleanup must succeed');
  });
  const data = attemptData(studentId, attemptId, ownerUserId);
  await student.create({schemaVersion: '1.0', studentId, ownerUserId,
    displayName: 'Fikcyjny uczen'});
  await source.create(data);
  return {studentId, attemptId, ownerUserId, student, source, target, data};
}

function isRefusal(error) {
  return error?.code === 'attempt/backfill-review-required' &&
    !/wp07-pupil-|wp07-parent-|wp07-attempt-/.test(error.message ?? '');
}

// All writes below are synthetic and made directly through the Admin SDK to
// the local emulator. No operator approval flags are asserted or bypassed.
test('real Admin transaction creates the exact public v2 copy only once', async t => {
  const f = await fixture(t);
  const writer = createAtomicOwnerFencedV2Writer(db);
  assert.equal(await writer(f.target.path, f.data), true);
  assert.deepEqual((await f.target.get()).data(), f.data);
  await assert.rejects(writer(f.target.path, f.data), isRefusal);
  assert.deepEqual((await f.source.get()).data(), f.data);
});

test('former owner is denied a create after pupil transfer', async t => {
  const f = await fixture(t);
  await f.student.update({ownerUserId: `new-parent-${randomUUID()}`});
  await assert.rejects(createAtomicOwnerFencedV2Writer(db)(f.target.path, f.data), isRefusal);
  assert.equal((await f.target.get()).exists, false);
});

test('changed or deleted legacy source cannot be copied', async t => {
  const f = await fixture(t);
  const writer = createAtomicOwnerFencedV2Writer(db);
  await f.source.update({'payload.testId': 'different-test-id'});
  await assert.rejects(writer(f.target.path, f.data), isRefusal);
  assert.equal((await f.target.get()).exists, false);
  await f.source.delete();
  await assert.rejects(writer(f.target.path, f.data), isRefusal);
  assert.equal((await f.target.get()).exists, false);
});

test('concurrent Admin writers cannot overwrite or create two copies', async t => {
  const f = await fixture(t);
  const writer = createAtomicOwnerFencedV2Writer(db);
  const results = await Promise.allSettled([
    writer(f.target.path, f.data), writer(f.target.path, f.data)
  ]);
  assert.equal(results.filter(item => item.status === 'fulfilled').length, 1);
  assert.equal(results.filter(item => item.status === 'rejected' && isRefusal(item.reason)).length, 1);
  assert.deepEqual((await f.target.get()).data(), f.data);
});

test('Admin read bridge sees current owner and target presence without a write', async t => {
  const f = await fixture(t);
  const adapter = createOwnerFencedAdminBackfillAdapter({db});
  assert.deepEqual(await adapter.getLegacy(f.attemptId), {id: f.attemptId, data: f.data});
  assert.equal(await adapter.getStudentOwner(f.studentId), f.ownerUserId);
  assert.equal(await adapter.getV2(f.target.path), null);
  assert.equal((await f.target.get()).exists, false);
  await f.target.create(f.data);
  assert.deepEqual(await adapter.getV2(f.target.path), {exists: true});
  assert.equal((await f.target.get()).exists, true);
});
