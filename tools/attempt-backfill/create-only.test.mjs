import test from 'node:test';
import assert from 'node:assert/strict';
import { copyLegacyAttemptsCreateOnly } from './create-only.mjs';

function row(studentId = 'pupil-1', attemptId = 'attempt-1', ownerUserId = 'parent') {
  return { id: attemptId, data: { ownerUserId, payload: {
    schemaVersion: '1.0', attemptId, studentId, testId: 'test-1',
    rankingKey: { schemaVersion: '1.0', contestId: 'kangur', editionId: null,
      grade: 3, category: null, stage: null, mode: 'training',
      scoringModel: 'kangur-v1', profileVersion: '1.0' },
    startPoints: 0, earnedPoints: 2, totalPoints: 2, maxPoints: 10,
    percentage: 20, correctCount: 1, wrongCount: 0, skippedCount: 1,
    totalQuestions: 2, durationSeconds: 90, completedAt: '2026-10-29T18:00:00Z',
    isDemoOffline: true, rankingEligible: false, source: 'web-history-v0'
  } } };
}
const options = legacyDocuments => ({ ownerUid:'parent', legacyDocuments, existingV2Documents:[] });
const approved = { backupReviewed:true, rulesEmulatorPassed:true, rulesDeployed:true, operatorAuthorized:true };
const validAdapter = sources => {
  const created = new Map();
  return { created,
    getLegacy: async id => structuredClone(sources.find(s => s.id === id)),
    getV2: async path => created.get(path) ?? null,
    getStudentOwner: async () => 'parent',
    createV2: async (path, data) => {
      if (created.has(path)) throw Error('ALREADY_EXISTS private id');
      created.set(path, structuredClone(data));
      return true;
    }
  };
};

test('dry run returns counts only and never calls adapter', async () => {
  const a = row();
  const out = await copyLegacyAttemptsCreateOnly({ ...options([a]), adapter: new Proxy({}, {get(){throw Error('called');}}) });
  assert.deepEqual(out, { planned:1, needsReview:0, created:0, dryRun:true });
  assert.doesNotMatch(JSON.stringify(out), /pupil|parent|attempt-1/);
});

test('actual writes require four independent explicit operator acknowledgements', async () => {
  const sources = [row()]; const adapter = validAdapter(sources);
  for (const approvals of [null, {}, { backupReviewed:true },
    { ...approved, rulesEmulatorPassed:false }, { ...approved, rulesDeployed:false },
    { ...approved, operatorAuthorized:false }]) {
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options(sources), adapter, write:true, approvals }),
      { code:'attempt/backfill-review-required' });
  }
  assert.equal(adapter.created.size, 0);
});

test('explicitly approved write creates an exact copy with student-specific path', async () => {
  const sources = [row('pupil-1', 'a'), row('pupil-2', 'b')];
  const adapter = validAdapter(sources);
  const out = await copyLegacyAttemptsCreateOnly({ ...options(sources), adapter, write:true, approvals:approved });
  assert.deepEqual(out, { planned:2, needsReview:0, created:2, dryRun:false });
  assert.deepEqual(adapter.created.get('students/pupil-1/attemptsV2/a'), sources[0].data);
  assert.deepEqual(adapter.created.get('students/pupil-2/attemptsV2/b'), sources[1].data);
  assert.equal(adapter.created.size, 2);
});

test('existing v2 target is review-only even if identical', async () => {
  const source = row(); const targetPath = 'students/pupil-1/attemptsV2/attempt-1';
  const adapter = validAdapter([source]);
  const preflight = await copyLegacyAttemptsCreateOnly({ ...options([source]), existingV2Documents:[{path:targetPath,data:source.data}] });
  assert.deepEqual(preflight, { planned:0, needsReview:1, created:0, dryRun:true });
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), existingV2Documents:[{path:targetPath,data:source.data}], adapter, write:true, approvals:approved }),
    { code:'attempt/backfill-review-required' });
  assert.equal(adapter.created.size, 0);
});

