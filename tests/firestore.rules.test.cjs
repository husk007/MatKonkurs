const { before, after, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {assertRulesEmulatorEnvironment} = require('./firestore-rules-environment.cjs');
// This suite calls clearFirestore(); reject unsafe targets before SDK import.
const rulesProjectId = assertRulesEmulatorEnvironment();
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');

const COLLECTION = 'reference_library_v1';
const HASH_A = 'a'.repeat(64);
const OWNER = 'owner-1';
const OTHER = 'owner-2';
let env;

function profile(hash = HASH_A, overrides = {}) {
  return {
    schemaVersion: 1,
    contentHash: hash,
    title: 'Kangur — profil abstrakcyjny',
    contestId: 'kangur',
    gradesCsv: '3,4',
    confidence: 0.91,
    isConfirmed: true,
    analysisJson: '{"profile":{"questionPatterns":[]}}',
    generationProfile: '{}',
    publishedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function student(ownerUserId = OWNER, studentId = 'student-1', overrides = {}) {
  return {
    schemaVersion: '1.0',
    studentId,
    ownerUserId,
    displayName: 'Uczeń A',
    createdAt: '2026-10-06T04:00:00Z',
    updatedAt: '2026-10-06T04:00:00Z',
    ...overrides,
  };
}

function rankingKey(overrides = {}) {
  return {
    schemaVersion: '1.0',
    contestId: 'kangur',
    editionId: '2026',
    grade: 4,
    category: 'Maluch',
    stage: null,
    mode: 'full',
    scoringModel: 'kangur-v1',
    profileVersion: 'kangur-2026-v1',
    ...overrides,
  };
}

function attemptPayload(overrides = {}) {
  return {
    schemaVersion: '1.0',
    attemptId: 'attempt-1',
    studentId: 'student-1',
    testId: 'test-1',
    rankingKey: rankingKey(),
    startPoints: 0,
    earnedPoints: 20,
    totalPoints: 20,
    maxPoints: 30,
    percentage: 66.67,
    correctCount: 6,
    wrongCount: 3,
    skippedCount: 1,
    totalQuestions: 10,
    durationSeconds: 900,
    completedAt: '2026-10-06T04:20:00Z',
    isDemoOffline: false,
    rankingEligible: false,
    source: 'shared-v1',
    ...overrides,
  };
}

function skillStatPayload(overrides = {}) {
  return {
    schemaVersion: '1.0',
    studentId: 'student-1',
    contestId: 'kangur',
    grade: 4,
    skillId: 'fractions',
    attempts: 3,
    correct: 8,
    wrong: 2,
    skipped: 1,
    lastAttemptAt: '2026-10-06T04:20:00Z',
    ...overrides,
  };
}

function dbFor(uid = null) {
  return uid
    ? env.authenticatedContext(uid).firestore()
    : env.unauthenticatedContext().firestore();
}

async function seed(path, data) {
  await env.withSecurityRulesDisabled(async context => {
    await context.firestore().doc(path).set(data);
  });
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: rulesProjectId,
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

after(async () => {
  if (env) await env.cleanup();
});

test('legacy shared reference library remains readable, requires sign-in to create, and is immutable after create', async () => {
  const anonymous = dbFor();
  const anonDoc = anonymous.collection(COLLECTION).doc(HASH_A);
  await assertSucceeds(anonDoc.get());
  await assertSucceeds(anonymous.collection(COLLECTION).get());
  await assertFails(anonDoc.set(profile()));

  const doc = dbFor(OWNER).collection(COLLECTION).doc(HASH_A);
  await assertSucceeds(doc.set(profile()));
  assert.equal((await assertSucceeds(anonDoc.get())).data().title, profile().title);
  await assertFails(doc.update({ title: 'Changed' }));
  await assertFails(doc.set(profile(HASH_A, { title: 'Overwritten' })));
  await assertFails(doc.delete());
  await assertFails(anonDoc.delete());
});

test('legacy reference document id, allowlist and boundaries are enforced', async () => {
  const collection = dbFor(OWNER).collection(COLLECTION);
  await assertFails(collection.doc('z'.repeat(64)).set(profile('z'.repeat(64))));
  await assertFails(collection.doc('A'.repeat(64)).set(profile('A'.repeat(64))));
  await assertFails(collection.doc('b'.repeat(64)).set(profile(HASH_A)));
  await assertFails(collection.doc('short').set(profile('short')));

  const { analysisJson, ...missingAnalysis } = profile();
  await assertFails(collection.doc(HASH_A).set(missingAnalysis));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { sourceUrl: 'https://example.com/private.pdf' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { studentName: 'Uczeń A' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { isConfirmed: false })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { contestId: 'custom' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { schemaVersion: 2 })));

  for (const override of [
    { title: '' }, { title: 'x'.repeat(181) },
    { confidence: -0.01 }, { confidence: 1.01 },
    { confidence: '0.9' }, { analysisJson: '' },
    { analysisJson: 'x'.repeat(100001) },
    { generationProfile: 'x'.repeat(12001) },
    { publishedAt: 0 }, { publishedAt: 'now' },
    { year: 1989 }, { year: 2101 }, { year: '2025' },
    { questionCount: 0 }, { questionCount: 101 },
    { stage: 'x'.repeat(101) },
    { gradesCsv: '9' }, { gradesCsv: '3, 4' }, { gradesCsv: '3;4' },
    { contestId: 'puchacz', gradesCsv: '4' },
    { contestId: 'omj', gradesCsv: '3' },
    { contestId: 'kangur', gradesCsv: '1' },
  ]) {
    await assertFails(collection.doc(HASH_A).set(profile(HASH_A, override)));
  }

  await assertSucceeds(collection.doc(HASH_A).set(profile(HASH_A, {
    year: 2025, questionCount: 24, stage: 'Etap 1',
  })));
});

test('two legacy clients publishing the same SHA leave one immutable canonical record', async () => {
  const first = dbFor(OWNER).collection(COLLECTION).doc(HASH_A);
  const second = dbFor(OTHER).collection(COLLECTION).doc(HASH_A);
  const outcomes = await Promise.allSettled([
    first.set(profile(HASH_A, { title: 'First' })),
    second.set(profile(HASH_A, { title: 'Second' })),
  ]);
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
  const canonical = (await assertSucceeds(first.get())).data();
  assert.ok(['First', 'Second'].includes(canonical.title));
  await assertFails(second.set(profile(HASH_A, { title: 'Third' })));
});

test('user and student records are private to their owner', async () => {
  const owner = dbFor(OWNER);
  const other = dbFor(OTHER);
  const anonymous = dbFor();

  await assertSucceeds(owner.doc(`users/${OWNER}`).set({
    schemaVersion: '1.0',
    displayName: 'Rodzic',
    createdAt: '2026-10-06T04:00:00Z',
    updatedAt: '2026-10-06T04:00:00Z',
  }));
  await assertFails(other.doc(`users/${OWNER}`).get());
  await assertFails(anonymous.doc(`users/${OWNER}`).get());

  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('students/student-1').get());
  await assertFails(other.doc('students/student-1').get());
  await assertFails(anonymous.doc('students/student-1').get());
  await assertFails(other.doc('students/student-1').set(student(OTHER)));
  await assertFails(owner.doc('students/student-1').update({ ownerUserId: OTHER }));
  await assertFails(owner.doc('students/student-2').set(student(OWNER, 'student-2', { email: 'child@example.com' })));
  // Deletion must be server-driven so nested attempts and historical stats do not orphan.
  await assertFails(owner.doc(`users/${OWNER}`).delete());
  await assertFails(owner.doc('students/student-1').delete());
  await assertFails(other.doc('students/student-1').delete());
});

test('generated public tests are owner-readable but client writes are forbidden', async () => {
  await seed('tests/test-1', {
    ownerUserId: OWNER,
    payload: { schemaVersion: '1.0', testId: 'test-1', title: 'Client-safe test' },
  });

  await assertSucceeds(dbFor(OWNER).doc('tests/test-1').get());
  await assertFails(dbFor(OTHER).doc('tests/test-1').get());
  await assertFails(dbFor().doc('tests/test-1').get());
  await assertFails(dbFor(OWNER).doc('tests/test-1').set({
    ownerUserId: OWNER,
    payload: { schemaVersion: '1.0', testId: 'test-1' },
  }));
});

test('private answer keys and source metadata are never client-readable', async () => {
  await seed('privateAnswerKeys/test-1', {
    schemaVersion: '1.0',
    testId: 'test-1',
    correctAnswer: 'A',
  });
  await seed('sourceMetadata/' + HASH_A, {
    sha256: HASH_A,
    storagePath: 'sources/kangur/private.pdf',
  });

  for (const uid of [null, OWNER, OTHER]) {
    await assertFails(dbFor(uid).doc('privateAnswerKeys/test-1').get());
    await assertFails(dbFor(uid).doc('sourceMetadata/' + HASH_A).get());
  }
});

test('versioned contest/reference profiles are client-readable and backend-write-only', async () => {
  await seed('contestProfiles/kangur-2026-v1', {
    schemaVersion: '1.0',
    profileVersion: 'kangur-2026-v1',
    contestId: 'kangur',
  });
  await seed('referenceProfiles/kangur-2026-v1', {
    schemaVersion: '1.0',
    approved: true,
    profileVersion: 'kangur-2026-v1',
    contestId: 'kangur',
  });

  await assertSucceeds(dbFor().doc('contestProfiles/kangur-2026-v1').get());
  await assertSucceeds(dbFor(OWNER).doc('referenceProfiles/kangur-2026-v1').get());
  await assertFails(dbFor(OWNER).doc('contestProfiles/x').set({ schemaVersion: '1.0' }));
  await assertFails(dbFor(OWNER).doc('referenceProfiles/x').set({ schemaVersion: '1.0' }));
});

test('unapproved reference profiles are not readable and public queries require approval filter', async () => {
  await seed('referenceProfiles/draft', {
    schemaVersion: '1.0', approved: false, profileVersion: 'draft-v1', contestId: 'kangur',
  });
  await seed('referenceProfiles/missing-approval', {
    schemaVersion: '1.0', profileVersion: 'unreviewed-v1', contestId: 'kangur',
  });
  await seed('referenceProfiles/approved', {
    schemaVersion: '1.0', approved: true, profileVersion: 'approved-v1', contestId: 'kangur',
  });
  for (const client of [dbFor(), dbFor(OWNER)]) {
    await assertFails(client.doc('referenceProfiles/draft').get());
    await assertFails(client.doc('referenceProfiles/missing-approval').get());
    await assertSucceeds(client.doc('referenceProfiles/approved').get());
    await assertFails(client.collection('referenceProfiles').get());
    await assertSucceeds(client.collection('referenceProfiles').where('approved', '==', true).get());
  }
});

test('attempts and skill stats are scoped to an owned student', async () => {
  const owner = dbFor(OWNER);
  const other = dbFor(OTHER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));

  const attempt = {
    ownerUserId: OWNER,
    payload: attemptPayload(),
  };
  await assertSucceeds(owner.doc('attempts/attempt-1').set(attempt));
  await assertSucceeds(owner.doc('attempts/attempt-1').get());
  await assertFails(other.doc('attempts/attempt-1').get());
  await assertFails(owner.doc('attempts/wrong-id').set(attempt));
  await assertFails(owner.doc('attempts/attempt-demo').set({
    ownerUserId: OWNER,
    payload: attemptPayload({
      attemptId: 'attempt-demo',
      isDemoOffline: true,
      rankingEligible: true,
    }),
  }));

  await assertSucceeds(owner.doc('skillStats/stat-1').set({
    ownerUserId: OWNER,
    payload: skillStatPayload(),
  }));
  await assertSucceeds(owner.doc('skillStats/stat-1').get());
  await assertFails(other.doc('skillStats/stat-1').get());
  await assertFails(other.doc('skillStats/stat-2').set({
    ownerUserId: OTHER,
    payload: skillStatPayload(),
  }));
});

test('legacy attempt and skill-stat deletion requires current student ownership', async () => {
  const oldOwner = dbFor(OWNER);
  const newOwner = dbFor(OTHER);
  const attemptRef = oldOwner.doc('attempts/attempt-1');
  const skillRef = oldOwner.doc('skillStats/stat-1');

  // Seed deliberately through Admin to simulate a pupil transfer while
  // preserving the original historical owner envelope. No real child data.
  await seed('students/student-1', student(OTHER));
  await seed('attempts/attempt-1', {ownerUserId: OWNER, payload: attemptPayload()});
  await seed('skillStats/stat-1', {ownerUserId: OWNER, payload: skillStatPayload()});
  await assertFails(attemptRef.delete());
  await assertFails(skillRef.delete());
  await assertFails(newOwner.doc('attempts/attempt-1').delete());
  await assertFails(newOwner.doc('skillStats/stat-1').delete());

  // A missing student must also fail closed; neither historical record is
  // deleted as a side effect of a rejected client operation.
  await env.withSecurityRulesDisabled(async context => {
    await context.firestore().doc('students/student-1').delete();
  });
  await assertFails(attemptRef.delete());
  await assertFails(skillRef.delete());
  await env.withSecurityRulesDisabled(async context => {
    assert.equal((await context.firestore().doc('attempts/attempt-1').get()).exists, true);
    assert.equal((await context.firestore().doc('skillStats/stat-1').get()).exists, true);
  });

  // For a currently owned pupil, existing delete flows remain allowed.
  await seed('students/student-1', student(OWNER));
  await assertSucceeds(attemptRef.delete());
  await assertSucceeds(skillRef.delete());
});

test('legacy attempt documents cannot be reassigned to a second pupil using the same ID', async () => {
  const owner = dbFor(OWNER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('students/student-2').set(student(OWNER, 'student-2')));
  const ref = owner.doc('attempts/attempt-1');
  await assertSucceeds(ref.set({ownerUserId: OWNER, payload: attemptPayload()}));
  await assertFails(ref.set({ownerUserId: OWNER, payload: attemptPayload({studentId:'student-2'})}));
  assert.equal((await assertSucceeds(ref.get())).data().payload.studentId, 'student-1');
  // Retry for the original pupil is still supported and remains non-ranking.
  await assertSucceeds(ref.set({ownerUserId: OWNER, payload: attemptPayload()}));
  assert.equal((await assertSucceeds(ref.get())).data().payload.rankingEligible, false);
});

test('legacy skill stats cannot be silently reassigned to a second owned pupil', async () => {
  const owner = dbFor(OWNER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('students/student-2').set(student(OWNER, 'student-2')));
  const stat = owner.doc('skillStats/stat-1');
  await assertSucceeds(stat.set({ownerUserId: OWNER, payload: skillStatPayload()}));

  // Both pupils belong to this parent: owner-only checks are insufficient.
  await assertFails(stat.update({'payload.studentId': 'student-2'}));
  await assertFails(stat.set({ownerUserId: OWNER,
    payload: skillStatPayload({studentId: 'student-2'})}));
  assert.equal((await assertSucceeds(stat.get())).data().payload.studentId, 'student-1');

  // Ordinary correction of one pupil's skill counters must still work.
  await assertSucceeds(stat.update({'payload.attempts': 4}));
  const current = (await assertSucceeds(stat.get())).data();
  assert.equal(current.payload.studentId, 'student-1');
  assert.equal(current.payload.attempts, 4);
});

test('clients cannot assert ranking eligibility or modify existing eligible attempts', async () => {
  const owner = dbFor(OWNER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('attempts/attempt-1').set({
    ownerUserId: OWNER, payload: attemptPayload(),
  }));

  // Even a purported online/shared paper is not a server-verified score.
  await assertFails(owner.doc('attempts/attempt-2').set({
    ownerUserId: OWNER,
    payload: attemptPayload({attemptId: 'attempt-2', isDemoOffline: false, rankingEligible: true}),
  }));
  await assertFails(owner.doc('attempts/attempt-1').update({'payload.rankingEligible': true}));

  // Previously written eligible records may not actually be backend-verified.
  // Regardless of origin, clients cannot rewrite them after rules hardening.
  await seed('attempts/verified', {
    ownerUserId: OWNER,
    payload: attemptPayload({attemptId: 'verified', rankingEligible: true}),
  });
  await assertSucceeds(owner.doc('attempts/verified').get());
  await assertFails(owner.doc('attempts/verified').update({'payload.earnedPoints': 99}));
  await assertFails(owner.doc('attempts/verified').update({'payload.rankingEligible': false}));
  // Owner deletion remains possible for privacy/data-control purposes.
  await assertSucceeds(owner.doc('attempts/verified').delete());
});

test('prepared v2 child paths permit equal attempt IDs for two owned pupils while preserving legacy', async () => {
  const owner = dbFor(OWNER), other = dbFor(OTHER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('students/student-2').set(student(OWNER, 'student-2')));
  const legacy = owner.doc('attempts/attempt-1');
  const first = owner.doc('students/student-1/attemptsV2/attempt-1');
  const second = owner.doc('students/student-2/attemptsV2/attempt-1');
  await assertSucceeds(legacy.set({ ownerUserId: OWNER, payload: attemptPayload() }));
  await assertSucceeds(first.set({ ownerUserId: OWNER, payload: attemptPayload() }));
  await assertSucceeds(second.set({
    ownerUserId: OWNER, payload: attemptPayload({ studentId: 'student-2' }),
  }));
  assert.equal((await assertSucceeds(first.get())).data().payload.studentId, 'student-1');
  assert.equal((await assertSucceeds(second.get())).data().payload.studentId, 'student-2');
  assert.equal((await assertSucceeds(legacy.get())).data().payload.studentId, 'student-1');
  await assertFails(other.doc('students/student-1/attemptsV2/attempt-1').get());
  await assertFails(dbFor().doc('students/student-1/attemptsV2/attempt-1').get());
  await assertSucceeds(first.delete());
  assert.equal((await assertSucceeds(second.get())).data().payload.studentId, 'student-2');
  assert.equal((await assertSucceeds(legacy.get())).data().payload.studentId, 'student-1');
});

test('prepared v2 paths reject parent/payload mismatch, foreign ownership and uncertified ranking', async () => {
  const owner = dbFor(OWNER), other = dbFor(OTHER);
  await assertSucceeds(owner.doc('students/student-1').set(student()));
  await assertSucceeds(owner.doc('students/student-2').set(student(OWNER, 'student-2')));
  const first = owner.doc('students/student-1/attemptsV2/attempt-1');
  await assertSucceeds(first.set({ ownerUserId: OWNER, payload: attemptPayload() }));
  await assertFails(first.set({ ownerUserId: OWNER, payload: attemptPayload({ studentId: 'student-2' }) }));
  await assertFails(first.update({ 'payload.studentId': 'student-2' }));
  await assertFails(owner.doc('students/student-1/attemptsV2/wrong-id').set({
    ownerUserId: OWNER, payload: attemptPayload(),
  }));
  await assertFails(owner.doc('students/student-1/attemptsV2/attempt-2').set({
    ownerUserId: OWNER, payload: attemptPayload({ attemptId: 'attempt-2', rankingEligible: true }),
  }));
  await assertFails(owner.doc('students/student-1/attemptsV2/attempt-2').set({
    ownerUserId: OWNER, payload: { ...attemptPayload({ attemptId: 'attempt-2' }), correctAnswer: 'A' },
  }));
  await assertFails(other.doc('students/student-1/attemptsV2/attempt-2').set({
    ownerUserId: OTHER, payload: attemptPayload({ attemptId: 'attempt-2' }),
  }));
  assert.equal((await assertSucceeds(first.get())).data().payload.studentId, 'student-1');
});

test('ranking entries are backend-write-only and expose only eligible non-demo records to signed-in clients', async () => {
  await seed('rankings/rank-1', {
    rankingEligible: true,
    isDemoOffline: false,
    rankingKey: rankingKey(),
    displayName: 'MłodyMatematyk',
    percentage: 90,
  });
  await seed('rankings/rank-demo', {
    rankingEligible: false,
    isDemoOffline: true,
    rankingKey: rankingKey(),
    displayName: 'Demo',
    percentage: 100,
  });

  await assertSucceeds(dbFor(OWNER).doc('rankings/rank-1').get());
  await assertFails(dbFor().doc('rankings/rank-1').get());
  await assertFails(dbFor(OWNER).doc('rankings/rank-demo').get());
  await assertFails(dbFor(OWNER).doc('rankings/rank-2').set({
    rankingEligible: true,
    isDemoOffline: false,
    rankingKey: rankingKey(),
    displayName: 'Fake',
    percentage: 100,
  }));
});

test('unrelated collections remain closed by default', async () => {
  await assertFails(dbFor(OWNER).collection('unknown').doc('private').get());
  await assertFails(dbFor(OWNER).collection('unknown').doc('private').set({ secret: true }));
});

test('WP-09 erasure fence blocks owner writes but preserves owner reads and unrelated accounts', async () => {
  const owner = dbFor(OWNER), other = dbFor(OTHER);
  await seed('students/student-1', student());
  await seed('attempts/attempt-1', {ownerUserId:OWNER,payload:attemptPayload()});
  await seed('skillStats/stat-1', {ownerUserId:OWNER,payload:skillStatPayload()});
  await seed('students/student-1/attemptsV2/attempt-2', {
    ownerUserId:OWNER,payload:attemptPayload({attemptId:'attempt-2'})
  });
  await seed('accountDeletionJobs/'+OWNER, {
    schemaVersion:'1.0',ownerUid:OWNER,operationId:'operator-001',state:'fenced'
  });
  await assertFails(owner.doc('accountDeletionJobs/'+OWNER).get());
  await assertFails(owner.doc('accountDeletionJobs/'+OWNER).delete());
  await assertFails(owner.doc('users/'+OWNER).set({
    schemaVersion:'1.0',displayName:'Rodzic',createdAt:'2026-11-03',updatedAt:'2026-11-03'
  }));
  await assertFails(owner.doc('students/student-3').set(student(OWNER,'student-3')));
  await assertFails(owner.doc('students/student-1').update({displayName:'Zmiana'}));
  await assertFails(owner.doc('attempts/attempt-1').delete());
  await assertFails(owner.doc('attempts/attempt-3').set({
    ownerUserId:OWNER,payload:attemptPayload({attemptId:'attempt-3'})
  }));
  await assertFails(owner.doc('skillStats/stat-1').delete());
  await assertFails(owner.doc('students/student-1/attemptsV2/attempt-2').delete());
  await assertFails(owner.doc('students/student-1/attemptsV2/attempt-3').set({
    ownerUserId:OWNER,payload:attemptPayload({attemptId:'attempt-3'})
  }));
  await assertSucceeds(owner.doc('students/student-1').get());
  await assertSucceeds(owner.doc('attempts/attempt-1').get());
  await assertSucceeds(other.doc('students/student-4').set(student(OTHER,'student-4')));
});


test('WP-19: private source import state is inaccessible to every client identity', async () => {
  // Synthetic documents are Admin-seeded. No source document, PDF or child data
  // is used. Even the true owner must use the verified backend Callables.
  const paths = [
    'privateSourceImportDrafts/draft-1',
    'sourceImportJobs/job-1',
    'sourceImportQuotaHours/hour-1',
    'sourceUploads/upload-1',
    'sourceUploadQuotaHours/hour-1',
  ];
  for (const path of paths) {
    await seed(path, {schemaVersion:'1.0', ownerUid:OWNER, internalMarker:'private'});
    const collectionName = path.split('/')[0];
    for (const identity of [null, OWNER, OTHER]) {
      const client = dbFor(identity);
      const item = client.doc(path);
      await assertFails(item.get());
      await assertFails(client.collection(collectionName).get());
      await assertFails(item.set({schemaVersion:'1.0', ownerUid:identity || OWNER}));
      await assertFails(item.update({internalMarker:'modified'}));
      await assertFails(item.delete());
    }
    // A denied client operation must never alter the Admin-owned record.
    await env.withSecurityRulesDisabled(async admin => {
      const snapshot = await admin.firestore().doc(path).get();
      assert.equal(snapshot.data().internalMarker, 'private');
    });
  }
});
