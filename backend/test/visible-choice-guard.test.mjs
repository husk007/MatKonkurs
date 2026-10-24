import test from 'node:test';
import assert from 'node:assert/strict';
import {hasDistinctChoiceTexts} from '../src/visible-choice-guard.mjs';

const option = (id, text) => ({id, text});

test('different answer options and empty non-choice lists remain valid', () => {
  assert.equal(hasDistinctChoiceTexts([]), true);
  assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', '6')]), true);
});

test('distinct option IDs cannot disguise identical text', () => {
  assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', '5')]), false);
});

test('Unicode compatibility, case and whitespace aliases are the same choice', () => {
  const aliases = [' ５ ', '  5  ', '5\u00a0', '\uff15'];
  for (const alias of aliases) {
    assert.equal(hasDistinctChoiceTexts([option('A', '5'), option('B', alias)]), false, alias);
  }
  assert.equal(hasDistinctChoiceTexts([option('A', 'A B'), option('B', ' a\t  b ')]), false);
});

test('identical true-false statements are also rejected', () => {
  assert.equal(hasDistinctChoiceTexts([option('S1', '2+2=4'), option('S2', '2+2=4')]), false);
});

test('malformed lists fail closed without throwing', () => {
  for (const candidate of [null, {}, [null], [{text: 5}], [{text: ''}], [{text: '   '}]]) {
    assert.equal(hasDistinctChoiceTexts(candidate), false);
  }
});
