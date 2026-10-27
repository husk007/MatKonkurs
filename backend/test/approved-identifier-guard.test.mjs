import test from 'node:test';
import assert from 'node:assert/strict';
import {hasSafeApprovedIdentifier} from '../src/approved-identifier-guard.mjs';

test('approved metadata identifiers support visible Unicode and reviewed version labels', () => {
  for (const value of ['kangur-2026-v1', 'omj-v2', 'rubryka-v1.2', 'olimpus:2026', 'za\u0142o\u017cenie'])
    assert.equal(hasSafeApprovedIdentifier(value), true, value);
  assert.equal(hasSafeApprovedIdentifier('v'.repeat(128)), true);
});

test('invisible controls, DEL, C1 and bidi marks must not split cohort keys', () => {
  const controls = ['\u0000', '\u0009', '\u001f', '\u007f', '\u0085', '\u009f',
    '\u061c', '\u200b', '\u200c', '\u200d', '\u200e', '\u200f',
    '\u202a', '\u202e', '\u2066', '\u2069', '\ufe0f', '\ufeff'];
  for (const bad of controls) {
    assert.equal(hasSafeApprovedIdentifier('rubric-v1' + bad), false, `U+${bad.codePointAt(0).toString(16)}`);
    assert.equal(hasSafeApprovedIdentifier(bad), false, `only U+${bad.codePointAt(0).toString(16)}`);
  }
});

test('non-strings, empty and oversized approved identifiers fail closed', () => {
  for (const value of [null, undefined, {}, 123, '', ' \t ', 'x'.repeat(129)])
    assert.equal(hasSafeApprovedIdentifier(value), false);
  assert.equal(hasSafeApprovedIdentifier('rubric', 5), false);
});

test('canonical cohort keys reject Unicode compatibility aliases and ambiguous whitespace', () => {
  for (const value of [
    'profil-e\u0301',     // decomposed e with acute accent
    'profil-\u212a',      // Kelvin sign normalizes to K
    'profil-v\u00b2',     // superscript normalizes to digit 2
    '\uff26-v1',          // fullwidth F normalizes to ASCII
    'profil\u00a0v1',    // nonbreaking space
    'profil\u2009v1',    // thin space
    'profil\u202fv1',    // narrow nonbreaking space
    'profil\u3000v1',    // ideographic space
    ' profil-v1',
    'profil-v1 ',
    'profil  v1'
  ]) assert.equal(hasSafeApprovedIdentifier(value), false, JSON.stringify(value));
  for (const value of ['za\u0142o\u017cenie', 'r\u00f3wnanie v2', 'Kangur-2026-v1'])
    assert.equal(hasSafeApprovedIdentifier(value), true, value);
});
