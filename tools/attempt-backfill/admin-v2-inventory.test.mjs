import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectAttemptV2AdminInventory} from './admin-v2-inventory.mjs';

const envelope = (studentId, attemptId = 'shared', owner = 'parent') => ({
  ownerUserId: owner, payload: {studentId, attemptId, privateMarker: 'private-child'}
});
const item = (studentId, attemptId, owner) => {
  const path = 'students/' + studentId + '/attemptsV2/' + attemptId;
  return {exists: true, ref: {path}, updateTime: {seconds: 100, nanoseconds: 1},
    data: () => envelope(studentId, attemptId, owner)};
};
const student = (id, owner = 'parent') => ({studentId: id, ownerUserId: owner, displayName: 'private-child'});

function fixture({items = [], secondItems = items, parents = {}, secondParents = parents,
  parentTimes = {}, secondParentTimes = parentTimes,
  counts = [items.length, items.length], failAt = null} = {}) {
  const events = [];
  let reads = 0;
  let streams = 0;
  const parentReads = new Map();
  const query = {
    count() {
      events.push('count');
      return {get: async () => {
        events.push('count-read');
        if (failAt === 'count') throw Error('secret-token');
        return {data: () => ({count: counts[reads++]})};
      }};
    },
    stream() {
      events.push('stream');
      return (async function* () {
        for (const snapshot of (++streams === 1 ? items : secondItems)) {
          if (failAt === 'stream') throw Error('Sources/private.pdf');
          yield snapshot;
        }
      })();
    },
    where() { throw Error('must not filter out orphan rows'); }
  };
  const db = {
    collectionGroup(name) {
      events.push('group:' + name);
      if (name !== 'attemptsV2') throw Error('wrong collection');
      return query;
    },
    doc(path) {
      events.push('doc:' + path);
      return {path, get: async () => {
        if (failAt === 'parent') throw Error('secret-token');
        const id = path.split('/')[1];
        const pass = parentReads.get(id) ?? 0;
        parentReads.set(id, pass + 1);
        const source = pass === 0 ? parents : secondParents;
        const times = pass === 0 ? parentTimes : secondParentTimes;
        const exists = Object.hasOwn(source, id);
        const updateTime = Object.hasOwn(times, id) ? times[id] : {seconds: 300, nanoseconds: 1};
        return {id, ref: {path}, exists, ...(exists ? {updateTime} : {}), data: () => source[id]};
      }};
    },
    set() {throw Error('unexpected write');},
    update() {throw Error('unexpected write');},
    delete() {throw Error('unexpected write');}
  };
  return {db, events};
}
const denied = fn => assert.rejects(fn, error =>
  error.code === 'attempt/v2-admin-inventory-incomplete' &&
  !['private-child', 'Sources', 'secret-token', 'students/'].some(s => error.message.includes(s)));

test('empty count and stream yield an aggregate-only report', async () => {
  const f = fixture();
  assert.deepEqual(await inspectAttemptV2AdminInventory({db: f.db}), {
    scanned: 0, linked: 0, missingStudent: 0, ownerMismatch: 0, reviewRequired: false
  });
  assert.deepEqual(f.events, ['group:attemptsV2','count','count-read','stream','stream','count','count-read']);
});

test('unfiltered collection-group sees shared attempt ID and deleted parents', async () => {
  const f = fixture({items: [item('alice','same'), item('bob','same'), item('deleted','q'), item('changed','r','old')],
    parents: {alice: student('alice'), bob: student('bob'), changed: student('changed','new')}});
  const result = await inspectAttemptV2AdminInventory({db: f.db});
  assert.deepEqual(result, {scanned:4,linked:2,missingStudent:1,ownerMismatch:1,reviewRequired:true});
  assert.ok(!['alice','bob','deleted','changed','private-child','students/'].some(s => JSON.stringify(result).includes(s)));
  assert.equal(f.events.filter(x => x === 'count-read').length,2);
  assert.deepEqual(f.events.filter(x => x.startsWith('doc:')).sort(),
    ['doc:students/alice','doc:students/alice','doc:students/bob','doc:students/bob',
      'doc:students/changed','doc:students/changed','doc:students/deleted','doc:students/deleted']);
});

test('a repeated student is read once per pass and rechecked', async () => {
  const f = fixture({items: [item('alice','one'),item('alice','two')],parents:{alice:student('alice')}});
  assert.equal((await inspectAttemptV2AdminInventory({db:f.db})).linked,2);
  assert.deepEqual(f.events.filter(x=>x === 'doc:students/alice'),['doc:students/alice','doc:students/alice']);
});

test('a silently truncated stream never yields a partial inventory', async () => {
  const f = fixture({items:[item('alice','a')],parents:{alice:student('alice')},counts:[2,2]});
  await denied(()=>inspectAttemptV2AdminInventory({db:f.db}));
});

test('a document count changing between scans is rejected', async () => {
  const f = fixture({items:[item('alice','a')],parents:{alice:student('alice')},counts:[1,2]});
  await denied(()=>inspectAttemptV2AdminInventory({db:f.db}));
});

test('invalid, over-limit and missing count evidence are refused before a scan', async () => {
  for (const value of [undefined,null,-1,1.5,'1',20001,Number.NaN]) {
    const f=fixture({counts:[value, value]});
    await denied(()=>inspectAttemptV2AdminInventory({db:f.db}));
    assert.ok(!f.events.includes('stream'));
  }
});

