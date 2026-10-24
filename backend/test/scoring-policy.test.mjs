import test from 'node:test';
import assert from 'node:assert/strict';
import {hasConsistentScoringPolicy} from '../src/scoring-policy.mjs';

const policy = (overrides = {}) => ({startPoints: 6, maxPoints: 15,
  points: [2, 3, 4], ...overrides});

test('valid integer policy includes its starting points in maximum', () => {
  assert.equal(hasConsistentScoringPolicy(policy()), true);
});

test('valid fractional scoring tolerates JavaScript addition rounding', () => {
  assert.equal(hasConsistentScoringPolicy(policy({startPoints: 0.1,
    points: [0.2], maxPoints: 0.3})), true);
});

test('inflated and understated maxima are rejected', () => {
  for (const maxPoints of [14, 15.01, 30]) {
    assert.equal(hasConsistentScoringPolicy(policy({maxPoints})), false);
  }
  assert.equal(hasConsistentScoringPolicy(policy({startPoints: 7, maxPoints: 15})), false);
});

test('zero-value papers and empty scoring policies are rejected', () => {
  for (const candidate of [policy({startPoints: 0, points: [0], maxPoints: 0}),
    policy({points: []}), policy({points: [0, 0], startPoints: 9, maxPoints: 9})]) {
    assert.equal(hasConsistentScoringPolicy(candidate), false);
  }
});

test('nonfinite, negative and unbounded values are rejected', () => {
  for (const candidate of [policy({points: [Infinity]}),
    policy({points: [NaN]}), policy({points: [-1]}),
    policy({maxPoints: Infinity}), policy({startPoints: -1}),
    policy({startPoints: 1e20, maxPoints: 1e20}),
    policy({points: [1e6], maxPoints: 1e6})]) {
    assert.equal(hasConsistentScoringPolicy(candidate), false);
  }
});

test('malformed types cannot pass by JavaScript coercion', () => {
  for (const candidate of [null, undefined, [], 0, 'points',
    policy({points: ['9']}), policy({startPoints: '6'}),
    policy({maxPoints: '15'})]) {
    assert.equal(hasConsistentScoringPolicy(candidate), false);
  }
});
