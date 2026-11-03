import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {collectOfflineSuites, executeOfflineSuites, offlineChildEnvironment} from './run-offline-tests.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'matkonkurs-offline-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const put = (path, contents = 'import test from "node:test"; test("ok",()=>{});\n') => {
    const full = join(root, path);
    mkdirSync(dirname(full), {recursive: true});
    writeFileSync(full, contents);
    return full;
  };
  put('shared/validate-contracts.mjs', 'process.exitCode = 0;\n');
  put('tools/check-offline-syntax.mjs', 'process.exitCode = 0;\n');
  put('shared/one.test.mjs');
  put('backend/test/one.test.mjs');
  put('tools/source-importer/test/one.test.mjs');
  put('tests/security-model.static.test.cjs', 'const {test}=require("node:test");test("ok",()=>{});\n');
  put('tests/certificate-parser.test.cjs', 'const {test}=require("node:test");test("signing",()=>{});\n');
  put('tests/firestore-rules-environment.test.cjs', 'const {test}=require("node:test");test("environment",()=>{});\n');
  put('tools/run-offline-tests.test.mjs');
  put('tools/attempt-backfill/create-only.test.mjs');
  put('tools/attempt-backfill/audit-v2-parents.test.mjs');
  put('tools/attempt-backfill/admin-v2-inventory.test.mjs');
  put('tools/attempt-backfill/admin-legacy-inventory.test.mjs');
  put('tools/attempt-backfill/admin-mirror-coverage.test.mjs');
  put('tools/attempt-backfill/admin-preflight-summary.test.mjs');
  put('tools/attempt-backfill/admin-migration-preflight.test.mjs');
  put('tools/offline-environment.test.mjs');
  put('tools/verify-wp07-local.test.mjs');
  put('tools/demo-emulator-home.test.mjs');
  put('tools/demo-emulator-environment.test.mjs');
  put('tools/demo-emulator-command-guard.test.mjs');
  put('tools/check-root-install-surface.test.mjs');
  put('tools/npm-execution-guard.test.mjs');
  put('tools/check-offline-syntax.test.mjs');
  put('tools/offline-tool-tests.test.mjs');
  put('web/package.json', '{"name":"web-fixture","type":"module"}\n');
  put('web/src/one.test.js');
  return {root, put};
}

test('collects eight explicit dependency-free suites, including Node-only browser logic', t => {
  const {root, put} = fixture(t);
  put('shared/two.test.mjs');
  put('web/src/two.test.js');
  put('backend/emulator-tests/should-not-run.test.mjs', 'throw Error("emulator");');
  put('tests/firestore.rules.test.cjs', 'throw Error("SDK");');
  const plan = collectOfflineSuites(root);
  assert.deepEqual(plan.map(s => s.name), [
    'shared schema validation', 'backend/shared SDK-independent syntax',
    'shared unit tests', 'backend unit tests',
    'source importer unit tests', 'Firestore security model static tests',
    'offline runner regression tests', 'web/PWA Node-only unit tests'
  ]);
  assert.equal(plan[1].args.length, 1);
  assert.equal(plan[2].args.length, 3);
  assert.equal(plan[3].args.length, 2);
  assert.ok(plan[6].args.includes(join(root, 'tools/offline-tool-tests.test.mjs')));
  assert.equal(new Set(plan[6].args).size, plan[6].args.length, 'each discovered test runs once');
  assert.ok(plan[5].args.includes(join(root, 'tests/firestore-rules-environment.test.cjs')));
  assert.equal(plan[7].args.length, 3);
  assert.ok(plan[7].args.every(arg => !arg.endsWith('.mjs')));
  assert.ok(plan.every(s => !s.args.some(arg => arg.includes('emulator-tests') || arg.includes('firestore.rules.test.cjs'))));
});

