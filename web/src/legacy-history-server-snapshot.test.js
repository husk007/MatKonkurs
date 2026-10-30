import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmedLegacyAttemptPage } from './legacy-history-server-snapshot.js';

const confirmed = () => ({ fromCache: false, hasPendingWrites: false });
function attempt(id = 'attempt-1', studentId = 'child-1', owner = 'parent') {
  return {ownerUserId: owner, payload: {attemptId: id, studentId}};
}
function page(rows = [attempt()], overrides = {}) {
  const docs = rows.map((data, i) => {
    const id = data?.payload?.attemptId || `attempt-${i}`;
    return {id, ref: {path: `attempts/${id}`}, metadata: confirmed(), data: () => data};
  });
  return {docs, size: docs.length, metadata: confirmed(), ...overrides};
}
function mustRefuse(snapshot, owner = 'parent') {
  assert.throws(() => confirmedLegacyAttemptPage(snapshot, owner), err =>
    err?.code === 'history/owner-review-required' &&
    !/private.pdf|secret-token|child-1/.test(err.message));
}

test('confirmed server pages return only correctly linked owner payloads', () => {
  const a = attempt('a');
  const b = attempt('b', 'child-2');
  assert.deepEqual(confirmedLegacyAttemptPage(page([a, b]), 'parent'), [a.payload, b.payload]);
  assert.deepEqual(confirmedLegacyAttemptPage(page([]), 'parent'), []);
});

test('query-level cache, pending writes and absent metadata are rejected', () => {
  for (const metadata of [
    {fromCache: true, hasPendingWrites: false},
    {fromCache: false, hasPendingWrites: true},
    {fromCache: false},
    undefined
  ]) mustRefuse(page([attempt()], {metadata}));
  mustRefuse(page([attempt()], {size: 2}));
});

test('all document metadata is checked before reading ANY document data', () => {
  for (const metadata of [
    {fromCache: true, hasPendingWrites: false},
    {fromCache: false, hasPendingWrites: true},
    {fromCache: false},
    undefined
  ]) {
    const snapshot = page([attempt('a'), attempt('b')]);
    let reads = 0;
    snapshot.docs[0].data = () => {reads++; return attempt('a');};
    snapshot.docs[1].metadata = metadata;
    mustRefuse(snapshot);
    assert.equal(reads, 0);
  }
});

test('a malformed document path, duplicate identity or missing accessor fails closed', () => {
  const malformed = page(); malformed.docs[0].ref.path = 'students/child-1/attempts/attempt-1';
  mustRefuse(malformed);
  const duplicate = page([attempt('a'), attempt('a')]);
  mustRefuse(duplicate);
  const noData = page(); delete noData.docs[0].data;
  mustRefuse(noData);
});

test('foreign owner, invalid envelopes and swapped attempt ids are never silently skipped', () => {
  mustRefuse(page([attempt('a', 'child-1', 'someone-else')]));
  mustRefuse(page([attempt('a'), {ownerUserId:'parent'}]));
  const swapped = page(); swapped.docs[0].data = () => attempt('another-id');
  mustRefuse(swapped);
  const emptyStudent = page(); emptyStudent.docs[0].data = () => attempt('attempt-1', '');
  mustRefuse(emptyStudent);
});

test('SDK errors and hostile getters are replaced by a neutral error', () => {
  const snapshot = page();
  snapshot.docs[0].data = () => {throw Error('private.pdf secret-token child-1');};
  mustRefuse(snapshot);
  const getter = page();
  getter.docs[0].data = () => Object.defineProperty({}, 'ownerUserId', {
    get() {throw Error('secret-token');}
  });
  mustRefuse(getter);
});

test('bounded 501st sentinel is accepted for later size gating, 502 is refused', () => {
  const rows = Array.from({length: 501}, (_, i) => attempt('attempt-' + i));
  assert.equal(confirmedLegacyAttemptPage(page(rows), 'parent').length, 501);
  mustRefuse(page([...rows, attempt('attempt-501')]));
});
