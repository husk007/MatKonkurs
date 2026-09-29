const { before, after, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');

const COLLECTION = 'reference_library_v1';
const HASH_A = 'a'.repeat(64);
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

function client() {
  return env.unauthenticatedContext().firestore();
}

before(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Start the suite with firebase emulators:exec --only firestore');
  }
  env = await initializeTestEnvironment({
    projectId: 'demo-matkonkurs-rules',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

after(async () => {
  if (env) await env.cleanup();
});

test('everyone can read the library; unrelated collections are closed', async () => {
  const db = client();
  await assertSucceeds(db.collection(COLLECTION).doc(HASH_A).get());
  await assertSucceeds(db.collection(COLLECTION).get());
  await assertFails(db.collection('attempts').doc('private').get());
  await assertFails(db.collection('attempts').doc('private').set({ studentName: 'Bruno' }));
});

test('a valid profile can be created and read, but never updated or deleted', async () => {
  const doc = client().collection(COLLECTION).doc(HASH_A);
  await assertSucceeds(doc.set(profile()));
  assert.equal((await assertSucceeds(doc.get())).data().title, profile().title);
  await assertFails(doc.update({ title: 'Changed' }));
  await assertFails(doc.set(profile(HASH_A, { title: 'Overwritten' })));
  await assertFails(doc.delete());
});

test('the document id must be exactly a lowercase SHA-256', async () => {
  const collection = client().collection(COLLECTION);
  await assertFails(collection.doc('z'.repeat(64)).set(profile('z'.repeat(64))));
  await assertFails(collection.doc('A'.repeat(64)).set(profile('A'.repeat(64))));
  await assertFails(collection.doc('b'.repeat(64)).set(profile(HASH_A)));
  await assertFails(collection.doc('short').set(profile('short')));
});

test('required fields, allowlist, confirmation and contest are enforced', async () => {
  const collection = client().collection(COLLECTION);
  const { analysisJson, ...missingAnalysis } = profile();
  await assertFails(collection.doc(HASH_A).set(missingAnalysis));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { sourceUrl: 'https://example.com/private.pdf' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { studentName: 'Bruno' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { isConfirmed: false })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { contestId: 'custom' })));
  await assertFails(collection.doc(HASH_A).set(profile(HASH_A, { schemaVersion: 2 })));
});

test('type, size and value boundaries are enforced', async () => {
  const collection = client().collection(COLLECTION);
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

test('two clients publishing the same SHA leave one immutable canonical record', async () => {
  const first = env.unauthenticatedContext().firestore().collection(COLLECTION).doc(HASH_A);
  const second = env.unauthenticatedContext().firestore().collection(COLLECTION).doc(HASH_A);
  const outcomes = await Promise.allSettled([
    first.set(profile(HASH_A, { title: 'First' })),
    second.set(profile(HASH_A, { title: 'Second' })),
  ]);
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
  const canonical = (await assertSucceeds(first.get())).data();
  assert.ok(['First', 'Second'].includes(canonical.title));
  await assertFails(second.set(profile(HASH_A, { title: 'Third' })));
  assert.equal((await first.get()).data().title, canonical.title);
});
