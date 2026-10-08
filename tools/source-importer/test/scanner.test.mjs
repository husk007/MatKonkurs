import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { scanSourceTree, validateManifest } from '../src/scanner.mjs';

async function put(root, relativePath, bytes = Buffer.from(`%PDF-1.7\nprivate fixture ${relativePath}\n%%EOF\n`)) {
  const target = path.join(root, ...relativePath.split('/'));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

test('scan emits metadata and SHA-256 without requiring Olimpus', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'matkonkurs-sources-'));
  await put(root, 'Alfik/2025/AM-2025-1.pdf');
  await put(root, 'Kangur/2025/z_2025.pdf');
  await put(root, 'LEON/Wiosna 2025/MATEMATYKAKlasa8---WIOSNA-2025.pdf');
  await put(root, 'Puchacz Piotr/2024-2025/ppkl3_2024-2025_e2_v02.pdf');
  await put(root, 'OMJ/1etap_demo.pdf');

  const manifest = await scanSourceTree(root, { now: () => new Date('2026-10-06T05:00:00.000Z') });
  assert.equal(manifest.entries.length, 5);
  assert.equal(manifest.unknownFiles.length, 0);
  assert.deepEqual(manifest.summary.contestsPresent, ['alfik', 'kangur', 'leon', 'omj', 'puchacz']);
  assert.equal(manifest.summary.byContest.olimpus, undefined);
  for (const entry of manifest.entries) {
    assert.match(entry.sha256, /^[a-f0-9]{64}$/);
    assert.equal(entry.mime, 'application/pdf');
    assert.equal(entry.sourceId, entry.sha256);
    assert.equal(entry.schemaVersion, '1.0');
  }
  assert.deepEqual(validateManifest(manifest), []);
});

test('unknown files and invalid PDF headers are reported, never silently classified', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'matkonkurs-sources-'));
  await put(root, 'Misc/unknown.pdf');
  await put(root, 'Alfik/2025/AM-2025-2.pdf', Buffer.from('not a PDF'));

  const manifest = await scanSourceTree(root);
  assert.equal(manifest.entries.length, 0);
  assert.equal(manifest.unknownFiles.length, 2);
  assert.deepEqual(new Set(manifest.unknownFiles.map((item) => item.reason)), new Set(['unrecognized_metadata', 'not_pdf']));
});

test('manifest keeps duplicate hashes for canonical indexing', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'matkonkurs-sources-'));
  const duplicate = Buffer.from('%PDF-1.7\nsame bytes\n%%EOF\n');
  await put(root, 'Alfik/2025/AM-2025-1.pdf', duplicate);
  await put(root, 'Alfik/2025/AM-2025-2.pdf', duplicate);
  const manifest = await scanSourceTree(root);
  assert.equal(manifest.entries.length, 2);
  assert.equal(manifest.entries[0].sha256, manifest.entries[1].sha256);
  assert.deepEqual(validateManifest(manifest), []);
});
