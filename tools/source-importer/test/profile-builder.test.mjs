import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReferenceProfiles, validateProfileEvidence } from '../src/profile-builder.mjs';

const A = 'a'.repeat(64);
const B = 'b'.repeat(64);
const C = 'c'.repeat(64);
const NOW = () => new Date('2026-10-08T12:00:00.000Z');

function entry(sha256, overrides = {}) {
  return {
    sourceId: sha256,
    relativePath: 'PRIVATE/secret-file-' + sha256 + '.pdf',
    contestId: 'kangur',
    season: null,
    year: 2025,
    grade: 2,
    level: 'zaczek',
    stage: null,
    documentType: 'test',
    sizeBytes: 1337,
    mime: 'application/pdf',
    sha256,
    schemaVersion: '1.0',
    ...overrides
  };
}

function observation(sha256, overrides = {}) {
  return {
    sha256,
    questionCount: 10,
    scoringModel: 'kangur_2025',
    questionFormats: ['single_choice'],
    difficultyCounts: { easy: 3, medium: 4, hard: 3 },
    skills: { geometry: 5, logic: 5 },
    mechanisms: { deduction: 5 },
    answerFormats: { choice_5: 10 },
    visualElements: { diagram: 4, none: 6 },
    ...overrides
  };
}

const manifest = {
  entries: [
    entry(A),
    entry(B),
    entry(A, { relativePath: 'PRIVATE/duplicated.pdf' })
  ]
};
const evidence = {
  schemaVersion: '1.0',
  documents: [observation(A), observation(B)]
};

test('WP05 builds a versioned schema-v1 profile from manifest and abstract evidence', () => {
  const output = buildReferenceProfiles(manifest, evidence, { now: NOW });
  assert.equal(output.summary.ready, 1);
  assert.equal(output.summary.manualReview, 0);
  const p = output.profiles[0];
  assert.deepEqual(p.sourceHashes, [A, B]);
  assert.deepEqual(p.grades, [2]);
  assert.equal(p.editionId, '2025');
  assert.equal(p.features.difficultyDistribution.easy, 0.3);
  assert.equal(p.features.featureDistributions.visualElements.diagram, 0.4);
  assert.equal(p.features.featureDistributions.skills.geometry, 0.5);
  assert.equal(p.createdAt, '2026-10-08T12:00:00.000Z');
  assert.ok(/^ref-[a-f0-9]{24}$/.test(p.profileVersion));
  const serialized = JSON.stringify(output);
  assert.ok(!serialized.includes('PRIVATE/'));
  assert.ok(!serialized.includes('secret-file'));
  assert.ok(!serialized.includes('correctAnswer'));
});

test('profile version is stable under observation order and changes with corpus or feature evidence', () => {
  const first = buildReferenceProfiles(manifest, evidence, { now: NOW }).profiles[0];
  const reversed = buildReferenceProfiles(
    { entries: [...manifest.entries].reverse() },
    { schemaVersion: '1.0', documents: [observation(B), observation(A)] },
    { now: NOW }
  ).profiles[0];
  assert.deepEqual(first, reversed);

  const changed = buildReferenceProfiles(
    { entries: [entry(A), entry(C)] },
    { schemaVersion: '1.0', documents: [observation(A), observation(C)] },
    { now: NOW }
  ).profiles[0];
  assert.notEqual(first.profileVersion, changed.profileVersion);

  const changedFeatures = buildReferenceProfiles(
    manifest,
    {
      schemaVersion: '1.0',
      documents: [
        observation(A, { difficultyCounts: { easy: 4, medium: 3, hard: 3 } }),
        observation(B)
      ]
    },
    { now: NOW }
  ).profiles[0];
  assert.notEqual(first.profileVersion, changedFeatures.profileVersion);
});

test('quality gate refuses incomplete evidence, unknown grade, and a one-document corpus', () => {
  const incomplete = buildReferenceProfiles(
    manifest,
    { schemaVersion: '1.0', documents: [observation(A)] },
    { now: NOW }
  );
  assert.equal(incomplete.profiles.length, 0);
  assert.ok(incomplete.qualityGates[0].reasons.includes('missing_abstract_observation'));

  const gradeMissing = buildReferenceProfiles(
    { entries: [entry(A, { grade: null }), entry(B, { grade: null })] },
    evidence,
    { now: NOW }
  );
  assert.ok(gradeMissing.qualityGates[0].reasons.includes('unknown_grade'));

  const single = buildReferenceProfiles(
    { entries: [entry(A)] },
    evidence,
    { now: NOW }
  );
  assert.ok(single.qualityGates[0].reasons.includes('insufficient_documents'));
});

