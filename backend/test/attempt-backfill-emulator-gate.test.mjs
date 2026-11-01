import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// This test runs without firebase-admin installed. It verifies that the
// dedicated emulator suite refuses unsafe environment settings BEFORE any
// SDK or privileged backfill imports. It is not an emulator/transaction test.
const script = fileURLToPath(new URL('../emulator-tests/attempt-backfill-admin.test.mjs', import.meta.url));
const expected = /WP-07 backfill acceptance requires a loopback Firestore emulator and demo-matkonkurs-backend/;

function probe(project, host, secondaryProject = null) {
  const env = {...process.env};
  delete env.GCLOUD_PROJECT;
  delete env.GOOGLE_CLOUD_PROJECT;
  delete env.FIRESTORE_EMULATOR_HOST;
  if (project !== null) env.GCLOUD_PROJECT = project;
  if (host !== null) env.FIRESTORE_EMULATOR_HOST = host;
  if (secondaryProject !== null) env.GOOGLE_CLOUD_PROJECT = secondaryProject;
  return spawnSync(process.execPath, [script], {env, encoding: 'utf8', timeout: 10_000});
}

test('backfill acceptance fails closed when the demo project or emulator is absent', () => {
  const result = probe(null, null);
  assert.equal(result.error, undefined);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, expected);
  assert.doesNotMatch(result.stderr, /ERR_MODULE_NOT_FOUND|Cannot find package 'firebase-admin'/);
});

test('backfill acceptance rejects production projects and non-loopback endpoints', () => {
  const cases = [
    ['production-project', '127.0.0.1:8080'],
    ['demo-matkonkurs-backend', 'firebase.google.com:443'],
    ['demo-matkonkurs-backend', '0.0.0.0:8080'],
    ['demo-matkonkurs-backend', null]
  ];
  for (const [project, host] of cases) {
    const result = probe(project, host);
    assert.equal(result.error, undefined);
    assert.notEqual(result.status, 0, `${project}/${host}`);
    assert.match(result.stderr, expected);
    assert.doesNotMatch(result.stderr, /ERR_MODULE_NOT_FOUND|Cannot find package 'firebase-admin'/);
  }
});

test('backfill acceptance rejects invalid local ports and conflicting project variables before SDK import', () => {
  const cases = [
    ['demo-matkonkurs-backend', '127.0.0.1:0', null],
    ['demo-matkonkurs-backend', 'localhost:65536', null],
    ['demo-matkonkurs-backend', '[::1]:99999', null],
    ['demo-matkonkurs-backend', '127.0.0.1:8080', 'production-project']
  ];
  for (const args of cases) {
    const result = probe(...args);
    assert.equal(result.error, undefined);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, expected);
    assert.doesNotMatch(result.stderr, /ERR_MODULE_NOT_FOUND|Cannot find package 'firebase-admin'/);
  }
});