test('a changed legacy source after preflight stops without a write', async () => {
  const original = row(), changed = structuredClone(original);
  changed.data.payload.totalPoints = 999;
  const adapter = validAdapter([changed]);
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([original]), adapter, write:true, approvals:approved }),
    { code:'attempt/backfill-review-required' });
  assert.equal(adapter.created.size, 0);
});

test('missing or foreign student ownership blocks privileged copy', async () => {
  const source=row();
  for (const owner of [null, undefined, 'other-parent']) {
    const adapter=validAdapter([source]); adapter.getStudentOwner=async()=>owner;
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
      { code:'attempt/backfill-review-required' });
    assert.equal(adapter.created.size, 0);
  }
});

test('unexpectedly appearing target stops before create', async () => {
  const source=row(); const adapter=validAdapter([source]);
  adapter.getV2 = async () => ({data:source.data});
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
    { code:'attempt/backfill-review-required' });
  assert.equal(adapter.created.size, 0);
});

test('a race during atomic create is never retried as upsert', async () => {
  const source=row(); let called=0; const adapter=validAdapter([source]);
  adapter.createV2=async () => {called++; throw Error('Already exists: private student path');};
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
    e => e.code === 'attempt/backfill-review-required' && !e.message.includes('private'));
  assert.equal(called, 1);
});

test('foreign owners, duplicates and malformed identity never reach writes', async () => {
  for (const rows of [[row('a','id','foreign')], [row(),row()], [row('a/b')]]) {
    const adapter=validAdapter(rows);
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options(rows), adapter, write:true, approvals:approved }),
      { code:'attempt/backfill-review-required' });
    assert.equal(adapter.created.size,0);
  }
});

test('unexpected private fields and a private answer key are never copied into v2', async () => {
  for (const mutate of [r => {r.data.payload.correctAnswer='private answer';},
    r => {r.data.payload.rankingEligible=true;},
    r => {r.data.payload.rankingKey.secret='token';},
    r => {delete r.data.payload.source;},
    r => {r.data.payload.totalPoints=Infinity;},
    r => {r.data.payload.totalQuestions=999;},
    r => {r.data.privateAnswerKey={foo:'secret'};}]) {
    const source=row(); mutate(source); const adapter=validAdapter([source]);
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
      { code:'attempt/backfill-review-required' });
    assert.equal(adapter.created.size,0);
  }
});

test('getters and revoked proxies fail with neutral error', async () => {
  const evil=row(); Object.defineProperty(evil.data.payload,'totalPoints',{get(){throw Error('secret-path');}, enumerable:true});
  const revoked=Proxy.revocable(row(), {}); revoked.revoke();
  for (const legacyDocuments of [[evil],[revoked.proxy]]) {
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options(legacyDocuments) }),
      e => e.code==='attempt/backfill-review-required' && !e.message.includes('secret-path'));
  }
});

test('create adapter must explicitly confirm an atomic write', async () => {
  const source=row(); const adapter=validAdapter([source]); adapter.createV2=async()=>undefined;
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
    { code:'attempt/backfill-review-required' });
});

test('adapter returning undefined for missing target is uncertain and denied', async () => {
  const source=row(); const adapter=validAdapter([source]); adapter.getV2=async()=>undefined;
  await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([source]), adapter, write:true, approvals:approved }),
    { code:'attempt/backfill-review-required' });
  assert.equal(adapter.created.size,0);
});

test('incoherent archived percentages fail before dry-run plan and before any create', async () => {
  const bad = row('private-student', 'private-attempt');
  bad.data.payload.percentage = 99; // 2 / 10 can never be 99%.
  let adapterTouched = false;
  const adapter = new Proxy({}, { get() { adapterTouched = true; throw Error('private info'); } });
  for (const write of [false, true]) {
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([bad]), adapter, write, approvals:approved }),
      error => error.code === 'attempt/backfill-review-required' &&
        !JSON.stringify(error).includes('private-student') && !error.message.includes('private'));
  }
  assert.equal(adapterTouched, false);
});

