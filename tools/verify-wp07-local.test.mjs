import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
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
