import test from 'node:test';
import assert from 'node:assert/strict';
import {readTransientGeneratorCode} from '../src/provider-error-classifier.mjs';

test('only explicitly sanitized generation retry codes are accepted', () => {
  for (const [failure, expected] of [
    [{code: 'RATE_LIMITED'}, 'RATE_LIMITED'],
    [Object.assign(new Error('private'), {code: 'TEMPORARILY_UNAVAILABLE'}), 'TEMPORARILY_UNAVAILABLE'],
    [{code: 'INTERNAL'}, null], [{code: '429'}, null],
    [{code: 429}, null], [{code: new String('RATE_LIMITED')}, null],
    [null, null], ['RATE_LIMITED', null], [undefined, null]
  ]) assert.equal(readTransientGeneratorCode(failure), expected);
});

test('throwing accessors and revoked Proxies are treated as unknown', () => {
  const secret = new Error('PRIVATE_PROVIDER_KEY');
  const broken = {get code() {throw secret;}};
  const revoked = Proxy.revocable({code: 'RATE_LIMITED'}, {});
  revoked.revoke();
  assert.equal(readTransientGeneratorCode(broken), null);
  assert.equal(readTransientGeneratorCode(revoked.proxy), null);
});

test('transient error metadata is inspected exactly once', () => {
  let reads = 0;
  const error = {get code() {reads++; return reads === 1 ? 'RATE_LIMITED' : 'INTERNAL';}};
  assert.equal(readTransientGeneratorCode(error), 'RATE_LIMITED');
  assert.equal(reads, 1);
});
