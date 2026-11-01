import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {BACKFILL_DEMO_PROJECT, assertBackfillEmulatorEnvironment,
  assertAdminFirestoreEmulatorEnvironment} from '../emulator-tests/backfill-emulator-environment.mjs';

const entry = fileURLToPath(new URL('../emulator-tests/firestore-admin.test.mjs', import.meta.url));
const expected = /WP-07 Admin acceptance requires a loopback Firestore emulator and demo-matkonkurs-backend/;
function probe(project, host, secondary = null) {
  const env = {...process.env};
  delete env.GCLOUD_PROJECT;
  delete env.GOOGLE_CLOUD_PROJECT;
  delete env.FIRESTORE_EMULATOR_HOST;
  if (project !== null) env.GCLOUD_PROJECT = project;
  if (host !== null) env.FIRESTORE_EMULATOR_HOST = host;
  if (secondary !== null) env.GOOGLE_CLOUD_PROJECT = secondary;
  return spawnSync(process.execPath, [entry], {env, encoding:'utf8', timeout:10_000});
}

test('both Admin test entrypoints use the same strict local demo policy', () => {
  const valid = {GCLOUD_PROJECT:BACKFILL_DEMO_PROJECT, GOOGLE_CLOUD_PROJECT:BACKFILL_DEMO_PROJECT,
    FIRESTORE_EMULATOR_HOST:'[::1]:8080'};
  assert.equal(assertBackfillEmulatorEnvironment(valid), BACKFILL_DEMO_PROJECT);
  assert.equal(assertAdminFirestoreEmulatorEnvironment(valid), BACKFILL_DEMO_PROJECT);
  for (const bad of [
    {...valid,GCLOUD_PROJECT:'production-project'},
    {...valid,GOOGLE_CLOUD_PROJECT:'production-project'},
    {...valid,FIRESTORE_EMULATOR_HOST:'localhost:0'},
    {...valid,FIRESTORE_EMULATOR_HOST:'127.0.0.1:65536'},
    {...valid,FIRESTORE_EMULATOR_HOST:'0.0.0.0:8080'},
    {...valid,FIRESTORE_EMULATOR_HOST:'localhost:port'},
    {...valid,FIRESTORE_EMULATOR_HOST:null}
  ]) {
    assert.throws(()=>assertBackfillEmulatorEnvironment(bad));
    assert.throws(()=>assertAdminFirestoreEmulatorEnvironment(bad),expected);
  }
});

test('general Firestore Admin suite refuses unsafe env before project modules or SDK import', () => {
  const cases = [
    [null,null,null],
    ['production-project','127.0.0.1:8080',null],
    ['demo-matkonkurs-backend','127.0.0.1:8080','production-project'],
    ['demo-matkonkurs-backend','localhost:0',null],
    ['demo-matkonkurs-backend','[::1]:65536',null],
    ['demo-matkonkurs-backend','0.0.0.0:8080',null]
  ];
  for (const args of cases) {
    const result = probe(...args);
    assert.equal(result.error, undefined);
    assert.notEqual(result.status,0);
    assert.match(result.stderr,expected);
    assert.doesNotMatch(result.stderr,/ERR_MODULE_NOT_FOUND|Cannot find package 'firebase-admin'/);
  }
});
