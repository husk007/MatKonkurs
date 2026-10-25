import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyProviderFailure, sanitizeProviderFailure} from '../src/provider-error-classifier.mjs';

const wrapped = cause => new TypeError('fetch failed, https://private.example/key', {cause});

function assertSanitized(value, expected) {
  const result = sanitizeProviderFailure(value);
  if (expected === null) {
    assert.equal(result.constructor, TypeError);
    assert.equal(result.code, undefined);
    assert.equal(result.message, 'Model request failed');
  } else {
    assert.equal(result.constructor, Error);
    assert.equal(result.code, expected);
    assert.equal(result.message, 'Model provider temporarily unavailable');
  }
  assert.equal(JSON.stringify(result).includes('private.example'), false);
  assert.equal(result.message.includes('key'), false);
}

test('direct SDK HTTP and gRPC transient statuses retain retry semantics', () => {
  for (const [details, expected] of [
    [{status: 429}, 'RATE_LIMITED'], [{code: 8}, 'RATE_LIMITED'],
    [{code: 'RESOURCE_EXHAUSTED'}, 'RATE_LIMITED'],
    [{statusCode: '14'}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 408}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 500}, 'TEMPORARILY_UNAVAILABLE'],
    [{status: 503}, 'TEMPORARILY_UNAVAILABLE']
  ]) assertSanitized(Object.assign(new Error('SECRET_KEY'), details), expected);
});

test('wrapped Node fetch/SDK errors remain retryable without leaking diagnostics', () => {
  for (const code of ['ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'ENETUNREACH',
    'EHOSTUNREACH', 'ECONNREFUSED', 'UND_ERR_CONNECT_TIMEOUT']) {
    assertSanitized(wrapped(Object.assign(new Error('PRIVATE_TOKEN'), {code})),
      'TEMPORARILY_UNAVAILABLE');
  }
  assertSanitized(wrapped(new Error('inner', {
    cause: Object.assign(new Error('lost network'), {status: 429})
  })), 'RATE_LIMITED');
});

test('explicit permanent HTTP, gRPC and auth failures remain nonretryable', () => {
  for (const code of [400, 401, 403, 404, 422, 3, 7, 16, 'INVALID_ARGUMENT',
    'UNAUTHENTICATED', 'PERMISSION_DENIED']) {
    assertSanitized({code, cause: {code: 'ETIMEDOUT'}}, null);
  }
  assertSanitized({status: 403, cause: {status: 429}}, null);
});

test('invalid, arbitrary and cyclic cause chains fail closed', () => {
  const self = {code: 'UNKNOWN'}; self.cause = self;
  const deep = {cause: {cause: {cause: {cause: {code: 429}}}}};
  for (const value of [null, {}, new Error('network'), {code: '429 error'},
    {code: {toString: () => '429'}}, {status: NaN}, self, deep]) {
    assert.equal(classifyProviderFailure(value), null);
    assertSanitized(value, null);
  }
});

test('closest explicit provider status controls nested classification', () => {
  assertSanitized({status: 503, cause: {code: 401}}, 'TEMPORARILY_UNAVAILABLE');
  assertSanitized({status: 401, cause: {code: 'RESOURCE_EXHAUSTED'}}, null);
  assertSanitized({status: '429', cause: {status: 503}}, 'RATE_LIMITED');
});

test('throwing status/code accessors fail closed without leaking provider errors', () => {
  const secret = new Error('PRIVATE_PROVIDER_TOKEN');
  const brokenStatus = {
    get status() { throw secret; },
    cause: {code: 'ETIMEDOUT'}
  };
  const brokenCode = {
    status: 429,
    get code() { throw secret; }
  };
  for (const failure of [brokenStatus, brokenCode]) {
    assert.equal(classifyProviderFailure(failure), null);
    assertSanitized(failure, null);
  }
});

test('throwing cause accessor and revoked Proxy fail closed', () => {
  const secret = new Error('PRIVATE_PROVIDER_TOKEN');
  const brokenCause = {get cause() { throw secret; }};
  const revocable = Proxy.revocable({status: 503}, {});
  revocable.revoke();
  for (const failure of [brokenCause, revocable.proxy]) {
    assert.equal(classifyProviderFailure(failure), null);
    assertSanitized(failure, null);
  }
});
