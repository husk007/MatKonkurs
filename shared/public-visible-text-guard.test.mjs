import assert from 'node:assert/strict';
import test from 'node:test';
import {
  publicVisibleTextSignature, hasSafePublicText, hasDistinctPublicChoices
} from './public-visible-text-guard.mjs';

test('visible student text rejects invisible-only and directional controls', () => {
  for (const value of ['\u200b', '\u2060', '\u00ad', ' \u200b\t', 'x\u202e', 'x\u0000', 'x\u0085'])
    assert.equal(hasSafePublicText(value), false, JSON.stringify(value));
  for (const value of ['Oblicz 2 + 2.', 'Pierwsza linia\nDruga linia', '\u0141uk 45\u00b0 \ud83e\uddee'])
    assert.equal(hasSafePublicText(value), true, JSON.stringify(value));
});

test('canonicalized ID duplicates and hidden ID marks are rejected', () => {
  const choices = [{id: 'A', text: '12'}, {id: 'B', text: '21'}];
  assert.equal(hasDistinctPublicChoices(choices), true);
  for (const id of [' a ', '\uff21', 'a\u200b', 'B\u202e'])
    assert.equal(hasDistinctPublicChoices([choices[0], {id, text: '21'}]), false, id);
});

test('rendered duplicate text is rejected without rewriting legitimate values', () => {
  const choices = [{id: 'A', text: '12'}, {id: 'B', text: '21'}];
  for (const text of ['\uff11\uff12', ' 12 ', '12\u200b'])
    assert.equal(hasDistinctPublicChoices([choices[0], {id: 'B', text}]), false, text);
  assert.equal(hasDistinctPublicChoices([{id: 'A', text: '10'}, {id: 'B', text: '11'}]), true);
  assert.equal(publicVisibleTextSignature('\uff11\uff12'), '12');
});

test('empty choice collections are valid for non-choice question formats', () => {
  assert.equal(hasDistinctPublicChoices([]), true);
  assert.equal(hasDistinctPublicChoices(null), false);
});
