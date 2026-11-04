import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSourceProfilePublisher} from '../src/source-profile-publication.mjs';

const hash = 'a'.repeat(64);
const ownerUid = 'parent-1';
const approvalId = 'review-20261105';
const meta = {contestId:'kangur', editionId:'2026', grade:3,
  category:'maluch', stage:null, documentType:'test'};
const profile = () => ({schemaVersion:'1.0',profileVersion:'kangur-2026-grade3-v1',
  contestId:'kangur',editionId:'2026',grades:[3],category:'maluch',stage:null,
  scoringModel:'kangur',questionFormats:['single_choice'],features:{
    difficultyDistribution:{easy:.3,medium:.4,hard:.3}, skills:['logika','geometria'],
    mechanisms:['wzorzec'],answerFormats:['A-E'],visualElements:['figury geometryczne']}});
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function database() {
  const rows = new Map();
  const ops = [];
  const doc = (col,id) => `${col}/${id}`;
  const db = {
    rows,ops,
    collection(col) {return {doc(id) {return {id:doc(col,id)};}};},
    async runTransaction(fn) {return fn({
      async get(ref) {const value=rows.get(ref.id); return {exists:rows.has(ref.id),data:()=>value};},
      create(ref, value) {assert.ok(!rows.has(ref.id)); rows.set(ref.id,value);ops.push(`create:${ref.id}`);},
      update(ref, changes) {assert.ok(rows.has(ref.id));rows.set(ref.id,{...rows.get(ref.id),...changes});ops.push(`update:${ref.id}`);}
    });}
  };
  const draftId = digest([ownerUid,hash]);
  const draftKey=doc('privateSourceImportDrafts',draftId);
  rows.set(draftKey, {schemaVersion:'1.0', ownerUid,sourceSha256:hash,status:'confirmed',
    confirmedMetadata:{...meta},publishReady:false,createdAt:'2026-11-05T00:00:00.000Z'});
  return {db,rows,ops,draftKey};
}
const input = (changes={}) => ({ownerUid,sourceSha256:hash,approvalId,
  operatorApproved:true,profile:profile(), ...changes});

test('atomically publishes a metadata-matched abstract profile with no private identifiers',async()=>{
  const {db,rows,ops,draftKey}=database();
  const publish=createSourceProfilePublisher({db,now:()=>new Date('2026-11-05T00:01:00.000Z')});
  const result=await publish.publish(input());
  assert.equal(result.status,'published');
  assert.equal(result.profileId,digest(['kangur',profile().profileVersion]));
  const publicRow=rows.get('referenceProfiles/'+result.profileId);
  assert.equal(publicRow.approved,true);
  assert.deepEqual(publicRow.payload.sourceHashes,[]);
  assert.deepEqual(publicRow.payload.grades,[3]);
  assert.equal(publicRow.payload.createdAt,'2026-11-05T00:01:00.000Z');
  assert.equal(rows.get(draftKey).publication.approvalId,approvalId);
  assert.deepEqual(ops.map(s=>s.split(':')[0]),['create','update']);
  const serialized=JSON.stringify(publicRow);
  for(const forbidden of [ownerUid,hash,'correctAnswer','rubric','solution','https://'])
    assert.ok(!serialized.includes(forbidden),forbidden);
});

test('same approval/profile is idempotent without extra write; another version conflicts',async()=>{
  const {db,ops}=database();const p=createSourceProfilePublisher({db});
  await p.publish(input());
  assert.equal((await p.publish(input())).status,'already_published');
  assert.equal(ops.length,2);
  await assert.rejects(p.publish(input({profile:{...profile(),profileVersion:'another-v2'}})),/unavailable/);
  await assert.rejects(p.publish(input({approvalId:'different-audit-record'})),/unavailable/);
  assert.equal(ops.length,2);
});

test('never publishes drafts of other owners, unconfirmed drafts, non-tests or fenced accounts',async()=>{
  for(const change of ['owner','status','documentType','fence','unreadableFence']){
    const {db,rows,draftKey,ops}=database();
    if(change==='status') rows.get(draftKey).status='needs_confirmation';
    if(change==='documentType') rows.get(draftKey).confirmedMetadata.documentType='answer_key';
    if(change==='fence') rows.set('accountDeletionJobs/'+ownerUid,{state:'fenced'});
    const p=createSourceProfilePublisher({db});
    if(change==='unreadableFence') {
      const real=db.runTransaction;db.runTransaction=fn=>real.call(db,async tx=>fn({
        ...tx, get: ref=>ref.id.startsWith('accountDeletionJobs/')?
          Promise.resolve({exists:undefined}):tx.get(ref)
      }));
    }
    await assert.rejects(p.publish(input(change==='owner'?{ownerUid:'other-parent'}:{})),/unavailable/);
    assert.equal(ops.length,0,change);
  }
});

test('rejects source content, unknown fields, fabricated scoring and unfinished metadata',async()=>{
  for(const change of [
    {profile:{...profile(),correctAnswer:'A'}},
    {profile:{...profile(),sourceUrl:'https://private.example.org'}},
    {profile:{...profile(),grades:[3,4]}},
    {profile:{...profile(),features:{...profile().features,skills:['Oblicz wynik 3+4?']}}},
    {profile:{...profile(),features:{...profile().features,difficultyDistribution:{easy:1,medium:1,hard:0}}}},
    {profile:{...profile(),questionFormats:['single_choice','single_choice']}},
    {operatorApproved:false},
    {approvalId:'x'},
    {sourceSha256:'not-a-hash'}
  ]){
    const {db,ops}=database();
    await assert.rejects(createSourceProfilePublisher({db}).publish(input(change)),/unavailable/);
    assert.equal(ops.length,0);
  }
  const {db,rows,draftKey,ops}=database();rows.get(draftKey).confirmedMetadata.grade=null;
  await assert.rejects(createSourceProfilePublisher({db}).publish(input()),/unavailable/);
  assert.equal(ops.length,0);
});

test('fails closed if public id is already occupied or published record has been changed',async()=>{
  const {db,rows,ops}=database();
  const pubId=digest(['kangur',profile().profileVersion]);
  rows.set('referenceProfiles/'+pubId,{approved:true,profileVersion:'other'});
  await assert.rejects(createSourceProfilePublisher({db}).publish(input()),/unavailable/);
  assert.equal(ops.length,0);
  rows.delete('referenceProfiles/'+pubId);
  const p=createSourceProfilePublisher({db});await p.publish(input());
  rows.get('referenceProfiles/'+pubId).payload.features.skills=['tampered'];
  await assert.rejects(p.publish(input()),/unavailable/);
});
