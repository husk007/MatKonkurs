const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const firestore = fs.readFileSync('firestore.rules', 'utf8');
const storage = fs.readFileSync('storage.rules', 'utf8');
const firebase = JSON.parse(fs.readFileSync('firebase.json', 'utf8'));
const indexes = JSON.parse(fs.readFileSync('firestore.indexes.json', 'utf8'));

function rulesBlock(collection) {
  const marker = `match /${collection}/{`;
  const start = firestore.indexOf(marker);
  assert.notEqual(start, -1, `missing rules block for ${collection}`);
  const end = firestore.indexOf('\n    }', start);
  assert.notEqual(end, -1, `unterminated rules block for ${collection}`);
  return firestore.slice(start, end);
}

test('private Firestore collections remain client-denied', () => {
  for (const collection of ['privateAnswerKeys', 'sourceMetadata', 'attemptSessions', 'rankingPublications', 'sourceUploads', 'sourceUploadQuotaHours', 'attemptTestClaims']) {
    assert.match(rulesBlock(collection), /allow read, write: if false;/);
  }
});

test('generated tests and public profiles are backend-write-only', () => {
  assert.match(rulesBlock('tests'), /allow create, update, delete: if false;/);
  assert.match(rulesBlock('contestProfiles'), /allow write: if false;/);
  assert.match(rulesBlock('referenceProfiles'), /allow write: if false;/);
});

test('draft reference profiles are never public through client rules', () => {
  const reference = rulesBlock('referenceProfiles');
  assert.match(reference, /allow read: if resource\.data\.approved\s*==\s*true;/);
  assert.match(reference, /allow write: if false;/);
  assert.doesNotMatch(reference, /allow read: if true;/);
});

test('client attempts remain ranking-ineligible and existing eligible attempts stay immutable', () => {
  const fnStart = firestore.indexOf('function validAttemptEnvelope(');
  const fnEnd = firestore.indexOf('\n    }', fnStart);
  assert.ok(fnStart >= 0 && fnEnd > fnStart, 'attempt envelope must exist');
  const envelope = firestore.slice(fnStart, fnEnd);
  assert.match(envelope, /data\.payload\.rankingEligible\s*==\s*false/);
  assert.match(rulesBlock('attempts'),
    /resource\.data\.payload\.rankingEligible\s*==\s*false/);
});

test('legacy attempt and skill-stat updates retain the original pupil ID', () => {
  for (const collection of ['attempts', 'skillStats']) {
    const rules = rulesBlock(collection);
    assert.match(rules, /resource\.data\.payload\.studentId\s*==\s*request\.resource\.data\.payload\.studentId/);
  }
});

test('prepared versioned attempt paths bind owner, parent pupil and document identity', () => {
  const child = rulesBlock('students/{studentId}/attemptsV2');
  assert.match(child, /ownsStudent\(studentId\)/);
  assert.match(child, /isOwner\(resource\.data\)/);
  assert.match(child, /resource\.data\.payload\.studentId == studentId/);
  assert.match(child, /resource\.data\.payload\.attemptId == attemptId/);
  assert.match(child, /request\.resource\.data\.payload\.studentId == studentId/);
  assert.match(child, /validAttemptEnvelope\(request\.resource\.data, attemptId\)/);
  // Versioned attempts are immutable to clients (WP-10): no client update or
  // delete at all, which is stricter than the former rankingEligible gate.
  assert.match(child, /allow update: if false;/);
  assert.match(child, /allow delete: if false;/);
  assert.match(child, /allow create: if ownerCanWrite\(request\.auth\.uid\)/);
  assert.doesNotMatch(child, /allow read, write: if true/);
});

test('legacy attempt and skill-stat deletes require the current pupil owner', () => {
  for (const collection of ['attempts', 'skillStats']) {
    const block = rulesBlock(collection);
    assert.match(block, /allow read: if isOwner\(resource\.data\);/);
    assert.match(block,
      /allow delete: if ownerCanWrite\(request\.auth\.uid\)\s*&&\s*isOwner\(resource\.data\)\s*&&\s*resource\.data\.payload is map\s*&&\s*ownsStudent\(resource\.data\.payload\.studentId\);/);
    assert.doesNotMatch(block, /allow read, delete: if isOwner\(resource\.data\);/);
  }
});

