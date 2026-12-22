import test from 'node:test';
import assert from 'node:assert/strict';
import {generateUniquePapers, MIN_BULK_COUNT, MAX_BULK_COUNT} from './bulk-papers.js';

const config = {contestId: 'alfik', grade: 3, stage: '1', mode: 'full', localLevel: 0};

test('generateUniquePapers produces the requested count, each avoiding the previous paper\'s families', () => {
  const {exams} = generateUniquePapers(config, 12);
  assert.equal(exams.length, 12);
  let previous = null;
  for (const exam of exams) {
    assert.ok(exam.questions.length > 0);
    const now = new Set(exam.questions.map(q => q.template));
    if (previous) assert.equal([...now].filter(t => previous.has(t)).length, 0, 'powtórka konstrukcji z poprzedniego arkusza');
    previous = now;
  }
});

test('two batches generated moments apart are not identical to each other', () => {
  const a = generateUniquePapers(config, MIN_BULK_COUNT);
  const b = generateUniquePapers(config, MIN_BULK_COUNT);
  assert.notDeepEqual(a.exams[0].questions.map(q => q.prompt), b.exams[0].questions.map(q => q.prompt));
});

test('rejects an out-of-range or non-integer count', () => {
  assert.throws(() => generateUniquePapers(config, MIN_BULK_COUNT - 1));
  assert.throws(() => generateUniquePapers(config, MAX_BULK_COUNT + 1));
  assert.throws(() => generateUniquePapers(config, 2.5));
  assert.throws(() => generateUniquePapers(config, '5'));
});

test('rejects a missing configuration', () => {
  assert.throws(() => generateUniquePapers(null, 5));
});

test('works for every audited contest, including small banks (fenek, logika) and non-audited (puchacz)', () => {
  const cases = [
    {contestId: 'kangur', grade: 4, stage: '1', mode: 'full', localLevel: 0},
    {contestId: 'leon', grade: 2, stage: '1', mode: 'full', localLevel: 0},
    {contestId: 'olimpus', grade: 5, stage: 'zima', mode: 'full', localLevel: 0},
    {contestId: 'omj', grade: 7, stage: 'open', mode: 'full', localLevel: 0},
    {contestId: 'logika', grade: 1, stage: '1', mode: 'full', localLevel: 0},
    {contestId: 'fenek', grade: 2, stage: '1', mode: 'full', localLevel: 0},
    {contestId: 'puchacz', grade: 1, stage: '1', mode: 'full', localLevel: 0},
  ];
  for (const c of cases) {
    const {exams} = generateUniquePapers(c, 5);
    assert.equal(exams.length, 5, c.contestId);
    for (const exam of exams) assert.ok(exam.questions.length > 0, c.contestId);
  }
});
