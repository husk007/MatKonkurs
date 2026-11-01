import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareOwnerAttemptSdkPageReaders} from './attempt-firestore-pages.js';
import {collectCompleteOwnerAttemptSnapshots} from './attempt-snapshot-pages.js';

// Fake SDK models the shape of Firestore queries, not its Rules engine.
function fixture({ignoreStudentFilter = false} = {}) {
  const records = new Map(), calls = [];
  let active = true, hook = () => {};
  const add = (path, id, data) => {
    const rows = records.get(path) ?? [];
    rows.push({id, ref:{path: path + '/' + id},
      metadata:{fromCache:false, hasPendingWrites:false}, data:() => data});
    records.set(path, rows);
  };
  const sdk = {
    collection: (_db, ...segments) => ({path:segments.join('/')}),
    where: (name, operator, value) => ({type:'where',name,operator,value}),
    documentId: () => '__name__',
    orderBy: name => ({type:'order',name}),
    limit: count => ({type:'limit',count}),
    startAfter: cursor => ({type:'after',cursor}),
    query: (ref,...constraints) => ({ref,constraints}),
    async getDocsFromServer(q) {
      calls.push(q);
      hook(q);
      let rows = [...(records.get(q.ref.path) ?? [])];
      for (const c of q.constraints) if(c.type === 'where') {
        assert.equal(c.operator,'==');
        if (ignoreStudentFilter && c.name === 'payload.studentId') continue;
        rows = rows.filter(row => c.name.split('.').reduce((value,key)=>value?.[key],row.data()) === c.value);
      }
      rows.sort((a,b)=>a.id.localeCompare(b.id));
      const after = q.constraints.find(c=>c.type==='after');
      if (after) rows = rows.filter(row=>row.id.localeCompare(after.cursor.id)>0);
      const cap = q.constraints.find(c=>c.type==='limit');
      if (cap) rows = rows.slice(0,cap.count);
      return {docs:rows,size:rows.length,metadata:{fromCache:false,hasPendingWrites:false}};
    }
  };
  const student = (id,owner='parent') => add('students',id,{studentId:id,ownerUserId:owner});
  const legacy = (id,studentId='a',owner='parent') => add('attempts',id,{ownerUserId:owner,payload:{studentId,attemptId:id}});
  const make = (overrides = {}) => prepareOwnerAttemptSdkPageReaders({
    db:{},sdk,ownerUid:'parent',sessionIsCurrent:()=>active,pageSize:2,...overrides
  });
  return {add,student,legacy,make,calls,setActive:value=>{active=value;},hook:callback=>{hook=callback;}};
}

async function collect(reader) {
  const rows=[];
  let cursor, calls=0;
  for (;;) {
    if (++calls>50) throw Error('unbounded pages');
    const page=await reader({ownerUid:'parent',cursor});
    rows.push(...page.rows);
    if(!page.hasMore) return rows;
    assert.ok(page.rows.length > 0);
    assert.ok(page.cursor);
    cursor=page.cursor;
  }
}

function errorCode(error, code='attempt/sdk-read-failed') {
  return error?.code===code && !/private|token|secret|student|parent|attempts\//.test(error.message);
}

test('opt-in mode queries current pupils separately and excludes former pupils of the same owner', async () => {
  const f=fixture();
  f.student('a');f.student('b');f.student('someone-else','other');
  f.legacy('01','a');f.legacy('02','a');f.legacy('03','a');
  f.legacy('11','b');f.legacy('12','b');
  f.legacy('90','transferred');f.legacy('91','deleted');
  f.legacy('92','someone-else','other');
  const reader = await f.make({legacyReadScope:'current-students'});
  const rows = await collect(reader.fetchLegacyPage);
  assert.deepEqual(rows.map(row=>row.id),['01','02','03','11','12']);
  const historyQueries=f.calls.filter(q=>q.ref.path==='attempts');
  assert.equal(historyQueries.length,3); // two pages a, then one page b
  for (const q of historyQueries) {
    assert.ok(q.constraints.some(c=>c.type==='where'&&c.name==='ownerUserId'&&c.value==='parent'));
    assert.ok(q.constraints.some(c=>c.type==='where'&&c.name==='payload.studentId'&&['a','b'].includes(c.value)));
    assert.ok(q.constraints.some(c=>c.type==='order'&&c.name==='__name__'));
  }
});

test('existing all-owner mode remains unchanged and still exposes former-pupil rows to operator reader', async () => {
  const f=fixture();f.student('a');f.legacy('01','a');f.legacy('02','former');
  const reader=await f.make();
  assert.deepEqual((await collect(reader.fetchLegacyPage)).map(row=>row.id),['01','02']);
  for (const q of f.calls.filter(q=>q.ref.path==='attempts')) {
    assert.ok(!q.constraints.some(c=>c.type==='where'&&c.name==='payload.studentId'));
  }
});

test('empty roster does not query legacy collection in current-student mode', async () => {
  const f=fixture();f.legacy('orphan','lost');
  const reader=await f.make({legacyReadScope:'current-students'});
  assert.deepEqual(await collect(reader.fetchLegacyPage),[]);
  assert.deepEqual(f.calls.map(q=>q.ref.path),['students']);
});

test('invalid scope rejects before any SDK read', async () => {
  const f=fixture();
  for(const scope of [null,'', 'former-owners',{},'CURRENT-STUDENTS']) {
    await assert.rejects(()=>f.make({legacyReadScope:scope}),errorCode);
  }
  assert.equal(f.calls.length,0);
});

