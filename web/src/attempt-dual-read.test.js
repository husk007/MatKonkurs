import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileAttemptHistoryDualRead } from './attempt-dual-read.js';

function attempt(studentId, attemptId = 'shared', points = 4) {
  return {
    ownerUserId: 'parent',
    payload: {
      schemaVersion: '1.0', attemptId, studentId, testId: 'test-1',
      rankingKey: {schemaVersion:'1.0', contestId:'kangur', editionId:null,
        grade:4, category:null, stage:null, mode:'full', scoringModel:'v1', profileVersion:'1'},
      startPoints:0, earnedPoints:points, totalPoints:points, maxPoints:10,
      percentage:points*10, correctCount:1, wrongCount:0, skippedCount:0,
      totalQuestions:1, durationSeconds:90, completedAt:'2026-10-29T10:00:00Z',
      isDemoOffline:true, rankingEligible:false, source:'web-history-v0'
    }
  };
}
const legacy = data => ({id:data.payload.attemptId, data});
const versioned = data => ({path:`students/${data.payload.studentId}/attemptsV2/${data.payload.attemptId}`,data});
const reconcile = (old=[], next=[], ownerUid='parent') => reconcileAttemptHistoryDualRead({ownerUid,legacyDocuments:old,versionedDocuments:next});
const rejected = operation => assert.throws(operation, error =>
  error.code === 'attempt/dual-read-review-required' && !/student-|private|token/.test(error.message));

test('empty private snapshots yield no history', () => {
  assert.deepEqual(reconcile(), {records:[],legacyOnly:0,versionedOnly:0,mirrored:0});
});
test('two pupils with same attempt ID remain distinct across storage paths', () => {
  const first = attempt('student-1');
  const second = attempt('student-2');
  const result = reconcile([legacy(first)], [versioned(second)]);
  assert.deepEqual(result.records.map(row=>row.studentId).sort(), ['student-1','student-2']);
  assert.deepEqual([result.legacyOnly,result.versionedOnly,result.mirrored],[1,1,0]);
});
test('exact same attempt copied to v2 is included once, even if field order differs', () => {
  const source=attempt('student-1');
  const copied={ownerUserId:source.ownerUserId,payload:{...source.payload,
    rankingKey:{...source.payload.rankingKey}}};
  const result=reconcile([legacy(source)],[versioned(copied)]);
  assert.equal(result.records.length,1);
  assert.equal(result.mirrored,1);
  assert.equal(result.legacyOnly,0);
  assert.equal(result.versionedOnly,0);
});
test('different score for same student/attempt fails closed without preferring either copy', () => {
  rejected(()=>reconcile([legacy(attempt('student-1'))], [versioned(attempt('student-1','shared',5))]));
});
test('different ranking metadata for a mirrored attempt fails closed', () => {
  const first=attempt('student-1'), second=attempt('student-1');
  second.payload.rankingKey.grade=5;
  rejected(()=>reconcile([legacy(first)],[versioned(second)]));
});
test('legacy ID and v2 full path must match payload identity', () => {
  const data=attempt('student-1');
  rejected(()=>reconcile([{id:'not-this-attempt',data}],[]));
  rejected(()=>reconcile([], [{path:'students/student-2/attemptsV2/shared',data}]));
  rejected(()=>reconcile([], [{path:'attempts/shared',data}]));
});
test('duplicate documents in either source fail closed', () => {
  const data=attempt('student-1');
  rejected(()=>reconcile([legacy(data),legacy(data)],[]));
  rejected(()=>reconcile([],[versioned(data),versioned(data)]));
});
test('foreign account and mismatch of identity fail closed', () => {
  const data=attempt('student-1');
  rejected(()=>reconcile([legacy(data)],[], 'another-parent'));
  rejected(()=>reconcile([],[versioned({...data,ownerUserId:'another-parent'})]));
});
test('private answer fields, client ranking and nonstandard data cannot enter merged history', () => {
  const modifications=[
    row=>{row.payload.correctAnswer='private';},
    row=>{row.payload.rankingKey.solution='private';},
    row=>{row.payload.rankingEligible=true;},
    row=>{row.privateAnswerKey='private';},
    row=>{row.payload.totalPoints=Infinity;},
    row=>{row.payload.totalQuestions=99;}
  ];
  for(const modify of modifications){const data=attempt('student-1');modify(data);rejected(()=>reconcile([legacy(data)],[]));}
});
test('malformed segments and unsupported schemas are rejected', () => {
  for(const studentId of ['.', 'student-/bad', '__bad__','\ud800']) {
    rejected(()=>reconcile([], [versioned(attempt(studentId))]));
  }
  const data=attempt('student-1');data.payload.schemaVersion='2.0';
  rejected(()=>reconcile([legacy(data)],[]));
});
test('throwing getters and revoked proxies return neutral errors', () => {
  const bad=attempt('student-1');
  Object.defineProperty(bad.payload, 'totalPoints', {enumerable:true,get(){throw Error('private token');}});
  rejected(()=>reconcile([legacy(bad)],[]));
  const proxy=Proxy.revocable(versioned(attempt('student-1')), {});proxy.revoke();
  rejected(()=>reconcile([], [proxy.proxy]));
});
test('inputs are not mutated and returned data is a clean copy', () => {
  const source=attempt('student-1');
  const before=JSON.stringify(source);
  const result=reconcile([legacy(source)],[]);
  assert.equal(JSON.stringify(source),before);
  assert.notStrictEqual(result.records[0],source.payload);
  assert.notStrictEqual(result.records[0].rankingKey,source.payload.rankingKey);
  result.records[0].rankingKey.grade=12;
  assert.equal(source.payload.rankingKey.grade,4);
});
test('invalid input and incomplete snapshots never produce partial history', () => {
  rejected(()=>reconcileAttemptHistoryDualRead({ownerUid:'parent',legacyDocuments:[],versionedDocuments:null}));
  rejected(()=>reconcileAttemptHistoryDualRead({ownerUid:'',legacyDocuments:[],versionedDocuments:[]}));
  rejected(()=>reconcile([legacy(attempt('student-1'))], [versioned(attempt('student-1','shared',3)),versioned(attempt('student-2','other'))]));
});

