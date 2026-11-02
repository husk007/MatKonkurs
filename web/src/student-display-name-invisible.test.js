import test from 'node:test';
import assert from 'node:assert/strict';
import {validatedStudentDisplayName as valid} from './student-display-name.js';

test('preserves Polish text and standard emoji sequences', () => {
  for (const name of ['Ala', ' Żółw 🐢 ', 'Rodzina 👩‍👧', 'Mama 👩🏽‍🔬',
    'Strażak 👨🏿‍🚒', 'Tęcza 🏳️‍🌈', '1️⃣', '🇵🇱', '✨', '⭐️']) {
    assert.equal(valid(name), name.trim());
  }
});

test('rejects missing Default_Ignorable Unicode ranges', () => {
  for (const cp of [0x00ad, 0x034f, 0x061c, 0x180e, 0x200b, 0x200c,
    0x202e, 0x2060, 0x206a, 0xfff9, 0xfeff, 0xe0001]) {
    const char = String.fromCodePoint(cp);
    assert.throws(() => valid('Ala' + char + 'Iga'), TypeError, 'U+' + cp.toString(16));
    assert.throws(() => valid(char + 'Ala'), TypeError, 'U+' + cp.toString(16));
  }
});

test('permits ZWJ only as an emoji sequence and selectors only next to emoji', () => {
  for (const name of ['A\u200dB', '\u200d👩', '👩\u200dA', 'A\ufe0f',
    '\ufe0eA', '👩\u200d\u200d👧', 'A\u200cB']) {
    assert.throws(() => valid(name), TypeError);
  }
});

test('rejects malformed UTF-16 and overlong values', () => {
  for (const name of ['\ud800', '\udc00', 'a\ud800b', ' ', 'x'.repeat(81), null]) {
    assert.throws(() => valid(name), TypeError);
  }
  assert.equal(valid('x'.repeat(80)), 'x'.repeat(80));
});
