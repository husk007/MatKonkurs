import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSourceIndex, validateSourceIndex } from '../src/indexer.mjs';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

function entry(overrides = {}) {
  return {
    sourceId: HASH_A,
    relativePath: 'Alfik/2025/AM-2025-1.pdf',
    contestId: 'alfik',
    season: null,
    year: 2025,
    grade: 1,
    level: null,
    stage: null,
    documentType: 'test',
    sizeBytes: 123,
    mime: 'application/pdf',
    sha256: HASH_A,
    schemaVersion: '1.0',
    ...overrides
  };
}

test('one SHA becomes one canonical document and duplicate paths are collapsed', () => {
  const manifest = {
    entries: [
      entry(),
      entry({ relativePath: 'Alfik/archive/copy.pdf' }),
      entry({ sourceId: HASH_B, sha256: HASH_B, relativePath: 'Kangur/2025/z_2025.pdf', contestId: 'kangur', grade: null, level: 'zuch' })
    ]
  };

  const index = buildSourceIndex(manifest, { now: () => new Date('2026-10-07T00:00:00.000Z') });
  assert.equal(index.documents.length, 2);
  assert.equal(index.summary.inputEntries, 3);
  assert.equal(index.summary.canonicalDocuments, 2);
  assert.equal(index.summary.duplicatesCollapsed, 1);
  assert.equal(index.summary.conflictCount, 0);
  assert.equal(index.documents[0].documentId, index.documents[0].sha256);
  assert.deepEqual(validateSourceIndex(index), []);
});

test('metadata conflict for the same SHA is explicit and deterministic', () => {
  const manifest = {
    entries: [
      entry(),
      entry({ relativePath: 'Kangur/2025/m_2025.pdf', contestId: 'kangur', grade: null, level: 'maluch' })
    ]
  };

  const index = buildSourceIndex(manifest);
  assert.equal(index.documents.length, 1);
  assert.equal(index.documents[0].metadataStatus, 'conflict');
  assert.equal(index.conflicts.length, 1);
  assert.equal(index.summary.conflictCount, 1);
  assert.ok(index.conflicts[0].fields.some((item) => item.field === 'contestId'));
  assert.ok(index.conflicts[0].fields.some((item) => item.field === 'grade'));
  assert.ok(index.conflicts[0].fields.some((item) => item.field === 'level'));
});

test('rebuilding the same manifest keeps canonical IDs and document content stable', () => {
  const manifest = { entries: [entry(), entry({ relativePath: 'Alfik/archive/copy.pdf' })] };
  const first = buildSourceIndex(manifest, { now: () => new Date('2026-10-07T00:00:00.000Z') });
  const second = buildSourceIndex(manifest, { now: () => new Date('2026-10-07T01:00:00.000Z') });

  assert.deepEqual(first.documents, second.documents);
  assert.deepEqual(first.conflicts, second.conflicts);
  assert.deepEqual(first.summary, second.summary);
});
