import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirebaseV2SourceReviewCallables, SOURCE_REVIEW_CALLABLE_OPTIONS} from '../src/source-review-callables.mjs';

const SHA = 'a'.repeat(64);
const metadata = {contestId:'kangur',editionId:'2025',grade:3,category:'maluch',stage:null,documentType:'test'};
class HttpsError extends Error {constructor(code,message){super(message);this.code=code;}}
const event = (data, uid='owner-A', publisher=false) => ({data,auth:{uid,token:{sourceProfilePublisher:publisher}},app:{appId:'test-app'}});
const getData = {schemaVersion:'1.0',sourceSha256:SHA};
const confirmData = {...getData,metadata};
const publishData = {schemaVersion:'1.0',ownerUid:'owner-A',sourceSha256:SHA,
  approvalId:'approval-001', reviewed:true, profile:{schemaVersion:'1.0'}};
function setup() {
  const calls=[];
  const draft = {schemaVersion:'1.0',sourceSha256:SHA,status:'needs_confirmation',
    candidate:metadata,confidence:Object.fromEntries(Object.keys(metadata).map(k=>[k,1])),
    reviewFields:[],confirmedMetadata:null,publishReady:false};
  const draftStore={
    async find(params){calls.push(['find',params]);return params.ownerUid==='owner-A'?draft:null;},
    async confirm(params){calls.push(['confirm',params]);return {...draft,status:'confirmed',confirmedMetadata:params.metadata};}
  };
  const publisher={async publish(params){calls.push(['publish',params]);return {profileId:'b'.repeat(64),status:'published'};}};
  const authAdmin={async getUser(uid){calls.push(['getUser',uid]);return {uid,disabled:false,customClaims:{sourceProfilePublisher:true}};}};
  const redactDraft = d => {calls.push(['redact']);return {sourceSha256:d.sourceSha256,status:d.status};};
  const onCall=(options,handler)=>{assert.deepEqual(options,SOURCE_REVIEW_CALLABLE_OPTIONS);return handler;};
  const handlers=createFirebaseV2SourceReviewCallables({onCall,HttpsError,draftStore,publisher,authAdmin,redactDraft});
  return {calls,handlers,authAdmin,draftStore,publisher,redactDraft};
}
async function code(call,expected){await assert.rejects(call,err=>err instanceof HttpsError && err.code===expected);}

test('owner may read only own draft; result is redacted',async()=>{
  const {handlers,calls}=setup();
  assert.deepEqual(await handlers.getDraft(event(getData)),{sourceSha256:SHA,status:'needs_confirmation'});
  await code(handlers.getDraft(event(getData,'owner-B')),'not-found');
  assert.deepEqual(calls[0],['find',{ownerUid:'owner-A',sourceSha256:SHA}]);
  assert.deepEqual(calls[2],['find',{ownerUid:'owner-B',sourceSha256:SHA}]);
});

test('owner can confirm only own exact metadata, no client role or source fields',async()=>{
  const {handlers,calls}=setup();
  assert.equal((await handlers.confirmDraft(event(confirmData))).status,'confirmed');
  assert.deepEqual(calls[0],['confirm',{ownerUid:'owner-A',sourceSha256:SHA,metadata}]);
  for(const invalid of [{...confirmData,ownerUid:'owner-B'},
    {...confirmData,metadata:{...metadata,correctAnswer:'A'}},
    {...confirmData,metadata:{grade:3}}, {...confirmData,sourceUrl:'https://site.test'},
    {...confirmData,sourceSha256:'z'}])
    await code(handlers.confirmDraft(event(invalid)),'invalid-argument');
  assert.equal(calls.filter(c=>c[0]==='confirm').length,1);
});

test('unverified identity/App Check fails before reading or writing',async()=>{
  const {handlers,calls}=setup();
  for(const handler of [handlers.getDraft,handlers.confirmDraft,handlers.publishProfile]) {
    const payload=handler===handlers.getDraft?getData:handler===handlers.confirmDraft?confirmData:publishData;
    await code(handler(event(payload,null)),'unauthenticated');
    await code(handler({...event(payload),app:null}),'permission-denied');
    await code(handler({...event(payload),app:{appId:'a',alreadyConsumed:true}}),'permission-denied');
  }
  assert.equal(calls.length,0);
});

test('operator publication requires both signed claim and current Admin role',async()=>{
  const {handlers,calls,authAdmin}=setup();
  await code(handlers.publishProfile(event(publishData)),'permission-denied');
  assert.equal(calls.length,0);
  authAdmin.getUser=async uid=>({uid,disabled:true,customClaims:{sourceProfilePublisher:true}});
  await code(handlers.publishProfile(event(publishData,'operator-A',true)),'permission-denied');
  authAdmin.getUser=async uid=>({uid,disabled:false,customClaims:{}});
  await code(handlers.publishProfile(event(publishData,'operator-A',true)),'permission-denied');
  assert.equal(calls.filter(c=>c[0]==='publish').length,0);
});

test('authorized operator must explicitly review; no unverified approval flag',async()=>{
  const {handlers,calls}=setup();
  await code(handlers.publishProfile(event({...publishData,reviewed:false},'operator-A',true)),'invalid-argument');
  await code(handlers.publishProfile(event({...publishData,operatorApproved:true},'operator-A',true)),'invalid-argument');
  const published=await handlers.publishProfile(event(publishData,'operator-A',true));
  assert.deepEqual(published,{schemaVersion:'1.0',profileId:'b'.repeat(64),status:'published'});
  const args=calls.find(c=>c[0]==='publish')[1];
  assert.deepEqual(args,{ownerUid:'owner-A',sourceSha256:SHA,approvalId:'approval-001',operatorApproved:true,profile:{schemaVersion:'1.0'}});
});

test('backend errors are sanitized and no private payloads leak',async()=>{
  const {handlers,draftStore,publisher,authAdmin}=setup();
  draftStore.find=async()=>{throw new Error('Private URL and PDF text');};
  draftStore.confirm=async()=>{throw new Error('solution/rubric');};
  publisher.publish=async()=>{throw new Error('Private source bytes');};
  await code(handlers.getDraft(event(getData)),'internal');
  await code(handlers.confirmDraft(event(confirmData)),'internal');
  await code(handlers.publishProfile(event(publishData,'operator-A',true)),'internal');
  authAdmin.getUser=async()=>{throw new Error('Admin secret');};
  await code(handlers.publishProfile(event(publishData,'operator-A',true)),'permission-denied');
});

test('no registration without trusted ports and no automatic publishing',()=>{
  assert.throws(()=>createFirebaseV2SourceReviewCallables({}),/Trusted/);
  assert.equal(Object.keys(setup().handlers).length,3);
});
