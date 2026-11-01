import test from 'node:test';
import assert from 'node:assert/strict';
import { collectValidatedOwnerAttemptHistory } from './attempt-validated-read.js';

function attempt(studentId, attemptId = 'same', points = 4, owner = 'parent') {
  return {
    ownerUserId: owner,
    payload: {
      schemaVersion: '1.0', attemptId, studentId, testId: 'test-1',
      rankingKey: { schemaVersion: '1.0', contestId: 'kangur', editionId: null,
        grade: 4, category: null, stage: null, mode: 'full', scoringModel: 'v1', profileVersion: '1' },
      startPoints: 0, earnedPoints: points, totalPoints: points, maxPoints: 10,
      percentage: points * 10, correctCount: 1, wrongCount: 0, skippedCount: 0,
      totalQuestions: 1, durationSeconds: 90, completedAt: '2026-10-29T10:00:00Z',
      isDemoOffline: true, rankingEligible: false, source: 'web-history-v0'
    }
  };
}
function fixture() {
  const records = new Map();
  const calls = [];
  let onQuery = async () => {};
  let cache = false;
  let pendingWrites = false;
  let session = true;
  const add = (collectionPath, id, data) => {
    const rows = records.get(collectionPath) ?? [];
    rows.push({ id, ref: {path: collectionPath + '/' + id},
      metadata: {fromCache: false, hasPendingWrites: false}, data: () => data });
    records.set(collectionPath, rows);
  };
  const sdk = {
    collection: (_db, ...parts) => ({path: parts.join('/')}),
    where: (name, operator, value) => ({type: 'where', name, operator, value}),
    documentId: () => '__name__',
    orderBy: name => ({type: 'order', name}),
    limit: count => ({type: 'limit', count}),
    startAfter: cursor => ({type: 'after', cursor}),
    query: (ref, ...constraints) => ({ref, constraints}),
    async getDocsFromServer(query) {
      calls.push(query);
      await onQuery(query);
      let docs = [...(records.get(query.ref.path) ?? [])];
      for (const item of query.constraints.filter(c => c.type === 'where')) {
        assert.equal(item.operator, '==');
        docs = docs.filter(row => item.name.split('.').reduce((value, key) => value?.[key], row.data()) === item.value);
      }
      docs.sort((a, b) => a.id.localeCompare(b.id));
      const after = query.constraints.find(c => c.type === 'after');
      if (after) docs = docs.filter(row => row.id.localeCompare(after.cursor.id) > 0);
      const cap = query.constraints.find(c => c.type === 'limit');
      if (cap) docs = docs.slice(0, cap.count);
      return {docs, size: docs.length, metadata: {fromCache: cache, hasPendingWrites: pendingWrites}};
    }
  };
  const student = (id, owner = 'parent') =>
    add('students', id, {studentId: id, ownerUserId: owner});
  const legacy = row => add('attempts', row.payload.attemptId, row);
  const versioned = row => add('students/' + row.payload.studentId + '/attemptsV2', row.payload.attemptId, row);
  const read = overrides => collectValidatedOwnerAttemptHistory({
    db: {}, sdk, ownerUid: 'parent', sessionIsCurrent: () => session, ...overrides
  });
  return {student, legacy, versioned, read, calls,
    removeStudent: id => records.set('students',
      (records.get('students') ?? []).filter(row => row.id !== id)),
    reassignStudent: (id, owner) => {
      const row = records.get('students')?.find(row => row.id === id);
      if (row) {
        const data = row.data();
        row.data = () => ({...data, ownerUserId: owner});
      }
    },
    setSession: value => {session = value;},
    setCache: value => {cache = value;},
    setPending: value => {pendingWrites = value;},
    setDocPending: (path, id, value) => {
      const doc = records.get(path)?.find(row => row.id === id);
      if (doc) doc.metadata.hasPendingWrites = value;
    },
    setHook: fn => {onQuery = fn;}};
}
async function refused(work, code = 'attempt/verified-read-failed') {
  await assert.rejects(work, error => error?.code === code &&
    !/secret|Sources|student-|pupil\.pdf/.test(error.message));
}

test('scoped validated read excludes legacy rows from transferred or removed pupils', async () => {
  const f = fixture();
  f.student('s1');
  f.legacy(attempt('s1', 'current'));
  f.legacy(attempt('transferred', 'old'));
  f.legacy(attempt('removed', 'orphan'));
  const result = await f.read({legacyReadScope: 'current-students'});
  assert.deepEqual(result.records.map(row => row.attemptId), ['current']);
  assert.deepEqual([result.legacyOnly, result.versionedOnly, result.mirrored], [1, 0, 0]);
  const queries = f.calls.filter(query => query.ref.path === 'attempts');
  assert.equal(queries.length, 1);
  assert.ok(queries[0].constraints.some(c => c.type === 'where' &&
    c.name === 'ownerUserId' && c.value === 'parent'));
  assert.ok(queries[0].constraints.some(c => c.type === 'where' &&
    c.name === 'payload.studentId' && c.value === 's1'));
  assert.equal(f.calls.filter(q => q.ref.path === 'students').length, 2);
});

