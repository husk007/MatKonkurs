import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { buildCanonicalUploadPlan } from '../src/uploader.mjs';

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

test('upload plan contains one object per verified canonical document', () => {
  const sourceIndex = {
    documents: [
      {
        documentId: HASH_A,
        sha256: HASH_A,
        metadataStatus: 'verified',
        metadata: { contestId: 'alfik', schemaVersion: '1.0' },
        occurrences: ['Alfik/2025/a.pdf', 'Alfik/archive/a-copy.pdf']
      },
      {
        documentId: HASH_B,
        sha256: HASH_B,
        metadataStatus: 'verified',
        metadata: { contestId: 'kangur', schemaVersion: '1.0' },
        occurrences: ['Kangur/2025/b.pdf']
      }
    ]
  };

  const plan = buildCanonicalUploadPlan({ rootDir: '/private/Sources', sourceIndex });
  assert.equal(plan.uploads.length, 2);
  assert.equal(plan.skippedConflicts.length, 0);
  assert.equal(plan.uploads[0].destination, `private/sources/${HASH_A}.pdf`);
  assert.equal(plan.uploads[0].sourcePath, path.join('/private/Sources', 'Alfik', '2025', 'a.pdf'));
});

test('conflicted canonical document is not scheduled for automatic upload', () => {
  const sourceIndex = {
    documents: [
      {
        documentId: HASH_A,
        sha256: HASH_A,
        metadataStatus: 'conflict',
        metadata: { contestId: 'alfik', schemaVersion: '1.0' },
        occurrences: ['Alfik/2025/a.pdf', 'Kangur/2025/a.pdf']
      }
    ]
  };

  const plan = buildCanonicalUploadPlan({ rootDir: '/private/Sources', sourceIndex });
  assert.equal(plan.uploads.length, 0);
  assert.deepEqual(plan.skippedConflicts, [{ documentId: HASH_A, reason: 'metadata_conflict' }]);
});
