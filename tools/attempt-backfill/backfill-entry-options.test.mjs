import test from 'node:test';
import assert from 'node:assert/strict';
import {readBackfillEntryOptions} from './backfill-entry-options.mjs';

const valid = () => ({ownerUid: 'parent', legacyDocuments: [], existingV2Documents: []});

test('mandatory inputs are retained without evaluating arbitrary option code', () => {
  const options = {...valid(), adapter: null, write: false, approvals: null};
  const out = readBackfillEntryOptions(options);
  assert.equal(Object.getPrototypeOf(out), null);
  assert.deepEqual(Object.keys(out).sort(), Object.keys(options).sort());
  for (const key of Object.keys(options)) assert.equal(out[key], options[key]);
});

test('all valid inputs may use a null prototype', () => {
  const out = readBackfillEntryOptions(Object.assign(Object.create(null), valid()));
  assert.equal(out.ownerUid, 'parent');
});

test('optional inputs may be omitted', () => {
  const out = readBackfillEntryOptions(valid());
  assert.equal(Object.hasOwn(out, 'write'), false);
  assert.equal(Object.hasOwn(out, 'approvals'), false);
});

test('accessors in mandatory and optional options are never evaluated', () => {
  for (const key of [...Object.keys(valid()), 'adapter', 'write', 'approvals']) {
    const options = {...valid()};
    let called = 0;
    Object.defineProperty(options, key, {enumerable: true, get() {
      called++;
      throw new Error('secret diagnostic');
    }});
    assert.throws(() => readBackfillEntryOptions(options), /Invalid backfill options/);
    assert.equal(called, 0, key);
  }
});

test('unknown and symbol options are rejected without reading their values', () => {
  const extra = {...valid(), privateKey: 'secret'};
  assert.throws(() => readBackfillEntryOptions(extra), /Invalid backfill options/);
  const symbol = {[Symbol('secret')]: 'private', ...valid()};
  assert.throws(() => readBackfillEntryOptions(symbol), /Invalid backfill options/);
});

test('missing mandatory option is rejected, even with optional values', () => {
  const options = valid();
  delete options.existingV2Documents;
  options.write = true;
  assert.throws(() => readBackfillEntryOptions(options), /Invalid backfill options/);
});

test('arrays, null, functions, and class instances are rejected', () => {
  for (const options of [null, undefined, [], () => valid(), new (class Options {})()]) {
    assert.throws(() => readBackfillEntryOptions(options), /Invalid backfill options/);
  }
});

test('revoked proxies are rejected; proxy traps are not claimed to be sandboxed', () => {
  const {proxy, revoke} = Proxy.revocable(valid(), {});
  revoke();
  assert.throws(() => readBackfillEntryOptions(proxy));
});
