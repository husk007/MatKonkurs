// Dependency-free regression entry point for isolated developer/runner environments.
// This does NOT replace npm ci, Firebase Emulator, live SDK or Android/WWW tests.
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {offlineChildEnvironment} from './offline-environment.mjs';
import {discoverOfflineToolTests} from './offline-tool-tests.mjs';
export {offlineChildEnvironment} from './offline-environment.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function requireFile(root, relativePath) {
  const file = resolve(root, relativePath);
  if (!statSync(file, {throwIfNoEntry: false})?.isFile()) {
    throw new Error(`Missing required offline test file: ${relativePath}`);
  }
  return file;
}

function requireTests(root, relativeDir, extension = 'mjs') {
  const dir = resolve(root, relativeDir);
  if (!statSync(dir, {throwIfNoEntry: false})?.isDirectory()) {
    throw new Error(`Missing required offline test directory: ${relativeDir}`);
  }
  const testSuffix = extension === 'js' ? /\.test\.js$/ : /\.test\.mjs$/;
  const files = readdirSync(dir, {withFileTypes: true})
    .filter(entry => entry.isFile() && testSuffix.test(entry.name))
    .map(entry => join(dir, entry.name)).sort();
  if (!files.length) throw new Error(`Empty required offline test suite: ${relativeDir}`);
  return files;
}

function requireWebTests(root) {
  const packageFile = requireFile(root, 'web/package.json');
  try {
    if (JSON.parse(readFileSync(packageFile, 'utf8'))?.type !== 'module') {
      throw new Error('Not an ESM package');
    }
  } catch {
    throw new Error('Offline web unit tests require web/package.json type=module');
  }
  return requireTests(root, 'web/src', 'js');
}

export function collectOfflineSuites(root = repoRoot) {
  const suites = [
    {name: 'shared schema validation', args: [requireFile(root, 'shared/validate-contracts.mjs')]},
    {name: 'backend/shared SDK-independent syntax', args: [requireFile(root, 'tools/check-offline-syntax.mjs')]},
    {name: 'shared unit tests', args: ['--test', ...requireTests(root, 'shared')]},
    {name: 'backend unit tests', args: ['--test', ...requireTests(root, 'backend/test')]},
    {name: 'source importer unit tests', args: ['--test', ...requireTests(root, 'tools/source-importer/test')]},
    {name: 'Firestore security model static tests', args: ['--test',
      requireFile(root, 'tests/security-model.static.test.cjs'),
      requireFile(root, 'tests/certificate-parser.test.cjs'),
      requireFile(root, 'tests/firestore-rules-environment.test.cjs')]},
    {name: 'offline runner regression tests', args: ['--test',
      requireFile(root, 'tools/run-offline-tests.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/create-only.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/audit-v2-parents.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/admin-v2-inventory.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/admin-legacy-inventory.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/admin-mirror-coverage.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/admin-preflight-summary.test.mjs'),
      requireFile(root, 'tools/attempt-backfill/admin-migration-preflight.test.mjs'),
      requireFile(root, 'tools/offline-environment.test.mjs'),
      requireFile(root, 'tools/verify-wp07-local.test.mjs'),
      requireFile(root, 'tools/demo-emulator-home.test.mjs'),
      requireFile(root, 'tools/demo-emulator-environment.test.mjs'),
      requireFile(root, 'tools/demo-emulator-command-guard.test.mjs'),
      requireFile(root, 'tools/check-root-install-surface.test.mjs'),
      requireFile(root, 'tools/npm-execution-guard.test.mjs'),
      requireFile(root, 'tools/check-offline-syntax.test.mjs')]},
    {name: 'web/PWA Node-only unit tests', args: ['--test', ...requireWebTests(root)]}
  ];
  // Keep the explicit historical list above as a minimum: deleted tests fail precheck.
  // Also discover every new dependency-free tool/operator regression automatically.
  const toolSuite = suites.find(suite => suite.name === 'offline runner regression tests');
  for (const file of discoverOfflineToolTests(root)) {
    if (!toolSuite.args.includes(file)) toolSuite.args.push(file);
  }
  return suites;
}

// The imported helper allows only essential host variables in child processes.
// The parent runner is unchanged; this is not a filesystem/network sandbox.

// A successful node --test process can contain only skipped/TODO tests or a
// synthetic passing subtest for a file that never registered a node:test case.
// Its exit status alone is not evidence that the regression suite actually ran.
function tapEvidenceFailure(output, testFiles) {
  const lines = output.split(/\r?\n/);
  const fields = ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo'];
  const counts = new Map();
  for (const line of lines) {
    const match = /^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$/.exec(line);
    if (!match) continue;
    if (counts.has(match[1])) return 'ambiguous TAP summary';
    counts.set(match[1], Number(match[2]));
  }
  if (fields.some(field => !counts.has(field))) return 'missing Node TAP summary';
  if (counts.get('tests') < 1) return 'zero tests reported';
  if (counts.get('skipped') || counts.get('todo')) return 'skipped or TODO tests';
  if (counts.get('fail') || counts.get('cancelled') || counts.get('pass') !== counts.get('tests')) {
    return 'TAP counts are not all passing';
  }
  for (const file of testFiles) {
    if (lines.includes(`# Subtest: ${file}`)) {
      return `no registered node:test cases in ${file}`;
    }
  }
  return null;
}

export function executeOfflineSuites(suites, {
  root = repoRoot, spawn = spawnSync, log = console.log, environment = process.env
} = {}) {
  let passed = 0;
  const env = offlineChildEnvironment(environment);
  for (const suite of suites) {
    log(`\n[offline] ${suite.name}`);
    const isNodeTest = suite.args.includes('--test');
    const testFiles = isNodeTest ? suite.args.filter(arg => /\.test\.(?:mjs|cjs|js)$/.test(arg)) : [];
    let result;
    try {
      result = spawn(process.execPath,
        isNodeTest ? ['--test-reporter=tap', ...suite.args] : suite.args,
        {cwd: root, stdio: isNodeTest ? ['ignore', 'pipe', 'pipe'] : 'inherit',
          encoding: isNodeTest ? 'utf8' : undefined, maxBuffer: 32 * 1024 * 1024,
          env, timeout: 120_000});
    } catch (e) {
      result = {error: e};
    }
    // Preserve the real test diagnostics while inspecting the TAP summary.
    if (result?.stdout) process.stdout.write(result.stdout);
    if (result?.stderr) process.stderr.write(result.stderr);
    const evidenceFailure = isNodeTest && !result?.error && result?.status === 0
      ? tapEvidenceFailure(result.stdout ?? '', testFiles) : null;
    if (!result?.error && result?.status === 0 && !evidenceFailure) {
      passed += 1;
      log(`[offline] PASS: ${suite.name}`);
    } else {
      log(`[offline] FAIL: ${suite.name} (${result?.error?.message ?? evidenceFailure ?? `exit ${result?.status ?? 'unknown'}`})`);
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
