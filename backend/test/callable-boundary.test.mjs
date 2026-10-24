import test from 'node:test';
import assert from 'node:assert/strict';
import { createCallableBoundary } from '../src/callable-boundary.mjs';
import { makeGeneratorError } from '../../shared/generator-protocol.mjs';

const request = () => ({
  schemaVersion: '1.0', requestId: 'req_backend_2026_AAAAA1',
  contestId: 'kangur', editionId: '2026', grade: 3, category: 'Maluch',
  stage: null, mode: 'practice', difficulty: 'mixed',
  profileVersion: 'kangur-2026-v1', executionMode: 'online'
});
const verified = data => ({
  data, auth: {uid: 'owner-123'}, app: {appId: '1:123:android:abc'}
});

test('requires a trusted generator dependency', () => {
  assert.throws(() => createCallableBoundary(), /Trusted generator/);
});

test('invalid callable payload fails closed without invoking generation', async () => {
  let called = false;
  const handler = createCallableBoundary({generate: async () => {called = true;}});
  await assert.rejects(handler(verified({...request(), extra: 'forbidden'})), error =>
    error.code === 'invalid-argument' && !error.message.includes('extra'));
  assert.equal(called, false);
});

test('coercible non-string identifiers fail at Callable before generation', async () => {
  let called = 0;
  const handler = createCallableBoundary({generate: async () => {called++;}});
  for (const payload of [
    {...request(), requestId: 123456789012},
    {...request(), requestId: {toString: () => request().requestId}},
    {...request(), contestId: {toString: () => request().contestId}}
  ]) {
    await assert.rejects(handler(verified(payload)), error =>
      error.code === 'invalid-argument' && error.message === 'Invalid generator request');
  }
  assert.equal(called, 0);
});

test('missing authenticated identity is rejected before generation', async () => {
  let called = false;
  const handler = createCallableBoundary({generate: async () => {called = true;}});
  const event = verified(request());
  delete event.auth;
  assert.equal((await handler(event)).error.code, 'UNAUTHENTICATED');
  assert.equal(called, false);
});

test('missing or consumed App Check context is rejected before generation', async () => {
  let called = false;
  const handler = createCallableBoundary({generate: async () => {called = true;}});
  const event = verified(request());
  delete event.app;
  assert.equal((await handler(event)).error.code, 'PERMISSION_DENIED');
  event.app = {appId: '1:123:android:abc', alreadyConsumed: true};
  assert.equal((await handler(event)).error.code, 'PERMISSION_DENIED');
  assert.equal(called, false);
});

test('verified callable passes only server-derived owner and validated request', async () => {
  const r = request();
  const seen = [];
  const handler = createCallableBoundary({generate: async x => {
    seen.push(x);
    return makeGeneratorError(r, 'PROFILE_NOT_FOUND');
  }});
  const result = await handler(verified(r));
  assert.equal(result.error.code, 'PROFILE_NOT_FOUND');
  assert.deepEqual(seen, [{ownerUid:'owner-123',appCheckVerified:true,request:r}]);
});

test('provider errors and malformed service responses cannot leak to client', async () => {
  const r = request();
  for (const generate of [
    async () => {throw Error('PRIVATE_ADMIN_SERVICE_ACCOUNT');},
    async () => ({status:'ok', privateAnswerKey: 'SECRET_KEY'})
  ]) {
    const result = await createCallableBoundary({generate})(verified(r));
    assert.equal(result.error.code, 'TEMPORARILY_UNAVAILABLE');
    assert.equal(JSON.stringify(result).includes('PRIVATE_'), false);
    assert.equal(JSON.stringify(result).includes('SECRET_KEY'), false);
  }
});

test('client-supplied auth, app and owner fields are rejected instead of trusted', async () => {
  let calls = 0;
  const handler = createCallableBoundary({generate: async () => {calls += 1;}});
  for (const extra of [
    {ownerUid: 'attacker'},
    {auth: {uid: 'attacker'}},
    {app: {appId: 'fake-app'}}
  ]) {
    await assert.rejects(handler(verified({...request(), ...extra})), error =>
      error.code === 'invalid-argument');
  }
  assert.equal(calls, 0);
});

test('callable does not treat data payload as a verified context', async () => {
  let calls = 0;
  const handler = createCallableBoundary({generate: async () => {calls += 1;}});
  const payload = {...request()};
  const result = await handler({data: payload, auth: null, app: null});
  assert.equal(result.status, 'error');
  assert.equal(result.error.code, 'UNAUTHENTICATED');
  assert.equal(calls, 0);
});
