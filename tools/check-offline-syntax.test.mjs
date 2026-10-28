import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {collectOfflineSyntaxFiles, checkOfflineSyntaxFiles} from './check-offline-syntax.mjs';

const paths = [
  'backend/src/generation-core.mjs', 'backend/src/firebase-runtime.mjs',
  'backend/src/gemini-model-ports.mjs', 'backend/scripts/check-lockfile.mjs',
  'backend/emulator-tests/firestore-admin.test.mjs',
  'shared/generator-protocol.mjs', 'tools/run-offline-tests.mjs',
  'tools/source-importer/src/indexer.mjs'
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
  paths.forEach(p => put(p));
  return {root, put};
}

test('covers backend, SDK-dependent entry points, shared and importer without installing dependencies', t => {
  const {root, put} = fixture(t);
  put('backend/src/extra.mjs');
  put('backend/src/ignored.json', '{broken');
  const files = collectOfflineSyntaxFiles(root);
  assert.equal(files.length, paths.length + 1);
  assert.ok(files.some(file => file.endsWith('backend/src/firebase-runtime.mjs')));
  assert.ok(files.some(file => file.endsWith('backend/emulator-tests/firestore-admin.test.mjs')));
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
