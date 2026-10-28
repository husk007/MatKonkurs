// Explicit, fail-fast local acceptance gates for WP-07. No cloud deployment.
// A passing local check is NOT evidence of manual Firebase/Vertex acceptance.
import {spawnSync} from 'node:child_process';
import {withIsolatedEmulatorHome} from './demo-emulator-home.mjs';
import {assertDemoEmulatorCommand} from './demo-emulator-command-guard.mjs';
import {statSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ADMIN_DEMO = 'demo-matkonkurs-backend';
const RULES_DEMO = 'demo-matkonkurs-rules';
const step = (name, command, args, project = null) => ({name, command, args, project});

export function planWp07Checks({full = false, reviewedLockfiles = false} = {}) {
  if (full && !reviewedLockfiles) {
    throw new Error('Full checks require --reviewed-lockfiles after human review of both npm lockfiles');
  }
  const offline = step('offline Node regression matrix', process.execPath,
    ['tools/run-offline-tests.mjs']);
  if (!full) return [offline];
  return [
    step('backend lockfile structural preflight', process.execPath,
      ['backend/scripts/check-lockfile.mjs']),
    step('root npm install surface preflight', process.execPath,
      ['tools/check-root-install-surface.mjs']),
    step('npm execution environment preflight', process.execPath,
      ['tools/npm-execution-guard.mjs']),
    step('root npm ci', 'npm', ['ci']),
    step('backend npm ci', 'npm', ['--prefix', 'backend', 'ci']),
    offline,
    step('backend syntax', 'npm', ['--prefix', 'backend', 'run', 'check']),
    step('backend unit tests', 'npm', ['--prefix', 'backend', 'test']),
    step('shared tests', 'npm', ['--prefix', 'shared', 'test']),
    step('Firestore Admin SDK emulator', 'npx', ['--no-install', 'firebase',
      'emulators:exec', '--only', 'firestore', '--project', ADMIN_DEMO,
      'npm --prefix backend run test:firestore-emulator'], ADMIN_DEMO),
    step('Firestore client Security Rules emulator', 'npx', ['--no-install', 'firebase',
      'emulators:exec', '--only', 'firestore', '--project', RULES_DEMO,
      'npm run test:firestore'], RULES_DEMO)
  ];
}

export function assertWp07Checkout(root, {full = false} = {}) {
  const required = ['AGENTS.md', 'ROADMAP.md', 'tools/run-offline-tests.mjs',
    'tools/demo-emulator-home.mjs', 'tools/demo-emulator-command-guard.mjs'];
  if (full) required.push('package.json', 'package-lock.json',
    'tools/check-root-install-surface.mjs', 'backend/package-lock.json',
    'backend/package.json', 'backend/scripts/check-lockfile.mjs', 'firebase.json',
    'tools/npm-execution-guard.mjs');
  for (const path of required) {
    if (!statSync(join(root, path), {throwIfNoEntry: false})?.isFile()) {
      throw new Error(`Required checkout file missing: ${path}`);
    }
  }
  return true;
}

// The demo project flag alone cannot neutralize inherited Firebase, gcloud,
// Firestore emulator, App Check or model-provider configuration. Keep ordinary
// PATH/HOME/Java settings for the local CLI, but remove cloud-specific inputs
// before Firebase CLI creates its own isolated emulator process environment.
function demoEmulatorEnvironment(inherited, project) {
  if (typeof project !== 'string' || !/^demo-[a-z0-9-]+$/.test(project)) {
    throw new Error('Emulator requires a demo-only project ID');
  }
  const env = {};
  for (const [key, value] of Object.entries(inherited)) {
    if (!/^(?:GOOGLE_|GCLOUD_|GCP_|CLOUDSDK_|FIREBASE_|FIRESTORE_|GEMINI_|VERTEX_|APP_CHECK_)/i.test(key)) {
      env[key] = value;
    }
  }
  // Firebase CLI injects the loopback emulator host during emulators:exec.
  // Pin all commonly read project identity variables to the same demo ID.
  return {...env, GCLOUD_PROJECT: project, GOOGLE_CLOUD_PROJECT: project,
    GCP_PROJECT: project};
}

export function executeWp07Checks(steps, {
  root = ROOT, run = spawnSync, log = console.log, environment = process.env
} = {}) {
  let passed = 0;
  for (const check of steps) {
    log(`[WP-07] START ${check.name}`);
    const env = check.project
      ? demoEmulatorEnvironment(environment, check.project) : {...environment};
    if (check.project) assertDemoEmulatorCommand(check);
    let result;
    try {
      const options = {cwd: root, stdio: 'inherit', env, timeout: 600_000};
      result = check.project
        ? withIsolatedEmulatorHome(env, isolatedEnv =>
          run(check.command, check.args, {...options, env: isolatedEnv}))
        : run(check.command, check.args, options);
    } catch (error) { result = {error}; }
    if (result?.error || result?.status !== 0) {
      log(`[WP-07] FAIL ${check.name}: ${result?.error?.message ?? `exit ${result?.status ?? 'unknown'}`}`);
      return {passed, failed: check.name, total: steps.length};
    }
    passed++;
    log(`[WP-07] PASS ${check.name}`);
  }
  return {passed, failed: null, total: steps.length};
}

function main(args) {
  const full = args.includes('--full');
  const reviewedLockfiles = args.includes('--reviewed-lockfiles');
  if (args.some(arg => !['--offline', '--full', '--reviewed-lockfiles'].includes(arg)) ||
      (args.includes('--offline') && full) ||
      (reviewedLockfiles && !full)) {
    throw new Error('Usage: node tools/verify-wp07-local.mjs --offline | --full --reviewed-lockfiles');
  }
  if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Node >=22 required');
  assertWp07Checkout(ROOT, {full});
  const checks = planWp07Checks({full, reviewedLockfiles});
  const result = executeWp07Checks(checks);
  console.log(`[WP-07] ${result.passed}/${result.total} gates passed. Manual IAM/billing/TTL/monitoring, live Auth/App Check/Vertex and Android/WWW acceptance NOT checked.`);
  if (result.failed) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(`[WP-07] PRECHECK FAILED: ${error.message}`); process.exitCode = 1; }
}
