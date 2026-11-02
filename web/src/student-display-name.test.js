import test from 'node:test';
import assert from 'node:assert/strict';
import {validatedStudentDisplayName} from './student-display-name.js';
import {persistStudentProfile} from './student-profile-write.js';

test('preserves Polish names, accents and emoji (including ZWJ) while trimming spaces', () => {
  for (const [value, expected] of [
    [' Ala ', 'Ala'], [' Żółw 🐢 ', 'Żółw 🐢'],
    ['Rodzina 👩‍👧', 'Rodzina 👩‍👧'], ['O’Connor', 'O’Connor'],
    ['x'.repeat(80), 'x'.repeat(80)]
  ]) assert.equal(validatedStudentDisplayName(value), expected);
});

test('rejects control characters and invisible direction or formatting markers', () => {
  for (const marker of ['\n', '\r', '\t', '\0', '\u007f', '\u0085',
    '\u200b', '\u200e', '\u200f', '\u2028', '\u2029', '\u202e',
    '\u2060', '\u2066', '\u2069', '\ufeff']) {
    assert.throws(() => validatedStudentDisplayName('Ala' + marker + 'Iga'), TypeError);
    assert.throws(() => validatedStudentDisplayName(marker + 'Ala'), TypeError);
  }
});

test('rejects invalid UTF-16 but supports complete emoji surrogate pairs', () => {
  for (const value of ['\ud800', '\udc00', 'A\ud800B', 'A\udc00B', '\ud800\ud800', '\udc00\udc00']) {
    assert.throws(() => validatedStudentDisplayName(value), TypeError);
  }
  assert.equal(validatedStudentDisplayName('A😀B'), 'A😀B');
});

test('refuses null, blank and overlong names without coercion', () => {
  for (const value of [null, undefined, 123, {}, '    ', 'a'.repeat(81)]) {
    assert.throws(() => validatedStudentDisplayName(value), TypeError);
  }
});

test('both new profile and rename reject ambiguous aliases before any SDK write', async () => {
  for (const existing of [null, {studentId:'child-1',ownerUserId:'parent'}]) {
    let writes = 0;
    await assert.rejects(persistStudentProfile({
      ownerUid:'parent', displayName:'Ala\u202eB', existing,
      now:'2026-11-02T12:00:00.000Z', generateId:()=> 'new-id',
      create:async()=>{writes++;}, update:async()=>{writes++;}
    }), TypeError);
    assert.equal(writes, 0);
  }
});
