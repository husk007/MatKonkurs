import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidReferenceFeatures} from '../src/reference-features.mjs';

const features = () => ({
  difficultyDistribution: {easy: 0.4, medium: 0.4, hard: 0.2},
  skills: ['arithmetic'], mechanisms: ['counting'], answerFormats: ['number'], visualElements: ['none'],
  featureDistributions: {skills: {arithmetic: 1}, mechanisms: {counting: 1},
    answerFormats: {number: 1}, visualElements: {none: 1}}
});

test('non-rendering DEL/C1 controls are forbidden in every approved feature label', () => {
  for (const cp of [0x7f, 0x85, 0x9f]) {
    for (const family of ['skills', 'mechanisms', 'answerFormats', 'visualElements']) {
      const original = features()[family][0], disguised = original + String.fromCharCode(cp);
      const withoutWeights = features();
      withoutWeights[family] = [disguised];
      delete withoutWeights.featureDistributions;
      assert.equal(hasValidReferenceFeatures(withoutWeights), false, `list ${family}/U+${cp.toString(16)}`);
      const withWeights = features();
      withWeights[family] = [disguised];
      withWeights.featureDistributions[family] = {[disguised]: 1};
      assert.equal(hasValidReferenceFeatures(withWeights), false, `map ${family}/U+${cp.toString(16)}`);
    }
  }
});

test('ordinary accents and other visible non-ASCII labels remain supported', () => {
  const f = features(), accented = 'g' + String.fromCharCode(233) + 'om' + String.fromCharCode(233) + 'trie';
  f.skills = ['geometry', accented];
  f.featureDistributions.skills = {geometry: 0.5, [accented]: 0.5};
  assert.equal(hasValidReferenceFeatures(f), true);
});
