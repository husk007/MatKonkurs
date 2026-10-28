import test from 'node:test';
import assert from 'node:assert/strict';
import {demoEmulatorEnvironment} from './demo-emulator-environment.mjs';

test('only required host settings reach demo emulator child', () => {
  const inherited = {
    PATH: '/trusted/bin', JAVA_HOME: '/jdk', LANG: 'pl_PL.UTF-8', CI: 'true',
    CUSTOM_SAFE_VALUE: 'private-context', NPM_TOKEN: 'private-token',
    NODE_AUTH_TOKEN: 'private-token', GH_TOKEN: 'private-token',
    GOOGLE_APPLICATION_CREDENTIALS: '/home/user/real.json',
    FIREBASE_TOKEN: 'private-token', OPENAI_API_KEY: 'private-token',
    npm_config_userconfig: '/home/user/.npmrc',
    NODE_OPTIONS: '--require /tmp/unreviewed.js',
    NODE_PATH: '/tmp/modules', NODE_EXTRA_CA_CERTS: '/tmp/ca.pem',
    NODE_TLS_REJECT_UNAUTHORIZED: '0', HTTPS_PROXY: 'http://private:secret@proxy',
    HOME: '/home/user'
  };
  const before = {...inherited};
  const actual = demoEmulatorEnvironment(inherited, 'demo-matkonkurs-backend');
  assert.deepEqual(actual, {
    PATH: '/trusted/bin', JAVA_HOME: '/jdk', LANG: 'pl_PL.UTF-8', CI: 'true',
    GCLOUD_PROJECT: 'demo-matkonkurs-backend',
    GOOGLE_CLOUD_PROJECT: 'demo-matkonkurs-backend',
    GCP_PROJECT: 'demo-matkonkurs-backend'
  });
  assert.deepEqual(inherited, before);
});

test('Windows and locale host variables remain available for local emulators', () => {
  const actual = demoEmulatorEnvironment({Path: 'C:\\bin', SystemRoot: 'C:\\Windows',
    PATHEXT: '.EXE;.CMD', COMSPEC: 'cmd.exe', TEMP: 'C:\\Temp',
    LC_CTYPE: 'pl_PL.UTF-8', LC_MESSAGES: 'pl_PL.UTF-8',
    XDG_CONFIG_HOME: '/real/gcloud', APPDATA: 'C:\\Users\\real\\AppData',
    CLOUDSDK_CONFIG: '/real/gcloud'}, 'demo-matkonkurs-rules');
  for (const key of ['Path', 'SystemRoot', 'PATHEXT', 'COMSPEC', 'TEMP',
    'LC_CTYPE', 'LC_MESSAGES']) assert.ok(Object.hasOwn(actual, key), key);
  assert.equal(actual.APPDATA, undefined);
  assert.equal(actual.XDG_CONFIG_HOME, undefined);
  assert.equal(actual.CLOUDSDK_CONFIG, undefined);
});

test('only demo project identifiers are permitted', () => {
  for (const project of ['production', 'demo-', 'demo_UPPER', '', null]) {
    assert.throws(() => demoEmulatorEnvironment({}, project), /demo-only/);
  }
  assert.deepEqual(demoEmulatorEnvironment({}, 'demo-local'), {
    GCLOUD_PROJECT: 'demo-local', GOOGLE_CLOUD_PROJECT: 'demo-local',
    GCP_PROJECT: 'demo-local'
  });
});

test('invalid input and case-colliding host keys fail closed', () => {
  for (const env of [null, undefined, [], 42, 'PATH=/bin']) {
    assert.throws(() => demoEmulatorEnvironment(env, 'demo-matkonkurs-rules'),
      /parent environment/);
  }
  assert.throws(() => demoEmulatorEnvironment({PATH: '/a', Path: '/b'},
    'demo-matkonkurs-rules'), /Ambiguous emulator host environment key/);
});

test('arbitrary properties and environment values are not logged or forwarded', () => {
  const environment = {LANG: 'C', CUSTOM_CANARY: 'private',
    HIDDEN_API_TOKEN: 'private', npm_config_registry: 'https://somewhere.example'};
  const actual = demoEmulatorEnvironment(environment, 'demo-matkonkurs-rules');
  assert.equal(actual.LANG, 'C');
  for (const key of ['CUSTOM_CANARY', 'HIDDEN_API_TOKEN', 'npm_config_registry']) {
    assert.equal(actual[key], undefined);
  }
});