test('malformed SDK snapshots, parent identity and duplicate rows fail closed', async () => {
  for (const snapshot of [
    {...item('alice','a'), exists:false},
    {...item('alice','a'), ref:{path:'students/alice/attemptsV2/other'}},
    {...item('alice','a'),data:()=>({...envelope('alice','a'),correctAnswer:'secret-token'})}
  ]) {
    const f=fixture({items:[snapshot],parents:{alice:student('alice')}});
    await denied(()=>inspectAttemptV2AdminInventory({db:f.db}));
  }
  const dupe=fixture({items:[item('alice','a'),item('alice','a')],parents:{alice:student('alice')}});
  await denied(()=>inspectAttemptV2AdminInventory({db:dupe.db}));
  const corrupted=fixture({items:[item('alice','a')],parents:{alice:student('not-alice')}});
  await denied(()=>inspectAttemptV2AdminInventory({db:corrupted.db}));
});

test('SDK stream/count/parent errors are redacted and never partially returned', async () => {
  for (const failAt of ['stream','count','parent']) {
    const f=fixture({items:[item('alice','a')],parents:{alice:student('alice')},failAt});
    await denied(()=>inspectAttemptV2AdminInventory({db:f.db}));
  }
});

test('invalid Admin entry point and non-stream query are denied', async () => {
  await denied(()=>inspectAttemptV2AdminInventory());
  const f=fixture();
  const invalid={...f.db, collectionGroup:()=>({count:()=>({get:async()=>({data:()=>({count:0})})}),stream:()=>[]})};
  await denied(()=>inspectAttemptV2AdminInventory({db:invalid}));
});

test('second stream rejects same-count replacement, edit, truncation and duplicates', async () => {
  const original = item('alice', 'a'), parents = {alice: student('alice')};
  for (const secondItems of [
    [item('alice', 'b')],
    [{...original, updateTime: {seconds: 100, nanoseconds: 2}}],
    [],
    [original, original]
  ]) {
    const f = fixture({items: [original], secondItems, parents, counts: [1, 1]});
    await denied(() => inspectAttemptV2AdminInventory({db: f.db}));
  }
});

test('missing, non-finite and malformed server updateTime evidence fail closed', async () => {
  for (const updateTime of [
    undefined, null, {seconds: 1.5, nanoseconds: 0},
    {seconds: 1, nanoseconds: -1}, {seconds: 1, nanoseconds: 1000000000},
    {seconds: '1', nanoseconds: 0}
  ]) {
    const f = fixture({items: [{...item('alice', 'a'), updateTime}],
      parents: {alice: student('alice')}});
    await denied(() => inspectAttemptV2AdminInventory({db: f.db}));
  }
});

test('confirmation scan must be a complete async iterable', async () => {
  const f = fixture({items: [item('alice','a')], parents: {alice: student('alice')}});
  let scans = 0;
  const db = {...f.db, collectionGroup(name) {
    const query = f.db.collectionGroup(name);
    return {...query, stream() { return ++scans === 1 ? query.stream() : []; }};
  }};
  await denied(() => inspectAttemptV2AdminInventory({db}));
});

test('parent deletion and recreation between scans invalidate unchanged attempt history', async () => {
  const a = item('alice','a');
  for (const [parents, secondParents] of [
    [{alice:student('alice')}, {}],
    [{}, {alice:student('alice')}]
  ]) {
    await denied(() => inspectAttemptV2AdminInventory({db: fixture({
      items:[a], parents, secondParents, counts:[1,1]
    }).db}));
  }
});

test('parent revision and owner change invalidate an otherwise stable inventory', async () => {
  const parents = {alice:student('alice')};
  for (const secondParentTimes of [
    {alice: {seconds:300,nanoseconds:2}},
    {alice:null},
    {alice:{seconds:300,nanoseconds:1000000000}}
  ]) {
    await denied(() => inspectAttemptV2AdminInventory({db: fixture({
      items:[item('alice','a')], parents, secondParentTimes
    }).db}));
  }
  await denied(() => inspectAttemptV2AdminInventory({db: fixture({
    items:[item('alice','a')], parents, secondParents:{alice:student('alice','another')}
  }).db}));
});

test('invalid revision of an existing parent fails before publishing a report', async () => {
  for (const parentTimes of [{alice:undefined},{alice:{seconds:'300',nanoseconds:1}}]) {
    await denied(() => inspectAttemptV2AdminInventory({db:fixture({
      items:[item('alice','a')],parents:{alice:student('alice')},parentTimes
    }).db}));
  }
});

test('direct operator entry rejects accessor options before executing them', async () => {
  let executed = 0;
  const hostile = Object.defineProperty({}, 'db', {get() {
    executed++;
    throw new Error('private-child-secret-token');
  }});
  await denied(() => inspectAttemptV2AdminInventory(hostile));
  assert.equal(executed, 0);
  // An inherited accessor must not be read either.
  await denied(() => inspectAttemptV2AdminInventory(Object.create(hostile)));
  assert.equal(executed, 0);
  // Only the declared own data fields are allowed.
  await denied(() => inspectAttemptV2AdminInventory({db: {}, debug: true}));
});
