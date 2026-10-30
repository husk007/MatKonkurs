import test from 'node:test';
import assert from 'node:assert/strict';
import { auditVersionedAttemptParents } from './audit-v2-parents.mjs';

const record = (studentId, attemptId='same', owner='parent') => ({
  path: 'students/' + studentId + '/attemptsV2/' + attemptId,
  data: {ownerUserId:owner,payload:{studentId,attemptId,secret:'never-expose-this'}}
});
const parent = (id, owner='parent') => ({id,data:{studentId:id,ownerUserId:owner,displayName:'private-child'}});
function setup(rows=[],parents={}) {
  const lookups=[];
  return {
    options: {
      scanAllV2: async function* () {yield* rows;},
      getStudent: async id => {lookups.push(id); return parents[id] ?? null;}
    }, lookups
  };
}
const rejected = fn => assert.rejects(fn,e=>e.code==='attempt/v2-parent-audit-incomplete' &&
  !/never-expose|private-child|Sources|secret-token/.test(e.message));

test('empty complete inventory returns only zero counters', async () => {
  const {options}=setup();
  assert.deepEqual(await auditVersionedAttemptParents(options),
    {scanned:0,linked:0,missingStudent:0,ownerMismatch:0,reviewRequired:false});
});

test('two students may have the same attempt ID; only aggregate counts escape', async () => {
  const {options}=setup([record('alice'),record('bob')],{alice:parent('alice'),bob:parent('bob')});
  const result=await auditVersionedAttemptParents(options);
  assert.deepEqual(result,{scanned:2,linked:2,missingStudent:0,ownerMismatch:0,reviewRequired:false});
  assert.doesNotMatch(JSON.stringify(result),/alice|bob|never-expose|studentId|attemptId/);
});

test('missing parent document is counted without skipping orphan subcollections', async () => {
  const {options}=setup([record('deleted'),record('live')],{live:parent('live')});
  assert.deepEqual(await auditVersionedAttemptParents(options),
    {scanned:2,linked:1,missingStudent:1,ownerMismatch:0,reviewRequired:true});
});

test('ownership mismatch requests manual review; no automatic reassignment', async () => {
  const {options}=setup([record('a','x','owner-a')],{a:parent('a','owner-b')});
  assert.deepEqual(await auditVersionedAttemptParents(options),
    {scanned:1,linked:0,missingStudent:0,ownerMismatch:1,reviewRequired:true});
});

test('parent lookup is reused only within this invocation', async () => {
  const f=setup([record('a','x'),record('a','y')],{a:parent('a')});
  assert.equal((await auditVersionedAttemptParents(f.options)).linked,2);
  assert.deepEqual(f.lookups,['a']);
  await auditVersionedAttemptParents(f.options);
  assert.deepEqual(f.lookups,['a','a']);
});

test('duplicate paths or forged document identity fail the entire scan', async () => {
  for(const rows of [[record('a'),record('a')],
    [{...record('a'),path:'students/a/attemptsV2/fake'}],
    [record('a/b')], [record('a','__reserved__')]]) {
    await rejected(()=>auditVersionedAttemptParents(setup(rows,{a:parent('a')}).options));
  }
});

test('corrupt parent identity and unreadable snapshot are rejected', async () => {
  for (const parents of [{a:{...parent('a'),id:'another'}},
    {a:{id:'a',data:{studentId:'a',ownerUserId:null}}}]) {
    await rejected(()=>auditVersionedAttemptParents(setup([record('a')],parents).options));
  }
  const bad=record('a');
  Object.defineProperty(bad.data.payload,'studentId',{get(){throw Error('secret-token');}});
  await rejected(()=>auditVersionedAttemptParents(setup([bad],{a:parent('a')}).options));
});

test('untrusted scan or lookup failure never emits a partial count', async () => {
  await rejected(()=>auditVersionedAttemptParents());
  await rejected(()=>auditVersionedAttemptParents({scanAllV2:()=>[record('a')],getStudent:async()=>null}));
  await rejected(()=>auditVersionedAttemptParents({
    scanAllV2: async function*(){yield record('a');throw Error('Sources/private.pdf');},
    getStudent:async id=>parent(id)
  }));
  await rejected(()=>auditVersionedAttemptParents({
    scanAllV2:async function*(){yield record('a');},
    getStudent:async()=>{throw Error('secret-token');}
  }));
});

test('direct operator entry rejects accessor options before executing them', async () => {
  let executed = 0;
  const hostile = Object.defineProperty({getStudent: async () => null}, 'scanAllV2', {get() {
    executed++;
    throw new Error('private-child-secret-token');
  }});
  await rejected(() => auditVersionedAttemptParents(hostile));
  assert.equal(executed, 0);
  // An inherited accessor must not be read either.
  await rejected(() => auditVersionedAttemptParents(Object.create(hostile)));
  assert.equal(executed, 0);
  // Only the declared own data fields are allowed.
  await rejected(() => auditVersionedAttemptParents({scanAllV2: async function* () {}, getStudent: async () => null, debug: true}));
});
