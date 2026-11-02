import test from 'node:test';
import assert from 'node:assert/strict';
import {readGenerationClaimLeaseId, readGenerationClaimState,
  readGenerationClaimRetryDelay, probeActiveGenerationLease} from '../src/lease-probe.mjs';

test('ordinary and null-prototype claim envelopes remain supported', async () => {
  const plain = {state: 'claimed', leaseId: 'abc-123', retryAfterSeconds: 39};
  const nullProto = Object.assign(Object.create(null), plain);
  const frozen = Object.freeze({...plain});
  for (const claim of [plain, nullProto, frozen]) {
    assert.equal(readGenerationClaimState(claim), 'claimed');
    assert.equal(readGenerationClaimLeaseId(claim), 'abc-123');
    assert.equal(readGenerationClaimRetryDelay(claim), 39);
  }
  assert.equal(await probeActiveGenerationLease({isActive: async () => true},
    {ownerUid:'parent', requestId:'request', fingerprint:'digest'},
    readGenerationClaimLeaseId(plain), () => true), true);
});

test('own lease accessor must not execute or authorize paid work', () => {
  let reads = 0;
  const claim = {state: 'claimed'};
  Object.defineProperty(claim, 'leaseId', {enumerable: true, get() {
    reads++;
    return 'fabricated-lease';
  }});
  assert.equal(readGenerationClaimLeaseId(claim), null);
  assert.equal(reads, 0);
});

test('claim state accessor cannot grant claimed/done or rate_limited', () => {
  let reads = 0;
  const claim = {};
  Object.defineProperty(claim, 'state', {enumerable: true, get() {
    reads++;
    return 'claimed';
  }});
  assert.equal(readGenerationClaimState(claim), null);
  assert.equal(reads, 0);
});

test('retry hint accessor never runs and falls back to conservative delay', () => {
  let reads = 0;
  const claim = {state: 'rate_limited'};
  Object.defineProperty(claim, 'retryAfterSeconds', {enumerable: true, get() {
    reads++;
    return 15;
  }});
  assert.equal(readGenerationClaimRetryDelay(claim), 3600);
  assert.equal(reads, 0);
});

test('Proxy traps are never invoked by any claim field reader', () => {
  let traps = 0;
  const proxy = new Proxy({state:'claimed', leaseId:'fabricated', retryAfterSeconds:5}, {
    get() {traps++; throw Error('PRIVATE');},
    getOwnPropertyDescriptor() {traps++; throw Error('PRIVATE');},
    getPrototypeOf() {traps++; throw Error('PRIVATE');}
  });
  assert.equal(readGenerationClaimState(proxy), null);
  assert.equal(readGenerationClaimLeaseId(proxy), null);
  assert.equal(readGenerationClaimRetryDelay(proxy), 3600);
  assert.equal(traps, 0);
  const revoked = Proxy.revocable({state:'claimed',leaseId:'fabricated',retryAfterSeconds:5}, {});
  revoked.revoke();
  assert.equal(readGenerationClaimState(revoked.proxy), null);
  assert.equal(readGenerationClaimLeaseId(revoked.proxy), null);
  assert.equal(readGenerationClaimRetryDelay(revoked.proxy), 3600);
});

test('hidden own fields and class instances cannot authorize claim state or lease', () => {
  class Claim {
    constructor() {this.state = 'claimed'; this.leaseId='abc-123'; this.retryAfterSeconds=20;}
  }
  const claim = {};
  Object.defineProperties(claim, {
    state: {value:'claimed'}, leaseId:{value:'abc-123'}, retryAfterSeconds:{value:20}
  });
  for (const value of [claim, new Claim()]) {
    assert.equal(readGenerationClaimState(value), null);
    assert.equal(readGenerationClaimLeaseId(value), null);
    assert.equal(readGenerationClaimRetryDelay(value), 3600);
  }
});
