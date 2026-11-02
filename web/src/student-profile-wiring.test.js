import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('active student editor uses updateDoc only for rename; create path retains setDoc', () => {
  const source = readFileSync(new URL('./firebase.js', import.meta.url), 'utf8');
  assert.match(source, /import \{persistStudentProfile\} from '\.\/student-profile-write\.js';/);
  assert.match(source, /\bupdateDoc\b/);
  const start = source.indexOf('export async function saveStudent(');
  const end = source.indexOf('export async function loadHistory(', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /runInAccountSession\(user/);
  assert.match(block, /persistStudentProfile\(/);
  assert.match(block, /create: \(studentId, data\) => setDoc\(/);
  assert.match(block, /update: \(studentId, patch\) => updateDoc\(/);
  assert.match(block, /checkSession: check/);
  assert.doesNotMatch(block, /existing\?\.studentId \|\| crypto\.randomUUID\(\)/);
});
