import test from 'node:test';
import assert from 'node:assert/strict';
import { selectConfirmedStudent } from './student-roster-confirmation.js';

const owner = 'parent-a';
const list = () => [
  {studentId:'student-a',ownerUserId:owner,displayName:'Anon A'},
  {studentId:'student-b',ownerUserId:owner,displayName:'Anon B'}
];
const choose = (students, options={}) => selectConfirmedStudent(students,{ownerUid:owner,...options});

// Fake server snapshots only. The live SDK and Firestore Rules require manual testing.
test('preserves current profile when it is still in the confirmed owner roster', () => {
  assert.equal(choose(list(),{currentId:'student-b',storedId:'student-a'}),'student-b');
});
test('falls back to last saved selection and then to the first server row', () => {
  assert.equal(choose(list(),{currentId:'transferred',storedId:'student-a'}),'student-a');
  assert.equal(choose(list(),{currentId:'transferred',storedId:'removed'}),'student-a');
  assert.equal(choose([],{}),'');
});
test('new profile is selected only after its id and name are confirmed by the server', () => {
  assert.equal(choose(list(),{currentId:'student-a',confirmation:{studentId:'student-b',displayName:'Anon B'},selectWritten:true}),'student-b');
  for (const confirmation of [
    {studentId:'new',displayName:'Nowy'},
    {studentId:'student-b',displayName:'Stary pseudonim'},
    {studentId:'student-a',displayName:'Anon B'}
  ]) assert.throws(()=>choose(list(),{confirmation,selectWritten:true}),{code:'student/not-confirmed'});
});
test('rename is confirmed without switching away from the selected profile', () => {
  assert.equal(choose(list(),{currentId:'student-a',confirmation:{studentId:'student-b',displayName:'Anon B'}}),'student-a');
});
test('rejected roster never selects foreign or duplicate profiles', () => {
  assert.throws(()=>choose([{studentId:'foreign',ownerUserId:'other',displayName:'Other'}]),{code:'student/not-confirmed'});
  assert.throws(()=>choose([...list(),list()[0]]),{code:'student/not-confirmed'});
});
test('invalid confirmation never becomes an optimistic local student', () => {
  for (const confirmation of [{studentId:'student-b'}, {displayName:'Anon B'}, null]) {
    if (confirmation === null) continue;
    assert.throws(()=>choose(list(),{confirmation,selectWritten:true}),{code:'student/not-confirmed'});
  }
  assert.throws(()=>choose(list(),{confirmation:null,selectWritten:true}),{code:'student/not-confirmed'});
});
test('refuses malformed owner and row input before returning a selection', () => {
  for (const students of [null,{},[{studentId:'student-a',ownerUserId:owner}],
    [{studentId:'',ownerUserId:owner,displayName:'Anon'}]]) {
    assert.throws(()=>choose(students),{code:'student/not-confirmed'});
  }
  assert.throws(()=>selectConfirmedStudent(list(),{ownerUid:''}),{code:'student/not-confirmed'});
});
