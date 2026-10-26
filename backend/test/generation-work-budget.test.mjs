import test from 'node:test';
import assert from 'node:assert/strict';
import {createGenerationWorkBudget, MAX_GENERATION_WORK_MS}
  from '../src/generation-work-budget.mjs';

test('allows initial and intermediate paid stages below the safety cutoff', () => {
  let ms = 200;
  const healthy = createGenerationWorkBudget(() => ms);
  assert.equal(healthy(), true);
  ms += MAX_GENERATION_WORK_MS - 1;
  assert.equal(healthy(), true);
});

test('rejects another paid stage at or beyond the cutoff', () => {
  let ms = 25;
  const healthy = createGenerationWorkBudget(() => ms);
  ms += MAX_GENERATION_WORK_MS;
  assert.equal(healthy(), false);
  ms += 500;
  assert.equal(healthy(), false);
});

test('fails closed on backwards or invalid monotonic time', () => {
  let ms = 50;
  const healthy = createGenerationWorkBudget(() => ms);
  ms = 49;
  assert.equal(healthy(), false);
  for (const bad of [NaN, Infinity, -Infinity, null, '60']) {
    ms = bad;
    assert.equal(healthy(), false);
  }
});

test('fails closed if clock getter throws after initialization', () => {
  let calls = 0;
  const healthy = createGenerationWorkBudget(() => {
    if (++calls > 1) throw Error('clock unavailable');
    return 0;
  });
  assert.equal(healthy(), false);
});

test('refuses unsafe clock injection before model work', () => {
  for (const bad of [null, 10, 'time'])
    assert.throws(() => createGenerationWorkBudget(bad), /monotonic clock/);
  for (const bad of [NaN, '0', Infinity])
    assert.throws(() => createGenerationWorkBudget(() => bad), /monotonic clock/);
});

test('uses Node monotonic performance clock when not injected', () => {
  const healthy = createGenerationWorkBudget();
  assert.equal(healthy(), true);
});

test('never reopens a budget after reaching the deadline', () => {
  let ms = 0;
  const healthy = createGenerationWorkBudget(() => ms);
  ms = MAX_GENERATION_WORK_MS;
  assert.equal(healthy(), false);
  ms = 30;
  assert.equal(healthy(), false);
});

test('never reopens a budget after a clock fault or rollback', () => {
  for (const fault of [NaN, undefined, Infinity, 'invalid', -1, 5]) {
    let ms = 10;
    const healthy = createGenerationWorkBudget(() => ms);
    ms = 20;
    assert.equal(healthy(), true);
    ms = fault;
    assert.equal(healthy(), false);
    ms = 21;
    assert.equal(healthy(), false);
  }
});
