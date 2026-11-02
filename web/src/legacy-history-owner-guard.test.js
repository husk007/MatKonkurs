import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readCurrentOwnerLegacyHistory} from './legacy-history-owner-guard.js';

function snapshot(ids = ['a'], overrides = {}) {
  const docs = ids.map(id => ({
    id, ref: {path: 'students/' + id},
    metadata: {fromCache: false, hasPendingWrites: false},
    data: () => ({studentId: id, ownerUserId: 'parent'})
  }));
  return {docs, size: docs.length,
    metadata: {fromCache: false, hasPendingWrites: false}, ...overrides};
}
function fixture({first = snapshot(), last = snapshot(), rows = [{studentId:'a'}]} = {}) {
  let current = true;
  const calls = [];
  const run = overrides => readCurrentOwnerLegacyHistory({
    ownerUid: 'parent', isCurrent: () => current,
    fetchStudentRoster: async () => {
      calls.push('roster');
      return calls.filter(x => x === 'roster').length === 1 ? first : last;
    },
    fetchLegacyAttempts: async () => {calls.push('attempts');return rows;},
    ...overrides
  });
  return {run, calls, setCurrent: value => {current = value;}};
}
async function refused(fn, code = 'history/owner-review-required') {
  await assert.rejects(fn, err => err?.code === code &&
    !/pupil-id|private\.pdf|token-secret/.test(err.message));
}

test('returns only owned pupils after two confirmed server roster reads', async () => {
  const rows = [{studentId: 'a', attemptId: '1'}, {studentId: 'b', attemptId: '2'}];
  const f = fixture({first: snapshot(['a','b']), last: snapshot(['b','a']), rows});
  const result = await f.run();
  assert.deepEqual(result, rows);
  assert.notStrictEqual(result, rows);
  assert.notStrictEqual(result[0], rows[0]);
  assert.deepEqual(f.calls, ['roster','attempts','roster']);
});

test('a deleted or transferred pupil cannot pass on stale ownerUserId', async () => {
  for (const first of [snapshot([]), snapshot(['different'])]) {
    const f = fixture({first, rows:[{studentId:'a'}]});
    await refused(() => f.run());
    assert.deepEqual(f.calls, ['roster','attempts']);
  }
});

test('deletion, addition and equal-count replacement during read all refuse', async () => {
  for (const last of [snapshot([]), snapshot(['a','b']), snapshot(['b'])]) {
    const f = fixture({last});
    await refused(() => f.run());
    assert.deepEqual(f.calls, ['roster','attempts','roster']);
  }
});

test('cache, pending writes and missing metadata refuse at either phase', async () => {
  const bad = [
    snapshot(['a'], {metadata: {fromCache:true,hasPendingWrites:false}}),
    snapshot(['a'], {metadata: {fromCache:false,hasPendingWrites:true}}),
    snapshot(['a'], {metadata: {fromCache:false}}),
    snapshot(['a'], {size:2})
  ];
  for (const item of bad) {
    const f = fixture({first:item}); await refused(() => f.run());
    assert.deepEqual(f.calls,['roster']);
    const g = fixture({last:item}); await refused(() => g.run());
    assert.deepEqual(g.calls,['roster','attempts','roster']);
  }
});

test('pending document, duplicated pupil and foreign owner refuse', async () => {
  const pending = snapshot(); pending.docs[0].metadata.hasPendingWrites = true;
  const duplicated = snapshot(['a','a']);
  const foreign = snapshot(); foreign.docs[0].data = () => ({studentId:'a',ownerUserId:'stranger'});
  for (const first of [pending,duplicated,foreign]) {
    const f=fixture({first}); await refused(() => f.run());
    assert.deepEqual(f.calls,['roster']);
  }
});

test('logout or same-UID re-login rejects before any history reaches caller', async () => {
  const f=fixture(); f.setCurrent(false);
  await refused(() => f.run(),'session/changed');
  assert.deepEqual(f.calls,[]);
  let user={uid:'parent'}; const captured=user;
  await refused(() => readCurrentOwnerLegacyHistory({ownerUid:'parent',
    isCurrent:()=>user===captured,
    fetchStudentRoster:async()=>{user={uid:'parent'};return snapshot();},
    fetchLegacyAttempts:async()=>{throw new Error('should not read');}
  }), 'session/changed');
});

test('SDK error details and hostile accessors never leak into UI errors', async () => {
  const f=fixture();
  await refused(() => f.run({fetchLegacyAttempts: async () => {
    const e=new Error('token-secret private.pdf pupil-id');
    Object.defineProperty(e,'code',{get(){throw new Error('leak');}});
    throw e;
  }}));
});

