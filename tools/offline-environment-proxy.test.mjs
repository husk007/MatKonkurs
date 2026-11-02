import test from 'node:test';
import assert from 'node:assert/strict';
import {offlineChildEnvironment} from './offline-environment.mjs';

function proxyWithReflectionTraps(counter) {
  return new Proxy({PATH:'/trusted/bin', NPM_TOKEN:'private'}, {
    ownKeys() {counter.calls++; throw new Error('private trap');},
    getOwnPropertyDescriptor() {counter.calls++; throw new Error('private descriptor');},
    getPrototypeOf() {counter.calls++; throw new Error('private prototype');}
  });
}

test('rejects hostile Proxy environment before any reflection trap', () => {
  const counter = {calls:0};
  assert.throws(() => offlineChildEnvironment(proxyWithReflectionTraps(counter)),
    /Invalid offline parent environment/);
  assert.equal(counter.calls, 0);
});

test('rejects transparent Proxy environment without enumerating its credentials', () => {
  const counter = {calls:0};
  const proxy = new Proxy({PATH:'/bin', NPM_TOKEN:'secret'}, {
    ownKeys(target) {counter.calls++; return Reflect.ownKeys(target);}
  });
  assert.throws(() => offlineChildEnvironment(proxy), /Invalid offline parent environment/);
  assert.equal(counter.calls, 0);
});

test('rejects revoked Proxy before native property enumeration', () => {
  const {proxy, revoke} = Proxy.revocable({LANG:'C'}, {});
  revoke();
  assert.throws(() => offlineChildEnvironment(proxy), /Invalid offline parent environment/);
});

test('accepts actual process.env and plain/null-prototype safe inputs', () => {
  const real = offlineChildEnvironment(process.env);
  assert.ok(real && typeof real === 'object');
  const input = Object.assign(Object.create(null), {PATH:'/usr/bin', LANG:'C', NPM_TOKEN:'secret'});
  assert.deepEqual(offlineChildEnvironment(input), {PATH:'/usr/bin', LANG:'C'});
});
