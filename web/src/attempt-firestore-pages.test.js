import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareOwnerAttemptSdkPageReaders } from './attempt-firestore-pages.js';
import { collectCompleteOwnerAttemptSnapshots } from './attempt-snapshot-pages.js';

function fixture() {
  const records = new Map();
  const calls = [];
  let hook = async () => {};
  let fromCache = false;
  let pendingWrites = false;
  const add = (path, id, data) => {
    records.set(path, [...(records.get(path) ?? []), {id, ref:{path:path + '/' + id},
      metadata:{fromCache:false,hasPendingWrites:false}, data:() => data}]);
  };
  const sdk = {
    collection: (_db, ...segments) => ({path:segments.join('/')}),
    where: (name, operator, value) => ({type:'where',name,operator,value}),
    documentId: () => '__name__',
    orderBy: name => ({type:'order', name}),
    limit: count => ({type:'limit',count}),
    startAfter: cursor => ({type:'after', cursor}),
    query: (ref,...constraints) => ({ref,constraints}),
    async getDocsFromServer(query) {
      calls.push(query);
      await hook(query);
      let docs = [...(records.get(query.ref.path) ?? [])];
      for (const c of query.constraints) if (c.type==='where') {
        assert.equal(c.operator,'==');
        docs = docs.filter(d=>d.data()[c.name] === c.value);
      }
      docs.sort((a,b)=>a.id.localeCompare(b.id));
      const after = query.constraints.find(c => c.type==='after');
      if (after) docs = docs.filter(d=>d.id.localeCompare(after.cursor.id)>0);
      const cap = query.constraints.find(c=>c.type==='limit');
      if (cap) docs = docs.slice(0,cap.count);
      return {docs,size:docs.length,metadata:{fromCache,hasPendingWrites:pendingWrites}};
    }
  };
  const student = (id,owner='parent') => add('students',id,{studentId:id,ownerUserId:owner});
  const legacy = (id,studentId='s1',owner='parent') => add('attempts',id,{ownerUserId:owner,payload:{studentId,attemptId:id}});
  const v2 = (studentId,id,owner='parent') => add('students/' + studentId + '/attemptsV2',id,{ownerUserId:owner,payload:{studentId,attemptId:id}});
  const make = (overrides={}) => prepareOwnerAttemptSdkPageReaders({db:{},sdk,ownerUid:'parent',sessionIsCurrent:()=>true,...overrides});
  const collect = async (overrides={}) => collectCompleteOwnerAttemptSnapshots({ownerUid:'parent',sessionIsCurrent:()=>true,...await make(),...overrides});
  return {sdk,add,student,legacy,v2,make,collect,calls,
    hook:setter => {hook=setter;}, cache:val=>{fromCache=val;},
    pending:val=>{pendingWrites=val;},
    docPending:(path,id,val)=>{
      const doc=records.get(path)?.find(row=>row.id===id);
      if (doc) doc.metadata.hasPendingWrites=val;
    }};
}
async function rejects(fn, code='attempt/sdk-read-failed') {
  await assert.rejects(fn, error => error?.code === code && !/token|secret|pupil\.pdf|Sources/.test(error.message));
}

test('server-only owner scope, no collectionGroup; preserves colliding IDs for different students', async () => {
  const f=fixture();
  f.student('alice'); f.student('bob'); f.student('intruder','other');
  f.legacy('same','alice'); f.legacy('foreign','intruder','other');
  f.v2('alice','same'); f.v2('bob','same'); f.v2('intruder','same','other');
  const out=await f.collect({});
  assert.deepEqual(out.legacyDocuments.map(r=>r.id),['same']);
  assert.deepEqual(out.versionedDocuments.map(r=>r.path),[
    'students/alice/attemptsV2/same', 'students/bob/attemptsV2/same'
  ]);
  assert.deepEqual(f.calls.map(q=>q.ref.path),[
    'students','attempts','students/alice/attemptsV2','students/bob/attemptsV2'
  ]);
  for(const q of f.calls) assert.ok(q.constraints.some(c=>c.type==='where'&&c.name==='ownerUserId'&&c.value==='parent'));
  for(const q of f.calls.filter(q=>q.ref.path!=='students')) assert.ok(q.constraints.some(c=>c.type==='order'&&c.name==='__name__'));
});