test('quality gate isolates metadata conflicts and incompatible scoring models', () => {
  const conflict = buildReferenceProfiles(
    { entries: [entry(A), entry(A, { grade: 3 }), entry(B)] },
    evidence,
    { now: NOW }
  );
  assert.ok(conflict.qualityGates.some((g) => g.reasons.includes('source_metadata_conflict')));

  const invalid = buildReferenceProfiles(
    manifest,
    {
      schemaVersion: '1.0',
      documents: [observation(A), observation(B, { scoringModel: 'training_2025' })]
    },
    { now: NOW }
  );
  assert.ok(invalid.qualityGates[0].reasons.includes('incompatible_scoring_models'));
});

test('solution and answer-key sources are never aggregated or leaked', () => {
  const all = buildReferenceProfiles(
    { entries: [...manifest.entries, entry(C, { documentType: 'answer_key' })] },
    evidence,
    { now: NOW }
  );
  assert.equal(all.summary.ready, 1);
  assert.ok(!all.profiles[0].sourceHashes.includes(C));
});

test('strict evidence whitelist rejects historical task content and impossible counts', () => {
  assert.ok(
    validateProfileEvidence({
      schemaVersion: '1.0',
      documents: [observation(A, { questionText: 'historical question' })]
    }).some((x) => x.includes('unexpected_field'))
  );
  assert.ok(
    validateProfileEvidence({
      schemaVersion: '1.0',
      documents: [observation(A, { difficultyCounts: { easy: 3, medium: 1, hard: 1 } })]
    }).some((x) => x.includes('invalid_difficulty_counts'))
  );
  assert.ok(
    validateProfileEvidence({
      schemaVersion: '1.0',
      documents: [observation(A, { skills: { 'secret text phrase': 2 } })]
    }).some((x) => x.includes('invalid_skills'))
  );
  assert.ok(
    validateProfileEvidence({
      schemaVersion: '1.0',
      documents: [observation(A), observation(A)]
    }).some((x) => x.includes('duplicate_evidence_hash'))
  );
});

test('no observations cannot silently fabricate a reference profile', () => {
  const output = buildReferenceProfiles(
    manifest,
    { schemaVersion: '1.0', documents: [] },
    { now: NOW }
  );
  assert.equal(output.profiles.length, 0);
  assert.equal(output.summary.manualReview, 1);
});

test('contest-specific metadata gates reject unknown stage/category and inconsistent season year', () => {
  const omj = {
    entries: [
      entry(A, { contestId: 'omj', level: 'junior', grade: 7, stage: null }),
      entry(B, { contestId: 'omj', level: 'junior', grade: 7, stage: null })
    ]
  };
  const badStage = buildReferenceProfiles(omj, evidence, { now: NOW });
  assert.equal(badStage.profiles.length, 0);
  assert.ok(badStage.qualityGates[0].reasons.includes('unknown_stage'));

  const noCategory = buildReferenceProfiles(
    { entries: [entry(A, { level: null }), entry(B, { level: null })] },
    evidence,
    { now: NOW }
  );
  assert.equal(noCategory.profiles.length, 0);
  assert.ok(noCategory.qualityGates[0].reasons.includes('unknown_category'));

  const seasonConflict = buildReferenceProfiles(
    {
      entries: [
        entry(A, { season: '2024-2025', year: 2024 }),
        entry(B, { season: '2024-2025', year: 2024 })
      ]
    },
    evidence,
    { now: NOW }
  );
  assert.equal(seasonConflict.profiles.length, 0);
  assert.ok(seasonConflict.qualityGates[0].reasons.includes('inconsistent_season_year'));
});

