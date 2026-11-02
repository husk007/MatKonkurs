import test from 'node:test';
import assert from 'node:assert/strict';
import {validatedStudentDisplayName as valid} from './student-display-name.js';
import {persistStudentProfile} from './student-profile-write.js';

test('canonical NFC composition for visually equivalent aliases', () => {
  assert.equal(valid('Zo\u0301sia'), 'Zósia');
  assert.equal(valid('Zo\u0301sia'), valid('Zósia'));
  assert.equal(valid('  A\u0301la  '), 'Ála');
});

test('NFC does not compatibility-fold mathematical or distinct letters', () => {
  assert.equal(valid('x²'), 'x²');
  assert.equal(valid('Ａ'), 'Ａ');
  assert.notEqual(valid('A'), valid('А')); // Latin vs Cyrillic remains distinct.
});

test('original 80 UTF-16-unit input bound cannot be bypassed by composition', () => {
  assert.throws(() => valid('a'.repeat(79) + 'o\u0301'), TypeError);
  assert.equal(valid('a'.repeat(78) + 'o\u0301').length, 79);
});

test('normalization retains Polish text and valid emoji and rejects invisibles', () => {
  for (const value of ['Żółw 🐢', 'Rodzina 👩‍👧', 'Mama 👩🏽‍🔬', '1️⃣', '🇵🇱']) {
    assert.equal(valid(value), value.normalize('NFC'));
  }
  for (const value of ['A\u00adB', 'A\u202eB', '\ufeffAla', 'A\u200cB', '\ud800']) {
    assert.throws(() => valid(value), TypeError);
  }
});


test('both create and rename persist the same NFC value without changing identity', async () => {
  const input = 'Zo\u0301sia';
  const base = {ownerUid: 'parent', displayName: input,
    now: '2026-11-02T15:00:00Z', generateId: () => 'child-1',
    create: async () => {}, update: async () => {}};
  let creation;
  const created = await persistStudentProfile({...base,
    create: async (id, data) => {creation = [id, data];}});
  assert.equal(created.displayName, 'Zósia');
  assert.deepEqual(creation, ['child-1', created]);

  let rename;
  const updated = await persistStudentProfile({...base, existing: created,
    update: async (id, patch) => {rename = [id, patch];}});
  assert.deepEqual(rename, ['child-1', {
    displayName: 'Zósia', updatedAt: '2026-11-02T15:00:00Z'}]);
  assert.equal(updated.ownerUserId, 'parent');
  assert.equal(updated.studentId, 'child-1');
});