test('sentinel paginates all 205 legacy records, never truncates at 100/200', async () => {
  const f=fixture();
  for (let i=0;i<205;i++) f.legacy(String(i).padStart(4,'0'));
  const out=await f.collect({});
  assert.equal(out.legacyDocuments.length,205);
  assert.equal(f.calls.filter(q=>q.ref.path==='attempts').length,3);
  assert.ok(f.calls.filter(q=>q.ref.path==='attempts').every(q=>q.constraints.find(c=>c.type==='limit')?.count===101));
});

test('empty students are skipped without incomplete nonfinal pages', async () => {
  const f=fixture();
  f.student('a');f.student('b');f.student('c');
  f.v2('b','one');
  const out=await f.collect();
  assert.deepEqual(out.versionedDocuments.map(r=>r.path),['students/b/attemptsV2/one']);
  assert.deepEqual(f.calls.map(q=>q.ref.path).slice(2),[
    'students/a/attemptsV2','students/b/attemptsV2','students/c/attemptsV2'
  ]);
});

test('v2 pages continue within a student, then across students', async () => {
  const f=fixture();f.student('a');f.student('b');
  for(let i=0;i<5;i++) f.v2('a','p' + i);
  f.v2('b','p0');
  const {fetchVersionedPage}=await f.make({pageSize:2});
  const out=[];let cursor;
  do {
    const p=await fetchVersionedPage({ownerUid:'parent',cursor});
    out.push(...p.rows.map(r=>r.path));
    if(!p.hasMore) break;
    cursor=p.cursor;
  } while(out.length<20);
  assert.equal(out.length,6);
  assert.ok(out.includes('students/b/attemptsV2/p0'));
  assert.equal(new Set(out).size,6);
});

test('hard student limit fails before reading any attempts', async () => {
  const f=fixture();for(let i=0;i<201;i++) f.student('s' + i);
  await rejects(()=>f.make());
  assert.deepEqual(f.calls.map(q=>q.ref.path),['students']);
});

test('bad student binding or unsafe path refuses complete read', async () => {
  for (const [id,data] of [
    ['a',{studentId:'b',ownerUserId:'parent'}],
    ['..',{studentId:'..',ownerUserId:'parent'}],
    ['a/b',{studentId:'a/b',ownerUserId:'parent'}]
  ]) {
    const f=fixture(); f.add('students',id,data);
    await rejects(()=>f.make());
  }
});

test('pending local writes in the students query cannot certify server history', async () => {
  const f=fixture();f.student('a');f.pending(true);
  await rejects(()=>f.make());
  assert.deepEqual(f.calls.map(query=>query.ref.path),['students']);
});

test('a pending legacy page refuses the entire dual-source snapshot', async () => {
  const f=fixture();f.student('a');f.legacy('one');f.v2('a','two');
  f.hook(async query=>{if(query.ref.path==='attempts') f.pending(true);});
  await rejects(()=>f.collect(),'attempt/snapshot-incomplete');
  assert.ok(!f.calls.some(query=>query.ref.path==='students/a/attemptsV2'));
});

test('uncommitted document metadata is rejected even if the query claims committed', async () => {
  const f=fixture();f.student('a');
  f.docPending('students','a',true);
  await rejects(()=>f.make());
});

test('missing pending-write metadata is not evidence of a committed server result', async () => {
  const f=fixture();f.student('a');f.pending(undefined);
  await rejects(()=>f.make());
});

test('a cache snapshot cannot be certified as complete', async () => {
  const f=fixture();f.student('a');f.cache(true);
  await rejects(()=>f.make());
});

test('Auth switch during students read rejects without querying history', async () => {
  const f=fixture();f.student('a');let active=true;
  f.hook(async()=>{active=false;});
  await rejects(()=>f.make({sessionIsCurrent:()=>active}),'session/changed');
  assert.equal(f.calls.length,1);
});

test('Auth switch during a v2 query rejects entire dual read', async () => {
  const f=fixture();f.student('a');f.v2('a','one');let active=true;
  f.hook(async q=>{if(q.ref.path==='students/a/attemptsV2') active=false;});
  const readers=await f.make({sessionIsCurrent:()=>active});
  await rejects(()=>collectCompleteOwnerAttemptSnapshots({
    ownerUid:'parent',sessionIsCurrent:()=>active,...readers
  }),'session/changed');
});

