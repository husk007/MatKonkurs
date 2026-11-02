import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectConfirmedStudentList} from './owned-student-list.js';

function snapshot(ids = ['a'], options = {}) {
  const docs = ids.map(id => ({
    id, ref: {path: 'students/' + id},
    metadata: {fromCache: false, hasPendingWrites: false},
    data: () => ({studentId: id, ownerUserId: 'parent', displayName: 'Kid ' + id,
      schemaVersion:'1.0', createdAt: '2026-01-' + (id === 'a' ? '02' : '01'), updatedAt:'2026-01-03'})
  }));
  return {docs, size: docs.length,
    metadata: {fromCache: false, hasPendingWrites: false}, ...options};
}

const refused = snapshot => assert.throws(() => projectConfirmedStudentList(snapshot, 'parent'), TypeError);

test('returns detached, ordered current pupils and preserves their IDs', () => {
  const snap = snapshot(['a', 'b']);
  const list = projectConfirmedStudentList(snap, 'parent');
  assert.deepEqual(list.map(s => s.studentId), ['b', 'a']);
  assert.deepEqual(list.map(s => s.displayName), ['Kid b', 'Kid a']);
  assert.notStrictEqual(list[0], snap.docs[1].data());
  assert.deepEqual(projectConfirmedStudentList(snapshot([]), 'parent'), []);
});

test('does not accept cached, pending, partial or oversized query pages', () => {
  for (const s of [snapshot(['a'], {metadata:{fromCache:true,hasPendingWrites:false}}),
    snapshot(['a'], {metadata:{fromCache:false,hasPendingWrites:true}}),
    snapshot(['a'], {metadata:{fromCache:false}}),snapshot(['a'], {size:2}),
    snapshot(Array.from({length:201}, (_,i) => String(i)))]) refused(s);
});

test('preflights every document before reading any student profile', () => {
  for (const mutate of [
    s => {s.docs[1].metadata.hasPendingWrites = true;},
    s => {s.docs[1].ref.path = 'students/other';},
    s => {s.docs[1].data = null;},
    s => {s.docs[1].id = 'a';}
  ]) {
    const s = snapshot(['a', 'b']);let called = 0;
    s.docs[0].data = () => {called++; return {studentId:'a', ownerUserId:'parent', displayName:'Kid'};};
    mutate(s);
    refused(s);
    assert.equal(called, 0);
  }
});

test('refuses foreign, mismatched or hidden identity and name without invoking name getter', () => {
  for (const data of [
    {studentId:'different', ownerUserId:'parent', displayName:'Kid'},
    {studentId:'a', ownerUserId:'other', displayName:'Kid'},
    {studentId:'a', ownerUserId:'parent'},
    {studentId:'a', ownerUserId:'parent', displayName:''}
  ]) {
    const s=snapshot();s.docs[0].data = () => data;refused(s);
  }
  let getters=0;
  const s=snapshot();s.docs[0].data = () => {
    const data={studentId:'a',ownerUserId:'parent'};
    Object.defineProperty(data,'displayName',{enumerable:true,get(){getters++;throw Error('child secret');}});
    return data;
  };
  refused(s); assert.equal(getters,0);
});

test('fresh docs arrays from the SDK getter do not cause false rejection', () => {
  const s=snapshot(['a','b']);
  const captured=s.docs;
  Object.defineProperty(s,'docs',{get() {return [...captured];}});
  assert.deepEqual(projectConfirmedStudentList(s,'parent').map(x=>x.studentId), ['b','a']);
});

test('late SDK callback cannot silently replace a verified roster document', () => {
  const s=snapshot(['a','b']);
  s.docs[1].data=()=> {s.docs[0].metadata.fromCache=true;return {studentId:'b',ownerUserId:'parent',displayName:'B'};};
  refused(s);
});

test('extra fields and null-prototype records do not prevent older profile display', () => {
  const s=snapshot();s.docs[0].data=()=>Object.assign(Object.create(null),
    {studentId:'a',ownerUserId:'parent',displayName:'Anon',customField:'legacy'});
  assert.deepEqual(projectConfirmedStudentList(s,'parent'), [{studentId:'a',ownerUserId:'parent',displayName:'Anon',createdAt:'',updatedAt:'',schemaVersion:''}]);
});

test('active listStudents uses a server-only page with bounded limit and projection', () => {
  const source=readFileSync(new URL('./firebase.js',import.meta.url),'utf8');
  const start=source.indexOf('export async function listStudents() {');
  const end=source.indexOf('export async function saveStudent(',start);
  assert.ok(start >= 0 && end > start);
  const block=source.slice(start,end);
  assert.match(block,/projectConfirmedStudentList/);
  assert.match(block,/getDocsFromServer\(query\(collection\(db, 'students'\),/);
  assert.match(block,/where\('ownerUserId', '==', user\.uid\), limit\(201\)/);
  assert.doesNotMatch(block,/snap\.docs\.map\(d => d\.data\(\)\)/);
});
