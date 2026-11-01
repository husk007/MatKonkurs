import test from 'node:test';
import assert from 'node:assert/strict';
import {readBackfillEntryOptions} from './backfill-entry-options.mjs';
import {readAdminEntryOptions} from './admin-entry-options.mjs';

function forbiddenProxy(value) {
  const traps = {get: 0, getPrototypeOf: 0, ownKeys: 0, getOwnPropertyDescriptor: 0};
  const handler = Object.fromEntries(Object.keys(traps).map(key => [key, () => {
    traps[key]++;
    throw Error('secret: malicious proxy trap');
  }]));
  return {proxy: new Proxy(value, handler), traps};
}

function noTrapCalled(traps) {
  assert.deepEqual(Object.values(traps), [0, 0, 0, 0]);
}

const validBackfill = () => ({ownerUid: 'parent', legacyDocuments: [], existingV2Documents: []});

test('backfill rejects a proxied option bag before executing any proxy trap', () => {
  const {proxy, traps} = forbiddenProxy(validBackfill());
  assert.throws(() => readBackfillEntryOptions(proxy), /Invalid backfill options/);
  noTrapCalled(traps);
});

test('backfill rejects each proxied export array without executing traps', () => {
  for (const field of ['legacyDocuments', 'existingV2Documents']) {
    const {proxy, traps} = forbiddenProxy([]);
    assert.throws(() => readBackfillEntryOptions({...validBackfill(), [field]: proxy}),
      /Invalid backfill options/);
    noTrapCalled(traps);
  }
});

test('backfill rejects revoked proxies without executing traps', () => {
  const options = Proxy.revocable(validBackfill(), {});
  options.revoke();
  assert.throws(() => readBackfillEntryOptions(options.proxy), /Invalid backfill options/);
  for (const field of ['legacyDocuments', 'existingV2Documents']) {
    const arr = Proxy.revocable([], {});
    arr.revoke();
    assert.throws(() => readBackfillEntryOptions({...validBackfill(), [field]: arr.proxy}),
      /Invalid backfill options/);
  }
});

test('backfill still accepts plain arrays and null-prototype options', () => {
  const values = readBackfillEntryOptions(Object.assign(Object.create(null), validBackfill()));
  assert.equal(values.ownerUid, 'parent');
  assert.deepEqual(values.legacyDocuments, []);
});

test('admin entry rejects proxy options without executing traps', () => {
  const {proxy, traps} = forbiddenProxy({db: {}});
  assert.throws(() => readAdminEntryOptions(proxy, ['db']), /Invalid operator options/);
  noTrapCalled(traps);
});

test('admin entry rejects revoked proxies and still accepts plain null-prototype values', () => {
  const evil = Proxy.revocable({db:{}}, {});
  evil.revoke();
  assert.throws(() => readAdminEntryOptions(evil.proxy, ['db']), /Invalid operator options/);
  const db = {};
  assert.equal(readAdminEntryOptions(Object.assign(Object.create(null), {db}), ['db']).db, db);
});
