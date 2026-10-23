import test from 'node:test';
import assert from 'node:assert/strict';
import { createFirebaseV2GenerationCallable } from '../src/firebase-v2-adapter.mjs';

const request = () => ({
  schemaVersion: '1.0', requestId: 'req_backend_2026_AAAAA1',
  contestId: 'kangur', editionId: '2026', grade: 3, category: 'Maluch',
  stage: null, mode: 'practice', difficulty: 'mixed',
  profileVersion: 'kangur-2026-v1', executionMode: 'online'
});
class TestHttpsError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
function setup({ badDb = false } = {}) {
  let options;
  let dbCalls = 0;
  const db = {
    collection: () => {
      dbCalls++;
      return { doc: () => ({}) };
    },
    runTransaction: async () => {
      dbCalls++;
      if (badDb) throw new Error('PRIVATE_DATABASE_PATH');
      throw new Error('Unexpected transaction');
    }
  };
  const fn = createFirebaseV2GenerationCallable({
    onCall: (opts, handler) => { options = opts; return handler; },
    HttpsError: TestHttpsError,
    db,
    planner: { plan: async () => { throw new Error('planner must not run'); } },
    writer: { generate: async () => { throw new Error('writer must not run'); } },
    verifier: { verify: async () => { throw new Error('verifier must not run'); } }
  });
  return {
    fn, get options() { return options; },
    get dbCalls() { return dbCalls; }
  };
}
const verified = data => ({
  data, auth: { uid: 'parent-user' }, app: { appId: '1:123:web:good' }
});

test('registration uses verified v2 onCall with enforced App Check', () => {
  const subject = setup();
  assert.equal(subject.options.enforceAppCheck, true);
  assert.ok(subject.options.timeoutSeconds > 0);
  assert.ok(subject.options.maxInstances > 0);
});

test('registration fails closed without trusted model and Admin dependencies', () => {
  assert.throws(() => createFirebaseV2GenerationCallable(), /onCall/);
  assert.throws(() => createFirebaseV2GenerationCallable({
    onCall() {}, HttpsError: TestHttpsError
  }), /Trusted planner/);
  assert.throws(() => createFirebaseV2GenerationCallable({
    onCall() {}, HttpsError: TestHttpsError,
    planner: { plan() {} }, writer: { generate() {} }, verifier: { verify() {} }
  }), /Firestore Admin/);
});

test('malformed payload maps to HttpsError and never touches Firestore', async () => {
  const subject = setup();
  await assert.rejects(subject.fn(verified({ ...request(), ownerUid: 'attacker' })),
    error => error.code === 'invalid-argument' && !error.message.includes('attacker'));
  assert.equal(subject.dbCalls, 0);
});

test('client-claimed auth and App Check cannot replace verified metadata', async () => {
  const subject = setup();
  for (const extra of [{auth:{uid:'attacker'}},{app:{appId:'faked'}}]) {
    await assert.rejects(subject.fn(verified({...request(), ...extra})),
      error => error.code === 'invalid-argument');
  }
  assert.equal(subject.dbCalls, 0);
});

test('unauthenticated CallableRequest stops before Firestore', async () => {
  const subject = setup();
  const event = verified(request());
  delete event.auth;
  assert.equal((await subject.fn(event)).error.code, 'UNAUTHENTICATED');
  assert.equal(subject.dbCalls, 0);
});

test('missing and consumed App Check stop before Firestore', async () => {
  const subject = setup();
  const event = verified(request());
  delete event.app;
  assert.equal((await subject.fn(event)).error.code, 'PERMISSION_DENIED');
  event.app = { appId: '1:123:web:good', alreadyConsumed: true };
  assert.equal((await subject.fn(event)).error.code, 'PERMISSION_DENIED');
  assert.equal(subject.dbCalls, 0);
});

test('offline requests are rejected before use of the Admin database', async () => {
  const subject = setup();
  const result = await subject.fn(verified({...request(), executionMode: 'offline'}));
  assert.equal(result.error.code, 'OFFLINE_ONLY');
  assert.equal(subject.dbCalls, 0);
});

test('Admin error does not leak details to callable client', async () => {
  const subject = setup({badDb: true});
  const result = await subject.fn(verified(request()));
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(JSON.stringify(result).includes('PRIVATE_DATABASE_PATH'), false);
  assert.ok(subject.dbCalls > 0);
});
