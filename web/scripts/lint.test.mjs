import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import test from 'node:test';
import { collectSourceFiles, inspectSource, lintProject } from './lint.mjs';

test('parses valid JavaScript and TypeScript without flagging text in strings/comments', () => {
  assert.deepEqual(inspectSource('ok.js', '// eval(1); debugger;\nconst label = "new Function";'), []);
  assert.deepEqual(inspectSource('ok.ts', 'const count: number = 2; export { count };'), []);
});

test('rejects syntax errors and unresolved conflict markers', () => {
  assert.ok(inspectSource('broken.js', 'const bad = ;').some((item) => item.rule === 'syntax'));
  assert.ok(inspectSource('conflict.js', '<<<<<<< HEAD\nvalue\n=======\nother\n>>>>>>> branch')
    .some((item) => item.rule === 'conflict-marker'));
});

test('rejects debugger and direct dynamic evaluation using AST nodes', () => {
  const findings = inspectSource('bad.js', 'function run() { debugger; eval("1"); new Function("return 1"); Function("return 2"); }');
  assert.equal(findings.filter((item) => item.rule === 'debugger').length, 1);
  assert.equal(findings.filter((item) => item.rule === 'dynamic-code').length, 3);
});

test('walks every source directory but never descends into node_modules', async () => {
  const root = await mkdtemp(join(tmpdir(), 'matkonkurs-web-lint-'));
  try {
    await mkdir(join(root, 'src', 'nested'), { recursive: true });
    await mkdir(join(root, 'scripts'));
    await mkdir(join(root, 'node_modules'));
    await writeFile(join(root, 'vite.config.js'), 'export default {};\n');
    await writeFile(join(root, 'src', 'nested', 'test.ts'), 'export const ok = true;\n');
    await writeFile(join(root, 'src', 'test.js'), 'export const ok = true;\n');
    await writeFile(join(root, 'scripts', 'check.mjs'), 'export const check = true;\n');
    await writeFile(join(root, 'node_modules', 'ignored.js'), 'eval("should not scan");\n');
    const files = (await collectSourceFiles(root)).map((path) => relative(root, path));
    assert.deepEqual(files, ['scripts/check.mjs', 'src/nested/test.ts', 'src/test.js', 'vite.config.js']);
    const good = await lintProject(root);
    assert.equal(good.fileCount, 4);
    assert.deepEqual(good.findings, []);

    await writeFile(join(root, 'src', 'test.js'), 'debugger;\n');
    const bad = await lintProject(root);
    assert.equal(bad.findings.length, 1);
    assert.equal(bad.findings[0].rule, 'debugger');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('fails closed when the web source tree is missing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'matkonkurs-web-lint-missing-'));
  try {
    await assert.rejects(lintProject(root));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