test('SDK errors and hostile error metadata are neutralized', async () => {
  const f=fixture();f.student('a');
  f.hook(async q=>{if(q.ref.path==='attempts') {
    const error=Error('secret token /Sources/pupil.pdf');
    Object.defineProperty(error,'code',{get(){throw Error('private');}});
    throw error;
  }});
  const readers=await f.make();
  await rejects(()=>readers.fetchLegacyPage({ownerUid:'parent'}));
  await rejects(()=>collectCompleteOwnerAttemptSnapshots({
    ownerUid:'parent',sessionIsCurrent:()=>true,...readers
  }),'attempt/snapshot-incomplete');
});

test('cursor tokens cannot be forged, reused or used for another owner', async () => {
  const f=fixture();f.legacy('one');f.legacy('two');f.student('a');f.v2('a','one');f.v2('a','two');
  const readers=await f.make({pageSize:1});
  await rejects(()=>readers.fetchLegacyPage({ownerUid:'other'}));
  await rejects(()=>readers.fetchLegacyPage({ownerUid:'parent',cursor:{}}));
  const first=await readers.fetchLegacyPage({ownerUid:'parent'});
  assert.equal(first.hasMore,true);
  const second=await readers.fetchLegacyPage({ownerUid:'parent',cursor:first.cursor});
  assert.equal(second.hasMore,false);
  await rejects(()=>readers.fetchLegacyPage({ownerUid:'parent',cursor:first.cursor}));
  const v=await readers.fetchVersionedPage({ownerUid:'parent'});
  await rejects(()=>readers.fetchVersionedPage({ownerUid:'parent',cursor:{}}));
  assert.equal((await readers.fetchVersionedPage({ownerUid:'parent',cursor:v.cursor})).hasMore,false);
});

test('no SDK, invalid page size or absent owner causes zero reads', async () => {
  const f=fixture();
  await rejects(()=>f.make({ownerUid:''}));
  await rejects(()=>f.make({pageSize:501}));
  await rejects(()=>f.make({sdk:{getDocsFromServer(){}}}));
  assert.equal(f.calls.length,0);
});

test('returned rows are raw and require reconciler validation before UI', async () => {
  const f=fixture();f.student('a');f.v2('a','x');
  const out=await f.collect();
  assert.equal(out.versionedDocuments[0].data.payload.attemptId,'x');
  assert.equal(out.versionedDocuments[0].data.ownerUserId,'parent');
});

test('roster confirmation refuses omitted and foreign attempt subjects', async () => {
  const f = fixture(); f.student('s1');
  const readers = await f.make();
  await rejects(() => readers.confirmStudentRoster());
  await rejects(() => readers.confirmStudentRoster(['not-owned']));
  assert.equal(f.calls.length, 1); // Invalid subject never triggers another read.
  assert.equal(await readers.confirmStudentRoster(['s1']), true);
  assert.equal(f.calls.length, 2);
});

test('v2 raw pages reject mismatched pupil and attempt identities independently of SDK filtering', async () => {
  for (const payload of [
    {studentId:'b',attemptId:'row'},
    {studentId:'a',attemptId:'different'},
    {studentId:'a'}
  ]) {
    const f=fixture();f.student('a');
    f.add('students/a/attemptsV2','row',{ownerUserId:'parent',payload});
    const {fetchVersionedPage}=await f.make();
    await rejects(()=>fetchVersionedPage({ownerUid:'parent'}));
  }
});

test('v2 raw page never executes an accessor pretending to be a pupil identity', async () => {
  const f=fixture();f.student('a');let called=0;
  const payload=Object.defineProperty({attemptId:'row'},'studentId',{
    enumerable:true,get(){called++;throw Error('private-token');}
  });
  f.add('students/a/attemptsV2','row',{ownerUserId:'parent',payload});
  const {fetchVersionedPage}=await f.make();
  await rejects(()=>fetchVersionedPage({ownerUid:'parent'}));
  assert.equal(called,0);
});

test('v2 raw page rejects inherited owner even if a permissive SDK matched it', async () => {
  const f=fixture();f.student('a');
  const data=Object.create({ownerUserId:'parent'});
  data.payload={studentId:'a',attemptId:'row'};
  f.add('students/a/attemptsV2','row',data);
  const {fetchVersionedPage}=await f.make();
  await rejects(()=>fetchVersionedPage({ownerUid:'parent'}));
});