test('incoherent archived scoring fails closed in both legacy and versioned storage', () => {
  const mutations = [
    row => { row.percentage = 99; },
    row => { row.earnedPoints = 8; },
    row => { row.startPoints = 1; },
    row => { row.totalPoints = 11; row.percentage = 100; },
    row => { row.maxPoints = 0; row.totalPoints = 0; row.percentage = 0; }
  ];
  for (const mutate of mutations) {
    const source = attempt('student-1');
    mutate(source.payload);
    rejected(() => reconcile([legacy(source)], []));
    rejected(() => reconcile([], [versioned(source)]));
  }
  const rounded = attempt('student-1');
  rounded.payload.totalPoints = 1;
  rounded.payload.earnedPoints = 1;
  rounded.payload.maxPoints = 3;
  rounded.payload.percentage = 33;
  assert.equal(reconcile([legacy(rounded)], []).records.length, 1);
  const penalty = attempt('student-1');
  penalty.payload.totalPoints = -2;
  penalty.payload.earnedPoints = -2;
  penalty.payload.percentage = 0;
  assert.equal(reconcile([], [versioned(penalty)]).records.length, 1);
  const floating = attempt('student-1');
  Object.assign(floating.payload, {startPoints: 0.1, earnedPoints: 0.2,
    totalPoints: 0.3, maxPoints: 3, percentage: 10});
  assert.equal(reconcile([legacy(floating)], []).records.length, 1);
});

test('legacy wrapper getter is rejected without executing user code', () => {
  const value = attempt('student-1');
  const row = legacy(value);
  let calls = 0;
  Object.defineProperty(row, 'data', {enumerable:true, get() { calls++; return value; }});
  rejected(() => reconcile([row], []));
  assert.equal(calls, 0);
});

