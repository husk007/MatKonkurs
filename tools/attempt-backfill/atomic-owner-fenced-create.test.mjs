import test from 'node:test';
import assert from 'node:assert/strict';
import {createAtomicOwnerFencedV2Writer} from './atomic-owner-fenced-create.mjs';

const record = () => ({ownerUserId:'parent-1',payload:{
  schemaVersion:'1.0', studentId:'pupil-1', attemptId:'attempt-1', testId:'test-1',
  rankingKey:{schemaVersion:'1.0',contestId:'kangur',editionId:null,grade:3,
    category:null,stage:null,mode:'training',scoringModel:'kangur-v1',profileVersion:'1.0'},
  startPoints:0,earnedPoints:2,totalPoints:2,maxPoints:10,percentage:20,
  correctCount:1,wrongCount:0,skippedCount:1,totalQuestions:2,
  durationSeconds:90,completedAt:'2026-10-29T18:00:00Z',
  isDemoOffline:true,rankingEligible:false,source:'web-history-v0'
}});
const path = 'students/pupil-1/attemptsV2/attempt-1';
function fakeDb({studentOwner = 'parent-1', source = record(), target = null,
  beforeTransaction = () => {}, fail = null} = {}) {
  const refs = new Map();
  const created = new Map();
  const events = [];
  const db = {
    doc(p) {refs.set(p, true); return {path:p};},
    async runTransaction(callback) {
      beforeTransaction();
      const tx = {
        async get(ref) {
          events.push('get:'+ref.path);
          if (fail) throw new Error(fail);
          const current = ref.path === 'students/pupil-1' ? (studentOwner === null ? null : {studentId:'pupil-1',ownerUserId:studentOwner}) :
            ref.path === 'attempts/attempt-1' ? source :
            ref.path === path ? target : undefined;
          return {exists:current != null, data() {return current;}};
        },
        create(ref, data) {
          events.push('create:'+ref.path);
          created.set(ref.path,data);
        }
      };
      return callback(tx);
    }
  };
  return {db,created,events};
}
const refuses = async promise => assert.rejects(promise,
  error => error.code === 'attempt/backfill-review-required' &&
    !error.message.includes('pupil') && !error.message.includes('attempt-1'));

test('transaction reads current parent, legacy and target before atomic create', async () => {
  const {db,created,events} = fakeDb();
  const data = record();
  const writer = createAtomicOwnerFencedV2Writer(db);
  assert.equal(await writer(path,data), true);
  assert.deepEqual(created.get(path),data);
  assert.deepEqual(events, [
    'get:students/pupil-1','get:attempts/attempt-1',
    'get:'+path,'create:'+path
  ]);
});

test('former owner cannot copy a result when student now belongs to another account', async () => {
  for (const studentOwner of ['parent-2',null]) {
    const {db,created,events} = fakeDb({studentOwner});
    await refuses(createAtomicOwnerFencedV2Writer(db)(path,record()));
    assert.equal(created.size,0);
    assert.equal(events.filter(value => value.startsWith('create:')).length,0);
  }
});

test('a changed or missing legacy source fails without a destination write', async () => {
  for (const source of [null,{...record(),payload:{...record().payload,totalPoints:3}}]) {
    const {db,created} = fakeDb({source});
    await refuses(createAtomicOwnerFencedV2Writer(db)(path,record()));
    assert.equal(created.size,0);
  }
});

