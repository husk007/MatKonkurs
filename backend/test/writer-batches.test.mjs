import test from 'node:test';
import assert from 'node:assert/strict';
import {planWriterBatches, MAX_WRITER_BATCHES, MAX_WRITER_QUESTIONS_PER_BATCH}
  from '../src/writer-batches.mjs';

test('small writer blueprint stays in a single batch', () => {
  const slots = ['a', 'b', 'c'];
  assert.deepEqual(planWriterBatches(slots, () => true), [slots]);
});

test('fifty ordered slots form ten bounded writer batches', () => {
  const slots = Array.from({length: 50}, (_, i) => i + 1);
  const batches = planWriterBatches(slots, () => true);
  assert.equal(batches.length, MAX_WRITER_BATCHES);
  assert.ok(batches.every(batch => batch.length <= MAX_WRITER_QUESTIONS_PER_BATCH));
  assert.deepEqual(batches.flat(), slots);
});

test('input budget splits on whole slots while preserving order', () => {
  const slots = [2, 3, 4, 5, 6, 7];
  assert.deepEqual(planWriterBatches(slots, batch => batch.reduce((a, b) => a + b, 0) <= 10),
    [[2, 3, 4], [5], [6], [7]]);
});

test('oversize later slot rejects before any caller can bill a model', () => {
  assert.throws(() => planWriterBatches([1, 2, 100], batch =>
    batch.reduce((a, b) => a + b, 0) < 50), /budget/);
});

test('more than ten split batches fail closed instead of silently dropping questions', () => {
  const slots = Array.from({length: 11}, (_, i) => i);
  assert.throws(() => planWriterBatches(slots, batch => batch.length === 1), /budget/);
});

test('malformed or empty blueprints reject before model calls', () => {
  for (const invalid of [null, [], Array(51).fill(1), 'a']) {
    assert.throws(() => planWriterBatches(invalid, () => true), /Invalid/);
  }
  assert.throws(() => planWriterBatches([1], null), /Invalid/);
  assert.throws(() => planWriterBatches([1], () => false), /budget/);
});
