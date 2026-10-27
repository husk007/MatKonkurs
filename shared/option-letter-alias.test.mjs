import test from 'node:test';
import assert from 'node:assert/strict';
import {androidSingleChoiceLetter as letter} from './option-letter-alias.mjs';

test('recognizes the same answer wrappers as the Android scorer', () => {
  for (const [answer, expected] of [
    ['A', 'A'], [' b ', 'B'], ['odp. a', 'A'], ['Odpowiedź B', 'B'],
    ['opcja c', 'C'], ['[D]', 'D'], ['E)', 'E'], ['A.', 'A'],
    ['ODP B', 'B'], ['ODPOWIEDŹ. E', 'E']
  ]) assert.equal(letter(answer), expected, answer);
});

test('does not mistake prose, malformed aliases or Unicode lookalikes for an ID', () => {
  for (const answer of [null, 5, '', 'A,B', 'A;B', 'F', 'Z',
    'A\u200b', 'Ａ', 'Odpowiedź: A', 'Opcja AB', 'Odp. A, B', 'A B']) {
    assert.equal(letter(answer), null, String(answer));
  }
});
