import test from 'node:test';
import assert from 'node:assert/strict';
import {probeActiveGenerationLease} from '../src/lease-probe.mjs';

const job = Object.freeze({ownerUid:'parent',requestId:'request',fingerprint:'digest'});
const probe = jobs => probeActiveGenerationLease(jobs, job, 'lease-123', () => true);

test('valid own callable port is invoked once with pinned identity and receiver', async () => {
  let calls = 0;
  const jobs = {async isActive(argument) {
    calls++;
    assert.equal(this, jobs);
    assert.deepEqual(argument, {...job,leaseId:'lease-123'});
    return true;
  }};
  assert.equal(await probe(jobs), true);
  assert.equal(calls, 1);
});

test('inherited, hidden or nonfunction lease probes never grant authorization', async () => {
  let calls = 0;
  const prototype = {isActive:async () => {calls++; return true;}};
  assert.equal(await probe(Object.create(prototype)), false);
  const hidden = {};
  Object.defineProperty(hidden, 'isActive', {enumerable:false,value:async()=>{calls++;return true;}});
  assert.equal(await probe(hidden), false);
  assert.equal(await probe({isActive:true}), false);
  assert.equal(calls,0);
});

test('own accessor cannot execute or swap the authoritative checker', async () => {
  let getterReads = 0, calls = 0;
  const jobs = {};
  Object.defineProperty(jobs, 'isActive', {enumerable:true,get() {
    getterReads++;
    return async () => {calls++;return true;};
  }});
  assert.equal(await probe(jobs), false);
  assert.equal(getterReads,0);
  assert.equal(calls,0);
});

test('Proxy traps and revoked Proxy never run on the lease port', async () => {
  let traps = 0;
  const proxy = new Proxy({isActive:async()=>true}, {
    get(_target,key) { if (key==='isActive') traps++; throw Error('SECRET'); },
    getPrototypeOf() {traps++; throw Error('SECRET');},
    getOwnPropertyDescriptor() {traps++; throw Error('SECRET');}
  });
  assert.equal(await probe(proxy),false);
  assert.equal(traps,0);
  const revocable = Proxy.revocable({isActive:async()=>true}, {});
  revocable.revoke();
  assert.equal(await probe(revocable.proxy),false);
});

test('null prototype plain ports work and exhausted budgets skip reads', async () => {
  const jobs = Object.assign(Object.create(null), {isActive:async()=>true});
  assert.equal(await probe(jobs),true);
  let reads=0;
  const budgetPort = new Proxy({}, {get() {reads++;throw Error('SECRET');}});
  assert.equal(await probeActiveGenerationLease(budgetPort,job,'lease-123',()=>false),false);
  assert.equal(reads,0);
});
