import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {planWp07Checks, assertWp07Checkout, executeWp07Checks} from './verify-wp07-local.mjs';

test('offline scope never installs packages, deploys or starts emulators', () => {
  const steps = planWp07Checks();
  assert.equal(steps.length, 1);
  assert.deepEqual(steps[0].args, ['tools/run-offline-tests.mjs']);
  assert.ok(!JSON.stringify(steps).includes('firebase'));
});

test('full checks require explicitly reviewed lockfiles and run them before npm ci', () => {
  assert.throws(() => planWp07Checks({full: true}), /human review/);
  const steps = planWp07Checks({full: true, reviewedLockfiles: true});
  assert.equal(steps.length, 11);
  assert.deepEqual(steps.slice(0, 5).map(s => s.name), [
    'backend lockfile structural preflight', 'root npm install surface preflight',
    'npm execution environment preflight', 'root npm ci', 'backend npm ci']);
  assert.ok(!JSON.stringify(steps).includes('deploy'));
  assert.ok(steps.filter(s => s.project).every(s => s.project.startsWith('demo-')));
  assert.ok(steps.filter(s => s.project).every(s => s.args.includes('--no-install')));
});

test('missing backend lockfile aborts preflight instead of fabricating evidence', () => {
  const root = mkdtempSync(join(tmpdir(), 'matkonkurs-wp07-'));
  try {
    for (const p of ['AGENTS.md', 'ROADMAP.md', 'tools/run-offline-tests.mjs',
      'tools/demo-emulator-home.mjs', 'tools/demo-emulator-command-guard.mjs',
      'tools/demo-emulator-environment.mjs',
      'package.json', 'package-lock.json', 'tools/check-root-install-surface.mjs',
      'backend/package.json', 'backend/scripts/check-lockfile.mjs', 'firebase.json']) {
      const file = join(root, p);
      mkdirSync(join(file, '..'), {recursive: true});
      writeFileSync(file, '');
    }
    assert.equal(assertWp07Checkout(root), true);
    assert.throws(() => assertWp07Checkout(root, {full: true}), /backend\/package-lock.json/);
    writeFileSync(join(root, 'backend/package-lock.json'), '{}');
    writeFileSync(join(root, 'tools/npm-execution-guard.mjs'), '');
    assert.equal(assertWp07Checkout(root, {full: true}), true);
  } finally { rmSync(root, {recursive: true, force: true}); }
});

test('failure stops immediately, without running later stages', () => {
  const seen = [];
  const steps = planWp07Checks({full: true, reviewedLockfiles: true});
  const result = executeWp07Checks(steps, {root: '/synthetic', log: () => {},
    run: (cmd, args) => { seen.push([cmd, args]); return {status: seen.length === 4 ? 1 : 0}; }});
  assert.deepEqual(result, {passed: 3, failed: 'root npm ci', total: 11});
  assert.equal(seen.length, 4);
});

test('npm environment preflight failure never starts either npm ci', () => {
  const seen = [];
  const steps = planWp07Checks({full: true, reviewedLockfiles: true});
  const result = executeWp07Checks(steps, {root: '/synthetic', log: () => {},
    run: (cmd, args) => {
      seen.push([cmd, args]);
      return {status: seen.length === 3 ? 1 : 0};
    }});
  assert.deepEqual(result, {passed: 2, failed: 'npm execution environment preflight', total: 11});
  assert.equal(seen.length, 3);
  assert.ok(!seen.some(([, args]) => args.includes('ci')));
});

