import test from 'node:test';
import assert from 'node:assert/strict';
import {readCompleteLegacyOwnerPage} from './legacy-history-complete-query.js';

const metadata = {fromCache: false, hasPendingWrites: false};
function makeDoc(id, payload, owner = 'parent') {
  return {id, ref: {path: 'attempts/' + id}, metadata,
    data: () => ({ownerUserId: owner, payload: {attemptId: id, studentId: 'pupil', ...payload}})};
}
function fixture(docs) {
  const calls = [];
  const sdk = {
    query: (...parts) => {calls.push(['query', parts]); return parts;},
    where: (...args) => {calls.push(['where', args]); return {filter: args};},
    limit: n => {calls.push(['limit', n]); return {limit: n};},
    getDocsFromServer: async parts => {
      calls.push(['server', parts]);
      return {docs, size: docs.length, metadata};
    }
  };
  return {sdk, calls};
}

test('owner-only server query includes pre-versioned documents without completedAt, sorted in memory', async () => {
  const {sdk, calls} = fixture([
    makeDoc('old', {}), makeDoc('new', {completedAt: '2026-11-01T00:00:00Z'})
  ]);
  const rows = await readCompleteLegacyOwnerPage({ownerUid: 'parent', attemptsCollection: 'attempts', ...sdk});
  assert.deepEqual(rows.map(x => x.attemptId), ['new', 'old']);
  assert.deepEqual(calls.map(x => x[0]), ['where', 'limit', 'query', 'server']);
  assert.deepEqual(calls[0][1], ['ownerUserId', '==', 'parent']);
  assert.equal(calls[1][1], 501);
});

test('a 501st row refuses rather than returning silently partial history', async () => {
  const {sdk} = fixture(Array.from({length: 501}, (_, i) => makeDoc('id-' + i, {})));
  await assert.rejects(() => readCompleteLegacyOwnerPage({
    ownerUid: 'parent', attemptsCollection: 'attempts', ...sdk
  }), {code: 'history/too-large'});
});

test('unconfirmed or foreign owner documents are rejected', async () => {
  const d = makeDoc('a', {});
  d.metadata = {fromCache: true, hasPendingWrites: false};
  await assert.rejects(() => readCompleteLegacyOwnerPage({
    ownerUid: 'parent', attemptsCollection: 'attempts', ...fixture([d]).sdk
  }));
  await assert.rejects(() => readCompleteLegacyOwnerPage({
    ownerUid: 'parent', attemptsCollection: 'attempts', ...fixture([makeDoc('a', {}, 'other')]).sdk
  }));
});

test('wrong arguments reject before any SDK callback', async () => {
  let called = false;
  await assert.rejects(() => readCompleteLegacyOwnerPage({
    ownerUid: '', attemptsCollection: 'attempts', query: () => {called = true;}
  }));
  assert.equal(called, false);
});

test('cross-timezone dates are sorted by actual instant, not timestamp text', async () => {
  const {sdk} = fixture([
    makeDoc('earlier', {completedAt: '2026-11-01T10:00:00+02:00'}),
    makeDoc('later', {completedAt: '2026-11-01T09:00:00Z'})
  ]);
  const rows = await readCompleteLegacyOwnerPage({ownerUid: 'parent', attemptsCollection: 'attempts', ...sdk});
  assert.deepEqual(rows.map(x => x.attemptId), ['later', 'earlier']);
});