test('conflicting classification for identical bytes always requires manual review, irrespective of entry order', () => {
  const conflicting = [
    entry(A, { documentType: 'answer_key' }),
    entry(A, { documentType: 'test' })
  ];
  for (const entries of [conflicting, [...conflicting].reverse()]) {
    const output = buildReferenceProfiles(
      { entries },
      { schemaVersion: '1.0', documents: [] },
      { now: NOW }
    );
    assert.equal(output.summary.ready, 0);
    assert.ok(output.summary.manualReview > 0);
    assert.ok(output.qualityGates.some((g) => g.reasons.includes('source_metadata_conflict')));
    assert.ok(!JSON.stringify(output).includes('PRIVATE/'));
  }
});

test('an empty corpus produces zero reference profiles rather than inventing Olimpus sources', () => {
  const empty = buildReferenceProfiles(
    { entries: [] },
    { schemaVersion: '1.0', documents: [] },
    { now: NOW }
  );
  assert.deepEqual(empty.profiles, []);
  assert.equal(empty.summary.ready, 0);
});

test('WP05 routes abstract observations lacking source metadata to manual review', () => {
  const result = buildReferenceProfiles(
    manifest,
    {
      schemaVersion: '1.0',
      documents: [observation(A), observation(B), observation(C)]
    },
    { now: NOW }
  );
  assert.equal(result.summary.ready, 1);
  assert.equal(result.summary.manualReview, 1);
  assert.ok(
    result.qualityGates.some((gate) =>
      gate.reasons.includes('observation_missing_from_source_index')
    )
  );
  assert.ok(!JSON.stringify(result).includes('PRIVATE/'));
});

test('WP05 rejects impossible exclusive answer-format and visual-none totals', () => {
  const badAnswer = validateProfileEvidence({
    schemaVersion: '1.0',
    documents: [observation(A, { answerFormats: { choice_5: 9 } })]
  });
  assert.ok(
    badAnswer.some((problem) => problem.includes('answer_formats_count_mismatch'))
  );

  const badVisual = validateProfileEvidence({
    schemaVersion: '1.0',
    documents: [observation(A, { visualElements: { none: 8, diagram: 5 } })]
  });
  assert.ok(
    badVisual.some((problem) => problem.includes('visual_none_count_conflict'))
  );
});

test('WP05 does not trust a forged verified flag when the index separately records a conflict', () => {
  const metadata = {
    contestId: 'kangur',
    season: null,
    year: 2025,
    grade: 2,
    level: 'zaczek',
    stage: null,
    documentType: 'test',
    sizeBytes: 1337,
    mime: 'application/pdf',
    schemaVersion: '1.0'
  };
  const document = (sha256) => ({
    documentId: sha256,
    sha256,
    metadataStatus: 'verified',
    metadata,
    occurrences: ['PRIVATE/file.pdf']
  });
  const index = {
    schemaVersion: '1.0',
    documents: [document(A), document(B)],
    conflicts: [{ sha256: A }],
    generatedAt: NOW().toISOString(),
    summary: {}
  };
  const result = buildReferenceProfiles(index, evidence, { now: NOW });
  assert.equal(result.summary.ready, 0);
  assert.ok(
    result.qualityGates.some((gate) => gate.reasons.includes('source_metadata_conflict'))
  );
  assert.ok(!JSON.stringify(result).includes('PRIVATE/'));
});

test('WP05 flags source-index conflicts referencing no canonical document', () => {
  const metadata = {
    contestId: 'kangur',
    season: null,
    year: 2025,
    grade: 2,
    level: 'zaczek',
    stage: null,
    documentType: 'test',
    sizeBytes: 1337,
    mime: 'application/pdf',
    schemaVersion: '1.0'
  };
  const doc = (sha256) => ({
    documentId: sha256,
    sha256,
    metadataStatus: 'verified',
    metadata,
    occurrences: ['PRIVATE/something.pdf']
  });
  const index = {
    schemaVersion: '1.0',
    documents: [doc(A), doc(B)],
    conflicts: [{ sha256: C }],
    generatedAt: NOW().toISOString(),
    summary: {}
  };
  const result = buildReferenceProfiles(index, evidence, { now: NOW });
  assert.equal(result.summary.ready, 1);
  assert.equal(result.summary.manualReview, 1);
  assert.ok(
    result.qualityGates.some((g) =>
      g.reasons.includes('source_metadata_conflict') && g.sourceHashes.includes(C)
    )
  );
  assert.ok(!JSON.stringify(result).includes('PRIVATE/'));
});
