import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirebaseV2GenerationCallable} from '../src/firebase-v2-adapter.mjs';

class FakeHttpsError extends Error {
  constructor(code, message) {super(message); this.code = code;}
}
const validRequest = () => ({schemaVersion:'1.0',requestId:'req_backend_2026_AAAAA1',
  contestId:'kangur',editionId:'2026',grade:3,category:'Maluch',stage:null,
  mode:'practice',difficulty:'mixed',profileVersion:'kangur-2026-v1',executionMode:'online'});
const event = data => ({data,auth:{uid:'USER_SECRET'},app:{appId:'APP_SECRET'}});
function fixture(logger) {
  const db = {
    collection: () => ({doc: () => ({})}),
    runTransaction: async () => {throw Error('VERY_SECRET_INTERNAL_DB_PATH');}
  };
  return createFirebaseV2GenerationCallable({
    onCall: (options, handler) => {assert.equal(options.enforceAppCheck, true);return handler;},
    HttpsError: FakeHttpsError, db, logger,
    planner:{plan:async()=>{throw Error('unexpected model call');}},
    writer:{generate:async()=>{throw Error('unexpected model call');}},
    verifier:{verify:async()=>{throw Error('unexpected model call');}}
  });
}

test('missing verified auth and App Check produce only safe metrics', async () => {
  const entries = [], handler = fixture(x => entries.push(x));
  const unauthorized = event(validRequest());
  delete unauthorized.auth;
  assert.equal((await handler(unauthorized)).error.code, 'UNAUTHENTICATED');
  const unchecked = event(validRequest());
  delete unchecked.app;
  assert.equal((await handler(unchecked)).error.code, 'PERMISSION_DENIED');
  assert.deepEqual(entries.map(x => x.reason), ['UNAUTHENTICATED', 'PERMISSION_DENIED']);
  assert.equal(JSON.stringify(entries).includes('USER_SECRET'), false);
  assert.equal(JSON.stringify(entries).includes('APP_SECRET'), false);
});

test('invalid input emits sanitized metric and HttpsError without secrets', async () => {
  const entries = [], handler = fixture(x => entries.push(x));
  await assert.rejects(handler(event({...validRequest(), ownerUid:'CHILD_SECRET'})),
    error => error.code === 'invalid-argument' && !error.message.includes('CHILD_SECRET'));
  assert.equal(entries.length, 1);
  assert.equal(entries[0].reason, 'INVALID_ARGUMENT');
  assert.equal(JSON.stringify(entries).includes('CHILD_SECRET'), false);
});

test('Admin failure is summarized without internal error strings', async () => {
  const entries = [], handler = fixture(x => entries.push(x));
  const result = await handler(event(validRequest()));
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].reason, 'TEMPORARILY_UNAVAILABLE');
  assert.equal(JSON.stringify(entries).includes('VERY_SECRET'), false);
});

test('telemetry transport failure does not affect rejection or response', async () => {
  const handler = fixture(() => {throw Error('logger failed');});
  const result = await handler(event(validRequest()));
  assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
  await assert.rejects(handler(event({invalid:'UNTRUSTED'})), e => e.code==='invalid-argument');
});


test('throwing SDK metadata never bypasses sanitized Callable error and telemetry', async () => {
  const entries = [], handler = fixture(x => entries.push(x));
  const failure = Object.defineProperty(new Error('SECRET_SDK_ERROR'), 'code', {
    get() { throw new Error('SECRET_THROWING_CODE_GETTER'); }
  });
  const input = event(validRequest());
  input.auth = Object.defineProperty({}, 'uid', {
    get() { throw failure; }
  });
  await assert.rejects(handler(input), error =>
    error.code === 'internal' &&
    error.message === 'Generation service temporarily unavailable');
  assert.deepEqual(entries.map(x => x.reason), ['INTERNAL']);
  assert.equal(JSON.stringify(entries).includes('SECRET'), false);
});

test('revoked Proxy SDK error never escapes Firebase Callable masking', async () => {
  const entries = [], handler = fixture(x => entries.push(x));
  const pair = Proxy.revocable(new Error('SECRET_PROXY'), {});
  pair.revoke();
  const input = event(validRequest());
  input.auth = Object.defineProperty({}, 'uid', {
    get() { throw pair.proxy; }
  });
  await assert.rejects(handler(input), error =>
    error.code === 'internal' &&
    error.message === 'Generation service temporarily unavailable');
  assert.deepEqual(entries.map(x => x.reason), ['INTERNAL']);
});