test('invalid zero maximum and points above maximum are never backfilled', async () => {
  for (const mutate of [
    payload => { payload.maxPoints = 0; payload.totalPoints = 0; payload.percentage = 0; },
    payload => { payload.totalPoints = 11; payload.percentage = 100; },
    payload => { payload.totalPoints = 2; payload.percentage = 19; }
  ]) {
    const bad = row(); mutate(bad.data.payload);
    const adapter = validAdapter([bad]);
    await assert.rejects(copyLegacyAttemptsCreateOnly({ ...options([bad]), adapter, write:true, approvals:approved }),
      { code:'attempt/backfill-review-required' });
    assert.equal(adapter.created.size, 0);
  }
});

test('historical rounded percentages and negative penalties remain copyable', async () => {
  const rounded = row('pupil-1', 'rounded');
  rounded.data.payload.totalPoints = 2;
  rounded.data.payload.maxPoints = 3;
  rounded.data.payload.percentage = 67;
  const penalty = row('pupil-2', 'negative');
  penalty.data.payload.earnedPoints = -1;
  penalty.data.payload.totalPoints = -1;
  penalty.data.payload.maxPoints = 10;
  penalty.data.payload.percentage = 0;
  const inputs = [rounded, penalty];
  const adapter = validAdapter(inputs);
  const counts = await copyLegacyAttemptsCreateOnly({ ...options(inputs), adapter, write:true, approvals:approved });
  assert.deepEqual(counts, { planned:2, needsReview:0, created:2, dryRun:false });
  assert.equal(adapter.created.size, 2);
});


test('a changed later legacy source rejects the whole batch before its first create', async () => {
  const sources = [row('pupil-1','a'), row('pupil-2','b')];
  const altered = structuredClone(sources[1]);
  altered.data.payload.percentage = 99;
  const adapter = validAdapter(sources);
  adapter.getLegacy = async id => structuredClone(id === 'b' ? altered : sources[0]);
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  }), {code: 'attempt/backfill-review-required'});
  assert.equal(adapter.created.size, 0);
});

test('a later foreign owner or newly occupied destination cannot cause earlier creates', async () => {
  const sources = [row('pupil-1','a'), row('pupil-2','b')];
  for (const reason of ['owner','occupied']) {
    const adapter = validAdapter(sources);
    if (reason === 'owner') {
      adapter.getStudentOwner = async id => id === 'pupil-2' ? 'different-owner' : 'parent';
    } else {
      adapter.getV2 = async path => path.endsWith('/b') ? {data: sources[1].data} : null;
    }
    await assert.rejects(copyLegacyAttemptsCreateOnly({
      ...options(sources), adapter, write: true, approvals: approved
    }), {code: 'attempt/backfill-review-required'});
    assert.equal(adapter.created.size, 0);
  }
});

test('every candidate is checked before the first write and rechecked before create', async () => {
  const sources = [row('pupil-1','a'), row('pupil-2','b')];
  const adapter = validAdapter(sources), events = [];
  const originalRead = adapter.getLegacy;
  const originalCreate = adapter.createV2;
  adapter.getLegacy = async id => { events.push('read:' + id); return originalRead(id); };
  adapter.createV2 = async (path, data) => {
    events.push('create:' + path);
    return originalCreate(path, data);
  };
  const result = await copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  });
  assert.equal(result.created, 2);
  assert.deepEqual(events.filter(x => x.startsWith('read:')),
    ['read:a','read:b','read:a','read:b']);
  assert.deepEqual(events.slice(0, events.findIndex(x => x.startsWith('create:'))),
    ['read:a','read:b','read:a']);
});

