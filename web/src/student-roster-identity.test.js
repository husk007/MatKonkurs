import test from 'node:test';
import assert from 'node:assert/strict';
import {assertOwnedStudentRosterRow} from './student-roster-identity.js';

const checked = row => assertOwnedStudentRosterRow(row, 'student-a', 'owner-a');

test('plain and null-prototype server student records preserve identity', () => {
  const row = {studentId:'student-a', ownerUserId:'owner-a', displayName:'Anon',
    createdAt:{toDate() {throw Error('not accessed');}}};
  assert.equal(checked(row), 'student-a');
  assert.equal(checked(Object.assign(Object.create(null), row)), 'student-a');
});

test('changed owner or student coordinates cannot be authenticated', () => {
  for (const row of [
    {studentId:'student-b',ownerUserId:'owner-a'},
    {studentId:'student-a',ownerUserId:'owner-b'},
    {studentId:'student-a'},
    {ownerUserId:'owner-a'},
    {}, null, [], 'invalid'
  ]) assert.throws(() => checked(row), TypeError);
});

test('inherited student/owner coordinates and custom prototypes are not evidence', () => {
  for (const row of [
    Object.assign(Object.create({ownerUserId:'owner-a'}), {studentId:'student-a'}),
    Object.assign(Object.create({studentId:'student-a'}), {ownerUserId:'owner-a'}),
    Object.assign(Object.create({}), {studentId:'student-a',ownerUserId:'owner-a'})
  ]) assert.throws(() => checked(row), TypeError);
});

test('roster identity accessors are refused without executing a getter', () => {
  for (const name of ['studentId', 'ownerUserId']) {
    let calls = 0;
    const row = {studentId:'student-a',ownerUserId:'owner-a'};
    Object.defineProperty(row, name, {enumerable:true, get() {
      calls++; throw Error('private child payload');
    }});
    assert.throws(() => checked(row), error =>
      error instanceof TypeError && !error.message.includes('private child'));
    assert.equal(calls, 0);
  }
});

test('non-enumerable identity fields are rejected, ordinary extra fields allowed', () => {
  for (const name of ['studentId', 'ownerUserId']) {
    const row = {studentId:'student-a',ownerUserId:'owner-a'};
    Object.defineProperty(row, name, {value:row[name],enumerable:false});
    assert.throws(() => checked(row), TypeError);
  }
  assert.equal(checked({studentId:'student-a',ownerUserId:'owner-a', updatedAt:'2026-11-02'}), 'student-a');
});

test('inaccessible or revoked row objects fail closed', () => {
  const revocable = Proxy.revocable({studentId:'student-a',ownerUserId:'owner-a'}, {});
  revocable.revoke();
  assert.throws(() => checked(revocable.proxy));
  const trap = new Proxy({studentId:'student-a',ownerUserId:'owner-a'}, {
    getOwnPropertyDescriptor() {throw Error('unreadable student row');}
  });
  assert.throws(() => checked(trap));
});

test('invalid owner and student arguments are rejected before reading row fields', () => {
  let calls=0;
  const row=new Proxy({studentId:'student-a',ownerUserId:'owner-a'}, {
    getPrototypeOf() {calls++;return Object.prototype;}
  });
  for(const args of [['', 'owner-a'], ['student-a',''], [null,'owner-a']]) {
    assert.throws(() => assertOwnedStudentRosterRow(row,...args), TypeError);
  }
  assert.equal(calls,0);
});
