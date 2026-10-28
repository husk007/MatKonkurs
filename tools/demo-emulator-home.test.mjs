import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {withIsolatedEmulatorHome} from './demo-emulator-home.mjs';

test('demo subprocess gets disposable home, gcloud and Firebase user config', () => {
  const originalHome = mkdtempSync(join(tmpdir(), 'matkonkurs-adc-fixture-'));
  try {
    const adc = join(originalHome, '.config', 'gcloud', 'application_default_credentials.json');
    mkdirSync(join(originalHome, '.config', 'gcloud'), {recursive: true});
    writeFileSync(adc, '{"fixture":"not a credential"}');
    const inherited = {HOME: originalHome, USERPROFILE: originalHome,
      XDG_CONFIG_HOME: join(originalHome, '.config'), PATH: process.env.PATH};
    let sandbox;
    const value = withIsolatedEmulatorHome(inherited, env => {
      sandbox = env.HOME;
      assert.equal(existsSync(sandbox), true);
      assert.notEqual(sandbox, originalHome);
      assert.equal(env.HOME, env.USERPROFILE);
      assert.equal(env.CLOUDSDK_CONFIG, join(sandbox, '.config', 'gcloud'));
      for (const key of ['APPDATA', 'LOCALAPPDATA', 'XDG_CONFIG_HOME',
        'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'XDG_STATE_HOME']) {
        assert.ok(env[key].startsWith(sandbox + '/'), key + ' must use the sandbox');
      }
      assert.equal(env.PATH, inherited.PATH);
      assert.equal(existsSync(join(env.CLOUDSDK_CONFIG,
        'application_default_credentials.json')), false);
      const child = spawnSync(process.execPath, ['-p', "require('os').homedir()"],
        {env, encoding: 'utf8'});
      assert.equal(child.status, 0, child.stderr);
      assert.equal(child.stdout.trim(), sandbox);
      writeFileSync(join(sandbox, 'transient-test-file'), 'safe fixture');
      return 42;
    });
    assert.equal(value, 42);
    assert.deepEqual(inherited.HOME, originalHome);
    assert.equal(existsSync(adc), true);
    assert.equal(existsSync(sandbox), false);
  } finally {
    rmSync(originalHome, {recursive: true, force: true});
  }
});

test('throwing emulator subprocess cannot leave disposable HOME behind', () => {
  let sandbox;
  assert.throws(() => withIsolatedEmulatorHome({HOME: '/private'}, env => {
    sandbox = env.HOME;
    throw new Error('fake emulator failure');
  }), /fake emulator failure/);
  assert.equal(existsSync(sandbox), false);
});

test('invalid runner never creates a sandbox', () => {
  assert.throws(() => withIsolatedEmulatorHome({}, null), /runner required/);
});
