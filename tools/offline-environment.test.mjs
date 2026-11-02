import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {offlineChildEnvironment} from './offline-environment.mjs';

test('offline child gets host essentials, not cloud or npm credentials', () => {
  const input = {
    PATH: '/trusted/bin', LANG: 'pl_PL.UTF-8', LC_CTYPE: 'pl_PL.UTF-8',
    CI: 'true', JAVA_HOME: '/jdk', HOME: '/private/home',
    NODE_OPTIONS: '--require /tmp/hook.cjs', node_path: '/tmp/modules',
    NPM_TOKEN: 'secret', GH_TOKEN: 'secret', OPENAI_API_KEY: 'secret',
    GOOGLE_APPLICATION_CREDENTIALS: '/private/adc.json',
    FIREBASE_TOKEN: 'secret', npm_config_registry: 'https://secret.example',
    HTTPS_PROXY: 'http://secret@proxy.example', CUSTOM: 'secret'
  };
  const before = {...input};
  assert.deepEqual(offlineChildEnvironment(input), {
    PATH: '/trusted/bin', LANG: 'pl_PL.UTF-8', LC_CTYPE: 'pl_PL.UTF-8',
    CI: 'true', JAVA_HOME: '/jdk'
  });
  assert.deepEqual(input, before);
});

test('Windows host keys are kept, but case collisions fail closed', () => {
  const env = offlineChildEnvironment({Path: 'C:\\bin', SystemRoot: 'C:\\Windows',
    PATHEXT: '.EXE;.CMD', COMSPEC: 'cmd.exe', TEMP: 'C:\\Temp',
    APPDATA: 'C:\\secret', USERPROFILE: 'C:\\secret'});
  for (const name of ['Path', 'SystemRoot', 'PATHEXT', 'COMSPEC', 'TEMP']) {
    assert.equal(typeof env[name], 'string', name);
  }
  assert.equal(env.APPDATA, undefined);
  assert.equal(env.USERPROFILE, undefined);
  assert.throws(() => offlineChildEnvironment({PATH: '/a', Path: '/b'}),
    /Ambiguous offline host environment key/);
});

test('invalid environment objects are rejected; non-string values are not forwarded', () => {
  for (const input of [null, [], 42, 'PATH=/bin']) {
    assert.throws(() => offlineChildEnvironment(input), TypeError);
  }
  assert.deepEqual(offlineChildEnvironment({PATH: 42, LANG: 'C', CUSTOM: 'private'}),
    {LANG: 'C'});
});

test('actual Node subprocess does not receive injected credentials or Node flags', () => {
  const inherited = {...process.env, NODE_OPTIONS: '--require /not/a/real/file.cjs',
    NPM_TOKEN: 'canary', OPENAI_API_KEY: 'canary',
    npm_config_registry: 'https://internal.example', CUSTOM_SECRET: 'canary'};
  const child = spawnSync(process.execPath, ['-e',
    'console.log(JSON.stringify({token:process.env.NPM_TOKEN,ai:process.env.OPENAI_API_KEY,registry:process.env.npm_config_registry,custom:process.env.CUSTOM_SECRET,node:process.env.NODE_OPTIONS}))'],
  {env: offlineChildEnvironment(inherited), encoding: 'utf8'});
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(JSON.parse(child.stdout.trim()), {});
});

test('only standard LC_* categories are forwarded, not arbitrary secret-looking variables', () => {
  const inherited = {
    LC_ALL: 'pl_PL.UTF-8', LC_TIME: 'C', LC_MESSAGES: 'pl_PL.UTF-8',
    LC_MEASUREMENT: 'metric', LC_IDENTIFICATION: 'pl_PL.UTF-8',
    LC_API_TOKEN: 'hidden-token', LC_FIREBASE_KEY: 'hidden-key',
    LC_GITHUB_TOKEN: 'hidden-gh-token', LC_CUSTOM: 'hidden-custom'
  };
  assert.deepEqual(offlineChildEnvironment(inherited), {
    LC_ALL: 'pl_PL.UTF-8', LC_TIME: 'C', LC_MESSAGES: 'pl_PL.UTF-8',
    LC_MEASUREMENT: 'metric', LC_IDENTIFICATION: 'pl_PL.UTF-8'
  });
});

test('unknown LC_* values cannot reach a real Node test subprocess', () => {
  const inherited = {...process.env, LC_API_TOKEN: 'canary',
    LC_FIREBASE_KEY: 'canary', LC_TIME: 'C'};
  const child = spawnSync(process.execPath, ['-e',
    'console.log(JSON.stringify({token:process.env.LC_API_TOKEN, firebase:process.env.LC_FIREBASE_KEY, time:process.env.LC_TIME}))'],
  {env: offlineChildEnvironment(inherited), encoding: 'utf8'});
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(JSON.parse(child.stdout.trim()), {time: 'C'});
});

test('ignored secret accessor is never evaluated', () => {
  let called = 0;
  const input = Object.defineProperty({PATH: '/bin'}, 'NPM_TOKEN', {
    enumerable:true, get() {called++; throw new Error('private secret accessor');}
  });
  assert.deepEqual(offlineChildEnvironment(input), {PATH:'/bin'});
  assert.equal(called, 0);
});

test('allowed host accessor is never evaluated or forwarded', () => {
  let called = 0;
  const input = Object.defineProperty({LANG:'C'}, 'PATH', {
    enumerable:true, get() {called++; return '/private/bin';}
  });
  assert.throws(() => offlineChildEnvironment(input), /Accessor in offline host environment/);
  assert.equal(called, 0);
});

test('only own string values from allowed names are copied', () => {
  const proto = {PATH: '/wrong'};
  const input = Object.assign(Object.create(proto), {LANG:'C', LC_ALL:'pl_PL.UTF-8', CUSTOM:'secret', PATH:42});
  assert.deepEqual(offlineChildEnvironment(input), {LANG:'C',LC_ALL:'pl_PL.UTF-8'});
});

test('non-enumerable allowlisted values stay private', () => {
  const input = Object.defineProperty({LANG:'C'}, 'PATH', {
    value:'/hidden', enumerable:false
  });
  assert.deepEqual(offlineChildEnvironment(input), {LANG:'C'});
});
