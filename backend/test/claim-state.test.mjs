import test from 'node:test';
import assert from 'node:assert/strict';
import {readGenerationClaimState} from '../src/lease-probe.mjs';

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

test('reads an accepted claim state only once', () => {
  let reads = 0;
  const claimed = {};
  Object.defineProperty(claimed, 'state', {get() {
    reads++;
    return reads === 1 ? 'claimed' : 'conflict';
  }});
  assert.equal(readGenerationClaimState(claimed), 'claimed');
  assert.equal(reads, 1);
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
