import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  createFirestorePorts, generatorJobId, generationQuotaId
} from '../src/firestore-ports.mjs';
import { makeGeneratorError, makeGeneratorSuccess } from '../../shared/generator-protocol.mjs';

// Dedicated suite: deliberately excluded from `npm test` so that unit tests do
// not accidentally pass as an emulator check. NEVER point this at production.
const projectId = process.env.GCLOUD_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT;
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
if (projectId !== 'demo-matkonkurs-backend' ||
    !/^(?:127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/.test(emulatorHost ?? '')) {
  throw new Error('WP-07 emulator test requires loopback FIRESTORE_EMULATOR_HOST and demo-matkonkurs-backend project');
}

const { initializeApp, deleteApp } = await import('firebase-admin/app');
const { getFirestore, Timestamp } = await import('firebase-admin/firestore');
const app = initializeApp({ projectId }, `wp07-emulator-${randomUUID()}`);
const db = getFirestore(app);
after(() => deleteApp(app));

const hourMs = 3_600_000;
const baseTime = Date.UTC(2026, 9, 23, 12, 25);
const request = (requestId = 'req_backend_2026_AAAAA1') => ({
  schemaVersion: '1.0', requestId, contestId: 'kangur',
  editionId: '2026', grade: 3, category: 'Maluch', stage: null,
  mode: 'practice', difficulty: 'mixed', profileVersion: 'kangur-2026-v1',
  executionMode: 'online'
});
const job = (ownerUid, requestId = request().requestId) => ({
  ownerUid, requestId, fingerprint: 'a'.repeat(64)
});

// Cleanup touches only exact test-created IDs; no collection-wide deletes.
async function withOwnedDocuments(t, ownerUids, requestIds, testIds = []) {
  const hour = Math.floor(baseTime / hourMs);
  const refs = [];
  for (const uid of ownerUids) {
    refs.push(db.collection('generationQuotaHours').doc(generationQuotaId(uid, hour)));
    for (const requestId of requestIds) {
      refs.push(db.collection('generationJobs').doc(generatorJobId(uid, requestId)));
    }
  }
  for (const id of testIds) {
    refs.push(db.collection('tests').doc(id));
    refs.push(db.collection('privateAnswerKeys').doc(id));
  }
  t.after(async () => {
    const failures = await Promise.allSettled(refs.map(ref => ref.delete()));
    assert.equal(failures.filter(result => result.status === 'rejected').length, 0,
      'Emulator fixture cleanup must succeed');
  });
}

test('Admin Firestore transactions enforce the hourly cap under concurrent requests', async t => {
  const uid = `wp07-${randomUUID()}`;
  const ids = Array.from({ length: 6 }, (_, i) => `req_concurrent_${i}_AAAAAA`);
  await withOwnedDocuments(t, [uid], ids);
  const { jobs } = createFirestorePorts({ db, clock: () => baseTime, maxJobsPerHour: 2 });
  const results = await Promise.all(ids.map(id => jobs.claim(job(uid, id))));
  assert.equal(results.filter(r => r.state === 'claimed').length, 2);
  assert.equal(results.filter(r => r.state === 'rate_limited').length, 4);
  const quota = (await db.collection('generationQuotaHours')
    .doc(generationQuotaId(uid, Math.floor(baseTime / hourMs))).get()).data();
  assert.equal(quota.count, 2);
  assert.equal(quota.ownerUid, uid);
  assert.equal(quota.expiresAt instanceof Timestamp, true);
  assert.equal(quota.expiresAt.toDate().toISOString(), '2026-10-26T13:00:00.000Z');
});

test('retry is idempotent, lease recovery fences old worker and TTL cannot slide', async t => {
  const uid = `wp07-${randomUUID()}`;
  const id = 'req_retry_AAAAAAA1';
  await withOwnedDocuments(t, [uid], [id]);
  let now = baseTime;
  const { jobs } = createFirestorePorts({ db, clock: () => now, leaseMs: 30_000, maxJobsPerHour: 1 });
  const first = await jobs.claim(job(uid, id));
  assert.equal(first.state, 'claimed');
  assert.equal((await jobs.claim(job(uid, id))).state, 'pending');
  assert.equal((await jobs.claim({ ...job(uid, id), fingerprint: 'b'.repeat(64) })).state, 'conflict');
  const quotaRef = db.collection('generationQuotaHours').doc(generationQuotaId(uid, Math.floor(baseTime / hourMs)));
  const originalExpiry = (await quotaRef.get()).data().expiresAt.toMillis();
  now += 30_001;
  const second = await jobs.claim(job(uid, id));
  assert.equal(second.state, 'claimed');
  assert.notEqual(first.leaseId, second.leaseId);
  const failure = makeGeneratorError(request(id), 'GENERATION_FAILED');
  await assert.rejects(jobs.finish({ ...job(uid, id), leaseId: first.leaseId,
    request: request(id), response: failure }), /Stale job lease/);
  await jobs.finish({ ...job(uid, id), leaseId: second.leaseId,
    request: request(id), response: failure });
  const replay = await jobs.claim(job(uid, id));
  assert.equal(replay.state, 'done');
  assert.deepEqual(replay.response, failure);
  const quota = (await quotaRef.get()).data();
  assert.equal(quota.count, 1);
  assert.equal(quota.expiresAt.toMillis(), originalExpiry);
});

test('different parents have disjoint job and quota documents', async t => {
  const one = `wp07-${randomUUID()}`;
  const two = `wp07-${randomUUID()}`;
  const id = 'req_isolated_AAAAA1';
  await withOwnedDocuments(t, [one, two], [id]);
  const { jobs } = createFirestorePorts({ db, clock: () => baseTime, maxJobsPerHour: 1 });
  assert.equal((await jobs.claim(job(one, id))).state, 'claimed');
  assert.equal((await jobs.claim(job(two, id))).state, 'claimed');
  assert.notEqual(generatorJobId(one, id), generatorJobId(two, id));
  const hour = Math.floor(baseTime / hourMs);
  const a = (await db.collection('generationQuotaHours').doc(generationQuotaId(one, hour)).get()).data();
  const b = (await db.collection('generationQuotaHours').doc(generationQuotaId(two, hour)).get()).data();
  assert.equal(a.count, 1);
  assert.equal(b.count, 1);
  assert.equal(a.ownerUid, one);
  assert.equal(b.ownerUid, two);
});

test('successful job keeps answers only in privateAnswerKeys, never in tests or replay', async t => {
  const uid = `wp07-${randomUUID()}`;
  const id = 'req_private_AAAAA1';
  const testId = `wp07-test-${randomUUID()}`;
  await withOwnedDocuments(t, [uid], [id], [testId]);
  const { jobs } = createFirestorePorts({ db, clock: () => baseTime });
  const lease = await jobs.claim(job(uid, id));
  assert.equal(lease.state, 'claimed');
  const req = request(id);
  const publicTest = {
    schemaVersion: '1.0', testId, contestId: req.contestId, editionId: req.editionId,
    grade: req.grade, category: req.category, stage: req.stage, mode: req.mode,
    title: 'Emulator test', durationMinutes: 15, scoringModel: 'kangur',
    profileVersion: req.profileVersion, generatorVersion: 'backend-core-v1',
    startPoints: 0, maxPoints: 3, generatedAt: '2026-10-23T12:25:00Z',
    instructions: [], isDemoOffline: false,
    questions: [{ id: 'q1', number: 1, formatId: 'numeric', prompt: 'Add 2 and 3.',
      options: [], statements: [], points: 3, difficulty: 1, skill: 'arithmetic',
      subskills: [], visual: null }]
  };
  const response = makeGeneratorSuccess(req, publicTest, 'backend');
  const privateAnswerKey = { schemaVersion: '1.0', testId, profileVersion: req.profileVersion,
    scoringModel: 'kangur', rubricVersion: null,
    answers: [{ questionId: 'q1', correctAnswer: '5', solution: '2 + 3 = 5',
      rubric: null, distractorReasons: {} }] };
  await jobs.finish({ ...job(uid, id), leaseId: lease.leaseId,
    request: req, response, privateAnswerKey });
  const publicDoc = (await db.collection('tests').doc(testId).get()).data();
  const privateDoc = (await db.collection('privateAnswerKeys').doc(testId).get()).data();
  const replay = await jobs.claim(job(uid, id));
  assert.equal(publicDoc.ownerUserId, uid);
  assert.equal(JSON.stringify(publicDoc).includes('correctAnswer'), false);
  assert.equal(JSON.stringify(publicDoc).includes('solution'), false);
  assert.equal(privateDoc.payload.answers[0].correctAnswer, '5');
  assert.equal(replay.state, 'done');
  assert.equal(JSON.stringify(replay).includes('correctAnswer'), false);
  assert.equal(JSON.stringify(replay).includes('solution'), false);
});

test('invalid existing quota record fails without creating a generation job', async t => {
  const uid = `wp07-${randomUUID()}`;
  const id = 'req_corrupt_AAAAA1';
  await withOwnedDocuments(t, [uid], [id]);
  const hour = Math.floor(baseTime / hourMs);
  await db.collection('generationQuotaHours').doc(generationQuotaId(uid, hour))
    .set({ ownerUid: uid, hour, count: -1 });
  const { jobs } = createFirestorePorts({ db, clock: () => baseTime });
  await assert.rejects(jobs.claim(job(uid, id)), /Invalid quota state/);
  assert.equal((await db.collection('generationJobs').doc(generatorJobId(uid, id)).get()).exists, false);
});

test('Admin SDK lease renewal fences a previous worker without double quota',async t=>{
  const uid=`wp07-${randomUUID()}`,id='req_renew_AAAAAAA1';
  await withOwnedDocuments(t,[uid],[id]);
  let now=baseTime;
  const {jobs}=createFirestorePorts({db,clock:()=>now,leaseMs:30_000,maxJobsPerHour:1});
  const first=await jobs.claim(job(uid,id));
  now+=15_000;
  await jobs.renew({...job(uid,id),leaseId:first.leaseId});
  now+=20_000;
  assert.equal((await jobs.claim(job(uid,id))).state,'pending');
  now+=11_000;
  const second=await jobs.claim(job(uid,id));
  assert.equal(second.state,'claimed');
  await assert.rejects(jobs.renew({...job(uid,id),leaseId:first.leaseId}),/Stale job lease/);
  const quota=(await db.collection('generationQuotaHours')
    .doc(generationQuotaId(uid,Math.floor(baseTime/hourMs))).get()).data();
  assert.equal(quota.count,1);
});
