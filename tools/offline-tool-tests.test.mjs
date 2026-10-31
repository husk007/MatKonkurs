import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, rmSync, writeFileSync, unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {discoverOfflineToolTests} from './offline-tool-tests.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'matkonkurs-tool-discovery-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  mkdirSync(join(root, 'tools/attempt-backfill'), {recursive: true});
  const put = (relative, text = 'import test from "node:test";test("ok",()=>{});\n') => {
    const path = join(root, relative);
    writeFileSync(path, text);
    return path;
  };
  return {root, put};
}

test('discovers newly added top-level and operator tests without a manual manifest', t => {
  const {root, put} = fixture(t);
  const operator = put('tools/attempt-backfill/new-audit.test.mjs');
  const topLevel = put('tools/new-runner.test.mjs');
  put('tools/ignored.mjs');
  put('tools/ignored.test.jsx');
  assert.deepEqual(discoverOfflineToolTests(root), [operator, topLevel].sort());
});

test('missing operator directory fails closed', t => {
  const {root, put} = fixture(t);
  put('tools/runner.test.mjs');
  rmSync(join(root, 'tools/attempt-backfill'), {recursive: true, force: true});
  assert.throws(() => discoverOfflineToolTests(root), /Missing offline tool test directory: tools\/attempt-backfill/);
});

test('empty operator or runner directories fail closed', t => {
  const {root, put} = fixture(t);
  assert.throws(() => discoverOfflineToolTests(root), /Empty offline tool test directory: tools/);
  put('tools/runner.test.mjs');
  assert.throws(() => discoverOfflineToolTests(root), /Empty offline tool test directory: tools\/attempt-backfill/);
  const audit = put('tools/attempt-backfill/audit.test.mjs');
  assert.equal(discoverOfflineToolTests(root).length, 2);
  unlinkSync(audit);
  assert.throws(() => discoverOfflineToolTests(root), /Empty offline tool test directory: tools\/attempt-backfill/);
});

test('auto-discovers CommonJS .test.js and .test.cjs beside MJS regressions', t => {
  const {root, put} = fixture(t);
  const keep = put('tools/old.test.mjs');
  const cjs = put('tools/future-security.test.cjs',
    'const test = require("node:test"); test("ok",()=>{});\n');
  const js = put('tools/attempt-backfill/future-operator.test.js',
    'const test = require("node:test"); test("ok",()=>{});\n');
  const operator = put('tools/attempt-backfill/old.test.mjs');
  put('tools/not-a-test.js');
  put('tools/ignored.test.jsx');
  assert.deepEqual(discoverOfflineToolTests(root), [keep, cjs, js, operator].sort());
});
