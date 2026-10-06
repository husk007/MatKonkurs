import assert from 'node:assert/strict';
import test from 'node:test';
import { recognizeSourcePath } from '../src/recognizer.mjs';

test('recognizes representative Alfik path', () => {
  assert.deepEqual(recognizeSourcePath('Alfik/2025/AM-2025-1.pdf'), {
    recognized: true,
    contestId: 'alfik',
    season: null,
    year: 2025,
    grade: 1,
    level: null,
    stage: null,
    documentType: 'test',
    recognition: { confidence: 'pattern', missing: [] }
  });
});

test('recognizes representative Kangur path without inventing a grade range', () => {
  const result = recognizeSourcePath('Kangur/2025/m_2025.pdf');
  assert.equal(result.recognized, true);
  assert.equal(result.contestId, 'kangur');
  assert.equal(result.level, 'maluch');
  assert.equal(result.grade, null);
  assert.equal(result.year, 2025);
  assert.equal(result.documentType, 'test');
});

test('recognizes representative LEON path', () => {
  const result = recognizeSourcePath('LEON/Wiosna 2025/MATEMATYKAKlasa4---WIOSNA-2025.pdf');
  assert.equal(result.contestId, 'leon');
  assert.equal(result.grade, 4);
  assert.equal(result.year, 2025);
  assert.equal(result.documentType, 'test');
});

test('recognizes Puchacz season, grade and stage', () => {
  const result = recognizeSourcePath('Puchacz Piotr/2024-2025/ppkl2_2024-2025_e3_v02.pdf');
  assert.equal(result.contestId, 'puchacz');
  assert.equal(result.season, '2024-2025');
  assert.equal(result.year, 2025);
  assert.equal(result.grade, 2);
  assert.equal(result.stage, 'stage-3');
  assert.equal(result.documentType, 'test');
});

test('recognizes OMJ demo first stage without inferring student grade', () => {
  const result = recognizeSourcePath('OMJ/1etap_demo.pdf');
  assert.equal(result.contestId, 'omj');
  assert.equal(result.level, 'junior');
  assert.equal(result.stage, 'stage-1');
  assert.equal(result.grade, null);
  assert.equal(result.documentType, 'test');
});

test('unknown path is reported instead of guessed', () => {
  const result = recognizeSourcePath('Misc/arkusz_bez_metadanych.pdf');
  assert.equal(result.recognized, false);
  assert.equal(result.contestId, null);
  assert.equal(result.documentType, null);
});
