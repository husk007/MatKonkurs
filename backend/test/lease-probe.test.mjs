import test from 'node:test';
import assert from 'node:assert/strict';
import {hasValidGenerationLeaseId, readGenerationClaimLeaseId, probeActiveGenerationLease} from '../src/lease-probe.mjs';

const job = Object.freeze({ownerUid: 'owner-A', requestId: 'req-A', fingerprint: 'hash-A'});
const probe = (jobs, withinBudget = () => true, leaseId = 'lease-123') =>
  probeActiveGenerationLease(jobs, job, leaseId, withinBudget);

test('missing authoritative lease checker fails closed without billing', async () => {
  assert.equal(await probe({}), false);
  assert.equal(await probe(null), false);
  assert.equal(await probe({isActive: null}), false);
  assert.equal(await probe({isActive: true}), false);
});

test('only a strict true from the authoritative checker is accepted', async () => {
  for (const returned of [false, undefined, null, 1, 'true', {active: true}]) {
    assert.equal(await probe({isActive: async () => returned}), false);
  }
  assert.equal(await probe({isActive: async () => true}), true);
});

test('probe sends owner-scoped fingerprint, request and exact lease to the port', async () => {
  let seen;
  assert.equal(await probe({isActive: async context => {seen = context; return true;}}), true);
  assert.deepEqual(seen, {...job, leaseId: 'lease-123'});
  assert.equal(Object.hasOwn(job, 'leaseId'), false);
});

test('an already exhausted budget prevents a Firestore read', async () => {
  let reads = 0;
  assert.equal(await probe({isActive: async () => {reads++; return true;}}, () => false), false);
  assert.equal(reads, 0);
});

test('a budget consumed while awaiting Firestore prevents paid generation', async () => {
  let ticks = 0;
  assert.equal(await probe({isActive: async () => true}, () => ++ticks === 1), false);
  assert.equal(ticks, 2);
});

test('Firestore errors do not authorize lease or leak sensitive information', async () => {
  for (const error of [new Error('PRIVATE_PROJECT_ID'), 'PRIVATE_TOKEN']) {
    assert.equal(await probe({isActive: async () => {throw error;}}), false);
  }
});

test('a rejecting promise, throwing getter and revoked proxy fail closed', async () => {
  assert.equal(await probe({isActive: () => Promise.reject(Error('SECRET'))}), false);
  assert.equal(await probe(Object.defineProperty({}, 'isActive', {get() {throw Error('SECRET');}})), false);
  const {proxy, revoke} = Proxy.revocable({}, {});
  revoke();
  assert.equal(await probe(proxy), false);
});

test('invalid or throwing budget function cannot authorize model usage', async () => {
  assert.equal(await probe({isActive: async () => true}, null), false);
  assert.equal(await probe({isActive: async () => true}, () => {throw Error('CLOCK_FAILURE');}), false);
});

test('a claimed lease must have a bounded opaque ASCII token', async () => {
  for (const bad of [undefined, null, '', ' ', 'bad token', 'bad\n', 'bad\u200b', 'x'.repeat(129), 123, {}]) {
    let reads = 0;
    assert.equal(hasValidGenerationLeaseId(bad), false);
    assert.equal(await probeActiveGenerationLease({isActive: async () => {reads++; return true;}}, job, bad, () => true), false);
    assert.equal(reads, 0);
  }
  for (const good of ['lease-123', 'abc_def', 'b330c20a-c012-4fb1-9585-3e4cf46f8ba1'])
    assert.equal(hasValidGenerationLeaseId(good), true);
});


test('claim lease token must be an own valid field, not a prototype value', () => {
  const inherited = Object.create({leaseId: 'valid-inherited-lease'});
  inherited.state = 'claimed';
  assert.equal(readGenerationClaimLeaseId(inherited), null);
  let inheritedReads = 0;
  const dangerous = Object.create({get leaseId() {
    inheritedReads++;
    throw Error('PRIVATE_INHERITED_LEASE');
  }});
  dangerous.state = 'claimed';
  assert.equal(readGenerationClaimLeaseId(dangerous), null);
  assert.equal(inheritedReads, 0, 'never touch prototype getter');
  assert.equal(readGenerationClaimLeaseId({leaseId: 'valid-own_lease'}), 'valid-own_lease');
});

test('claim lease token is snapshotted once and malformed access fails closed', () => {
  for (const bad of [undefined, null, '', 42, 'bad token', 'bad\\n', 'lease\\u200b']) {
    assert.equal(readGenerationClaimLeaseId({leaseId: bad}), null);
  }
  let reads = 0;
  const changing = {state: 'claimed'};
  Object.defineProperty(changing, 'leaseId', {get() {
    reads++;
    return reads === 1 ? 'good-lease' : 'wrong-lease';
  }});
  assert.equal(readGenerationClaimLeaseId(changing), 'good-lease');
  assert.equal(reads, 1);
  const throws = {state: 'claimed'};
  Object.defineProperty(throws, 'leaseId', {get() {throw Error('PRIVATE_FIRESTORE_LEASE');}});
  assert.equal(readGenerationClaimLeaseId(throws), null);
  const {proxy, revoke} = Proxy.revocable({state: 'claimed', leaseId: 'valid-lease'}, {});
  revoke();
  assert.equal(readGenerationClaimLeaseId(proxy), null);
});
