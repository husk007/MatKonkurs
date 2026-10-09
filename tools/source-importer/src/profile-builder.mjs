import { createHash } from 'node:crypto';
import { buildSourceIndex, validateSourceIndex } from './indexer.mjs';

export const PROFILE_EVIDENCE_VERSION = '1.0';
const SHA = /^[a-f0-9]{64}$/;
const CONTESTS = new Set(['alfik', 'kangur', 'leon', 'omj', 'puchacz', 'olimpus']);
const LEVELS = new Set(['zaczek', 'maluch', 'beniamin', 'kadet', 'junior']);
const STAGES = new Set(['stage-1', 'stage-2', 'stage-3']);
const FORMAT_IDS = new Set(['single_choice', 'multiple_choice', 'true_false_statements', 'numeric', 'short_text', 'open_reasoning']);
const VOCABULARY = {
  skills: new Set(['arithmetic', 'algebra', 'geometry', 'combinatorics', 'logic', 'number_theory', 'measurement', 'patterns', 'time_calendar', 'data_interpretation', 'spatial_reasoning']),
  mechanisms: new Set(['deduction', 'counting', 'invariant', 'parity', 'spatial_visualization', 'pattern_recognition', 'algebraic_transformation', 'counterexample', 'multi_step', 'proof', 'comparison']),
  answerFormats: new Set(['choice_4', 'choice_5', 'multiple_choice', 'true_false', 'number', 'short_text', 'open_reasoning']),
  visualElements: new Set(['none', 'diagram', 'grid', 'table', 'number_line', 'route', 'chart', 'solid', 'clock', 'calendar'])
};
const REQUIRED_OBSERVATION = ['sha256', 'questionCount', 'scoringModel', 'questionFormats', 'difficultyCounts', 'skills', 'mechanisms', 'answerFormats', 'visualElements'];
const COUNT_MAPS = ['skills', 'mechanisms', 'answerFormats', 'visualElements'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

function stableMap(map) {
  return Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
}

function validateObservation(value) {
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ['observation_not_object'];
  if (Object.keys(value).some((key) => !REQUIRED_OBSERVATION.includes(key))) errors.push('unexpected_field');
  if (!SHA.test(value.sha256 ?? '')) errors.push('invalid_sha256');
  if (!Number.isInteger(value.questionCount) || value.questionCount < 1 || value.questionCount > 1000) errors.push('invalid_question_count');
  if (typeof value.scoringModel !== 'string' || !/^[a-z][a-z0-9_-]{1,63}$/.test(value.scoringModel)) errors.push('invalid_scoring_model');
  if (!Array.isArray(value.questionFormats) || value.questionFormats.length === 0 ||
      new Set(value.questionFormats).size !== value.questionFormats.length ||
      value.questionFormats.some((name) => !FORMAT_IDS.has(name))) errors.push('invalid_question_formats');

  const diff = value.difficultyCounts;
  if (!diff || typeof diff !== 'object' || Array.isArray(diff) ||
      Object.keys(diff).sort().join(',') !== DIFFICULTIES.slice().sort().join(',') ||
      DIFFICULTIES.some((name) => !Number.isInteger(diff[name]) || diff[name] < 0) ||
      DIFFICULTIES.reduce((sum, name) => sum + (diff[name] ?? 0), 0) !== value.questionCount) {
    errors.push('invalid_difficulty_counts');
  }

  for (const field of COUNT_MAPS) {
    const counts = value[field];
    if (!counts || typeof counts !== 'object' || Array.isArray(counts) || !Object.keys(counts).length ||
        Object.entries(counts).some(([name, count]) => !VOCABULARY[field].has(name) || !Number.isInteger(count) || count < 1 || count > value.questionCount)) {
      errors.push('invalid_' + field);
    }
  }
  if (value.answerFormats && typeof value.answerFormats === 'object' && !Array.isArray(value.answerFormats) &&
      Object.values(value.answerFormats).every(Number.isInteger) &&
      Object.values(value.answerFormats).reduce((sum, count) => sum + count, 0) !== value.questionCount) {
    errors.push('answer_formats_count_mismatch');
  }
  const visuals = value.visualElements;
  if (visuals && typeof visuals === 'object' && !Array.isArray(visuals) &&
      Object.values(visuals).every(Number.isInteger) && 'none' in visuals &&
      Object.values(visuals).reduce((sum, count) => sum + count, 0) > value.questionCount) {
    errors.push('visual_none_count_conflict');
  }
  return errors;
}

export function validateProfileEvidence(evidence) {
  const errors = [];
  if (!evidence || evidence.schemaVersion !== PROFILE_EVIDENCE_VERSION || !Array.isArray(evidence.documents)) return ['invalid_evidence_envelope'];
  if (Object.keys(evidence).some((key) => !['schemaVersion', 'documents'].includes(key))) errors.push('unexpected_evidence_field');
  const seen = new Set();
  for (const [i, doc] of evidence.documents.entries()) {
    const issues = validateObservation(doc);
    if (seen.has(doc?.sha256)) issues.push('duplicate_evidence_hash');
    seen.add(doc?.sha256);
    errors.push(...issues.map((issue) => 'documents[' + i + '].' + issue));
  }
  return errors;
}

function normalizedObservation(obs) {
  return {
    sha256: obs.sha256,
    questionCount: obs.questionCount,
    scoringModel: obs.scoringModel,
    questionFormats: [...obs.questionFormats].sort(),
    difficultyCounts: Object.fromEntries(DIFFICULTIES.map((label) => [label, obs.difficultyCounts[label]])),
    ...Object.fromEntries(COUNT_MAPS.map((field) => [field, stableMap(obs[field])]))
  };
}

function profileGroupKey(metadata) {
  // An unknown edition/grade must be reviewed, not guessed from a file name.
  const editionId = metadata.season ?? (Number.isInteger(metadata.year) ? String(metadata.year) : null);
  return { contestId: metadata.contestId, editionId, grade: metadata.grade, category: metadata.level, stage: metadata.stage };
}

function gate(group, observations, minDocuments) {
  const failures = [];
  if (!group.key.editionId) failures.push('unknown_edition');
  if (!Number.isInteger(group.key.grade) || group.key.grade < 1 || group.key.grade > 8) failures.push('unknown_grade');
  if (['puchacz', 'omj'].includes(group.key.contestId) && !group.key.stage) failures.push('unknown_stage');
  if (group.key.contestId === 'kangur' && !group.key.category) failures.push('unknown_category');
  if (group.documents.some(({ metadata }) => metadata.season != null && metadata.year != null && Number(metadata.season.slice(-4)) !== metadata.year)) failures.push('inconsistent_season_year');
  if (group.documents.length < minDocuments) failures.push('insufficient_documents');
  if (group.documents.some((doc) => doc.metadataStatus !== 'verified')) failures.push('source_metadata_conflict');
  if (group.documents.some((doc) => !observations.has(doc.sha256))) failures.push('missing_abstract_observation');
  const values = group.documents.map((doc) => observations.get(doc.sha256)).filter(Boolean);
  if (new Set(values.map((value) => value.scoringModel)).size > 1) failures.push('incompatible_scoring_models');
  return failures;
}

function aggregateProfile(group, observations, now) {
  const entries = group.documents.map((doc) => observations.get(doc.sha256));
  const total = entries.reduce((n, item) => n + item.questionCount, 0);
  const totals = Object.fromEntries(DIFFICULTIES.map((key) => [key, 0]));
  const distributionMaps = Object.fromEntries(COUNT_MAPS.map((field) => [field, {}]));
  for (const entry of entries) {
    for (const key of DIFFICULTIES) totals[key] += entry.difficultyCounts[key];
    for (const field of COUNT_MAPS) {
      for (const [key, count] of Object.entries(entry[field])) {
        distributionMaps[field][key] = (distributionMaps[field][key] ?? 0) + count;
      }
    }
  }
  const toRatio = (counts) => stableMap(Object.fromEntries(Object.entries(counts).map(([key, value]) => [key, Number((value / total).toFixed(6))])));
  const sourceHashes = group.documents.map((doc) => doc.sha256).sort();
  const fingerprint = createHash('sha256').update(JSON.stringify({
    key: group.key,
    documents: entries.map(normalizedObservation).sort((a, b) => a.sha256.localeCompare(b.sha256))
  })).digest('hex');
  return {
    schemaVersion: '1.0',
    profileVersion: 'ref-' + fingerprint.slice(0, 24),
    contestId: group.key.contestId,
    editionId: group.key.editionId,
    grades: [group.key.grade],
    category: group.key.category,
    stage: group.key.stage,
    scoringModel: entries[0].scoringModel,
    questionFormats: [...new Set(entries.flatMap((entry) => entry.questionFormats))].sort(),
    sourceHashes,
    features: {
      difficultyDistribution: toRatio(totals),
      ...Object.fromEntries(COUNT_MAPS.map((field) => [field, Object.keys(distributionMaps[field]).sort()])),
      featureDistributions: Object.fromEntries(COUNT_MAPS.map((field) => [field, toRatio(distributionMaps[field])]))
    },
    createdAt: now().toISOString()
  };
}

export function buildReferenceProfiles(source, evidence, { now = () => new Date(), minDocuments = 2 } = {}) {
  if (!Number.isInteger(minDocuments) || minDocuments < 1) throw new Error('minDocuments must be a positive integer');
  const problems = validateProfileEvidence(evidence);
  if (problems.length) throw new Error('Evidence validation failed: ' + problems.join(', '));
  const index = Array.isArray(source?.entries) ? buildSourceIndex(source, { now }) : source;
  const indexProblems = validateSourceIndex(index);
  if (indexProblems.length) throw new Error('Source index invalid: ' + indexProblems.join(', '));
  for (const doc of index.documents) {
    const m = doc.metadata;
    if (!CONTESTS.has(m.contestId) || (m.level != null && !LEVELS.has(m.level)) ||
        (m.stage != null && !STAGES.has(m.stage)) ||
        (m.season != null && !/^20\d{2}-20\d{2}$/.test(m.season)) ||
        (m.year != null && (!Number.isInteger(m.year) || m.year < 1900 || m.year > 2200)) ||
        !['test', 'answer_key', 'solution', 'statistics', 'instructions', 'poster'].includes(m.documentType)) {
      throw new Error('Untrusted source metadata in index');
    }
  }
  const observations = new Map(evidence.documents.map((value) => [value.sha256, value]));
  const groups = new Map();
  const conflictHashes = new Set(index.conflicts.map((item) => item.sha256));
  if ([...conflictHashes].some((hash) => !SHA.test(hash))) throw new Error('Invalid conflict hash in private source index');
  const indexedHashes = new Set(index.documents.map((doc) => doc.sha256));
  // A malformed canonical index must never suppress a conflict just because its document row is missing.
  const missingConflictDocuments = [...conflictHashes].filter((hash) => !indexedHashes.has(hash)).sort();
  const conflictingDocuments = index.documents.filter((doc) => doc.metadataStatus !== 'verified' || conflictHashes.has(doc.sha256));
  for (const document of index.documents) {
    // Inconsistent imported indexes must not misclassify a disputed hash as verified.
    if (document.metadataStatus !== 'verified' || conflictHashes.has(document.sha256)) continue;
    if (document.metadata.documentType !== 'test') continue; // keys/solutions are never training questions
    const key = profileGroupKey(document.metadata);
    const id = JSON.stringify(key);
    if (!groups.has(id)) groups.set(id, { key, documents: [] });
    groups.get(id).documents.push(document);
  }
  const profiles = [];
  const qualityGates = conflictingDocuments.map((doc) => ({
    groupId: createHash('sha256').update('conflict:' + doc.sha256).digest('hex').slice(0, 16),
    contestId: null, editionId: null, grade: null, category: null, stage: null,
    sourceHashes: [doc.sha256], status: 'manual_review',
    reasons: ['source_metadata_conflict']
  }));
  for (const sha256 of missingConflictDocuments) {
    qualityGates.push({
      groupId: createHash('sha256').update('conflict:' + sha256).digest('hex').slice(0, 16),
      contestId: null, editionId: null, grade: null, category: null, stage: null,
      sourceHashes: [sha256], status: 'manual_review', reasons: ['source_metadata_conflict']
    });
  }
  for (const [id, group] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    group.documents.sort((a, b) => a.sha256.localeCompare(b.sha256));
    const failures = gate(group, observations, minDocuments);
    if (failures.length === 0) profiles.push(aggregateProfile(group, observations, now));
    qualityGates.push({ groupId: createHash('sha256').update(id).digest('hex').slice(0, 16),
      contestId: group.key.contestId, editionId: group.key.editionId,
      grade: group.key.grade, category: group.key.category, stage: group.key.stage,
      sourceHashes: group.documents.map((doc) => doc.sha256),
      status: failures.length ? 'manual_review' : 'ready', reasons: failures });
  }
  for (const observedHash of [...observations.keys()].sort()) {
    if (!indexedHashes.has(observedHash)) {
      qualityGates.push({
        groupId: createHash('sha256').update('orphan:' + observedHash).digest('hex').slice(0, 16),
        contestId: null, editionId: null, grade: null, category: null, stage: null,
        sourceHashes: [observedHash], status: 'manual_review',
        reasons: ['observation_missing_from_source_index']
      });
    }
  }
  return { schemaVersion: '1.0', profiles, qualityGates,
    summary: { candidates: groups.size + conflictingDocuments.length + missingConflictDocuments.length + qualityGates.filter((gate) => gate.reasons.includes('observation_missing_from_source_index')).length, ready: profiles.length,
      manualReview: qualityGates.filter((item) => item.status === 'manual_review').length } };
}
