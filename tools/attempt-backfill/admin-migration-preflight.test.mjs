import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAttemptMigrationAdminPreflight} from './admin-migration-preflight.mjs';

// A deliberately small, read-only Admin SDK test double. Unlike isolated
// summary tests it executes the four real inventories in sequence.
// All records and identities are synthetic; no Firebase credentials or I/O.
const timestamp = (seconds = 100) => ({seconds, nanoseconds: 1});
const attempt = (studentId, attemptId, owner = 'owner', points = 5) => ({
  ownerUserId: owner,
  payload: {schemaVersion: '1.0', studentId, attemptId, totalPoints: points,
    maxPoints: 10, percentage: points * 10}
});
const student = (studentId, ownerUserId = 'owner') => ({studentId, ownerUserId});
const legacy = (id, pupil = 'kid', owner = 'owner', points = 5) => ({
  id, exists: true, ref: {path: `attempts/${id}`}, updateTime: timestamp(),
  data: () => attempt(pupil, id, owner, points)
});
const versioned = (id, pupil = 'kid', owner = 'owner', points = 5) => ({
  id, exists: true, ref: {path: `students/${pupil}/attemptsV2/${id}`},
  updateTime: timestamp(), data: () => attempt(pupil, id, owner, points)
});
const skillStat = (id, pupil = 'kid', owner = 'owner') => ({
  id, exists: true, ref: {path: `skillStats/${id}`}, updateTime: timestamp(),
  data: () => ({ownerUserId: owner, payload: {studentId: pupil, skillId: 'synthetic-skill'}})
});

function fixture({old = [], v2 = [], stats = [], parents = {}, streamRows = null,
  errorAt = null, changedParentAt = null} = {}) {
  const calls = [];
  const scans = {legacy: 0, v2: 0, skillStats: 0};
  const parentReads = new Map();
  const query = (kind, items) => ({
    count() {
      calls.push(`${kind}:count`);
      return {get: async () => {
        if (errorAt === `${kind}:count`) throw Error('private-child-secret');
        return {data: () => ({count: items.length})};
      }};
    },
    stream() {
      const number = ++scans[kind];
      calls.push(`${kind}:stream:${number}`);
      const rows = streamRows?.(kind, number, items) ?? items;
      return (async function* () {
        for (const row of rows) {
          if (errorAt === `${kind}:stream` || errorAt === `${kind}:stream:${number}`) throw Error('private-child-secret');
          yield row;
        }
      })();
    },
    where() {throw Error('unfiltered audit must not be narrowed');}
  });
  const qOld = query('legacy', old);
  const qV2 = query('v2', v2);
  const qStats = query('skillStats', stats);
  const db = {
    collection(name) {
      assert.ok(name === 'attempts' || name === 'skillStats');
      return name === 'attempts' ? qOld : qStats;
    },
    collectionGroup(name) {
      assert.equal(name, 'attemptsV2');
      return qV2;
    },
    doc(path) {
      calls.push(`student:read`);
      assert.match(path, /^students\/[^/]+$/);
      return {path, get: async () => {
        if (errorAt === 'student:get') throw Error('private-child-secret');
        const id = path.split('/')[1];
        const number = (parentReads.get(id) ?? 0) + 1;
        parentReads.set(id, number);
        const current = changedParentAt?.(id, number, parents) ?? parents;
        const exists = Object.hasOwn(current, id);
        return {id, exists, ref: {path},
          ...(exists ? {updateTime: timestamp(300)} : {}),
          data: () => current[id]};
      }};
    },
    set() {throw Error('read-only audit attempted a write');},
    update() {throw Error('read-only audit attempted a write');},
    delete() {throw Error('read-only audit attempted a write');}
  };
  return {db, calls, scans};
}

