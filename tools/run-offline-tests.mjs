// Dependency-free regression entry point for isolated developer/runner environments.
// This does NOT replace npm ci, Firebase Emulator, live SDK or Android/WWW tests.
import {readdirSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function requireFile(root, relativePath) {
  const file = resolve(root, relativePath);
  if (!statSync(file, {throwIfNoEntry: false})?.isFile()) {
    throw new Error(`Missing required offline test file: ${relativePath}`);
  }
  return file;
}

function requireTests(root, relativeDir) {
  const dir = resolve(root, relativeDir);
  if (!statSync(dir, {throwIfNoEntry: false})?.isDirectory()) {
    throw new Error(`Missing required offline test directory: ${relativeDir}`);
  }
  const files = readdirSync(dir, {withFileTypes: true})
    .filter(entry => entry.isFile() && /\.test\.mjs$/.test(entry.name))
    .map(entry => join(dir, entry.name)).sort();
  if (!files.length) throw new Error(`Empty required offline test suite: ${relativeDir}`);
  return files;
}

export function collectOfflineSuites(root = repoRoot) {
  return [
    {name: 'shared schema validation', args: [requireFile(root, 'shared/validate-contracts.mjs')]},
    {name: 'shared unit tests', args: ['--test', ...requireTests(root, 'shared')]},
    {name: 'backend unit tests', args: ['--test', ...requireTests(root, 'backend/test')]},
    {name: 'source importer unit tests', args: ['--test', ...requireTests(root, 'tools/source-importer/test')]},
    {name: 'Firestore security model static tests', args: ['--test', requireFile(root, 'tests/security-model.static.test.cjs')]},
    {name: 'offline runner regression tests', args: ['--test', requireFile(root, 'tools/run-offline-tests.test.mjs')]}
  ];
}

export function executeOfflineSuites(suites, {root = repoRoot, spawn = spawnSync, log = console.log} = {}) {
  let passed = 0;
  // A runner invoked from node:test must not pass its own child-test marker
  // to the independent test process, or Node silently skips child suites.
  const env = {...process.env};
  delete env.NODE_TEST_CONTEXT;
  for (const suite of suites) {
    log(`\n[offline] ${suite.name}`);
    let result;
    try {
      result = spawn(process.execPath, suite.args, {cwd: root, stdio: 'inherit', env, timeout: 120_000});
    } catch (e) {
      result = {error: e};
    }
    if (!result?.error && result?.status === 0) {
      passed += 1;
      log(`[offline] PASS: ${suite.name}`);
    } else {
      log(`[offline] FAIL: ${suite.name} (${result?.error?.message ?? `exit ${result?.status ?? 'unknown'}`})`);
    }
  }
  log(`\n[offline] ${passed}/${suites.length} suites passed; no npm ci, emulator or live-service checks performed.`);
  return {passed, failed: suites.length - passed, total: suites.length};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (Number(process.versions.node.split('.')[0]) < 22) {
      throw new Error('Offline test suite requires Node.js 22 or newer');
    }
    const result = executeOfflineSuites(collectOfflineSuites());
    if (result.failed) process.exitCode = 1;
  } catch (e) {
    console.error(`[offline] PRECHECK FAILED: ${e.message}`);
    process.exitCode = 1;
  }
}