test('source changed after batch preflight is rejected by the write-time recheck', async () => {
  const sources = [row('pupil-1','a')];
  const adapter = validAdapter(sources);
  let reads = 0;
  adapter.getLegacy = async id => {
    const doc = structuredClone(sources.find(source => source.id === id));
    if (++reads === 2) doc.data.payload.totalPoints = 999;
    return doc;
  };
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  }), {code: 'attempt/backfill-review-required'});
  assert.equal(reads, 2);
  assert.equal(adapter.created.size, 0);
});

test('preflight cannot guarantee atomicity when a later write-time read fails', async () => {
  const sources = [row('pupil-1','a'), row('pupil-2','b')];
  const adapter = validAdapter(sources);
  let secondReads = 0;
  const originalRead = adapter.getLegacy;
  adapter.getLegacy = async id => {
    if (id === 'b' && ++secondReads === 2) throw Error('private student path');
    return originalRead(id);
  };
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  }), error => error.code === 'attempt/backfill-review-required' &&
    !error.message.includes('private'));
  assert.equal(adapter.created.size, 1); // operator must reconcile; no rollback claimed
});

test('live caller input mutation during getLegacy cannot redefine verified snapshot', async () => {
  const sources = [row('pupil-1', 'a'), row('pupil-2', 'b')];
  const adapter = validAdapter(sources);
  adapter.getLegacy = async id => {
    if (id === 'b') {
      sources[1].data.payload.totalPoints = 3;
      sources[1].data.payload.percentage = 30;
    }
    return structuredClone(sources.find(s => s.id === id));
  };
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  }), { code: 'attempt/backfill-review-required' });
  assert.equal(adapter.created.size, 0);
});

test('late mutation of an SDK snapshot after validation cannot poison create payload', async () => {
  const sources = [row()];
  const adapter = validAdapter(sources);
  let latest;
  adapter.getLegacy = async id => (latest = structuredClone(sources.find(s => s.id === id)));
  let reads = 0;
  adapter.getV2 = async () => {
    if (++reads === 2) {
      latest.data.payload.totalPoints = 3;
      latest.data.payload.percentage = 30;
    }
    return null;
  };
  const done = await copyLegacyAttemptsCreateOnly({
    ...options(sources), adapter, write: true, approvals: approved
  });
  assert.equal(done.created, 1);
  assert.equal(adapter.created.get('students/pupil-1/attemptsV2/attempt-1').payload.percentage, 20);
});

test('null-prototype plain input still copies after independent snapshot normalization', async () => {
  const source = row();
  source.data.payload.rankingKey = Object.assign(Object.create(null), source.data.payload.rankingKey);
  source.data.payload = Object.assign(Object.create(null), source.data.payload);
  source.data = Object.assign(Object.create(null), source.data);
  const adapter = validAdapter([source]);
  const out = await copyLegacyAttemptsCreateOnly({
    ...options([source]), adapter, write: true, approvals: approved
  });
  assert.equal(out.created, 1);
});

test('operator export accessors are rejected without evaluating getters', async () => {
  for (const location of ['row-data', 'envelope-payload', 'attempt-student', 'attempt-ranking']) {
    const source = row();
    let gettersCalled = 0;
    const target = location === 'row-data' ? source :
      location === 'envelope-payload' ? source.data : source.data.payload;
    const name = location === 'row-data' ? 'data' :
      location === 'envelope-payload' ? 'payload' :
      location === 'attempt-student' ? 'studentId' : 'rankingKey';
    const original = target[name];
    Object.defineProperty(target, name, {
      enumerable: true, configurable: true,
      get() { gettersCalled++; return original; }
    });
    await assert.rejects(copyLegacyAttemptsCreateOnly(options([source])),
      {code: 'attempt/backfill-review-required'});
    assert.equal(gettersCalled, 0, location);
  }
});

