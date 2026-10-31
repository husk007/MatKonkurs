import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {collectOfflineSyntaxFiles, checkOfflineSyntaxFiles} from './check-offline-syntax.mjs';

const paths = [
  'backend/src/generation-core.mjs', 'backend/src/firebase-runtime.mjs',
  'backend/src/gemini-model-ports.mjs', 'backend/scripts/check-lockfile.mjs',
  'backend/test/generation-core.test.mjs',
  'backend/emulator-tests/firestore-admin.test.mjs',
  'shared/generator-protocol.mjs', 'tools/run-offline-tests.mjs',
  'tools/attempt-backfill/create-only.mjs',
  'tools/source-importer/src/indexer.mjs',
  'tools/source-importer/test/indexer.test.mjs',
  'tools/firebase/certificate-parser.cjs', 'tests/security-model.static.test.cjs',
  'web/vite.config.js', 'web/src/main.js'
];
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'mk-syntax-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const put = (path, content = 'export const safe = 1;\n') => {
    const file = join(root, path);
    mkdirSync(dirname(file), {recursive: true});
    writeFileSync(file, content);
    return file;
  };
  paths.forEach(p => put(p, p.endsWith('.cjs') ? 'const safe = 1;\n' : 'export const safe = 1;\n'));
  put('web/package.json', '{"type":"module"}\n');
  return {root, put};
}

test('covers backend, SDK-dependent entry points, shared and importer without installing dependencies', t => {
  const {root, put} = fixture(t);
  put('backend/src/extra.mjs');
  put('web/src/extra.js');
  put('tools/firebase/extra.cjs', 'const safe = 1;\n');
  put('backend/src/ignored.json', '{broken');
  const files = collectOfflineSyntaxFiles(root);
  assert.equal(files.length, paths.length + 3);
  assert.ok(files.some(file => file.endsWith('backend/src/firebase-runtime.mjs')));
  assert.ok(files.some(file => file.endsWith('backend/test/generation-core.test.mjs')));
  assert.ok(files.some(file => file.endsWith('tools/source-importer/test/indexer.test.mjs')));
  assert.ok(files.some(file => file.endsWith('backend/emulator-tests/firestore-admin.test.mjs')));
  assert.ok(files.some(file => file.endsWith('web/src/main.js')));
  assert.ok(files.some(file => file.endsWith('tools/attempt-backfill/create-only.mjs')));
  assert.ok(files.some(file => file.endsWith('tools/firebase/certificate-parser.cjs')));
  assert.ok(files.some(file => file.endsWith('tests/security-model.static.test.cjs')));
  assert.ok(!files.some(file => file.endsWith('.json')));
  assert.deepEqual(files, [...files].sort());
});

test('missing or empty mandatory syntax coverage fails closed', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'tools/source-importer'), {recursive: true, force: true});
  assert.throws(() => collectOfflineSyntaxFiles(root), /Missing syntax source directory/);
  mkdirSync(join(root, 'tools/source-importer/src'), {recursive: true});
  assert.throws(() => collectOfflineSyntaxFiles(root), /Empty syntax source directory/);
});

test('real Node --check catches syntax errors without importing SDK packages', t => {
  const {root, put} = fixture(t);
  const files = collectOfflineSyntaxFiles(root);
  const first = checkOfflineSyntaxFiles(files, {log: () => {}});
  assert.equal(first.passed, paths.length);
  assert.deepEqual(first.failed, []);
  put('backend/src/generation-core.mjs', 'export const broken = ;\n');
  const logs = [];
  const second = checkOfflineSyntaxFiles(files, {log: s => logs.push(s)});
  assert.equal(second.passed, paths.length - 1);
  assert.equal(second.failed.length, 1);
  assert.ok(logs.some(line => line.includes('generation-core.mjs')));
});

