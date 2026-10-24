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

test('difficulty frequencies must preserve the three WP-05 buckets and normalized sum', () => {
  for (const [name, mutate] of [
    ['unknown fourth bucket', f => {f.difficultyDistribution.unreviewed = 0;}],
    ['missing hard bucket', f => {delete f.difficultyDistribution.hard;}],
    ['zero-sum', f => {f.difficultyDistribution = {easy: 0, medium: 0, hard: 0};}],
    ['inconsistent sum', f => {f.difficultyDistribution.easy = 0.3;}]
  ]) {
    const f = features(); mutate(f);
    assert.equal(hasValidReferenceFeatures(f), false, name);
  }
  const rounded = features();
  rounded.difficultyDistribution = {easy: 0.333333, medium: 0.333333, hard: 0.333334};
  assert.equal(hasValidReferenceFeatures(rounded), true, 'six-decimal WP-05 rounding');
});

test('weighted feature labels cannot diverge from the declared abstract families', () => {
  for (const [name, mutate] of [
    ['undeclared extra key', f => {f.featureDistributions.skills.unreviewed = 0;}],
    ['unexpected replacement key', f => {f.featureDistributions.skills = {hidden: 1};}],
    ['missing declared key', f => {f.featureDistributions.mechanisms = {};}],
    ['duplicate declared label', f => {f.skills.push('arithmetic');}]
  ]) {
    const f = features(); mutate(f);
    assert.equal(hasValidReferenceFeatures(f), false, name);
  }
  const empty = features();
  empty.skills = []; empty.featureDistributions.skills = {};
  assert.equal(hasValidReferenceFeatures(empty), true, 'empty optional label family');
  const noWeights = features(); delete noWeights.featureDistributions;
  noWeights.skills.push('arithmetic');
  assert.equal(hasValidReferenceFeatures(noWeights), false, 'duplicates rejected without weights');
});


test('canonically equivalent abstract labels are not distinct profile features', () => {
  for (const [name, aliases] of [
    ['different casing', ['arithmetic', 'ARITHMETIC']],
    ['surrounding whitespace', ['arithmetic', ' arithmetic ']],
    ['fullwidth Unicode', ['arithmetic', '\uff41rithmetic']],
    ['collapsed internal whitespace', ['multi  step', 'multi step']],
    ['composed vs decomposed Unicode', ['caf\u00e9', 'cafe\u0301']]
  ]) {
    for (const withWeights of [true, false]) {
      const f = features();
      f.skills = aliases;
      if (withWeights) f.featureDistributions.skills = Object.fromEntries(aliases.map(k => [k, 0.5]));
      else delete f.featureDistributions;
      assert.equal(hasValidReferenceFeatures(f), false, `${name}, weights=${withWeights}`);
    }
  }
  const distinct = features();
  distinct.skills = ['arithmetic', 'geometry'];
  distinct.featureDistributions.skills = {arithmetic: 0.5, geometry: 0.5};
  assert.equal(hasValidReferenceFeatures(distinct), true, 'distinct skills remain valid');
});

test('default-ignorable Unicode cannot spoof any approved feature-family label', () => {
  const hidden = [
    ['zero-width space', '\u200b'],
    ['zero-width joiner', '\u200d'],
    ['soft hyphen', '\u00ad'],
    ['bidi override', '\u202e'],
    ['bidi isolate', '\u2066'],
    ['variation selector', '\ufe0f'],
    ['combining grapheme joiner', '\u034f']
  ];
  for (const family of ['skills', 'mechanisms', 'answerFormats', 'visualElements']) {
    const original = features()[family][0];
    for (const [name, mark] of hidden) {
      for (const weights of [true, false]) {
        const f = features();
        const disguised = original + mark;
        f[family] = [original, disguised];
        if (weights) f.featureDistributions[family] = {
          [original]: 0.5, [disguised]: 0.5
        };
        else delete f.featureDistributions;
        assert.equal(hasValidReferenceFeatures(f), false,
          `${family}: ${name}, weights=${weights}`);
      }
    }
  }
  const international = features();
  international.skills = ['g\u00e9om\u00e9trie', '\u6570\u7684\u601d\u8003'];
  international.featureDistributions.skills = {
    'g\u00e9om\u00e9trie': 0.5, '\u6570\u7684\u601d\u8003': 0.5
  };
  assert.equal(hasValidReferenceFeatures(international), true,
    'normal accented/non-Latin labels remain valid');
});