test('v2 inventory accessors are rejected without evaluating getters', async () => {
  const source = row();
  const v2 = {path: 'students/pupil-1/attemptsV2/attempt-1', data: structuredClone(source.data)};
  let calls = 0;
  Object.defineProperty(v2, 'path', {
    enumerable: true, get() { calls++; return 'students/pupil-1/attemptsV2/attempt-1'; }
  });
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options([source]), existingV2Documents: [v2]
  }), {code: 'attempt/backfill-review-required'});
  assert.equal(calls, 0);
});

test('write-time accessor-bearing SDK snapshot is refused before any write', async () => {
  const source = row();
  const adapter = validAdapter([source]);
  const fresh = row();
  const originalData = fresh.data;
  let gettersCalled = 0;
  Object.defineProperty(fresh, 'data', {
    enumerable: true, get() { gettersCalled++; return originalData; }
  });
  adapter.getLegacy = async () => fresh;
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options([source]), adapter, write: true, approvals: approved
  }), {code: 'attempt/backfill-review-required'});
  assert.equal(gettersCalled, 0);
  assert.equal(adapter.created.size, 0);
});

test('plain null-prototype source row remains valid for dry-run', async () => {
  const source = Object.assign(Object.create(null), row());
  const out = await copyLegacyAttemptsCreateOnly(options([source]));
  assert.deepEqual(out, {planned: 1, needsReview: 0, created: 0, dryRun: true});
});

test('preflight refuses invalid completion timestamps before any migration write', async () => {
  for (const date of ['2026-02-30T18:00:00Z', '2026-10-29T18:00:00',
    'not-a-date']) {
    const source = row();
    source.data.payload.completedAt = date;
    const adapter = validAdapter([source]);
    await assert.rejects(copyLegacyAttemptsCreateOnly({
      ...options([source]), adapter, write: true, approvals: approved
    }), {code: 'attempt/backfill-review-required'});
    assert.equal(adapter.created.size, 0);
  }
  const valid = row();
  valid.data.payload.completedAt = '2026-10-30T12:00:00+02:00';
  assert.equal((await copyLegacyAttemptsCreateOnly(options([valid]))).planned, 1);
});

test('inconsistent archived point components cannot enter dry-run or create-only migration', async () => {
  const bad = row('private-student', 'private-attempt');
  bad.data.payload.startPoints = 1; // 1 + 2 != 2, but 2/10 still gives 20%.
  let touched = false;
  const adapter = new Proxy({}, {get(){touched = true; throw Error('private');}});
  for (const write of [false, true]) {
    await assert.rejects(copyLegacyAttemptsCreateOnly({
      ...options([bad]), adapter, write, approvals: approved
    }), error => error.code === 'attempt/backfill-review-required' &&
      !error.message.includes('private-student'));
  }
  assert.equal(touched, false);
});

test('valid IEEE-754 point breakdown remains copyable without changing stored numbers', async () => {
  const source = row('pupil-1', 'float');
  Object.assign(source.data.payload, {
    startPoints: 0.1, earnedPoints: 0.2, totalPoints: 0.3,
    maxPoints: 1, percentage: 30
  });
  const adapter = validAdapter([source]);
  const result = await copyLegacyAttemptsCreateOnly({
    ...options([source]), adapter, write:true, approvals:approved
  });
  assert.equal(result.created, 1);
  assert.deepEqual(adapter.created.get('students/pupil-1/attemptsV2/float'), source.data);
});

test('privileged migration rejects inconsistent source on a late read without writes', async () => {
  const source = row();
  const altered = structuredClone(source);
  altered.data.payload.startPoints = 1;
  const adapter = validAdapter([source]);
  adapter.getLegacy = async () => altered;
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options([source]), adapter, write:true, approvals:approved
  }), {code:'attempt/backfill-review-required'});
  assert.equal(adapter.created.size, 0);
});

