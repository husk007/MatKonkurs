import test from 'node:test';
import assert from 'node:assert/strict';
import {readGenerationClaimState, readGenerationClaimRetryDelay} from '../src/lease-probe.mjs';

test('recognizes the five documented claim states', () => {
  for (const state of ['conflict', 'rate_limited', 'pending', 'done', 'claimed'])
    assert.equal(readGenerationClaimState({state}), state);
});

test('rejects missing, inherited and malformed states', () => {
  for (const claim of [undefined, null, 3, 'claimed', {},
    Object.create({state: 'claimed'}), {state: true}, {state: new String('claimed')},
    {state: 'CLAIMED'}, {state: 'claimed '}, {state: 'unknown'}]) {
    assert.equal(readGenerationClaimState(claim), null);
  }
});

test('claim state accessors fail closed without executing', () => {
  let reads = 0;
  const claimed = {};
  Object.defineProperty(claimed, 'state', {get() {
    reads++;
    return reads === 1 ? 'claimed' : 'conflict';
  }});
  assert.equal(readGenerationClaimState(claimed), null);
  assert.equal(reads, 0);
});

test('rejects getters that throw and revoked proxies without diagnostics', () => {
  const throwing = Object.defineProperty({}, 'state', {get() {
    throw Error('PRIVATE_FIRESTORE_DETAILS');
  }});
  assert.equal(readGenerationClaimState(throwing), null);
  const {proxy, revoke} = Proxy.revocable({state: 'claimed'}, {});
  revoke();
  assert.equal(readGenerationClaimState(proxy), null);
});

test('reads valid quota retry hints and bounds invalid metadata', () => {
  for (const delay of [1, 39, 3600]) {
    assert.equal(readGenerationClaimRetryDelay({retryAfterSeconds: delay}), delay);
  }
  for (const claim of [null, undefined, 3, {}, Object.create({retryAfterSeconds: 12}),
    {retryAfterSeconds: 0}, {retryAfterSeconds: -1}, {retryAfterSeconds: 3601},
    {retryAfterSeconds: '39'}, {retryAfterSeconds: NaN}, {retryAfterSeconds: Infinity}]) {
    assert.equal(readGenerationClaimRetryDelay(claim), 3600);
  }
});

test('quota retry hint accessors never execute', () => {
  let reads = 0;
  const claim = {state: 'rate_limited'};
  Object.defineProperty(claim, 'retryAfterSeconds', {get() {
    reads++;
    return reads === 1 ? 39 : 99999;
  }});
  assert.equal(readGenerationClaimRetryDelay(claim), 3600);
  assert.equal(reads, 0);
});

test('quota retry accessor failures never escape with private diagnostics', () => {
  const throwing = Object.defineProperty({state: 'rate_limited'}, 'retryAfterSeconds', {get() {
    throw Error('PRIVATE_FIRESTORE_DETAILS');
  }});
  assert.equal(readGenerationClaimRetryDelay(throwing), 3600);
  const {proxy, revoke} = Proxy.revocable({retryAfterSeconds: 39}, {});
  revoke();
  assert.equal(readGenerationClaimRetryDelay(proxy), 3600);
});
