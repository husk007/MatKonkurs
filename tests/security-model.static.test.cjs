const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const firestore = fs.readFileSync('firestore.rules', 'utf8');
const storage = fs.readFileSync('storage.rules', 'utf8');
const firebase = JSON.parse(fs.readFileSync('firebase.json', 'utf8'));
const indexes = JSON.parse(fs.readFileSync('firestore.indexes.json', 'utf8'));

test('private Firestore collections remain client-denied', () => {
  for (const collection of ['privateAnswerKeys', 'sourceMetadata']) {
    const block = firestore.match(new RegExp(`match /${collection}/\\\\{[^}]+\\\\} \\{([\\s\\S]*?)\\n    \\}`));
    assert.ok(block, `missing rules block for ${collection}`);
    assert.match(block[1], /allow read, write: if false;/);
  }
});

test('generated tests and public profiles are backend-write-only', () => {
  assert.match(firestore, /match \/tests\/\{testId\}[\s\S]*?allow create, update, delete: if false;/);
  assert.match(firestore, /match \/contestProfiles\/\{profileId\}[\s\S]*?allow write: if false;/);
  assert.match(firestore, /match \/referenceProfiles\/\{profileId\}[\s\S]*?allow write: if false;/);
});

test('rankings reject client writes and demo/offline reads', () => {
  assert.match(firestore, /match \/rankings\/\{rankingId\}[\s\S]*?rankingEligible == true[\s\S]*?isDemoOffline == false[\s\S]*?allow write: if false;/);
});

test('Storage is private to trusted backend/admin', () => {
  assert.equal(firebase.storage.rules, 'storage.rules');
  assert.match(storage, /match \/\{allPaths=\*\*\}/);
  assert.match(storage, /allow read, write: if false;/);
  assert.doesNotMatch(storage, /allow\s+(read|write)(,\s*(read|write))?\s*:\s*if\s+true/);
});

test('required platform query indexes are declared', () => {
  const groups = new Set(indexes.indexes.map(index => index.collectionGroup));
  for (const required of ['attempts', 'skillStats', 'rankings']) {
    assert.ok(groups.has(required), `missing index for ${required}`);
  }
});
