import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSourceImportReview} from '../src/source-import-review.mjs';
const hash = 'a'.repeat(64);
const source = {sha256: hash, sizeBytes: 512, mime: 'application/pdf', originKind: 'file'};
const metadata = {contestId: 'kangur', editionId: '2025', grade: 3,
  category: 'maluch', stage: null, documentType: 'test'};
const confidence = Object.fromEntries(Object.keys(metadata).map(k => [k, 0.98]));
const extracted = () => ({metadata: {...metadata}, confidence: {...confidence}});

test('private review contains only whitelisted metadata and is never auto-publishable', () => {
  const review = prepareSourceImportReview({source, extraction: extracted()});
  assert.deepEqual(review.candidate, metadata);
  assert.equal(review.sourceSha256, hash);
  assert.equal(review.reviewStatus, 'needs_confirmation');
  assert.equal(review.publishReady, false);
  assert.ok(!JSON.stringify(review).includes('https://'));
});

test('low confidence and missing grade require explicit human review', () => {
  const analysis = extracted();
  analysis.metadata.grade = null;
  analysis.confidence.editionId = 0.4;
  const review = prepareSourceImportReview({source, extraction: analysis});
  assert.ok(review.reviewFields.includes('grade'));
  assert.ok(review.reviewFields.includes('editionId'));
  assert.equal(review.publishReady, false);
});

test('answer key document never becomes publishable', () => {
  const analysis = extracted();
  analysis.metadata.documentType = 'answer_key';
  const review = prepareSourceImportReview({source, extraction: analysis});
  assert.ok(review.reviewFields.includes('documentType'));
  assert.equal(review.publishReady, false);
});

test('private PDF text, source URL, answer and arbitrary AI extras fail closed', () => {
  for (const extra of ['questionText', 'sourceUrl', 'correctAnswer', 'rubric']) {
    const analysis = extracted();
    analysis[extra] = 'private material';
    assert.throws(() => prepareSourceImportReview({source, extraction: analysis}), /Invalid private/);
    const nested = extracted();
    nested.metadata[extra] = 'private material';
    assert.throws(() => prepareSourceImportReview({source, extraction: nested}), /Invalid private/);
  }
});

test('source must be verified PDF identity, no URL/path/client bytes', () => {
  for (const bad of [
    {...source, sha256: '../private.pdf'},
    {...source, sizeBytes: 21 * 1024 * 1024},
    {...source, mime: 'text/html'},
    {...source, url: 'https://example.org/test.pdf'},
    {...source, originKind: 'http'}
  ]) assert.throws(() => prepareSourceImportReview({source: bad, extraction: extracted()}), /Invalid private/);
});

test('untrusted confidence/metadata and prototype fields cannot be admitted', () => {
  const analysis = extracted();
  analysis.confidence.grade = NaN;
  assert.throws(() => prepareSourceImportReview({source, extraction: analysis}), /Invalid private/);
  const proto = Object.create({metadata});
  proto.confidence = confidence;
  assert.throws(() => prepareSourceImportReview({source, extraction: proto}), /Invalid private/);
  const outOfRange = extracted();
  outOfRange.metadata.grade = 9;
  assert.throws(() => prepareSourceImportReview({source, extraction: outOfRange}), /Invalid private/);
});

test('byte-identical repeated review is stable for SHA dedup', () => {
  const a = prepareSourceImportReview({source, extraction: extracted()});
  const b = prepareSourceImportReview({source, extraction: extracted()});
  assert.deepEqual(a, b);
  assert.deepEqual(Object.keys(a).sort(), ['schemaVersion','sourceSha256','originKind','candidate','confidence','reviewFields','reviewStatus','publishReady'].sort());
});
