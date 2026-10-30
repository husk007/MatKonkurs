import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAttemptMirrorCoverage} from './admin-mirror-coverage.mjs';

const time = (seconds = 1, nanoseconds = 0) => ({seconds, nanoseconds});
const payload = (studentId = 'pupil', attemptId = 'attempt', score = 5) => ({
  schemaVersion: '1.0', studentId, attemptId, totalPoints: score,
  maxPoints: 10, percentage: score * 10, rankingKey: {contestId: 'alfik', grade: 4}
});
const legacy = (id = 'attempt', studentId = 'pupil', score = 5, owner = 'parent') => ({
  id, exists: true, ref: {path: `attempts/${id}`}, updateTime: time(),
  data: () => ({ownerUserId: owner, payload: payload(studentId, id, score)})
});
const v2 = (id = 'attempt', studentId = 'pupil', score = 5, owner = 'parent') => ({
  id, exists: true, ref: {path: `students/${studentId}/attemptsV2/${id}`}, updateTime: time(),
  data: () => ({ownerUserId: owner, payload: payload(studentId, id, score)})
});
function fixture({old = [], next = [], oldAgain = old, nextAgain = next,
  oldCounts = [old.length, old.length], nextCounts = [next.length, next.length],
  failure = null} = {}) {
  const calls = [];
  const query = (name, rows, again, counts) => {
    let countsRead = 0, streamsRead = 0;
    return {
      count() {calls.push(`${name}:count`); return {get: async () => {
        if (failure === `${name}:count`) throw Error('private-child-name');
        return {data: () => ({count: counts[countsRead++]})};
      }};},
      stream() {calls.push(`${name}:stream`); return (async function* () {
        for (const row of (++streamsRead === 1 ? rows : again)) {
          if (failure === `${name}:stream`) throw Error('privateAnswerKey');
          yield row;
        }
      })();}
    };
  };
  const a = query('legacy', old, oldAgain, oldCounts);
  const b = query('v2', next, nextAgain, nextCounts);
  const db = {
    collection(name) {assert.equal(name, 'attempts'); return a;},
    collectionGroup(name) {assert.equal(name, 'attemptsV2'); return b;},
    doc() {throw Error('unexpected lookup');},
    set() {throw Error('writes forbidden');},
    update() {throw Error('writes forbidden');},
    delete() {throw Error('writes forbidden');}
  };
  return {db, calls};
}
const denied = fn => assert.rejects(fn, err =>
  err?.code === 'attempt/mirror-coverage-incomplete' &&
  !/private|parent|pupil|attempt|students\//i.test(err.message.replace('attempt/mirror-', '')));

test('empty source and target are fully accounted for without writing', async () => {
  const {db, calls} = fixture();
  assert.deepEqual(await inspectAttemptMirrorCoverage({db}), {
    scannedLegacy: 0, scannedV2: 0, mirrored: 0, conflicting: 0,
    legacyOnly: 0, versionedOnly: 0, reviewRequired: false
  });
  assert.deepEqual(calls, [
    'legacy:count', 'v2:count', 'legacy:stream', 'v2:stream',
    'legacy:stream', 'v2:stream', 'legacy:count', 'v2:count'
  ]);
});
test('exact mirror with reordered fields is recognized without exposing record data', async () => {
  const original = legacy();
  const mirror = v2();
  mirror.data = () => ({payload: {rankingKey:{grade:4,contestId:'alfik'},
    percentage:50,maxPoints:10,totalPoints:5,attemptId:'attempt',studentId:'pupil',schemaVersion:'1.0'},
    ownerUserId:'parent'});
  assert.deepEqual(await inspectAttemptMirrorCoverage({db:fixture({old:[original],next:[mirror]}).db}), {
    scannedLegacy:1, scannedV2:1, mirrored:1, conflicting:0,
    legacyOnly:0, versionedOnly:0, reviewRequired:false
  });
});
test('different values in same pupil and attempt are conflicts', async () => {
  const result = await inspectAttemptMirrorCoverage({db:fixture({old:[legacy()],next:[v2('attempt','pupil',7)]}).db});
  assert.equal(result.conflicting, 1);
  assert.equal(result.mirrored, 0);
  assert.equal(result.reviewRequired, true);
});
test('same attempt ID on another pupil does not impersonate an exact mirror', async () => {
  const result = await inspectAttemptMirrorCoverage({db:fixture({
    old:[legacy()],next:[v2('attempt','other')]}).db});
  assert.deepEqual([result.legacyOnly, result.versionedOnly, result.conflicting],[1,1,0]);
});
test('legacy-only and versioned-only records are reported as aggregate counters', async () => {
  const result = await inspectAttemptMirrorCoverage({db:fixture({
    old:[legacy('one')],next:[v2('two')]}).db});
  assert.equal(result.legacyOnly,1);
  assert.equal(result.versionedOnly,1);
  assert.equal(result.reviewRequired,true);
  assert.equal(JSON.stringify(result).includes('pupil'),false);
});
test('changed or partial scan and changed counts fail closed', async () => {
  for (const patch of [
    {oldAgain: []}, {nextAgain: []},
    {oldAgain: [legacy('replacement')]}, {nextAgain: [v2('replacement')]},
    {oldAgain:[{...legacy(),updateTime:time(2)}]},
    {nextAgain:[{...v2(),updateTime:time(2)}]},
    {oldCounts:[1,2]}, {nextCounts:[1,2]},
    {oldCounts:[2,2]}, {nextCounts:['1','1']},
    {nextCounts:[20001,20001]}
  ]) {
    await denied(() => inspectAttemptMirrorCoverage({db:fixture({
      old:[legacy()],next:[v2()],...patch}).db}));
  }
});
test('invalid identity, parent path and malformed entry fail closed', async () => {
  for (const bad of [
    {...v2(),ref:{path:'students/other/attemptsV2/attempt'}},
    {...v2(),ref:{path:'students/pupil/attempts/attempt'}},
    {...v2(),exists:false},
    {...v2(),updateTime:null},
    {...v2(),data:()=>({ownerUserId:'parent',payload:{schemaVersion:'1.0',studentId:'pupil',attemptId:'wrong'}})}
  ]) {
    await denied(() => inspectAttemptMirrorCoverage({db:fixture({next:[bad]}).db}));
  }
});
test('untrusted getter and private key cannot be evaluated or compared', async () => {
  let executed = false;
  const getter = {...legacy(),data:()=>Object.defineProperty({},'payload',{get() {
    executed = true; throw Error('private-child-name');
  }})};
  const secret = {...legacy(),data:()=>({...legacy().data(),payload:{
    ...payload(),correctAnswer:'secret'}})};
  await denied(() => inspectAttemptMirrorCoverage({db:fixture({old:[getter]}).db}));
  await denied(() => inspectAttemptMirrorCoverage({db:fixture({old:[secret]}).db}));
  assert.equal(executed,false);
});
test('both stream and count SDK failures return neutral refusal', async () => {
  for (const failure of ['legacy:count','v2:count','legacy:stream','v2:stream']) {
    await denied(() => inspectAttemptMirrorCoverage({db:fixture({old:[legacy()],next:[v2()],failure}).db}));
  }
  await denied(() => inspectAttemptMirrorCoverage());
});

test('direct operator entry rejects accessor options before executing them', async () => {
  let executed = 0;
  const hostile = Object.defineProperty({}, 'db', {get() {
    executed++;
    throw new Error('private-child-secret-token');
  }});
  await denied(() => inspectAttemptMirrorCoverage(hostile));
  assert.equal(executed, 0);
  // An inherited accessor must not be read either.
  await denied(() => inspectAttemptMirrorCoverage(Object.create(hostile)));
  assert.equal(executed, 0);
  // Only the declared own data fields are allowed.
  await denied(() => inspectAttemptMirrorCoverage({db: {}, debug: true}));
});