test('emulator project env is pinned to demo even if inherited env names disagree', () => {
  const seen = [];
  const steps = planWp07Checks({full: true, reviewedLockfiles: true});
  const result = executeWp07Checks(steps, {log: () => {}, run: (_cmd, _args, opts) => {
    seen.push({env: opts.env, cwd: opts.cwd}); return {status: 0};
  }});
  assert.deepEqual(result, {passed: 11, failed: null, total: 11});
  assert.equal(seen[9].env.GCLOUD_PROJECT, 'demo-matkonkurs-backend');
  assert.equal(seen[9].env.GOOGLE_CLOUD_PROJECT, 'demo-matkonkurs-backend');
  assert.equal(seen[10].env.GCLOUD_PROJECT, 'demo-matkonkurs-rules');
  assert.equal(seen[10].env.GOOGLE_CLOUD_PROJECT, 'demo-matkonkurs-rules');
  for (const index of [9, 10]) {
    assert.equal(seen[index].env.FIRESTORE_EMULATOR_HOST, undefined);
    assert.equal(seen[index].env.GOOGLE_APPLICATION_CREDENTIALS, undefined);
    assert.equal(seen[index].env.FIREBASE_CONFIG, undefined);
    assert.equal(seen[index].env.FIREBASE_TOKEN, undefined);
  }
});

test('spawn failures are reported as FAIL rather than PASS', () => {
  const r = executeWp07Checks(planWp07Checks(), {log: () => {},
    run: () => { throw new Error('offline runtime unavailable'); }});
  assert.equal(r.passed, 0);
  assert.equal(r.failed, 'offline Node regression matrix');
});

test('emulator child environment excludes inherited cloud targets and credentials', () => {
  const inherited = {
    PATH: '/usr/bin', HOME: '/home/example', CUSTOM_SAFE_VALUE: 'keep-me',
    FIREBASE_TOKEN: 'token', firebase_config: '{"projectId":"live"}',
    FIREBASE_PROJECT_ID: 'live', FIRESTORE_EMULATOR_HOST: 'other.example:443',
    GOOGLE_APPLICATION_CREDENTIALS: '/home/example/live.json',
    google_api_key: 'provider-secret', GOOGLE_GENAI_USE_VERTEXAI: 'true',
    GCP_PROJECT: 'live', GCLOUD_PROJECT: 'live', GOOGLE_CLOUD_PROJECT: 'live',
    GOOGLE_CLOUD_QUOTA_PROJECT: 'live', CLOUDSDK_CORE_PROJECT: 'live',
    GEMINI_API_KEY: 'provider-secret', VERTEX_LOCATION: 'us-central1',
    APP_CHECK_DEBUG_TOKEN: 'app-check-secret',
    NODE_OPTIONS: '--require /home/example/unsafe.js', NODE_PATH: '/home/example/modules',
    NPM_TOKEN: 'npm-token', GH_TOKEN: 'github-token', OPENAI_API_KEY: 'other-secret',
    npm_config_userconfig: '/home/example/.npmrc', HTTPS_PROXY: 'http://proxy.example'
  };
  const original = {...inherited};
  const seen = [];
  const homes = [];
  const result = executeWp07Checks(planWp07Checks({full: true, reviewedLockfiles: true}), {
    environment: inherited, log: () => {},
    run: (_command, _args, opts) => { seen.push(opts.env); return {status: 0}; }
  });
  assert.deepEqual(result, {passed: 11, failed: null, total: 11});
  assert.equal(seen[0].FIREBASE_TOKEN, 'token'); // Only emulator stages are isolated.
  assert.deepEqual(inherited, original); // Caller environment is not mutated.
  for (const [index, demo] of [[9, 'demo-matkonkurs-backend'], [10, 'demo-matkonkurs-rules']]) {
    const env = seen[index];
    assert.equal(env.PATH, '/usr/bin');
    assert.notEqual(env.HOME, inherited.HOME);
    assert.equal(env.USERPROFILE, env.HOME);
    assert.equal(env.CLOUDSDK_CONFIG, join(env.HOME, '.config', 'gcloud'));
    assert.equal(env.APPDATA, join(env.HOME, 'AppData', 'Roaming'));
    assert.equal(env.LOCALAPPDATA, join(env.HOME, 'AppData', 'Local'));
    assert.equal(env.XDG_CONFIG_HOME, join(env.HOME, '.config'));
    assert.equal(env.XDG_DATA_HOME, join(env.HOME, '.local', 'share'));
    assert.equal(env.XDG_CACHE_HOME, join(env.HOME, '.cache'));
    assert.equal(env.XDG_STATE_HOME, join(env.HOME, '.local', 'state'));
    // Unreviewed parent context must not reach the demo child.
    for (const key of ['CUSTOM_SAFE_VALUE', 'NODE_OPTIONS', 'NODE_PATH',
      'NPM_TOKEN', 'GH_TOKEN', 'OPENAI_API_KEY', 'npm_config_userconfig',
      'HTTPS_PROXY']) assert.equal(env[key], undefined, key);
    homes.push(env.HOME);
    for (const projectVar of ['GCLOUD_PROJECT', 'GOOGLE_CLOUD_PROJECT', 'GCP_PROJECT']) {
      assert.equal(env[projectVar], demo);
    }
    for (const key of Object.keys(env)) {
      // CLOUDSDK_CONFIG is an intentionally new, isolated path, not inherited.
      if (['GCLOUD_PROJECT', 'GOOGLE_CLOUD_PROJECT', 'GCP_PROJECT',
        'CLOUDSDK_CONFIG'].includes(key)) continue;
      assert.doesNotMatch(key.toUpperCase(),
        /^(GOOGLE_|GCLOUD_|GCP_|CLOUDSDK_|FIREBASE_|FIRESTORE_|GEMINI_|VERTEX_|APP_CHECK_)/,
        `inherited cloud variable must be removed: ${key}`);
    }
  }
  assert.notEqual(homes[0], homes[1]);
  assert.ok(homes.every(home => !existsSync(home)));
});