function mutatePageAfterPreflight(f, targetPath, mutator) {
  const original = f.sdk.getDocsFromServer;
  f.sdk.getDocsFromServer = async query => {
    const snapshot = await original(query);
    if (query.ref.path === targetPath && snapshot.docs.length) {
      const first = snapshot.docs[0], read = first.data;
      first.data = () => { mutator(snapshot); return read(); };
    }
    return snapshot;
  };
}

test('post-read student roster refuses a later pending document', async () => {
  const f = fixture(); f.student('a'); f.student('b');
  mutatePageAfterPreflight(f, 'students', snapshot => {
    snapshot.docs[1].metadata.hasPendingWrites = true;
  });
  await rejects(() => f.make());
});

test('post-read legacy page refuses pending metadata changed by an earlier data callback', async () => {
  const f = fixture(); f.student('a'); f.legacy('one'); f.legacy('two');
  mutatePageAfterPreflight(f, 'attempts', snapshot => {
    snapshot.docs[1].metadata.hasPendingWrites = true;
  });
  const readers = await f.make();
  await rejects(() => readers.fetchLegacyPage({ownerUid:'parent'}));
});

test('post-read v2 page refuses query metadata changed during data callbacks', async () => {
  const f = fixture(); f.student('a'); f.v2('a','one'); f.v2('a','two');
  mutatePageAfterPreflight(f, 'students/a/attemptsV2', snapshot => {
    snapshot.metadata.fromCache = true;
  });
  const readers = await f.make();
  await rejects(() => readers.fetchVersionedPage({ownerUid:'parent'}));
});

test('post-read v2 page refuses a swapped document with unchanged fields', async () => {
  const f = fixture(); f.student('a'); f.v2('a','one'); f.v2('a','two');
  mutatePageAfterPreflight(f, 'students/a/attemptsV2', snapshot => {
    snapshot.docs[1] = {...snapshot.docs[1]};
  });
  const readers = await f.make();
  await rejects(() => readers.fetchVersionedPage({ownerUid:'parent'}));
});

test('the second roster verification also rejects newly pending data', async () => {
  const f = fixture(); f.student('a'); f.student('b');
  const original = f.sdk.getDocsFromServer;
  let rosterReads = 0;
  f.sdk.getDocsFromServer = async query => {
    const snapshot = await original(query);
    if (query.ref.path === 'students' && ++rosterReads === 2) {
      const first = snapshot.docs[0], read = first.data;
      first.data = () => {
        snapshot.docs[1].metadata.hasPendingWrites = true;
        return read();
      };
    }
    return snapshot;
  };
  const readers = await f.make();
  await rejects(() => readers.confirmStudentRoster(['a','b']));
});

test('a fresh docs array per SDK getter read remains valid if server evidence is unchanged', async () => {
  const f = fixture(); f.student('a'); f.v2('a','one');
  const original = f.sdk.getDocsFromServer;
  f.sdk.getDocsFromServer = async query => {
    const snapshot = await original(query);
    const docs = snapshot.docs;
    return {...snapshot, get docs() { return [...docs]; }};
  };
  const output = await f.collect();
  assert.deepEqual(output.versionedDocuments.map(row => row.path),
    ['students/a/attemptsV2/one']);
});

test('prepared SDK roster rejects custom-prototype student payloads', async () => {
  const f = fixture(); f.student('a');
  const sdkRead = f.sdk.getDocsFromServer;
  f.sdk.getDocsFromServer = async query => {
    const snapshot = await sdkRead(query);
    if (query.ref.path === 'students') {
      snapshot.docs[0].data = () => Object.assign(Object.create({untrusted:true}),
        {studentId:'a',ownerUserId:'parent'});
    }
    return snapshot;
  };
  await rejects(() => f.make());
});

test('prepared SDK roster preserves null-prototype student documents', async () => {
  const f = fixture(); f.student('a');
  const sdkRead = f.sdk.getDocsFromServer;
  f.sdk.getDocsFromServer = async query => {
    const snapshot = await sdkRead(query);
    if (query.ref.path === 'students') {
      snapshot.docs[0].data = () => Object.assign(Object.create(null),
        {studentId:'a',ownerUserId:'parent',displayName:'Anon'});
    }
    return snapshot;
  };
  const {confirmStudentRoster} = await f.make();
  assert.equal(await confirmStudentRoster(['a']), true);
});
