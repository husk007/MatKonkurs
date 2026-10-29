import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountFence, runInAccountSession } from './account-session-guard.js';

const owner = { uid: 'owner-a' };

test('a stable session returns an account-scoped result', async () => {
  let active = owner;
  let calls = 0;
  const rows = [{ studentId: 'pseudonym-1' }];
  const result = await runInAccountSession(owner, () => active, async () => {
    calls++;
    return rows;
  });
  assert.equal(calls, 1);
  assert.equal(result, rows);
});

test('signed-out sessions never start Firestore operations', async () => {
  let calls = 0;
  await assert.rejects(runInAccountSession(owner, () => null, async () => {
    calls++;
    return [];
  }), { code: 'session/changed' });
  assert.equal(calls, 0);
});

test('a pending student-list read cannot return after a different login', async () => {
  let active = owner;
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const result = runInAccountSession(owner, () => active, () => pending);
  active = { uid: 'owner-b' };
  finish([{ studentId: 'private-student' }]);
  await assert.rejects(result, { code: 'session/changed' });
});

test('sign-out and re-login to the same uid also invalidates a stale result', async () => {
  const newLogin = { uid: owner.uid };
  const check = createAccountFence(owner, () => newLogin);
  assert.throws(check, { code: 'session/changed' });
});

test('session changes between a read and a write prevent the write', async () => {
  let active = owner;
  let writes = 0;
  await assert.rejects(runInAccountSession(owner, () => active, async check => {
    await Promise.resolve();
    active = { uid: 'owner-b' };
    check();
    writes++;
  }), { code: 'session/changed' });
  assert.equal(writes, 0);
});

test('an unreadable current-user getter fails closed without exposing diagnostics', async () => {
  const secret = '/private/Sources/student.pdf secret-token';
  let calls = 0;
  await assert.rejects(runInAccountSession(owner, () => { throw Error(secret); }, async () => {
    calls++;
  }), error => error.code === 'session/changed' && !error.message.includes(secret));
  assert.equal(calls, 0);
});