test('empty verified roster and history is valid, invalid records are not', async () => {
  const empty=fixture({first:snapshot([]),last:snapshot([]),rows:[]});
  assert.deepEqual(await empty.run(),[]);
  for(const rows of [[null],[{}],[{studentId:'a'},{studentId:'unknown'}]]) {
    await refused(() => fixture({rows}).run());
  }
});

test('the actual web Firestore integration is protected by this coordinator', () => {
  const source=readFileSync(new URL('./firebase.js', import.meta.url),'utf8');
  assert.match(source,/readCurrentOwnerLegacyHistory/);
  assert.match(source,/getDocsFromServer\(query\(collection\(db, 'students'\)/);
  assert.match(source,/where\('ownerUserId', '==', uid\)/);
  assert.match(source,/fetchLegacyAttempts:\s*\(\)\s*=>\s*readHistoryWithFallback/);
  assert.match(source,/const payloads = snap => confirmedLegacyAttemptPage\(snap, uid\)/);
  // The primary read now lives behind an owner-only helper; it MUST NOT use
  // Firestore orderBy on optional pre-versioned completedAt (silent omission).
  assert.match(source, /readCompleteLegacyOwnerPage/);
  assert.doesNotMatch(source, /orderBy\('payload\.completedAt'/);
  assert.equal((source.match(/await getDocsFromServer\(query\(col,/g) || []).length, 1);
  assert.doesNotMatch(source,/await getDocs\(query\(col,/);
});

test('operator callback option getters never execute before the neutral error boundary', async () => {
  const required = ['ownerUid', 'isCurrent', 'fetchStudentRoster', 'fetchLegacyAttempts'];
  for (const key of required) {
    const f = fixture();
    let calls = 0;
    const options = {
      ownerUid: 'parent', isCurrent: () => true,
      fetchStudentRoster: async () => {f.calls.push('roster'); return snapshot();},
      fetchLegacyAttempts: async () => {f.calls.push('attempts'); return [{studentId:'a'}];}
    };
    Object.defineProperty(options, key, {
      enumerable: true, get() { calls++; throw Error('token-secret private.pdf pupil-id'); }
    });
    await refused(() => readCurrentOwnerLegacyHistory(options));
    assert.equal(calls, 0, `${key} getter must never be invoked`);
    assert.deepEqual(f.calls, [], 'no Firestore callback before options approval');
  }
});

test('inherited, hidden, symbolic and additional options refuse before history reads', async () => {
  const f = fixture();
  const callbacks = {
    ownerUid: 'parent', isCurrent: () => true,
    fetchStudentRoster: async () => {f.calls.push('roster'); return snapshot();},
    fetchLegacyAttempts: async () => {f.calls.push('attempts'); return [{studentId:'a'}];}
  };
  let inheritedCalls = 0;
  const inherited = Object.create({get ownerUid() { inheritedCalls++; throw Error('token-secret'); }});
  Object.assign(inherited, {
    isCurrent: callbacks.isCurrent, fetchStudentRoster: callbacks.fetchStudentRoster,
    fetchLegacyAttempts: callbacks.fetchLegacyAttempts
  });
  await refused(() => readCurrentOwnerLegacyHistory(inherited));
  assert.equal(inheritedCalls, 0);
  const hidden = {...callbacks};
  Object.defineProperty(hidden, 'hidden', {value: 'private.pdf', enumerable: false});
  await refused(() => readCurrentOwnerLegacyHistory(hidden));
  await refused(() => readCurrentOwnerLegacyHistory({...callbacks, [Symbol('private')]: 'pupil-id'}));
  await refused(() => readCurrentOwnerLegacyHistory({...callbacks, unexpected: true}));
  assert.deepEqual(f.calls, []);
});

test('plain and null-prototype trusted options keep the successful current-owner flow', async () => {
  const args = {
    ownerUid:'parent', isCurrent: () => true,
    fetchStudentRoster: async () => snapshot(),
    fetchLegacyAttempts: async () => [{studentId:'a', attemptId:'attempt-1'}]
  };
  assert.deepEqual(await readCurrentOwnerLegacyHistory(args), [{studentId:'a', attemptId:'attempt-1'}]);
  assert.deepEqual(await readCurrentOwnerLegacyHistory(Object.assign(Object.create(null), args)),
    [{studentId:'a', attemptId:'attempt-1'}]);
});

test('final server roster callback cannot mutate already accepted public history', async () => {
  const rows = [{studentId:'a', attemptId:'one', rankingKey:{contestId:'kangur'}}];
  let rosterReads = 0;
  const output = await readCurrentOwnerLegacyHistory({
    ownerUid:'parent', isCurrent:()=>true,
    fetchStudentRoster: async () => {
      if (++rosterReads === 2) {
        rows[0].studentId = 'pupil-id';
        rows[0].rankingKey.contestId = 'private.pdf';
        rows[0].solution = 'token-secret';
        rows.push({studentId:'pupil-id'});
      }
      return snapshot();
    },
    fetchLegacyAttempts: async () => rows
  });
  assert.deepEqual(output, [{studentId:'a', attemptId:'one', rankingKey:{contestId:'kangur'}}]);
  assert.notStrictEqual(output, rows);
  assert.notStrictEqual(output[0].rankingKey, rows[0].rankingKey);
  assert.equal(rosterReads, 2);
});

test('malformed callback rows cannot bypass public projection or invoke field getters', async () => {
  let getterCalls = 0;
  const accessor = {};
  Object.defineProperty(accessor, 'studentId', {
    enumerable:true, get() { getterCalls++; throw Error('token-secret'); }
  });
  for (const rows of [
    [{studentId:'a', correctAnswer:'token-secret'}],
    [{studentId:'a', rankingKey:{contestId:'kangur', rubric:'token-secret'}}],
    [accessor],
    Array(1)
  ]) {
    await refused(() => fixture({rows}).run());
  }
  assert.equal(getterCalls, 0);
});

test('roster preflight rejects a later uncommitted document before reading any profile', async () => {
  const first = snapshot(['a', 'b']);
  let reads = 0;
  first.docs[0].data = () => { reads++; return {studentId: 'a', ownerUserId: 'parent'}; };
  first.docs[1].metadata.hasPendingWrites = true;
  await refused(() => fixture({first}).run());
  assert.equal(reads, 0, 'no student payload is read before every document passes preflight');
});

test('roster rechecks query and earlier document evidence after data callbacks', async () => {
  for (const phase of ['first', 'last']) {
    const changed = snapshot(['a', 'b']);
    changed.docs[1].data = () => {
      changed.docs[0].metadata.hasPendingWrites = true;
      return {studentId: 'b', ownerUserId: 'parent'};
    };
    const options = phase === 'first' ? {first: changed} : {last: changed};
    await refused(() => fixture(options).run());
  }

  const changedQuery = snapshot();
  changedQuery.docs[0].data = () => {
    changedQuery.metadata.fromCache = true;
    return {studentId: 'a', ownerUserId: 'parent'};
  };
  await refused(() => fixture({last: changedQuery}).run());
});

test('roster cannot substitute a different student after the first payload callback', async () => {
  const first = snapshot(['a', 'b']);
  first.docs[0].data = () => {
    first.docs[1] = snapshot(['c']).docs[0];
    return {studentId: 'a', ownerUserId: 'parent'};
  };
  // Without pinning the docs, both phases would appear to have {a,c}.
  await refused(() => fixture({
    first, last: snapshot(['a', 'c']), rows: [{studentId: 'a'}]
  }).run());
});

test('active roster rejects accessor-based identity without executing getters', async () => {
  for (const key of ['studentId', 'ownerUserId']) {
    let calls = 0;
    const row = {studentId:'a',ownerUserId:'parent'};
    Object.defineProperty(row, key, {enumerable:true, get() {
      calls++; return key === 'studentId' ? 'a' : 'parent';
    }});
    const first = snapshot(['a']);
    first.docs[0].data = () => row;
    const f = fixture({first});
    await refused(() => f.run());
    assert.equal(calls, 0);
    assert.deepEqual(f.calls, ['roster']);
  }
});

test('active roster rejects inherited and hidden ownership fields', async () => {
  const inherited = Object.assign(Object.create({ownerUserId:'parent'}), {studentId:'a'});
  const hidden = {studentId:'a',ownerUserId:'parent'};
  Object.defineProperty(hidden,'studentId',{enumerable:false,value:'a'});
  for (const row of [inherited, hidden]) {
    const first = snapshot(['a']);
    first.docs[0].data = () => row;
    const f = fixture({first});
    await refused(() => f.run());
  }
});

test('active roster still accepts a null-prototype student data object', async () => {
  const first = snapshot(['a']);
  first.docs[0].data = () => Object.assign(Object.create(null),
    {studentId:'a',ownerUserId:'parent',displayName:'Anon'});
  const f = fixture({first,rows:[{studentId:'a',attemptId:'test-attempt'}]});
  assert.deepEqual(await f.run(), [{studentId:'a',attemptId:'test-attempt'}]);
});
