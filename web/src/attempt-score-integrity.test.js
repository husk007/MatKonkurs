import test from 'node:test';
import assert from 'node:assert/strict';
import { isCoherentAttemptScore } from './attempt-score-integrity.js';

const good = () => ({ totalPoints: 4, maxPoints: 10, percentage: 40 });

test('accepts consistent exact and whole-number percentages without mutating history', () => {
  const row = good();
  assert.equal(isCoherentAttemptScore(row), true);
  assert.deepEqual(row, good());
  assert.equal(isCoherentAttemptScore({totalPoints: 1, maxPoints: 3, percentage: 33}), true);
  assert.equal(isCoherentAttemptScore({totalPoints: 1, maxPoints: 3, percentage: 33.333333}), true);
});

test('legacy negative penalty may be displayed as zero percent', () => {
  assert.equal(isCoherentAttemptScore({totalPoints: -2, maxPoints: 10, percentage: 0}), true);
  assert.equal(isCoherentAttemptScore({totalPoints: -2, maxPoints: 10, percentage: 1}), false);
});

test('rejects forged percentages, impossible points and undefined zero maximum', () => {
  for (const row of [
    {...good(), percentage: 99},
    {...good(), percentage: -1},
    {...good(), percentage: 101},
    {...good(), totalPoints: 11},
    {...good(), maxPoints: 0},
    {...good(), maxPoints: -1},
    {...good(), maxPoints: NaN},
    {...good(), totalPoints: Infinity},
    {...good(), percentage: '40'}
  ]) assert.equal(isCoherentAttemptScore(row), false);
});

test('rejects prototype tricks, throwing getters and revoked proxies neutrally', () => {
  assert.equal(isCoherentAttemptScore(null), false);
  assert.equal(isCoherentAttemptScore([]), false);
  const row = good();
  Object.defineProperty(row, 'percentage', {get() {throw new Error('private student profile');}});
  assert.equal(isCoherentAttemptScore(row), false);
  const proxy = Proxy.revocable(good(), {});
  proxy.revoke();
  assert.equal(isCoherentAttemptScore(proxy.proxy), false);
});
