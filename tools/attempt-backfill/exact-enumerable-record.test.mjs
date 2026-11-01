import test from 'node:test';
import assert from 'node:assert/strict';
import {hasExactEnumerableOwnDataFields as exact} from './exact-enumerable-record.mjs';

const fields = ['ownerUserId', 'payload'];
test('plain records and null-prototype exports keep every required field', () => {
  assert.equal(exact({ownerUserId:'parent',payload:{}}, fields), true);
  assert.equal(exact(Object.assign(Object.create(null),
    {ownerUserId:'parent',payload:{}}), fields), true);
});
test('non-enumerable required fields cannot be silently dropped by structuredClone', () => {
  for (const key of fields) {
    const value = {ownerUserId:'parent',payload:{}};
    Object.defineProperty(value,key,{value:value[key],enumerable:false});
    assert.equal(exact(value,fields), false);
    assert.equal(Object.hasOwn(structuredClone(value),key), false);
  }
});
test('getters and setters never run during validation', () => {
  let calls = 0;
  for (const key of fields) {
    const value = {ownerUserId:'parent',payload:{}};
    Object.defineProperty(value,key,{enumerable:true,
      get(){calls++;throw Error('private');},set(_x){calls++;}});
    assert.equal(exact(value,fields), false);
  }
  assert.equal(calls,0);
});
test('unexpected fields and symbols are refused', () => {
  const extra={ownerUserId:'parent',payload:{},correctAnswer:'private'};
  assert.equal(exact(extra,fields),false);
  const symbolic={ownerUserId:'parent',payload:{}};
  symbolic[Symbol('private')]='token';
  assert.equal(exact(symbolic,fields),false);
  const missing={ownerUserId:'parent'};
  assert.equal(exact(missing,fields),false);
});
test('proxies are refused without running traps, even after revocation', () => {
  let calls=0;
  const value={ownerUserId:'parent',payload:{}};
  const evil=new Proxy(value,{ownKeys(){calls++;throw Error('private');},
    getPrototypeOf(){calls++;throw Error('private');}});
  assert.equal(exact(evil,fields),false);
  const revoked=Proxy.revocable(value,{});
  revoked.revoke();
  assert.equal(exact(revoked.proxy,fields),false);
  assert.equal(calls,0);
});
test('inherited, array, Date and scalar records are rejected', () => {
  for (const input of [Object.assign(Object.create({ownerUserId:'parent'}),{payload:{}}),
    [],new Date(),null,'abc',42]) assert.equal(exact(input,fields),false);
});
