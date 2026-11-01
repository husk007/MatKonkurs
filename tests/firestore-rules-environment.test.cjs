'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {resolve} = require('node:path');
const {assertRulesEmulatorEnvironment, RULES_DEMO_PROJECT} =
  require('./firestore-rules-environment.cjs');

const error = /WP-07 Rules acceptance requires a loopback Firestore emulator and demo-matkonkurs-rules/;
const safe = {GCLOUD_PROJECT: RULES_DEMO_PROJECT, FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'};
const invalid = [
  {},
  {FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'},
  {GCLOUD_PROJECT:'prod',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'},
  {...safe,GOOGLE_CLOUD_PROJECT:'production'},
  {...safe,GCP_PROJECT:'production'},
  {...safe,FIREBASE_PROJECT:'production'},
  {...safe,FIRESTORE_EMULATOR_HOST:'0.0.0.0:8080'},
  {...safe,FIRESTORE_EMULATOR_HOST:'remote.example:8080'},
  {...safe,FIRESTORE_EMULATOR_HOST:'localhost:0'},
  {...safe,FIRESTORE_EMULATOR_HOST:'[::1]:65536'},
  {...safe,FIRESTORE_EMULATOR_HOST:'127.0.0.1:port'},
  {...safe,FIRESTORE_EMULATOR_HOST:'localhost:8080/path'},
  {...safe,FIRESTORE_EMULATOR_HOST:'localhost:8080@remote.example'}
];

test('Rules Emulator preflight accepts only the explicit demo project and loopback port', () => {
  for (const host of ['localhost:8080','127.0.0.1:8080','[::1]:8080']) {
    const env = {...safe, FIRESTORE_EMULATOR_HOST:host,
      GOOGLE_CLOUD_PROJECT:RULES_DEMO_PROJECT,GCP_PROJECT:RULES_DEMO_PROJECT,
      FIREBASE_PROJECT:RULES_DEMO_PROJECT};
    assert.equal(assertRulesEmulatorEnvironment(env),RULES_DEMO_PROJECT);
  }
  for (const env of invalid) assert.throws(() => assertRulesEmulatorEnvironment(env),error);
});

test('real Rules entrypoint rejects unsafe config before loading SDK or clearing data', () => {
  const entry = resolve(__dirname,'firestore.rules.test.cjs');
  for (const provided of invalid) {
    const env = {...process.env};
    for (const name of ['GCLOUD_PROJECT','GOOGLE_CLOUD_PROJECT','GCP_PROJECT',
      'FIREBASE_PROJECT','FIRESTORE_EMULATOR_HOST']) delete env[name];
    Object.assign(env,provided);
    const result = spawnSync(process.execPath,[entry],{env,encoding:'utf8',timeout:10_000});
    assert.equal(result.error,undefined);
    assert.notEqual(result.status,0);
    const output = (result.stderr ?? '') + (result.stdout ?? '');
    assert.match(output,error);
    assert.doesNotMatch(output,/Cannot find module ['"]@firebase\/rules-unit-testing|ERR_MODULE_NOT_FOUND/);
  }
});
