import test from 'node:test';
import assert from 'node:assert/strict';
import {blueprintSlotSignature} from '../src/blueprint-slot-signature.mjs';

const slot = (skill, mechanism, formatId = 'numeric') =>
  ({skill, mechanism, formatId, difficulty: 1});

test('literal separators in different tuple components cannot collide', () => {
  const first = slot('alpha|beta', 'gamma');
  const second = slot('alpha', 'beta|gamma');
  const legacy = value => [value.skill, value.mechanism, value.formatId].join('|');
  assert.equal(legacy(first), legacy(second), 'reproduces the old collision');
  assert.notEqual(blueprintSlotSignature(first), blueprintSlotSignature(second));
});

test('canonical aliases remain duplicates across Unicode and whitespace', () => {
  const original = slot('Dodawanie', 'Liczby');
  const aliases = [
    slot('  dodawanie ', ' liczby '),
    slot('\uff24odawanie', 'Liczby'),
    slot('Dodawanie', 'Liczby\t'),
    slot('Dodawanie', 'LiCzBy')
  ];
  for (const alias of aliases) {
    assert.equal(blueprintSlotSignature(original), blueprintSlotSignature(alias));
  }
});

test('tuple order and format remain semantically distinct', () => {
  const first = slot('algebra', 'reasoning');
  assert.notEqual(blueprintSlotSignature(first), blueprintSlotSignature(slot('reasoning', 'algebra')));
  assert.notEqual(blueprintSlotSignature(first), blueprintSlotSignature(slot('algebra', 'reasoning', 'short_text')));
});

test('invisible Unicode must not distinguish identical planner slot labels', () => {
  const original = slot('Dodawanie', 'Liczby');
  for (const hidden of ['\u200b', '\u2060', '\u00ad', '\u200d', '\ufe0f']) {
    assert.equal(
      blueprintSlotSignature(original),
      blueprintSlotSignature(slot('Doda' + hidden + 'wanie', 'Liczby')),
      'skill mark U+' + hidden.codePointAt(0).toString(16)
    );
    assert.equal(
      blueprintSlotSignature(original),
      blueprintSlotSignature(slot('Dodawanie', 'Li' + hidden + 'czby')),
      'mechanism mark U+' + hidden.codePointAt(0).toString(16)
    );
  }
  assert.notEqual(blueprintSlotSignature(original), blueprintSlotSignature(slot('Odejmowanie', 'Liczby')));
});
