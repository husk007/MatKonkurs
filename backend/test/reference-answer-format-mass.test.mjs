import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidReferenceFeatures} from '../src/reference-features.mjs';

const fixture = () => ({
  difficultyDistribution: {easy: .4, medium: .4, hard: .2},
  skills: ['arithmetic'], mechanisms: ['counting'],
  answerFormats: ['number', 'choice'], visualElements: ['none'],
  featureDistributions: {
    skills: {arithmetic: 1}, mechanisms: {counting: 1},
    answerFormats: {number: .5, choice: .5}, visualElements: {none: 1}
  }
});

test('approved exclusive answer format distribution has normalized mass', () => {
  for (const [label, map] of [
    ['underweight', {number: .2, choice: .3}],
    ['overweight', {number: .9, choice: .9}],
    ['zero', {number: 0, choice: 0}],
    ['near-but-not-rounding', {number: .5, choice: .499}],
    ['outside-rounding', {number: .500002, choice: .5}]
  ]) {
    const features = fixture();
    features.featureDistributions.answerFormats = map;
    assert.equal(hasValidReferenceFeatures(features), false, label);
  }
});

test('rounded WP-05 aggregates and multi-label totals remain valid', () => {
  const f = fixture();
  assert.equal(hasValidReferenceFeatures(f), true, 'exact mass');
  f.answerFormats = ['number', 'choice', 'text'];
  f.featureDistributions.answerFormats = {number: .333333, choice: .333333, text: .333334};
  f.skills = ['arithmetic', 'geometry'];
  f.featureDistributions.skills = {arithmetic: 1, geometry: 1};
  f.visualElements = ['diagram', 'grid'];
  f.featureDistributions.visualElements = {diagram: 1, grid: 1};
  assert.equal(hasValidReferenceFeatures(f), true, 'multi label sums can exceed one');
  f.featureDistributions.answerFormats = {number: .333333, choice: .333333, text: .333333};
  assert.equal(hasValidReferenceFeatures(f), true, 'six-place rounding tolerance');
  delete f.featureDistributions;
  assert.equal(hasValidReferenceFeatures(f), true, 'legacy optional distributions');
});

test('empty weighted answer format family is not an aggregate', () => {
  const f = fixture();
  f.answerFormats = [];
  f.featureDistributions.answerFormats = {};
  assert.equal(hasValidReferenceFeatures(f), false);
});