function denied(run) {
  return assert.rejects(run, e => e?.code === 'attempt/admin-preflight-incomplete' &&
    e.message === 'Administrative attempt audit requires further verification.' &&
    !/private-child|secret|students\//i.test(e.message));
}

function noPrivateFields(report) {
  assert.equal(report.manualApprovalRequired, true);
  assert.deepEqual(Object.keys(report).sort(), [
    'scannedLegacy', 'scannedV2', 'mirrored', 'conflicting',
    'legacyOnly', 'versionedOnly', 'missingStudentsLegacy',
    'ownerMismatchLegacy', 'missingStudentsV2', 'ownerMismatchV2',
    'scannedSkillStats', 'linkedSkillStats', 'missingStudentsSkillStats',
    'ownerMismatchSkillStats', 'reviewRequired', 'manualApprovalRequired'
  ].sort());
  assert.ok(!/kid|\"owner\"|\"new-owner\"|payload|correctAnswer|solution|rubric|students\/|private/i.test(
    JSON.stringify(report)));
}

test('real four-inventory preflight accepts empty stores but never grants approval', async () => {
  const f = fixture();
  const result = await inspectAttemptMigrationAdminPreflight({db: f.db});
  noPrivateFields(result);
  assert.equal(result.reviewRequired, false);
  assert.equal(result.scannedLegacy, 0);
  assert.deepEqual(f.scans, {legacy: 4, v2: 4, skillStats: 2});
});

test('identical v1/v2 envelopes and current parents give count-only report', async () => {
  const f = fixture({old: [legacy('a'), legacy('b', 'second')],
    v2: [versioned('a'), versioned('b', 'second')],
    parents: {kid: student('kid'), second: student('second')}});
  const result = await inspectAttemptMigrationAdminPreflight({db: f.db});
  noPrivateFields(result);
  assert.equal(result.mirrored, 2);
  assert.equal(result.scannedLegacy, 2);
  assert.equal(result.reviewRequired, false);
  assert.deepEqual(f.scans, {legacy: 4, v2: 4, skillStats: 2});
  assert.equal(f.calls.filter(x => x === 'student:read').length, 8);
});

test('orphan and transferred pupil are reported only as aggregate review counts', async () => {
  const f = fixture({old: [legacy('a', 'deleted'), legacy('b', 'moved', 'former')],
    v2: [versioned('a', 'deleted'), versioned('b', 'moved', 'former')],
    parents: {moved: student('moved', 'new-owner')}});
  const report = await inspectAttemptMigrationAdminPreflight({db: f.db});
  noPrivateFields(report);
  assert.deepEqual([report.missingStudentsLegacy, report.missingStudentsV2,
    report.ownerMismatchLegacy, report.ownerMismatchV2], [1, 1, 1, 1]);
  assert.equal(report.reviewRequired, true);
  assert.equal(report.mirrored, 2);
});

test('conflicts and versioned-only result do not count as mirrored', async () => {
  const f = fixture({old: [legacy('a')],
    v2: [versioned('a', 'kid', 'owner', 7), versioned('a', 'other')],
    parents: {kid: student('kid'), other: student('other')}});
  const report = await inspectAttemptMigrationAdminPreflight({db: f.db});
  noPrivateFields(report);
  assert.deepEqual([report.mirrored, report.conflicting,
    report.legacyOnly, report.versionedOnly], [0, 1, 0, 1]);
  assert.equal(report.reviewRequired, true);
});

test('revision drift in mirror confirmation fails closed despite stable counts', async () => {
  const f = fixture({old: [legacy('a')], v2: [versioned('a')], parents: {kid:student('kid')},
    streamRows: (kind, count, rows) => kind === 'legacy' && count === 4
      ? [{...rows[0], updateTime:timestamp(101)}] : rows});
  await denied(() => inspectAttemptMigrationAdminPreflight({db:f.db}));
  assert.deepEqual(f.scans, {legacy: 4, v2: 3, skillStats: 0});
});