test('new tool and operator regressions are discovered and a failing one stops green evidence', t => {
  const {root, put} = fixture(t);
  const baselineCount = collectOfflineSuites(root)[6].args.length;
  const newTool = put('tools/future-regression.test.mjs');
  const newAudit = put('tools/attempt-backfill/future-audit.test.mjs',
    'import test from "node:test"; test("new audit failure", () => { throw Error("broken"); });\n');
  const plan = collectOfflineSuites(root);
  assert.ok(plan[6].args.includes(newTool));
  assert.ok(plan[6].args.includes(newAudit));
  assert.equal(plan[6].args.length, baselineCount + 2);
  const logs = [];
  const result = executeOfflineSuites(plan, {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(line => line.includes('FAIL: offline runner regression tests')));
});

test('historical mandatory operator tests remain required even with automatic discovery', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'tools/attempt-backfill/admin-mirror-coverage.test.mjs'));
  assert.throws(() => collectOfflineSuites(root), /Missing required offline test file/);
});

test('missing file or empty test directory fails closed before any suite runs', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'shared/validate-contracts.mjs'));
  assert.throws(() => collectOfflineSuites(root), /Missing required offline test file/);
  writeFileSync(join(root, 'shared/validate-contracts.mjs'), '');
  rmSync(join(root, 'backend/test/one.test.mjs'));
  assert.throws(() => collectOfflineSuites(root), /Empty required offline test suite/);
});

test('missing or incorrect web ESM metadata and empty browser suite fail closed', t => {
  const {root, put} = fixture(t);
  put('web/package.json', '{bad');
  assert.throws(() => collectOfflineSuites(root), /require web\/package\.json type=module/);
  put('web/package.json', '{"type":"commonjs"}');
  assert.throws(() => collectOfflineSuites(root), /require web\/package\.json type=module/);
  rmSync(join(root, 'web/package.json'));
  assert.throws(() => collectOfflineSuites(root), /Missing required offline test file: web\/package\.json/);
  put('web/package.json', '{"type":"module"}');
  rmSync(join(root, 'web/src/one.test.js'));
  assert.throws(() => collectOfflineSuites(root), /Empty required offline test suite: web\/src/);
});

test('real Node child processes run every suite and report actual pass state', t => {
  const {root} = fixture(t);
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 8, failed: 0, total: 8});
  assert.match(logs.at(-1), /8\/8 suites passed/);
});

test('a single failing test is never reported as green, and other suites still run', t => {
  const {root, put} = fixture(t);
  put('backend/test/failure.test.mjs', 'import test from "node:test"; test("failure",()=>{throw Error("broken")});\n');
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.match(logs.at(-1), /7\/8 suites passed/);
  assert.ok(logs.some(s => s.includes('FAIL: backend unit tests')));
});

test('a failing Web Node test is not accepted as a passing eighth stage', t => {
  const {root, put} = fixture(t);
  put('web/src/broken.test.js', 'import test from "node:test"; test("bad web scorer",()=>{throw Error("wrong score")});\n');
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(s => s.includes('FAIL: web/PWA Node-only unit tests')));
});

test('process startup exceptions are counted as failures', () => {
  const plan = [{name: 'test startup', args: ['--test', 'missing.test.mjs']}];
  const result = executeOfflineSuites(plan, {
    spawn: () => {throw Error('process denied');}, log: () => {}
  });
  assert.deepEqual(result, {passed: 0, failed: 1, total: 1});
});


test('a successful process with zero registered node:test cases is not green', t => {
  const {root, put} = fixture(t);
  // Node reports an otherwise empty .test.mjs as one synthetic passing test.
  put('backend/test/one.test.mjs', 'process.exitCode = 0;\n');
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(s => s.includes('no registered node:test cases')));
});

test('a browser .test.js with no node:test case cannot fake success', t => {
  const {root, put} = fixture(t);
  put('web/src/one.test.js', 'process.exitCode = 0;\n');
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(s => s.includes('no registered node:test cases in')));
});

test('skipped-only and TODO-only suites cannot pass as executed regressions', t => {
  const {root, put} = fixture(t);
  for (const type of ['skip', 'todo']) {
    put('backend/test/one.test.mjs', `import test from 'node:test'; test.${type}('not executed', () => {});\n`);
    const logs = [];
    const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
    assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
    assert.ok(logs.some(s => s.includes('skipped or TODO tests')));
  }
});

