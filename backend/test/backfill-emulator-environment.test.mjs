import test from 'node:test';
import assert from 'node:assert/strict';
import {assertBackfillEmulatorEnvironment, BACKFILL_DEMO_PROJECT} from '../emulator-tests/backfill-emulator-environment.mjs';

const demo = BACKFILL_DEMO_PROJECT;
const valid = (host, other = undefined) => ({
  GCLOUD_PROJECT: demo, GOOGLE_CLOUD_PROJECT: other, FIRESTORE_EMULATOR_HOST: host
});

test('emulator-only backfill accepts loopback with a real TCP port and pinned project', () => {
  for (const host of ['127.0.0.1:1', 'localhost:8080', '[::1]:65535']) {
    assert.equal(assertBackfillEmulatorEnvironment(valid(host)), demo);
    assert.equal(assertBackfillEmulatorEnvironment(valid(host, demo)), demo);
    assert.equal(assertBackfillEmulatorEnvironment({GOOGLE_CLOUD_PROJECT: demo,
      FIRESTORE_EMULATOR_HOST: host}), demo);
  }
});

test('emulator-only backfill rejects invalid ports and nonlocal hosts', () => {
  for (const host of ['127.0.0.1:0', '127.0.0.1:65536', 'localhost:99999',
    '[::1]:00000', 'localhost:8080/evil', '0.0.0.0:8080',
    '127.0.0.2:8080', 'firebase.google.com:443', 'localhost', '', undefined]) {
    assert.throws(() => assertBackfillEmulatorEnvironment(valid(host)),
      /WP-07 backfill acceptance requires a loopback Firestore emulator/);
  }
});

test('emulator-only backfill rejects missing, production or conflicting project variables', () => {
  const host = '127.0.0.1:8080';
  for (const env of [
    {FIRESTORE_EMULATOR_HOST: host},
    {GCLOUD_PROJECT: 'production', FIRESTORE_EMULATOR_HOST: host},
    {GOOGLE_CLOUD_PROJECT: 'production', FIRESTORE_EMULATOR_HOST: host},
    valid(host, 'production'),
    {GCLOUD_PROJECT: 'production', GOOGLE_CLOUD_PROJECT: demo,
      FIRESTORE_EMULATOR_HOST: host}
  ]) {
    assert.throws(() => assertBackfillEmulatorEnvironment(env),
      /WP-07 backfill acceptance requires a loopback Firestore emulator/);
  }
});