test('pre-existing v2 target is never overwritten', async () => {
  const {db,created} = fakeDb({target:record()});
  await refuses(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(created.size,0);
});

test('unexpected paths, identities and untrusted input accessors are refused without getters', async () => {
  const {db,created,events} = fakeDb();
  const writer = createAtomicOwnerFencedV2Writer(db);
  await refuses(writer('students/other/attemptsV2/attempt-1',record()));
  const input = record(); let triggered=0;
  Object.defineProperty(input,'payload',{get(){triggered++;throw Error('private');}});
  await refuses(writer(path,input));
  const payloadProxy = record(); payloadProxy.payload = new Proxy(payloadProxy.payload,
    {get(){triggered++;throw Error('private');}});
  await refuses(writer(path,payloadProxy));
  assert.equal(triggered,0);
  assert.equal(created.size,0);
  const forbidden = record(); forbidden.payload.correctAnswer = 'private';
  await refuses(writer(path,forbidden));
  const accessor = record();
  Object.defineProperty(accessor.payload,'totalPoints',
    {get(){triggered++;throw Error('private');}});
  await refuses(writer(path,accessor));
  const rankingProxy = record(); rankingProxy.payload.rankingKey =
    new Proxy(rankingProxy.payload.rankingKey,{get(){triggered++;throw Error('private');}});
  await refuses(writer(path,rankingProxy));
  assert.equal(triggered,0);
  assert.equal(events.length,0);
});

test('caller mutation after invocation does not poison the transaction create data', async () => {
  const {db,created} = fakeDb();
  const input = record();
  const pending = createAtomicOwnerFencedV2Writer(db)(path,input);
  input.payload.totalPoints = 999;
  assert.equal(await pending,true);
  assert.equal(created.get(path).payload.totalPoints,2);
});

test('SDK failure is neutral, with no private diagnostic string exposed', async () => {
  const {db,created} = fakeDb({fail:'private child path pupil-1'});
  await refuses(createAtomicOwnerFencedV2Writer(db)(path,record()));
  assert.equal(created.size,0);
});

test('direct atomic writer rejects invalid Attempt v1 scalars before cloning nested getters', async () => {
  const {db,created,events} = fakeDb();
  const writer = createAtomicOwnerFencedV2Writer(db);
  let getterCalls = 0;
  const unsafe = record();
  unsafe.payload.testId = {get secret() {getterCalls++; return 'private';}};
  await refuses(writer(path,unsafe));
  assert.equal(getterCalls,0);
  assert.equal(events.length,0);
  assert.equal(created.size,0);
});

test('direct atomic writer refuses ineligible scoring, invalid dates and ranking certification', async () => {
  const mutated = [
    p => { p.rankingEligible = true; },
    p => { p.source = 'private-source'; },
    p => { p.completedAt = '2026-02-30T12:00:00Z'; },
    p => { p.totalPoints = 3; p.percentage = 30; },
    p => { p.correctCount = 2; },
    p => { p.rankingKey.grade = '3'; },
    p => { p.isDemoOffline = 'false'; },
    p => { p.startPoints = Infinity; },
    p => { p.rankingKey.contestId = {nested: 'not-a-string'}; }
  ];
  for (const mutate of mutated) {
    const input = record(); mutate(input.payload);
    const {db,created,events} = fakeDb({source:input});
    await refuses(createAtomicOwnerFencedV2Writer(db)(path,input));
    assert.equal(created.size,0);
    assert.equal(events.length,0);
  }
});

test('valid negative earned points and a starting bonus remain copyable', async () => {
  const valid = record();
  valid.payload.startPoints = 10;
  valid.payload.earnedPoints = -8;
  const {db,created} = fakeDb({source:valid});
  assert.equal(await createAtomicOwnerFencedV2Writer(db)(path,valid),true);
  assert.deepEqual(created.get(path),valid);
});

test('Firestore legacy snapshot accessors cannot masquerade as valid source without execution', async () => {
  for (const keys of [
    ['ownerUserId'], ['payload'], ['payload', 'testId'],
    ['payload', 'rankingKey', 'profileVersion']
  ]) {
    const source = record();
    const parent = keys.slice(0, -1).reduce((object, key) => object[key], source);
    const last = keys.at(-1), original = parent[last];
    let getterCalls = 0;
    Object.defineProperty(parent, last, {
      enumerable: true, get() {getterCalls++; return original;}
    });
    const {db, created, events} = fakeDb({source});
    await refuses(createAtomicOwnerFencedV2Writer(db)(path, record()));
    assert.equal(getterCalls, 0, keys.join('.'));
    assert.equal(created.size, 0, keys.join('.'));
    assert.equal(events.some(event => event.startsWith('create:')), false);
  }
});

test('Firestore legacy nested proxy and additional keys cannot pass source identity', async () => {
  const source = record();
  let proxyTraps = 0;
  source.payload.rankingKey = new Proxy(source.payload.rankingKey, {
    get() {proxyTraps++; throw new Error('private');},
    ownKeys() {proxyTraps++; throw new Error('private');}
  });
  const {db, created} = fakeDb({source});
  await refuses(createAtomicOwnerFencedV2Writer(db)(path, record()));
  assert.equal(proxyTraps, 0);
  assert.equal(created.size, 0);
  const decorated = record();
  decorated.payload.correctAnswer = 'private';
  const other = fakeDb({source:decorated});
  await refuses(createAtomicOwnerFencedV2Writer(other.db)(path, record()));
  assert.equal(other.created.size, 0);
});

test('required non-enumerable data never disappears in a privileged v2 create', async () => {
  // structuredClone omits hidden own fields even though property descriptors
  // can read them. A direct caller must be refused before any SDK operations.
  const hiddenFields = [
    ['ownerUserId'], ['payload'], ['payload', 'studentId'],
    ['payload', 'attemptId'], ['payload', 'testId'], ['payload', 'rankingKey'],
    ['payload', 'rankingKey', 'profileVersion'],
    ['payload', 'totalPoints'], ['payload', 'rankingEligible']
  ];
  for (const keys of hiddenFields) {
    const input = record();
    const parent = keys.slice(0, -1).reduce((object, key) => object[key], input);
    const last = keys.at(-1);
    Object.defineProperty(parent, last, {
      value: parent[last], enumerable: false, writable: true, configurable: true
    });
    const {db, created, events} = fakeDb({source: input});
    await refuses(createAtomicOwnerFencedV2Writer(db)(path, input));
    assert.equal(created.size, 0, keys.join('.'));
    assert.equal(events.length, 0, keys.join('.'));
  }
});
