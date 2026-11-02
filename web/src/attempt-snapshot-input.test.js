import test from 'node:test';
import assert from 'node:assert/strict';
import {collectCompleteOwnerAttemptSnapshots} from './attempt-snapshot-pages.js';

const base = () => ({
  ownerUid: 'parent',
  sessionIsCurrent: () => true,
  fetchLegacyPage: async () => ({rows: [], hasMore: false}),
  fetchVersionedPage: async () => ({rows: [], hasMore: false})
});
const denied = async (options) => assert.rejects(
  () => collectCompleteOwnerAttemptSnapshots(options),
  error => error?.code === 'attempt/snapshot-incomplete' &&
    !/private|token|Sources/i.test(error.message)
);

test('a throwing page-budget getter cannot leak source paths or execute', async () => {
  let accessed = 0, reads = 0;
  const options = base();
  options.fetchLegacyPage = async () => {reads++; return {rows:[], hasMore:false};};
  Object.defineProperty(options, 'maxPagesPerSource', {
    enumerable: true, get() {accessed++; throw Error('private token /Sources/pupil.pdf');}
  });
  await denied(options);
  assert.equal(accessed, 0);
  assert.equal(reads, 0);
});

test('required callback and account getters do not execute', async () => {
  for (const key of ['ownerUid', 'sessionIsCurrent', 'fetchLegacyPage', 'fetchVersionedPage']) {
    let accessed = 0, reads = 0;
    const options = base();
    options.fetchLegacyPage = async () => {reads++; return {rows:[],hasMore:false};};
    Object.defineProperty(options, key, {
      enumerable: true, get() {accessed++; throw Error('private key /Sources');}
    });
    await denied(options);
    assert.equal(accessed, 0);
    assert.equal(reads, 0);
  }
});

test('non-enumerable and inherited required fields fail closed', async () => {
  const hidden = base();
  Object.defineProperty(hidden, 'ownerUid', {value:'parent',enumerable:false});
  await denied(hidden);
  const inherited = Object.assign(Object.create({ownerUid:'parent'}), base());
  delete inherited.ownerUid;
  await denied(inherited);
});

test('legitimate frozen and null-prototype options preserve complete reads', async () => {
  for (const options of [Object.freeze(base()), Object.assign(Object.create(null), base())]) {
    const result = await collectCompleteOwnerAttemptSnapshots(options);
    assert.deepEqual(result,{legacyDocuments:[],versionedDocuments:[]});
  }
});

test('undefined optional page limit retains default and unrelated getters are ignored', async () => {
  let accessed = 0;
  const options = {...base(), maxPagesPerSource: undefined};
  Object.defineProperty(options, 'unrelated', {
    enumerable: true, get() {accessed++; throw Error('private token');}
  });
  const result = await collectCompleteOwnerAttemptSnapshots(options);
  assert.deepEqual(result,{legacyDocuments:[],versionedDocuments:[]});
  assert.equal(accessed,0);
});

test('invalid primitive, array and revoked Proxy options sanitize failures', async () => {
  for (const value of [null, 5, [], 'private']) await denied(value);
  const revoked=Proxy.revocable(base(),{});
  revoked.revoke();
  await denied(revoked.proxy);
});
