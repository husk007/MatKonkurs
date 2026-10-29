import test from 'node:test';
import assert from 'node:assert/strict';
import { collectAccountDiagnostics, diagnosticErrorCode } from './cloud-utils.js';

const secret = '/private/Sources/child-42.pdf token-secret-abc';
const originalUser = { uid: 'ownerA' };
function harness(extra = {}) {
  const state = { current: originalUser };
  const callbacks = {
    currentUser: () => state.current,
    projectId: 'demo-matkonkurs', databaseId: '(default)',
    hasAppCheck: false, probeAppCheck: async () => {},
    listStudents: async () => [{ studentId: 'child-private-id' }],
    loadHistory: async () => {}, historyMode: () => 'indexed',
    ...extra
  };
  return { state, callbacks };
}

test('diagnostic codes are allowlisted or grouped, never raw SDK strings', () => {
  assert.equal(diagnosticErrorCode({code: 'firestore/permission-denied'}), 'permission-denied');
  assert.equal(diagnosticErrorCode({code: 'auth/invalid-email'}), 'auth/invalid-email');
  assert.equal(diagnosticErrorCode({code: 'appCheck/fetch-status-error'}), 'app-check');
  assert.equal(diagnosticErrorCode({code: 'vertexAI/' + secret}), 'ai');
  assert.equal(diagnosticErrorCode({code: 'ai/' + secret}), 'ai');
  for (const error of [{code: secret}, {code: 'unknown/' + secret}, {code: '__proto__'},
    {code: 'auth/invalid-email ' + secret}, {code: {toString: () => {throw Error(secret);}}}]) {
    assert.equal(diagnosticErrorCode(error), 'unknown');
  }
});

test('unsafe SDK accessors cannot throw or leak private diagnostics', () => {
  const throwing = Object.defineProperty({}, 'code', {get() {throw Error(secret);}});
  const revoked = Proxy.revocable({code: 'permission-denied'}, {});
  revoked.revoke();
  assert.equal(diagnosticErrorCode(throwing), 'unknown');
  assert.equal(diagnosticErrorCode(revoked.proxy), 'unknown');
});

test('successful diagnostic publishes counts and statuses but no identifiers', async () => {
  const {callbacks} = harness();
  const result = await collectAccountDiagnostics(callbacks);
  assert.equal(result.students, 1);
  assert.equal(result.history, 'indexed');
  assert.equal(result.auth, 'zalogowano');
  assert.ok(!JSON.stringify(result).includes('child-private-id'));
});

test('raw database errors are replaced with static message and safe diagnostic code', async () => {
  const unknown = harness({listStudents: async () => {throw {code: 'private/' + secret, message: secret};}});
  const hidden = await collectAccountDiagnostics(unknown.callbacks);
  assert.equal(hidden.code, 'unknown');
  assert.doesNotMatch(JSON.stringify(hidden), /child-42|token-secret-abc|private\/Sources/);
  const known = harness({listStudents: async () => {throw {code: 'permission-denied', message: secret};}});
  const result = await collectAccountDiagnostics(known.callbacks);
  assert.equal(result.code, 'permission-denied');
  assert.doesNotMatch(JSON.stringify(result), /child-42|token-secret-abc/);
});

test('changing accounts during student list rejects instead of publishing previous counts', async () => {
  let resolve;
  const pending = new Promise(r => {resolve = r;});
  const {state, callbacks} = harness({listStudents: () => pending});
  const promise = collectAccountDiagnostics(callbacks);
  state.current = {uid: 'ownerB'};
  resolve([{studentId: secret}]);
  await assert.rejects(promise, {code: 'session/changed'});
});

test('changing accounts during history fetch rejects stale diagnostic', async () => {
  const {state, callbacks} = harness({loadHistory: async () => {state.current = {uid: 'ownerB'};}});
  await assert.rejects(collectAccountDiagnostics(callbacks), {code: 'session/changed'});
});

test('changing accounts after App Check error also rejects stale diagnostic', async () => {
  const {state, callbacks} = harness({hasAppCheck: true,
    probeAppCheck: async () => {state.current = {uid: 'ownerB'}; throw Error(secret);}});
  await assert.rejects(collectAccountDiagnostics(callbacks), {code: 'session/changed'});
});

test('ordinary App Check rejection is presented as static text', async () => {
  const {callbacks} = harness({hasAppCheck: true,
    probeAppCheck: async () => {throw {code: 'appCheck/fetch-status-error', message: secret};}});
  const result = await collectAccountDiagnostics(callbacks);
  assert.match(result.appCheck, /App Check/);
  assert.doesNotMatch(JSON.stringify(result), /child-42|token-secret-abc/);
});
