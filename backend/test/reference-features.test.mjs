import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidReferenceFeatures} from '../src/reference-features.mjs';

const features = () => ({
  difficultyDistribution: {easy: 0.4, medium: 0.4, hard: 0.2},
  skills: ['arithmetic'], mechanisms: ['counting'],
  answerFormats: ['number'], visualElements: ['none'],
  featureDistributions: {
    skills: {arithmetic: 1}, mechanisms: {counting: 1},
    answerFormats: {number: 1}, visualElements: {none: 1}
  }
});

test('valid WP-05 reference feature aggregates are accepted', () => {
  assert.equal(hasValidReferenceFeatures(features()), true);
  const minimal = features();
  delete minimal.featureDistributions;
  assert.equal(hasValidReferenceFeatures(minimal), true);
  minimal.skills = [];
  assert.equal(hasValidReferenceFeatures(minimal), true);
});

test('unknown feature metadata cannot be forwarded as an approved profile', () => {
  for (const [name, mutate] of [
    ['unreviewed note', f => {f.generationHints = {privateDraft: 'not reviewed'};}],
    ['unknown nested bucket', f => {f.featureDistributions.unknown = {a: 0.5};}],
    ['missing bucket', f => {delete f.featureDistributions.visualElements;}],
    ['missing required family', f => {delete f.mechanisms;}]
  ]) {
    const f = features(); mutate(f);
    assert.equal(hasValidReferenceFeatures(f), false, name);
  }
});

test('non-numeric weights and malformed labels fail closed', () => {
  for (const [name, mutate] of [
    ['negative', f => {f.difficultyDistribution.easy = -0.1;}],
    ['over one', f => {f.featureDistributions.skills.arithmetic = 1.1;}],
    ['not finite', f => {f.featureDistributions.skills.arithmetic = Infinity;}],
    ['not a number', f => {f.difficultyDistribution.easy = '0.4';}],
    ['nested object', f => {f.difficultyDistribution.easy = {value: 0.4};}],
    ['untyped list', f => {f.skills = ['arithmetic', 4];}],
    ['control character', f => {f.mechanisms = ['counting\u0000private'];}],
    ['overlong label', f => {f.visualElements = ['a'.repeat(129)];}],
    ['bad distribution bucket', f => {f.featureDistributions.answerFormats = []; }]
  ]) {
    const f = features(); mutate(f);
    assert.equal(hasValidReferenceFeatures(f), false, name);
  }
});