test('rankings reject client writes and demo\/offline reads', () => {
  const ranking = rulesBlock('rankings');
  assert.match(ranking, /rankingEligible == true/);
  assert.match(ranking, /isDemoOffline == false/);
  assert.match(ranking, /allow write: if false;/);
});

test('Storage is private to trusted backend\/admin', () => {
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

test('Android legacy reference publishing rebuilds JSON from the allowlist parser', () => {
  const android = fs.readFileSync(
    'app/src/main/java/com/example/data/generator/SharedReferenceLibraryService.kt', 'utf8');
  assert.match(android, /ReferenceArchiveService\.parseAnalysis\(sheet\.analysisJson\)/);
  assert.match(android, /return normalizedAnalysis\(sheet\) != null/);
  assert.match(android, /"analysisJson" to normalized\.analysisJson/);
  assert.match(android, /"generationProfile" to normalized\.generationProfile/);
  assert.doesNotMatch(android, /"analysisJson" to sheet\.analysisJson/);
  assert.doesNotMatch(android, /"generationProfile" to sheet\.generationProfile/);
});


test('WP-19 server-only import collections remain denied, including private review drafts', () => {
  for (const collection of [
    'privateSourceImportDrafts', 'sourceImportJobs', 'sourceImportQuotaHours',
    'sourceUploads', 'sourceUploadQuotaHours'
  ]) {
    const block = rulesBlock(collection);
    assert.match(block, /allow read, write: if false;/);
    assert.doesNotMatch(block, /allow\s+(?:read|write)\s*:\s*if\s+true/);
  }
});

test('WP-19 Callable factories require verified App Check and preserve private Storage', () => {
  for (const path of [
    'backend/src/firebase-v2-adapter.mjs',
    'backend/src/attempt-evaluation-firestore.mjs',
    'backend/src/source-import-callable.mjs',
    'backend/src/source-review-callables.mjs'
  ]) {
    assert.match(fs.readFileSync(path, 'utf8'), /enforceAppCheck:\s*true/,
      `missing v2 App Check requirement in ${path}`);
  }
  for (const path of [
    'backend/src/callable-boundary.mjs',
    'backend/src/attempt-evaluation-firestore.mjs',
    'backend/src/source-import-callable.mjs',
    'backend/src/source-review-callables.mjs',
    'backend/src/source-upload.mjs'
  ]) {
    const source = fs.readFileSync(path, 'utf8');
    assert.match(source, /event\?\.auth\?\.uid/, `missing Auth boundary in ${path}`);
    assert.match(source, /event\?\.app\?\.appId/, `missing App Check boundary in ${path}`);
  }
  const web = fs.readFileSync('web/src/firebase.js', 'utf8');
  assert.match(web, /initializeAppCheck\(/);
  assert.match(web, /isTokenAutoRefreshEnabled:\s*true/);
  assert.match(web, /sourceImportEnabled = configured && appCheckConfigured/);
  assert.ok(web.indexOf('initializeAppCheck(') < web.indexOf('getFirestore(firebaseApp'));
  assert.match(storage, /allow read, write: if false;/);
});

test('WP-19 signed PUT is create-only in backend and both clients', () => {
 const upload=fs.readFileSync('backend/src/source-upload.mjs','utf8');
 const web=fs.readFileSync('web/src/source-import-client.js','utf8');
 const protocol=fs.readFileSync('app/src/main/java/com/example/data/generator/PrivateSourceImportProtocol.kt','utf8');
 const client=fs.readFileSync('app/src/main/java/com/example/data/generator/AndroidPrivateSourceImporter.kt','utf8');
 assert.match(upload,/const CREATE_ONLY_GENERATION = '0'/);
 assert.equal(upload.split("'x-goog-if-generation-match': CREATE_ONLY_GENERATION").length,3);
 assert.match(web,/ticket\.headers\['x-goog-if-generation-match'\] !== '0'/);
 assert.match(protocol,/UPLOAD_HEADERS_CREATE_ONLY = "0"/);
 assert.match(client,/\.header\("x-goog-if-generation-match", PrivateSourceImportProtocol\.UPLOAD_HEADERS_CREATE_ONLY\)/);
});