test('operator entry options with getters are rejected before any getter runs', async () => {
  for (const key of ['ownerUid', 'legacyDocuments', 'existingV2Documents',
    'adapter', 'write', 'approvals']) {
    const given = {...options([row()]), adapter: validAdapter([row()]),
      write: true, approvals: approved};
    let calls = 0;
    Object.defineProperty(given, key, {enumerable: true, get() {
      calls++;
      throw Error('private diagnostic from operator input');
    }});
    await assert.rejects(copyLegacyAttemptsCreateOnly(given),
      error => error.code === 'attempt/backfill-review-required' &&
        !error.message.includes('private diagnostic'));
    assert.equal(calls, 0, key);
  }
});

test('operator entry rejects extra and symbolic keys and revoked proxies', async () => {
  const normal = options([row()]);
  const unusual = [
    {...normal, adminSecret: 'should not be read'},
    Object.assign(Object.create(null), normal, {[Symbol('private')]: 'secret'})
  ];
  const revoked = Proxy.revocable(normal, {});
  revoked.revoke();
  unusual.push(revoked.proxy);
  for (const given of unusual) {
    await assert.rejects(copyLegacyAttemptsCreateOnly(given),
      {code: 'attempt/backfill-review-required'});
  }
  const safe = await copyLegacyAttemptsCreateOnly(
    Object.assign(Object.create(null), normal));
  assert.equal(safe.planned, 1);
});

test('approval flag getters never run and never authorize a privileged write', async () => {
  for (const key of Object.keys(approved)) {
    const flags = {...approved};
    let calls = 0;
    Object.defineProperty(flags, key, {enumerable: true, get() {
      calls++;
      throw Error('private operator secret');
    }});
    const sources = [row()];
    const adapter = validAdapter(sources);
    await assert.rejects(copyLegacyAttemptsCreateOnly({
      ...options(sources), adapter, write: true, approvals: flags
    }), error => error.code === 'attempt/backfill-review-required' &&
      !error.message.includes('private operator secret'));
    assert.equal(calls, 0, key);
    assert.equal(adapter.created.size, 0);
  }
});

test('private export accessors never reach the backfill planner or writer', async () => {
  for (const collection of ['legacyDocuments', 'existingV2Documents']) {
    let getterCalls = 0, sdkCalls = 0;
    const sources = [row()];
    const evilRows = [null];
    Object.defineProperty(evilRows, 0, {get() {
      getterCalls++;
      throw Error('private answer and owner');
    }});
    const adapter = {
      getLegacy: async () => { sdkCalls++; return sources[0]; },
      getV2: async () => { sdkCalls++; return null; },
      getStudentOwner: async () => { sdkCalls++; return 'parent'; },
      createV2: async () => { sdkCalls++; return true; }
    };
    const input = {...options(sources), adapter, write:true, approvals:approved,
      [collection]: evilRows};
    await assert.rejects(copyLegacyAttemptsCreateOnly(input),
      error => error.code === 'attempt/backfill-review-required' &&
        !error.message.includes('private'));
    assert.equal(getterCalls, 0, collection);
    assert.equal(sdkCalls, 0, collection);
  }
});

test('sparse and decorated private exports cannot proceed as successful dry-runs', async () => {
  for (const collection of ['legacyDocuments', 'existingV2Documents']) {
    const sparse = new Array(1);
    const decorated = [];
    decorated.secret = 'not a row';
    for (const rows of [sparse, decorated]) {
      const input = {...options([row()]), [collection]:rows};
      await assert.rejects(copyLegacyAttemptsCreateOnly(input),
        {code:'attempt/backfill-review-required'});
    }
  }
});

