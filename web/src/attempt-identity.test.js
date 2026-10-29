import test from 'node:test';
import assert from 'node:assert/strict';
import {validAttemptIdentity, sameAttemptIdentity, withoutAttemptIdentity, assertAttemptDocumentIdentity} from './attempt-identity.js';

const row = (studentId, attemptId = 'same-attempt') => ({studentId, attemptId});
test('an attempt belongs to a pair of student and attempt IDs', () => {
  assert.equal(sameAttemptIdentity(row('s1'), row('s1')), true);
  assert.equal(sameAttemptIdentity(row('s1'), row('s2')), false);
  assert.equal(sameAttemptIdentity(row('s1', 'a'), row('s1', 'b')), false);
});
test('pending and history filtering preserve a second pupil with the same attempt ID', () => {
  const entries = [row('s1'), row('s2'), row('s1', 'other')];
  assert.deepEqual(withoutAttemptIdentity(entries, row('s1')), [entries[1], entries[2]]);
});
test('invalid or restored identities never match by accident', () => {
  for (const bad of [null, {}, {studentId: 's1'}, {attemptId: 'a'}, {studentId: 's1', attemptId: 'a/b'}, {studentId: '', attemptId: 'a'}]) {
    assert.equal(validAttemptIdentity(bad), false);
    assert.equal(sameAttemptIdentity(bad, row('s1')), false);
  }
  const bad = {get studentId() {throw Error('private');}, attemptId: 'a'};
  assert.equal(validAttemptIdentity(bad), false);
  assert.deepEqual(withoutAttemptIdentity([bad, row('s2')], row('s1')), [bad, row('s2')]);
});
test('idempotent replay for the same owner and pupil is allowed', () => {
  assert.doesNotThrow(() => assertAttemptDocumentIdentity({ownerUserId: 'parent', payload: row('s1')}, 'parent', row('s1')));
});
test('another pupil cannot overwrite or delete a colliding legacy document', () => {
  assert.throws(() => assertAttemptDocumentIdentity({ownerUserId:'parent',payload:row('s1')}, 'parent', row('s2')), {code:'attempt/collision'});
});
test('another account cannot adopt a record even with the same pupil ID', () => {
  assert.throws(() => assertAttemptDocumentIdentity({ownerUserId:'other',payload:row('s1')}, 'parent', row('s1')), {code:'attempt/collision'});
});
test('malformed or throwing Firestore payloads fail closed without leaking values', () => {
  for(const x of [null,{ownerUserId:'parent'}, {ownerUserId:'parent', payload:{get studentId(){throw Error('private-path');},attemptId:'same-attempt'}}]) {
    assert.throws(() => assertAttemptDocumentIdentity(x,'parent',row('s1')), error =>
      error.code === 'attempt/collision' && !error.message.includes('private-path'));
  }
});