test('default validated read remains legacy owner-wide and refuses former-pupil history', async () => {
  const f = fixture(); f.student('s1');
  f.legacy(attempt('s1', 'current'));
  f.legacy(attempt('gone', 'legacy-old'));
  await refused(() => f.read());
  assert.ok(f.calls.some(q => q.ref.path === 'attempts' &&
    !q.constraints.some(c => c.name === 'payload.studentId')));
});

test('scoped validated read paginates two pupils and reconciles mirrored v2 records', async () => {
  const f = fixture(); f.student('s1'); f.student('s2');
  f.legacy(attempt('s1', 'a')); f.legacy(attempt('s1', 'b'));
  f.legacy(attempt('s2', 'c')); f.legacy(attempt('gone', 'old'));
  f.versioned(attempt('s2', 'c'));
  const result = await f.read({legacyReadScope: 'current-students', pageSize: 1});
  assert.deepEqual(result.records.map(r => r.attemptId).sort(), ['a', 'b', 'c']);
  assert.deepEqual([result.legacyOnly, result.versionedOnly, result.mirrored], [2, 0, 1]);
  const queries = f.calls.filter(q => q.ref.path === 'attempts');
  assert.equal(queries.length, 3);
  assert.deepEqual(queries.map(q => q.constraints.find(c => c.name === 'payload.studentId')?.value),
    ['s1', 's1', 's2']);
  assert.equal(f.calls.filter(q => q.ref.path === 'students').length, 2);
});

test('scoped validated read fails closed when roster changes before the final server check', async () => {
  const f = fixture(); f.student('s1');
  f.legacy(attempt('s1', 'current'));
  f.setHook(async q => { if (q.ref.path === 'attempts') f.removeStudent('s1'); });
  await refused(() => f.read({legacyReadScope: 'current-students'}));
  assert.equal(f.calls.filter(q => q.ref.path === 'students').length, 2);
});

test('invalid composed legacy scope is refused before any Firestore query', async () => {
  const f = fixture(); f.student('s1');
  await refused(() => f.read({legacyReadScope: 'unsafe'}));
  assert.equal(f.calls.length, 0);
});

test('only validated records leave the composed read; copies deduplicate and child IDs do not collide', async () => {
  const f = fixture();
  f.student('s1'); f.student('s2'); f.student('other', 'intruder');
  f.legacy(attempt('s1'));
  f.versioned(attempt('s1'));
  f.versioned(attempt('s2'));
  f.versioned(attempt('other', 'private', 4, 'intruder'));
  const result = await f.read();
  assert.deepEqual([result.legacyOnly, result.versionedOnly, result.mirrored], [0, 1, 1]);
  assert.deepEqual(result.records.map(row => row.studentId).sort(), ['s1', 's2']);
  assert.ok(result.records.every(row => !Object.hasOwn(row, 'ownerUserId') &&
    !Object.hasOwn(row, 'correctAnswer') && !Object.hasOwn(row, 'solution')));
  assert.deepEqual(f.calls.map(q => q.ref.path),
    ['students', 'attempts', 'students/s1/attemptsV2', 'students/s2/attemptsV2', 'students']);
  assert.ok(f.calls.every(q => q.constraints.some(c =>
    c.type === 'where' && c.name === 'ownerUserId' && c.value === 'parent')));
});

test('inconsistent duplicate is refused rather than choosing either score', async () => {
  const f = fixture(); f.student('s1');
  f.legacy(attempt('s1')); f.versioned(attempt('s1', 'same', 5));
  await refused(() => f.read());
});

test('private answer fields and self-certified ranking cannot leave the owner boundary', async () => {
  for (const mutate of [
    row => {row.payload.correctAnswer = 'secret';},
    row => {row.payload.rankingEligible = true;},
    row => {row.payload.rankingKey.solution = 'secret';}
  ]) {
    const f = fixture(); f.student('s1');
    const row = attempt('s1'); mutate(row); f.versioned(row);
    await refused(() => f.read());
  }
});

test('complete pagination uses sentinel and stays owner-scoped across both sources', async () => {
  const f = fixture(); f.student('s1');
  for (const id of ['a', 'b', 'c']) f.legacy(attempt('s1', id));
  for (const id of ['d', 'e']) f.versioned(attempt('s1', id));
  const result = await f.read({pageSize: 1});
  assert.equal(result.records.length, 5);
  assert.equal(f.calls.filter(q => q.ref.path === 'attempts').length, 3);
  assert.ok(f.calls.filter(q => q.ref.path !== 'students').every(q =>
    q.constraints.some(c => c.type === 'limit' && c.count === 2)));
});