test('private export object proxies are refused without traps or SDK calls', async () => {
  for (const placement of ['row', 'envelope', 'payload', 'ranking', 'v2-payload']) {
    const original = row();
    let traps = 0;
    const malicious = target => new Proxy(target, {
      get() { traps++; throw Error('private child data'); },
      getPrototypeOf() { traps++; throw Error('private child data'); },
      ownKeys() { traps++; throw Error('private child data'); },
      getOwnPropertyDescriptor() { traps++; throw Error('private child data'); }
    });
    let legacyDocuments = [original], existingV2Documents = [];
    if (placement === 'row') legacyDocuments = [malicious(original)];
    if (placement === 'envelope') original.data = malicious(original.data);
    if (placement === 'payload') original.data.payload = malicious(original.data.payload);
    if (placement === 'ranking') original.data.payload.rankingKey = malicious(original.data.payload.rankingKey);
    if (placement === 'v2-payload') {
      const v2 = structuredClone(original.data);
      v2.payload = malicious(v2.payload);
      existingV2Documents = [{path: 'students/pupil-1/attemptsV2/attempt-1', data: v2}];
    }
    let sdkCalls = 0;
    const adapter = {
      getLegacy: async () => {sdkCalls++; throw Error('unexpected read');},
      getV2: async () => {sdkCalls++; throw Error('unexpected read');},
      getStudentOwner: async () => {sdkCalls++; throw Error('unexpected read');},
      createV2: async () => {sdkCalls++; throw Error('unexpected write');}
    };
    await assert.rejects(copyLegacyAttemptsCreateOnly({
      ...options(legacyDocuments), existingV2Documents, adapter, write: true,
      approvals: approved
    }), error => error.code === 'attempt/backfill-review-required' &&
      !error.message.includes('private'));
    assert.equal(traps, 0, placement);
    assert.equal(sdkCalls, 0, placement);
  }
});

test('operator approval proxy is rejected without traps or privileged writes', async () => {
  let traps = 0;
  const flags = new Proxy({...approved}, {
    getPrototypeOf() {traps++; throw Error('secret');},
    ownKeys() {traps++; throw Error('secret');},
    get() {traps++; throw Error('secret');}
  });
  const input = [row()];
  const adapter = validAdapter(input);
  await assert.rejects(copyLegacyAttemptsCreateOnly({
    ...options(input), adapter, write: true, approvals: flags
  }), {code: 'attempt/backfill-review-required'});
  assert.equal(traps, 0);
  assert.equal(adapter.created.size, 0);
});

test('hidden required fields in legacy or v2 exports are refused before planning or SDK calls', async () => {
  for (const location of ['row-id','envelope-owner','attempt-id','ranking-version',
    'v2-row-path','v2-envelope-owner','v2-payload-student']) {
    const source = row();
    let legacyDocuments = [source], existingV2Documents = [];
    let parent, key;
    if (location.startsWith('v2-')) {
      const v2 = {path:'students/pupil-1/attemptsV2/attempt-1',data:structuredClone(source.data)};
      existingV2Documents = [v2];
      [parent,key] = location === 'v2-row-path' ? [v2,'path'] :
        location === 'v2-envelope-owner' ? [v2.data,'ownerUserId'] :
        [v2.data.payload,'studentId'];
    } else {
      [parent,key] = location === 'row-id' ? [source,'id'] :
        location === 'envelope-owner' ? [source.data,'ownerUserId'] :
        location === 'attempt-id' ? [source.data.payload,'attemptId'] :
        [source.data.payload.rankingKey,'profileVersion'];
    }
    Object.defineProperty(parent, key, {value:parent[key],enumerable:false,
      configurable:true,writable:true});
    let sdkCalls = 0;
    const adapter = {
      getLegacy: async () => {sdkCalls++;throw Error('unexpected SDK read');},
      getV2: async () => {sdkCalls++;throw Error('unexpected SDK read');},
      getStudentOwner: async () => {sdkCalls++;throw Error('unexpected SDK read');},
      createV2: async () => {sdkCalls++;throw Error('unexpected SDK write');}
    };
    for (const write of [false,true]) {
      await assert.rejects(copyLegacyAttemptsCreateOnly({
        ...options(legacyDocuments), existingV2Documents,
        adapter, write, approvals:approved
      }), {code:'attempt/backfill-review-required'}, location);
    }
    assert.equal(sdkCalls,0,location);
  }
});