test('versioned wrapper id/path accessors are rejected before dereference', () => {
  const value = attempt('student-1');
  for (const field of ['data','path']) {
    const row = versioned(value), expected = row[field];
    let calls = 0;
    Object.defineProperty(row, field, {enumerable:true, get() { calls++; return expected; }});
    rejected(() => reconcile([], [row]));
    assert.equal(calls, 0);
  }
});

test('plain null-prototype document wrappers are accepted', () => {
  const data = attempt('student-1');
  assert.equal(reconcile([Object.assign(Object.create(null), legacy(data))], []).legacyOnly, 1);
  assert.equal(reconcile([], [Object.assign(Object.create(null), versioned(data))]).versionedOnly, 1);
});

test('invalid calendar and timezone-less timestamps require manual history review', () => {
  for (const completedAt of ['2026-02-30T10:00:00Z', '2026-10-30T10:00:00',
    '2026-10-30T25:00:00Z', 'not-a-date']) {
    const source = attempt('student-1');
    source.payload.completedAt = completedAt;
    rejected(() => reconcile([legacy(source)], []));
    rejected(() => reconcile([], [versioned(source)]));
  }
});

test('prepared dual-read sorts by actual instant across timezone offsets', () => {
  const earlier = attempt('student-1', 'a');
  earlier.payload.completedAt = '2026-10-30T12:00:00+02:00';
  const later = attempt('student-2', 'b');
  later.payload.completedAt = '2026-10-30T11:30:00Z';
  const result = reconcile([legacy(earlier)], [versioned(later)]);
  assert.deepEqual(result.records.map(r => r.studentId), ['student-2', 'student-1']);
});

test('prepared dual-read retains ordering below millisecond precision', () => {
  const earlier = attempt('student-1', 'a');
  earlier.payload.completedAt = '2026-10-30T10:00:00.123456789Z';
  const later = attempt('student-2', 'b');
  later.payload.completedAt = '2026-10-30T10:00:00.123456790Z';
  assert.deepEqual(reconcile([legacy(earlier)], [versioned(later)])
    .records.map(r => r.studentId), ['student-2', 'student-1']);
});


test('top-level option accessors are never evaluated or leaked', () => {
  for (const field of ['ownerUid', 'legacyDocuments', 'versionedDocuments']) {
    const input = {ownerUid:'parent', legacyDocuments:[], versionedDocuments:[]};
    let called = 0;
    Object.defineProperty(input, field, {enumerable:true, get(){called++;throw new Error('private token');}});
    rejected(() => reconcileAttemptHistoryDualRead(input));
    assert.equal(called, 0);
  }
});
test('top-level option extras, symbols and missing keys are rejected', () => {
  const input = {ownerUid:'parent', legacyDocuments:[], versionedDocuments:[]};
  rejected(() => reconcileAttemptHistoryDualRead({...input, privateAnswerKey:'private'}));
  const extraSymbol = {...input}; extraSymbol[Symbol('private')] = true;
  rejected(() => reconcileAttemptHistoryDualRead(extraSymbol));
  rejected(() => reconcileAttemptHistoryDualRead({ownerUid:'parent', legacyDocuments:[]}));
});
test('top-level options accept exact null-prototype data records', () => {
  const input = Object.assign(Object.create(null), {ownerUid:'parent', legacyDocuments:[], versionedDocuments:[]});
  assert.deepEqual(reconcileAttemptHistoryDualRead(input), {records:[],legacyOnly:0,versionedOnly:0,mirrored:0});
});
test('null and revoked-proxy entry arguments produce only neutral error', () => {
  rejected(() => reconcileAttemptHistoryDualRead(null));
  const proxy = Proxy.revocable({ownerUid:'parent', legacyDocuments:[], versionedDocuments:[]}, {});
  proxy.revoke();
  rejected(() => reconcileAttemptHistoryDualRead(proxy.proxy));
});