test('a parent changing during its inventory is never reported as verified', async () => {
  const f = fixture({old: [legacy('a')], v2: [versioned('a')],
    parents: {kid: student('kid')},
    changedParentAt: (id, read, original) => read === 2
      ? {kid:student('kid', 'other-owner')} : original});
  await denied(() => inspectAttemptMigrationAdminPreflight({db:f.db}));
  assert.equal(f.scans.legacy, 2);
  assert.equal(f.scans.v2, 0);
});

test('legacy, v2 and mirror adapter failures are neutral and stop downstream scans', async () => {
  for (const [stage, errorAt] of [
    ['legacy', 'legacy:count'], ['v2', 'v2:count'], ['mirror', 'v2:stream:3']
  ]) {
    const f = fixture({old: [legacy('a')], v2: [versioned('a')],
      parents: {kid:student('kid')}, errorAt});
    await denied(() => inspectAttemptMigrationAdminPreflight({db:f.db}));
    if (stage === 'legacy') assert.equal(f.scans.v2, 0);
    if (stage === 'v2') assert.equal(f.scans.legacy, 2);
  }
});

test('invalid operator entry point refuses before reads', async () => {
  await denied(() => inspectAttemptMigrationAdminPreflight());
  await denied(() => inspectAttemptMigrationAdminPreflight({db:{collection() {throw Error('secret');}}}));
});

test('operator db getter is refused without execution or private error leakage', async () => {
  let evaluated = 0;
  const input = Object.defineProperty({}, 'db', {get() {
    evaluated++;
    throw Error('private-child-secret');
  }});
  await denied(() => inspectAttemptMigrationAdminPreflight(input));
  assert.equal(evaluated, 0);
});

test('inherited operator db getter is refused before reading Firestore', async () => {
  let evaluated = 0;
  const proto = Object.defineProperty({}, 'db', {get() {
    evaluated++;
    throw Error('private-child-secret');
  }});
  await denied(() => inspectAttemptMigrationAdminPreflight(Object.create(proto)));
  assert.equal(evaluated, 0);
});

test('extra operator keys and symbol metadata fail closed before any Admin reads', async () => {
  for (const addExtra of [
    db => ({db, childName: 'private-child-secret'}),
    db => Object.assign(Object.create(null), {db, unexpectedFlag: true}),
    db => Object.assign({db}, {[Symbol('hidden-operator-option')]: true}),
  ]) {
    const f = fixture();
    await denied(() => inspectAttemptMigrationAdminPreflight(addExtra(f.db)));
    assert.deepEqual(f.calls, [], 'a malformed options object must never scan Firestore');
  }
});


test('combined preflight refuses clean status when only skillStats are stale', async () => {
  const f = fixture({stats:[skillStat('a','kid','former'),skillStat('b','missing')],
    parents:{kid:student('kid')}});
  const report = await inspectAttemptMigrationAdminPreflight({db:f.db});
  noPrivateFields(report);
  assert.equal(report.scannedLegacy, 0);
  assert.equal(report.scannedV2, 0);
  assert.deepEqual([report.scannedSkillStats, report.linkedSkillStats,
    report.missingStudentsSkillStats, report.ownerMismatchSkillStats], [2,0,1,1]);
  assert.equal(report.reviewRequired, true);
  assert.deepEqual(f.scans, {legacy:4,v2:4,skillStats:2});
});

test('invalid stat audit fails entire preflight without private details', async () => {
  const f = fixture({stats:[skillStat('a')], parents:{kid:student('kid')},
    streamRows:(kind,n,items) => kind==='skillStats' && n===2
      ? [{...items[0], updateTime:timestamp(101)}] : items});
  await denied(() => inspectAttemptMigrationAdminPreflight({db:f.db}));
  assert.deepEqual(f.scans, {legacy:4,v2:4,skillStats:2});
});

test('skillStat count failure never produces a clean attempt-only summary', async () => {
  const f = fixture({errorAt:'skillStats:count'});
  await denied(() => inspectAttemptMigrationAdminPreflight({db:f.db}));
  assert.equal(f.scans.skillStats, 0);
});