test('non-demo emulator project is rejected before spawning', () => {
  let spawned = false;
  assert.throws(() => executeWp07Checks([{
    name: 'untrusted project', command: 'npx', args: [], project: 'live-production'
  }], {environment: {}, log: () => {}, run: () => { spawned = true; return {status: 0}; }}),
  /demo-only project/);
  assert.equal(spawned, false);
});

test('demo emulator subprocesses never inherit local ADC files and remove temporary homes', () => {
  const realHome = mkdtempSync(join(tmpdir(), 'matkonkurs-existing-user-'));
  try {
    const adc = join(realHome, '.config', 'gcloud', 'application_default_credentials.json');
    mkdirSync(join(realHome, '.config', 'gcloud'), {recursive: true});
    writeFileSync(adc, '{"fixture":"not a credential"}');
    const inherited = {HOME: realHome, USERPROFILE: realHome, PATH: '/usr/bin'};
    const homes = [];
    const result = executeWp07Checks(planWp07Checks({full: true, reviewedLockfiles: true}), {
      environment: inherited, log: () => {},
      run: (_command, _args, opts) => {
        if (opts.env.GCLOUD_PROJECT?.startsWith('demo-')) {
          assert.notEqual(opts.env.HOME, realHome);
          assert.equal(opts.env.HOME, opts.env.USERPROFILE);
          assert.equal(existsSync(opts.env.HOME), true);
          assert.equal(existsSync(join(opts.env.CLOUDSDK_CONFIG,
            'application_default_credentials.json')), false);
          homes.push(opts.env.HOME);
        } else {
          assert.equal(opts.env.HOME, realHome);
        }
        return {status: 0};
      }
    });
    assert.deepEqual(result, {passed: 11, failed: null, total: 11});
    assert.equal(homes.length, 2);
    assert.notEqual(homes[0], homes[1]);
    assert.ok(homes.every(home => !existsSync(home)));
    assert.equal(existsSync(adc), true);
    assert.equal(inherited.HOME, realHome);
  } finally {
    rmSync(realHome, {recursive: true, force: true});
  }
});


test('emulator command tampering fails before the process is spawned', () => {
  const approved = planWp07Checks({full: true, reviewedLockfiles: true})[9];
  let spawned = false;
  for (const args of [
    [...approved.args.slice(0, 6), 'production', approved.args[7]],
    [...approved.args, '--project', 'production'],
    [...approved.args.slice(0, 7), 'firebase deploy']
  ]) {
    assert.throws(() => executeWp07Checks([{...approved, args}], {
      environment: {}, log: () => {},
      run: () => { spawned = true; return {status: 0}; }
    }), /Unreviewed Firebase emulator command/);
  }
  assert.equal(spawned, false);
});
