import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const manifest = readJson('contracts/v1/manifest.json');
const forbidden = new Set(manifest.forbiddenInActiveClientPayload);

for (const file of Object.values(manifest.contracts)) {
  const full = join(root, 'contracts/v1', file);
  assert.ok(existsSync(full), `Missing contract: ${file}`);
  const schema = JSON.parse(readFileSync(full, 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.equal(schema.type, 'object');
}

const walkPublic = (value, path = '$') => {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkPublic(item, `${path}[${index}]`));
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    assert.ok(!forbidden.has(key), `Forbidden active-test field ${key} at ${path}`);
    walkPublic(child, `${path}.${key}`);
  }
};

const publicTest = readJson('fixtures/v1/public-test.json');
assert.equal(publicTest.schemaVersion, '1.0');
assert.ok(publicTest.questions.length > 0);
walkPublic(publicTest);
for (const question of publicTest.questions) {
  for (const field of ['id', 'number', 'formatId', 'prompt', 'points', 'difficulty', 'skill']) {
    assert.ok(Object.hasOwn(question, field), `Public question missing ${field}`);
  }
}

const privateKey = readJson('fixtures/v1/private-answer-key.json');
assert.equal(privateKey.testId, publicTest.testId);
assert.deepEqual(
  new Set(privateKey.answers.map((item) => item.questionId)),
  new Set(publicTest.questions.map((item) => item.id))
);

const referenceProfile = readJson('fixtures/v1/reference-profile.json');
assert.equal(referenceProfile.schemaVersion, '1.0');
assert.ok(referenceProfile.sourceHashes.every((hash) => /^[0-9a-f]{64}$/.test(hash)));

const compatibilityFields = ['schemaVersion', 'contestId', 'editionId', 'grade', 'category', 'stage', 'mode', 'scoringModel', 'profileVersion'];
const rankingSchema = readJson('contracts/v1/ranking-compatibility.schema.json');
for (const field of compatibilityFields) {
  assert.ok(rankingSchema.required.includes(field), `Ranking key missing required field: ${field}`);
}

const androidMigration = readJson('fixtures/v1/android-room-v3-attempt-migration.json');
const webMigration = readJson('fixtures/v1/web-history-v0-attempt-migration.json');
assert.equal(androidMigration.sourceModel, 'android-room-v3.AttemptEntity');
assert.equal(webMigration.sourceModel, 'web-localStorage-history-v0');
assert.equal(webMigration.defaults.rankingEligible, false);

const studentSchema = readJson('contracts/v1/student.schema.json');
assert.deepEqual(
  studentSchema.required,
  ['schemaVersion', 'studentId', 'ownerUserId', 'displayName', 'createdAt', 'updatedAt']
);

console.log('Shared contracts v1 validation: OK');
