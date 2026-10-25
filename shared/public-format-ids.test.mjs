import test from 'node:test';
import assert from 'node:assert/strict';
import {hasScorerCompatiblePublicIds as check} from './public-format-ids.mjs';
const choice = id => ({id, text: `Choice ${id}`});

test('multiple-choice allows scorer-compatible A-E identifiers in any order', () => {
  assert.equal(check('multiple_choice', [choice('b'), choice('A'), choice('E')], []), true);
  assert.equal(check('multiple_choice', [choice('A'), choice('B')], []), true);
});

test('multiple-choice rejects unknown, ambiguous or non-ASCII identifiers', () => {
  for (const ids of [['A','Z'], ['A','a'], ['A',' A '], ['A','\\uff21'], ['A','A\\u200b'], ['A'], ['A','B','C','D','E','F']]) {
    assert.equal(check('multiple_choice', ids.map(choice), []), false, ids.join(','));
  }
});

test('true/false scorer requires precisely the a/b/c statement identity set', () => {
  assert.equal(check('true_false_statements', [], ['c','a','b'].map(choice)), true);
  for (const ids of [['a','b'], ['a','b','d'], ['a','a','c'], ['A','b','c'], ['a','b','c','d']]) {
    assert.equal(check('true_false_statements', [], ids.map(choice)), false, ids.join(','));
  }
});

test('numeric, single-choice and open responses are unaffected', () => {
  for (const formatId of ['single_choice','numeric','short_text','open_reasoning']) {
    assert.equal(check(formatId, [choice('custom')], []), true);
  }
});