test('logout during a pending SDK page never returns previously read records', async () => {
  const f = fixture(); f.student('s1'); f.legacy(attempt('s1'));
  f.setHook(async query => {if (query.ref.path === 'attempts') f.setSession(false);});
  await refused(() => f.read(), 'session/changed');
});

test('server-only contract rejects cached snapshots and malformed configuration', async () => {
  const f = fixture(); f.student('s1'); f.setCache(true);
  await refused(() => f.read());
  const g = fixture();
  await refused(() => g.read({ownerUid: ''}));
  await refused(() => g.read({sessionIsCurrent: null}));
  assert.equal(g.calls.length, 0);
});

test('unexpected provider exceptions and getters cannot disclose private details', async () => {
  const f = fixture(); f.student('s1');
  f.setHook(async query => {
    if (query.ref.path === 'attempts') {
      const err = new Error('secret /Sources/pupil.pdf');
      Object.defineProperty(err, 'code', {get() {throw Error('secret getter');}});
      throw err;
    }
  });
  await refused(() => f.read());
});

test('empty verified history is legitimate and does not trigger any mutations', async () => {
  const f = fixture();
  assert.deepEqual(await f.read(), {
    records: [], legacyOnly: 0, versionedOnly: 0, mirrored: 0
  });
});

test('composed read refuses a score-incoherent remote row without a partial result', async () => {
  const f = fixture();
  f.student('s1');
  const forged = attempt('s1');
  forged.payload.percentage = 99;
  f.versioned(forged);
  await refused(() => f.read());
});

test('pending writes in a legacy query block the composed read and v2 access', async () => {
  const f = fixture();
  f.student('s1'); f.legacy(attempt('s1')); f.versioned(attempt('s1', 'other'));
  f.setHook(async query => {
    if (query.ref.path === 'attempts') f.setPending(true);
  });
  await refused(() => f.read());
  assert.ok(!f.calls.some(query => query.ref.path === 'students/s1/attemptsV2'));
});

test('uncommitted document cannot escape through the composed v2 reader', async () => {
  const f = fixture();
  f.student('s1'); f.versioned(attempt('s1'));
  f.setDocPending('students/s1/attemptsV2', 'same', true);
  await refused(() => f.read());
});

test('missing commit metadata is not accepted by the composed reader', async () => {
  const f = fixture();
  f.student('s1'); f.setPending(undefined);
  await refused(() => f.read());
});

test('student deletion or owner reassignment during v2 pagination rejects the entire union', async () => {
  for (const mutation of ['delete', 'reassign']) {
    const f = fixture(); f.student('s1'); f.versioned(attempt('s1'));
    f.setHook(async query => {
      if (query.ref.path === 'students/s1/attemptsV2') {
        if (mutation === 'delete') f.removeStudent('s1');
        else f.reassignStudent('s1', 'other-owner');
      }
    });
    await refused(() => f.read());
    assert.equal(f.calls.filter(q => q.ref.path === 'students').length, 2);
  }
});

test('a new or swapped child cannot be silently omitted from an owner history scan', async () => {
  for (const mutation of ['add', 'swap']) {
    const f = fixture(); f.student('s1'); f.versioned(attempt('s1'));
    f.setHook(async query => {
      if (query.ref.path === 'students/s1/attemptsV2') {
        if (mutation === 'swap') f.removeStudent('s1');
        f.student('s2');
      }
    });
    await refused(() => f.read());
    assert.equal(f.calls.filter(q => q.ref.path === 'students').length, 2);
  }
});

test('logout during the final owner roster confirmation does not return history', async () => {
  const f = fixture(); f.student('s1'); f.versioned(attempt('s1'));
  let rosterReads = 0;
  f.setHook(async query => {
    if (query.ref.path === 'students' && ++rosterReads === 2) f.setSession(false);
  });
  await refused(() => f.read(), 'session/changed');
  assert.equal(rosterReads, 2);
});

test('pending writes on the final student roster read are not verified server history', async () => {
  const f = fixture(); f.student('s1'); f.versioned(attempt('s1'));
  let rosterReads = 0;
  f.setHook(async query => {
    if (query.ref.path === 'students' && ++rosterReads === 2) f.setPending(true);
  });
  await refused(() => f.read());
  assert.equal(rosterReads, 2);
});

test('legacy history for a deleted or transferred pupil is not owner-scoped history', async () => {
  for (const state of ['deleted', 'transferred']) {
    const f = fixture();
    if (state === 'transferred') f.student('s1', 'new-parent');
    f.legacy(attempt('s1', 'old-attempt')); // stale ownerUserId remains 'parent'
    await refused(() => f.read());
  }
});