test('forged and replayed cursors never switch student partitions', async () => {
  const f=fixture();f.student('a');f.student('b');
  f.legacy('01','a');f.legacy('02','a');f.legacy('11','b');
  const {fetchLegacyPage}=await f.make({legacyReadScope:'current-students',pageSize:1});
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent',cursor:{}}),errorCode);
  const first=await fetchLegacyPage({ownerUid:'parent'});
  const second=await fetchLegacyPage({ownerUid:'parent',cursor:first.cursor});
  assert.deepEqual([first.rows[0].id,second.rows[0].id],['01','02']);
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent',cursor:first.cursor}),errorCode);
  const third=await fetchLegacyPage({ownerUid:'parent',cursor:second.cursor});
  assert.equal(third.rows[0].id,'11');
  assert.equal(third.hasMore,false);
});

test('a buggy SDK ignoring the student filter fails before returning other child records', async () => {
  const f=fixture({ignoreStudentFilter:true});
  f.student('a');f.legacy('01','other');
  const {fetchLegacyPage}=await f.make({legacyReadScope:'current-students'});
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent'}),errorCode);
});

test('unexpected student getter cannot be evaluated by scope validation', async () => {
  const f=fixture({ignoreStudentFilter:true});
  f.student('a');
  let calls=0;
  const payload=Object.defineProperty({attemptId:'01'},'studentId',{
    get(){calls++;throw Error('private-token');},enumerable:true
  });
  f.add('attempts','01',{ownerUserId:'parent',payload});
  const {fetchLegacyPage}=await f.make({legacyReadScope:'current-students'});
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent'}),errorCode);
  assert.equal(calls,0);
});

test('Auth change during a scoped page rejects with session-changed without partial rows', async () => {
  const f=fixture();f.student('a');f.legacy('01','a');
  const reader=await f.make({legacyReadScope:'current-students'});
  f.hook(q=>{if(q.ref.path==='attempts')f.setActive(false);});
  await assert.rejects(()=>reader.fetchLegacyPage({ownerUid:'parent'}),error=>errorCode(error,'session/changed'));
});


test('two-source coordinator consumes scoped legacy and v2 without merging identities or exposing former pupils', async () => {
  const f=fixture();
  f.student('a');f.student('b');f.legacy('01','a');f.legacy('02','former');
  f.add('students/b/attemptsV2','01',{ownerUserId:'parent',payload:{studentId:'b',attemptId:'01'}});
  const readers=await f.make({legacyReadScope:'current-students'});
  const result=await collectCompleteOwnerAttemptSnapshots({
    ownerUid:'parent',sessionIsCurrent:()=>true,...readers
  });
  assert.deepEqual(result.legacyDocuments.map(row=>row.id),['01']);
  assert.deepEqual(result.versionedDocuments.map(row=>row.path),['students/b/attemptsV2/01']);
  assert.ok(f.calls.some(q=>q.ref.path==='attempts'&&
    q.constraints.some(c=>c.name==='payload.studentId'&&c.value==='a')));
});



test('101 current pupils with mirrored attempts can exceed 100 pages without silent truncation', async () => {
  const f = fixture();
  for (let i = 0; i < 101; i++) {
    const studentId = 's-' + String(i).padStart(3, '0');
    const attemptId = 'attempt-' + i;
    f.student(studentId);
    f.legacy(attemptId, studentId);
    f.add('students/' + studentId + '/attemptsV2', attemptId,
      {ownerUserId: 'parent', payload: {studentId, attemptId}});
  }
  const readers = await f.make({legacyReadScope: 'current-students', pageSize: 100});
  assert.ok(readers.maxPagesPerSource >= 101);
  const records = await collectCompleteOwnerAttemptSnapshots({
    ownerUid: 'parent', sessionIsCurrent: () => true, ...readers
  });
  assert.equal(records.legacyDocuments.length, 101);
  assert.equal(records.versionedDocuments.length, 101);
  assert.equal(f.calls.filter(q => q.ref.path === 'attempts').length, 101);
  assert.equal(f.calls.filter(q => q.ref.path.includes('attemptsV2')).length, 101);
});

test('future scoped legacy query has a dedicated composite index without dropping old indexes', () => {
  const indexes=JSON.parse(readFileSync(new URL('../../firestore.indexes.json',import.meta.url)));
  const attempts=indexes.indexes.filter(row=>row.collectionGroup==='attempts'&&row.queryScope==='COLLECTION');
  const fields=attempts.map(row=>row.fields.map(field=>[field.fieldPath,field.order]));
  assert.ok(fields.some(row=>JSON.stringify(row)===JSON.stringify([
    ['ownerUserId','ASCENDING'],['payload.studentId','ASCENDING']])));
  assert.ok(fields.some(row=>JSON.stringify(row)===JSON.stringify([
    ['ownerUserId','ASCENDING'],['payload.completedAt','DESCENDING']])));
});

test('scoped legacy page rejects a document whose payload attemptId disagrees with its path', async () => {
  const f=fixture();f.student('a');
  f.add('attempts','row',{ownerUserId:'parent',payload:{studentId:'a',attemptId:'other'}});
  const {fetchLegacyPage}=await f.make({legacyReadScope:'current-students'});
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent'}),errorCode);
});

test('scoped legacy page does not execute a payload attemptId getter', async () => {
  const f=fixture();f.student('a');let calls=0;
  const payload=Object.defineProperty({studentId:'a'},'attemptId',{
    enumerable:true,get(){calls++;throw Error('private-token');}
  });
  f.add('attempts','row',{ownerUserId:'parent',payload});
  const {fetchLegacyPage}=await f.make({legacyReadScope:'current-students'});
  await assert.rejects(()=>fetchLegacyPage({ownerUid:'parent'}),errorCode);
  assert.equal(calls,0);
});
