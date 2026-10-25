import test from 'node:test';
import assert from 'node:assert/strict';
import {isInvalidArgumentFailure} from '../src/callable-error-code.mjs';

test('the trusted invalid-argument code remains identifiable', () => {
  const error = new TypeError('Invalid generator request');
  error.code = 'invalid-argument';
  assert.equal(isInvalidArgumentFailure(error), true);
});

test('other exceptions cannot be mistaken for request validation failures', () => {
  assert.equal(isInvalidArgumentFailure(new Error('provider secrets')), false);
  assert.equal(isInvalidArgumentFailure({code: 'permission-denied'}), false);
  assert.equal(isInvalidArgumentFailure({code: 400}), false);
  assert.equal(isInvalidArgumentFailure(null), false);
  assert.equal(isInvalidArgumentFailure(undefined), false);
  assert.equal(isInvalidArgumentFailure('invalid-argument'), false);
});

test('a throwing SDK code getter does not escape the sanitized error boundary', () => {
  const error = Object.defineProperty(new Error('private SDK context'), 'code', {
    get() { throw new Error('SECRET_INTERNAL_PATH'); }
  });
  assert.equal(isInvalidArgumentFailure(error), false);
});

test('a throwing Proxy get trap fails closed', () => {
  const error = new Proxy(new Error('private'), {
    get() { throw new Error('SECRET_PROXY_VALUE'); }
  });
  assert.equal(isInvalidArgumentFailure(error), false);
});

test('a revoked Proxy fails closed', () => {
  const pair = Proxy.revocable(new Error('private'), {});
  pair.revoke();
  assert.equal(isInvalidArgumentFailure(pair.proxy), false);
});

test('only the code is accessed, never message, cause or stack', () => {
  const error = {code: 'invalid-argument'};
  for (const name of ['message', 'cause', 'stack']) {
    Object.defineProperty(error, name, {
      get() { throw new Error('SECRET_' + name); }
    });
  }
  assert.equal(isInvalidArgumentFailure(error), true);
});