test('browser JS and CommonJS syntax faults are detected without executing code', t => {
  const {root, put} = fixture(t);
  put('web/src/main.js', 'import {missing} from "./never-installed.js";\nexport const state = 1;\n');
  // --check parses imports, but deliberately does not resolve or execute them.
  const clean = checkOfflineSyntaxFiles(collectOfflineSyntaxFiles(root), {log: () => {}});
  assert.deepEqual(clean.failed, []);
  put('web/src/main.js', 'export const state = ;\n');
  put('tools/firebase/certificate-parser.cjs', 'const bad = ;\n');
  const broken = checkOfflineSyntaxFiles(collectOfflineSyntaxFiles(root), {log: () => {}});
  assert.equal(broken.failed.length, 2);
  assert.ok(broken.failed.some(file => file.endsWith('web/src/main.js')));
  assert.ok(broken.failed.some(file => file.endsWith('certificate-parser.cjs')));
});

test('spawn failure and false-success are not considered syntax evidence', () => {
  const errors = checkOfflineSyntaxFiles(['/tmp/script.mjs'], {
    run: () => {throw Error('spawn denied');}, log: () => {}
  });
  assert.equal(errors.passed, 0);
  assert.equal(errors.failed.length, 1);
  assert.throws(() => checkOfflineSyntaxFiles([]), /Missing syntax targets/);
});

test('syntax check subprocesses do not receive inherited tokens or NODE_OPTIONS', () => {
  const seen = [];
  const environment = {PATH: '/bin', TOKEN: 'private', NODE_OPTIONS: '--require /bad.js'};
  const result = checkOfflineSyntaxFiles(['/tmp/script.mjs'], {
    environment, log: () => {}, run: (_command, _args, options) => {
      seen.push(options.env);
      return {status: 0};
    }
  });
  assert.deepEqual(result, {passed: 1, failed: [], total: 1});
  assert.deepEqual(seen, [{PATH: '/bin'}]);
});


test('syntax sweep rejects an absent migration-admin directory', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'tools/attempt-backfill'), {recursive: true, force: true});
  assert.throws(() => collectOfflineSyntaxFiles(root),
    /Missing syntax source directory: tools\/attempt-backfill/);
});

test('unimported migration-admin modules cannot evade the syntax gate', t => {
  const {root, put} = fixture(t);
  put('tools/attempt-backfill/unused-operator-tool.mjs', 'export const broken = ;\n');
  const files = collectOfflineSyntaxFiles(root);
  assert.ok(files.some(file => file.endsWith('tools/attempt-backfill/unused-operator-tool.mjs')));
  const result = checkOfflineSyntaxFiles(files, {log: () => {}});
  assert.equal(result.failed.length, 1);
  assert.ok(result.failed[0].endsWith('tools/attempt-backfill/unused-operator-tool.mjs'));
});

test('dependency-free syntax sweep parses backend and source importer test files', t => {
  const {root, put} = fixture(t);
  const first = collectOfflineSyntaxFiles(root);
  const backend = join(root, 'backend/test/generation-core.test.mjs');
  const importer = join(root, 'tools/source-importer/test/indexer.test.mjs');
  assert.ok(first.includes(backend));
  assert.ok(first.includes(importer));
  assert.deepEqual(checkOfflineSyntaxFiles(first, {log: () => {}}).failed, []);
  put('backend/test/generation-core.test.mjs', 'import test from "node:test";test("broken", () => { const x = ; });\n');
  put('tools/source-importer/test/indexer.test.mjs', 'import test from "node:test";test("broken", () => { const y = ; });\n');
  const broken = checkOfflineSyntaxFiles(collectOfflineSyntaxFiles(root), {log: () => {}});
  assert.deepEqual(broken.failed.sort(), [backend, importer].sort());
});

test('missing or empty test source directories cannot silently reduce syntax coverage', t => {
  const {root} = fixture(t);
  rmSync(join(root, 'backend/test'), {recursive: true, force: true});
  assert.throws(() => collectOfflineSyntaxFiles(root),
    /Missing syntax source directory: backend\/test/);
  mkdirSync(join(root, 'backend/test'), {recursive: true});
  assert.throws(() => collectOfflineSyntaxFiles(root),
    /Empty syntax source directory: backend\/test/);
});
