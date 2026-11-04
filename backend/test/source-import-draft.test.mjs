import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateSourceDraftStore, privateSourceDraftId} from '../src/source-import-draft.mjs';

const hash = 'a'.repeat(64);
const source = {sha256:hash, sizeBytes:200, mime:'application/pdf', originKind:'file'};
const metadata = {contestId:'kangur', editionId:'2025', grade:3,
  category:'maluch', stage:null, documentType:'test'};
const confidence = Object.fromEntries(Object.keys(metadata).map(key => [key, 0.98]));
const extraction = () => ({metadata:{...metadata}, confidence:{...confidence}});
function database() {
  const documents = new Map();
  const calls = [];
  return {documents, calls,
    collection(name) {
      assert.ok(['privateSourceImportDrafts','accountDeletionJobs'].includes(name));
      return {doc(id) {return {id, async get() {const value=documents.get(id);return {exists:!!value,data:()=>value};}};}};
    },
    async runTransaction(callback) {
      return callback({
        async get(ref) {const data = documents.get(ref.id); return {exists:!!data, data:() => data};},
        create(ref, data) {assert.ok(!documents.has(ref.id)); documents.set(ref.id, data); calls.push('create');},
        update(ref, changes) {assert.ok(documents.has(ref.id));
          documents.set(ref.id, {...documents.get(ref.id), ...changes}); calls.push('update');}
      });
    }
  };
}

const create = async (store, ownerUid='user-A', overrides={}) =>
  store.create({ownerUid, source:{...source}, extraction:{...extraction(), ...overrides}});

test('create is private, metadata-only, no raw PDF, URL or unverified publication', async () => {
  const db=database(); const store=createPrivateSourceDraftStore({db});
  const result=await create(store);
  assert.equal(result.status, 'needs_confirmation');
  assert.equal(result.publishReady,false);
  assert.equal(db.documents.size,1);
  const persisted=[...db.documents.values()][0];
  assert.equal(persisted.ownerUid,'user-A');
  assert.equal(persisted.schemaVersion,'1.0');
  for (const forbidden of ['bytes','sourceUrl','correctAnswer','solution','rubric','pdfBase64'])
    assert.ok(!JSON.stringify(persisted).includes(forbidden));
  assert.equal(Object.keys(persisted).includes('createdAt'),true);
});

test('same SHA and same extraction is idempotent; conflicting metadata cannot overwrite', async () => {
  const db=database(); const store=createPrivateSourceDraftStore({db});
  await create(store);
  assert.equal((await create(store)).status,'needs_confirmation');
  assert.deepEqual(db.calls,['create']);
  const different=extraction(); different.metadata.grade=4;
  await assert.rejects(store.create({ownerUid:'user-A',source,extraction:different}),/rejected/);
  assert.equal(db.documents.size,1);
});

test('two owners receive distinct hidden IDs and drafts', async () => {
  const db=database(); const store=createPrivateSourceDraftStore({db});
  await create(store,'user-A'); await create(store,'user-B');
  assert.equal(db.documents.size,2);
  assert.notEqual(privateSourceDraftId('user-A',hash),privateSourceDraftId('user-B',hash));
  assert.ok(!privateSourceDraftId('user-A',hash).includes(hash));
  await assert.rejects(store.confirm({ownerUid:'user-C',sourceSha256:hash,metadata}),/rejected/);
});

test('explicit correction confirms only allowed metadata, never publishes', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  await create(store);
  const corrected={...metadata, grade:4};
  const result=await store.confirm({ownerUid:'user-A',sourceSha256:hash,metadata:corrected});
  assert.equal(result.status,'confirmed');
  assert.deepEqual(result.confirmedMetadata,corrected);
  assert.equal(result.publishReady,false);
  assert.equal((await store.confirm({ownerUid:'user-A',sourceSha256:hash,metadata:corrected})).status,'confirmed');
  assert.deepEqual(db.calls,['create','update']);
  await assert.rejects(store.confirm({ownerUid:'user-A',sourceSha256:hash,metadata}),/rejected/);
});

test('rejects malicious extra fields, invalid classification and missing essential identity', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  await create(store);
  for(const invalid of [
    {...metadata, sourceUrl:'https://secret.example.org'},
    {...metadata, correctAnswer:'a'},
    {...metadata, grade:null},
    {...metadata, contestId:'omj',stage:null},
    {...metadata, editionId:null},
    {...metadata, documentType:null},
    {...metadata, grade:55}
  ]) await assert.rejects(store.confirm({ownerUid:'user-A',sourceSha256:hash,metadata:invalid}),/(rejected|Invalid private)/);
  assert.deepEqual(db.calls,['create']);
});

test('never trusts client bytes or auxiliary fields in extraction/source', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  await assert.rejects(store.create({ownerUid:'user-A',source:{...source,bytes:Buffer.from('PDF')},extraction:extraction()}),/Invalid private/);
  await assert.rejects(create(store,'user-A',{metadata:{...metadata, rubric:'private'}}),/Invalid private/);
  await assert.rejects(create(store,'user-A',{sourceUrl:'https://private.example.org'}),/Invalid private/);
  assert.equal(db.documents.size,0);
});

test('unknown owners, wrong SHA and invalid Admin port fail closed', async () => {
  assert.throws(()=>createPrivateSourceDraftStore({db:{}}),/Admin/);
  assert.throws(()=>privateSourceDraftId('../bad',hash),/rejected/);
  const db=database();const store=createPrivateSourceDraftStore({db});
  await assert.rejects(create(store,'/other'),/rejected/);
  await assert.rejects(store.confirm({ownerUid:'user-A',sourceSha256:'x',metadata}),/rejected/);
  assert.equal(db.documents.size,0);
});


test('owner-only find reads existing review without leaking other user drafts', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  assert.equal(await store.find({ownerUid:'user-A',sourceSha256:hash}),null);
  const first=await create(store,'user-A');
  assert.deepEqual(await store.find({ownerUid:'user-A',sourceSha256:hash}),first);
  assert.equal(await store.find({ownerUid:'user-B',sourceSha256:hash}),null);
  const confirmed=await store.confirm({ownerUid:'user-A',sourceSha256:hash,metadata});
  assert.deepEqual(await store.find({ownerUid:'user-A',sourceSha256:hash}),confirmed);
});

test('private find refuses corrupted data and invalid owner/SHA', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  await create(store);
  await assert.rejects(store.find({ownerUid:'../fake',sourceSha256:hash}),/rejected/);
  await assert.rejects(store.find({ownerUid:'user-A',sourceSha256:'not-sha'}),/rejected/);
  const id=privateSourceDraftId('user-A',hash);
  db.documents.set(id,{...db.documents.get(id),publishReady:true});
  await assert.rejects(store.find({ownerUid:'user-A',sourceSha256:hash}),/rejected/);
});

test('account-deletion fence blocks both draft creation and later confirmation', async () => {
  const db=database();const store=createPrivateSourceDraftStore({db});
  await create(store,'user-B');
  db.documents.set('user-A',{schemaVersion:'1.0',state:'fenced'});
  await assert.rejects(create(store,'user-A'),/fence/);
  db.documents.set('user-B',{schemaVersion:'1.0',state:'fenced'});
  await assert.rejects(store.confirm({ownerUid:'user-B',sourceSha256:hash,metadata}),/fence/);
  assert.deepEqual(db.calls,['create']);
});
