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

test('private keys and uncontracted fields never reach WWW history, even in later rows', () => {
  for (const field of ['correctAnswer', 'solution', 'fullSolution', 'rubric', 'sourcePdf', 'studentName']) {
    const tainted = attempt('b');
    tainted.payload[field] = 'secret-token';
    mustRefuse(page([attempt('a'), tainted]));
  }
  const extraEnvelope = attempt(); extraEnvelope.privateAnswerKey = 'secret-token';
  mustRefuse(page([extraEnvelope]));
  const hidden = attempt(); Object.defineProperty(hidden.payload, 'solution', {value:'secret-token'});
  mustRefuse(page([hidden]));
});

test('unknown ranking key fields and nested private objects are refused', () => {
  const nested = attempt(); nested.payload.rankingKey = {contestId: 'kangur', rubric: 'secret-token'};
  mustRefuse(page([nested]));
  const scalar = attempt(); scalar.payload.testId = {solution: 'secret-token'};
  mustRefuse(page([scalar]));
  const symbol = attempt(); symbol.payload[Symbol('solution')] = 'secret-token';
  mustRefuse(page([symbol]));
});

test('accessors cannot execute and cause neutral rejection', () => {
  let calls = 0;
  const tainted = attempt();
  Object.defineProperty(tainted.payload, 'solution', {enumerable: true, get() {calls++; throw Error('secret-token');}});
  mustRefuse(page([tainted]));
  assert.equal(calls, 0);
  const nested = attempt(); nested.payload.rankingKey = {contestId:'kangur'};
  Object.defineProperty(nested.payload.rankingKey, 'grade', {enumerable:true, get() {calls++; throw Error('secret-token');}});
  mustRefuse(page([nested]));
  assert.equal(calls, 0);
});

test('canonical Attempt v1 scalars and ranking key remain intact but detached', () => {
  const row = attempt();
  row.payload = {
    schemaVersion:'1.0', attemptId:'attempt-1', studentId:'child-1', testId:'test-1',
    rankingKey:{schemaVersion:'1.0', contestId:'kangur', editionId:'2026', grade:4, category:null,
      stage:null, mode:'full', scoringModel:'kangur-v1', profileVersion:'kangur-2026-v1'},
    startPoints:0, earnedPoints:12, totalPoints:12, maxPoints:20, percentage:60,
    correctCount:3, wrongCount:2, skippedCount:0, totalQuestions:5,
    durationSeconds:800, completedAt:'2026-10-31T00:00:00Z', isDemoOffline:false,
    rankingEligible:false, source:'shared-v1'
  };
  const [output] = confirmedLegacyAttemptPage(page([row]), 'parent');
  assert.deepEqual(output, row.payload);
  assert.notStrictEqual(output, row.payload);
  assert.notStrictEqual(output.rankingKey, row.payload.rankingKey);
  row.payload.rankingKey.grade = 9;
  row.payload.totalPoints = 999;
  assert.equal(output.rankingKey.grade, 4);
  assert.equal(output.totalPoints, 12);
});


test('active legacy pages reject invalid present fields and incomplete declared v1', () => {
  const incomplete = attempt();
  incomplete.payload.schemaVersion = '1.0';
  mustRefuse(page([incomplete]));
  for (const changes of [
    {percentage: 101},
    {durationSeconds: -1},
    {completedAt: '2026-02-30T10:00:00Z'},
    {rankingKey: {grade: 13}},
    {rankingKey: {editionId: 17}},
    {source: 'unreviewed'}
  ]) {
    const row = attempt();
    Object.assign(row.payload, changes);
    mustRefuse(page([row]));
  }
});

test('later data callbacks cannot invalidate a preflight-verified server page', () => {
  const pending = page([attempt('a'), attempt('b')]);
  pending.docs[0].data = () => {
    pending.docs[1].metadata = {fromCache: false, hasPendingWrites: true};
    return attempt('a');
  };
  mustRefuse(pending);

  const replaced = page([attempt('a'), attempt('b')]);
  replaced.docs[0].data = () => {
    replaced.docs[1] = {
      id: 'c', ref: {path:'attempts/c'}, metadata: confirmed(),
      data: () => attempt('c', 'pupil-id')
    };
    return attempt('a');
  };
  mustRefuse(replaced);

  const lateQuery = page([attempt('a'), attempt('b')]);
  lateQuery.docs[1].data = () => {
    lateQuery.metadata.hasPendingWrites = true;
    return attempt('b');
  };
  mustRefuse(lateQuery);
});

test('active Firestore history refuses demo rows claiming production ranking eligibility', () => {
  const bad = attempt('b');
  Object.assign(bad.payload, {isDemoOffline:true, rankingEligible:true});
  mustRefuse(page([attempt('a'), bad]));
  const valid = attempt('c');
  Object.assign(valid.payload, {isDemoOffline:true, rankingEligible:false});
  assert.deepEqual(confirmedLegacyAttemptPage(page([valid]), 'parent'), [valid.payload]);
});
