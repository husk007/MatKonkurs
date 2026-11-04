// WP-18A: private, transport-independent PDF metadata review boundary.
// Only a trusted backend may call this AFTER byte-level PDF/size/SHA checks and
// (for HTTPS) its own DNS, IP, redirect and response-size SSRF protections.
// This module never fetches, stores, publishes, or returns raw source content.
export const SOURCE_IMPORT_REVIEW_SCHEMA = '1.0';
const contests = new Set(['alfik', 'kangur', 'leon', 'omj', 'puchacz', 'olimpus']);
const documentTypes = new Set(['test', 'answer_key', 'solution', 'statistics', 'instructions', 'poster']);
const stages = new Set(['stage-1', 'stage-2', 'stage-3']);
const fields = ['contestId', 'editionId', 'grade', 'category', 'stage', 'documentType'];
const allowedSource = new Set(['sha256', 'sizeBytes', 'mime', 'originKind']);
const allowedExtraction = new Set(['metadata', 'confidence']);
const isRecord = value => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype ||
  Object.getPrototypeOf(value) === null);
const onlyKeys = (obj, allowed) => isRecord(obj) &&
  Object.keys(obj).every(k => allowed.has(k));
const failure = () => new TypeError('Invalid private source import review input');
const boundedLabel = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 64 && /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(value);
const valid = {
  contestId: value => value === null || contests.has(value),
  editionId: value => value === null || (boundedLabel(value) && /^20\d{2}(?:[-_]20\d{2})?$/.test(value)),
  grade: value => value === null || (Number.isInteger(value) && value >= 1 && value <= 8),
  category: value => value === null || boundedLabel(value),
  stage: value => value === null || stages.has(value),
  documentType: value => value === null || documentTypes.has(value)
};

/** No model-provided URLs, PDF text, paths, prompts, or answer keys are accepted. */
export function prepareSourceImportReview({source, extraction} = {}) {
  if (!onlyKeys(source, allowedSource) ||
      !/^[0-9a-f]{64}$/.test(source.sha256 ?? '') ||
      !Number.isSafeInteger(source.sizeBytes) || source.sizeBytes < 5 ||
      source.sizeBytes > 20 * 1024 * 1024 || source.mime !== 'application/pdf' ||
      !['file', 'https'].includes(source.originKind) ||
      Object.keys(source).length !== allowedSource.size) throw failure();
  if (!onlyKeys(extraction, allowedExtraction) ||
      !onlyKeys(extraction.metadata, new Set(fields)) ||
      !onlyKeys(extraction.confidence, new Set(fields)) ||
      Object.keys(extraction).length !== allowedExtraction.size) throw failure();

  const candidate = {};
  const confidence = {};
  const reviewFields = [];
  for (const field of fields) {
    const raw = Object.hasOwn(extraction.metadata, field) ? extraction.metadata[field] : null;
    if (!valid[field](raw)) throw failure();
    const ratio = extraction.confidence[field];
    if (typeof ratio !== 'number' || !Number.isFinite(ratio) || ratio < 0 || ratio > 1) throw failure();
    candidate[field] = raw;
    confidence[field] = ratio;
    if (raw === null || ratio < 0.85) reviewFields.push(field);
  }
  // Stage and grade cannot be inferred from the filename alone. Reject
  // missing mandatory metadata for the target contest without guessing.
  if ((candidate.contestId === 'puchacz' || candidate.contestId === 'omj') &&
      !candidate.stage && !reviewFields.includes('stage')) reviewFields.push('stage');
  if (candidate.documentType !== 'test' && !reviewFields.includes('documentType')) {
    reviewFields.push('documentType');
  }

  return {
    schemaVersion: SOURCE_IMPORT_REVIEW_SCHEMA,
    sourceSha256: source.sha256,
    originKind: source.originKind,
    candidate,
    confidence,
    reviewFields,
    reviewStatus: 'needs_confirmation',
    publishReady: false
  };
}
