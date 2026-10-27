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