test('a zero-exit child without TAP evidence is not considered green', () => {
  const logs = [];
  const result = executeOfflineSuites([{name: 'missing evidence', args: ['--test', 'one.test.mjs']}], {
    spawn: () => ({status: 0, stdout: '', stderr: ''}), log: line => logs.push(line)
  });
  assert.deepEqual(result, {passed: 0, failed: 1, total: 1});
  assert.ok(logs.some(s => s.includes('missing Node TAP summary')));
});

test('offline children do not inherit NODE_ startup and test context values', () => {
  const original = {NODE_OPTIONS: '--require /tmp/hook.js', node_path: '/tmp/modules',
    NODE_TEST_CONTEXT: 'child-v8', NODE_ENV: 'production', PATH: '/usr/bin', CUSTOM: 'safe'};
  const env = offlineChildEnvironment(original);
  assert.deepEqual(env, {PATH: '/usr/bin'});
  assert.equal(original.NODE_OPTIONS, '--require /tmp/hook.js');
  const seen = [];
  const result = executeOfflineSuites([{name: 'sample', args: ['simple.mjs']}], {
    environment: original, log: () => {}, spawn: (_exe, _args, options) => {
      seen.push(options.env);
      return {status: 0};
    }
  });
  assert.deepEqual(result, {passed: 1, failed: 0, total: 1});
  assert.deepEqual(seen, [{PATH: '/usr/bin'}]);
});

test('actual Node test process cannot run injected NODE_OPTIONS startup hook', t => {
  const root = mkdtempSync(join(tmpdir(), 'mk-offline-node-options-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const hook = join(root, 'startup.cjs');
  const marker = join(root, 'hook-executed');
  const file = join(root, 'actual.test.mjs');
  writeFileSync(hook, `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'executed');\n`);
  writeFileSync(file, `import test from 'node:test'; test('real test ran', () => {});\n`);
  const result = executeOfflineSuites([{name: 'real child test', args: ['--test', file]}], {
    root, environment: {...process.env, NODE_OPTIONS: `--require ${hook}`}, log: () => {}
  });
  assert.deepEqual(result, {passed: 1, failed: 0, total: 1});
  assert.equal(existsSync(marker), false);
});

test('new CommonJS tool regressions are executed and a failing CJS test makes the suite red', t => {
  const {root, put} = fixture(t);
  const baselineCount = collectOfflineSuites(root)[6].args.length;
  const cjs = put('tools/attempt-backfill/future-audit.test.cjs',
    'const test = require("node:test"); test("CJS failure",()=>{throw Error("broken")});\n');
  const js = put('tools/future-regression.test.js',
    'const test = require("node:test"); test("JS pass",()=>{});\n');
  const plan = collectOfflineSuites(root);
  assert.ok(plan[6].args.includes(cjs));
  assert.ok(plan[6].args.includes(js));
  assert.equal(plan[6].args.length, baselineCount + 2);
  const logs = [];
  const result = executeOfflineSuites(plan, {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(line => line.includes('FAIL: offline runner regression tests')));
});

test('APK signing certificate test is mandatory within the offline security suite', t => {
  const {root} = fixture(t);
  const certificateTest = join(root, 'tests/certificate-parser.test.cjs');
  const plan = collectOfflineSuites(root);
  assert.equal(plan[5].args.length, 4);
  assert.ok(plan[5].args.includes(certificateTest));
  rmSync(certificateTest);
  assert.throws(() => collectOfflineSuites(root),
    /Missing required offline test file: tests\/certificate-parser\.test\.cjs/);
});

test('a failing signing certificate regression makes the offline security stage red', t => {
  const {root, put} = fixture(t);
  put('tests/certificate-parser.test.cjs',
    'const {test}=require("node:test");test("invalid signing identity",()=>{throw Error("bad signature")});\n');
  const logs = [];
  const result = executeOfflineSuites(collectOfflineSuites(root), {root, log: line => logs.push(line)});
  assert.deepEqual(result, {passed: 7, failed: 1, total: 8});
  assert.ok(logs.some(line => line.includes('FAIL: Firestore security model static tests')));
});
