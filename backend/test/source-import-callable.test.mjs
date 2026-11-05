import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSourceImportCallableRuntime} from '../src/source-import-runtime.mjs';
import {createSourceImportQuota, createFirebaseV2SourceImportCallable,
  SOURCE_IMPORT_CALLABLE_OPTIONS, MAX_SOURCE_IMPORT_ATTEMPTS} from '../src/source-import-callable.mjs';

const owner = 'parent-A';
const sha = 'a'.repeat(64);
const url = 'https://example.org/private-archive.pdf';
const requestId = '123e4567-e89b-42d3-a456-426614174000';
const otherId = '223e4567-e89b-42d3-a456-426614174000';
const fields = ['contestId','editionId','grade','category','stage','documentType'];
const candidate = {contestId:'kangur',editionId:'2025',grade:3,
  category:'maluch',stage:null,documentType:'test'};
const confidence = Object.fromEntries(fields.map(f => [f, 0.98]));
const draft = () => ({schemaVersion:'1.0',sourceSha256:sha,status:'needs_confirmation',
  candidate:{...candidate},confidence:{...confidence},reviewFields:[],
  confirmedMetadata:null,publishReady:false});
const payload = (id=requestId, address=url) => ({schemaVersion:'1.0',requestId:id,url:address});
const event = (id=requestId, address=url) => ({auth:{uid:owner},
  app:{appId:'firebase-app-1'},data:payload(id,address)});

function memoryDb() {
  const docs = new Map();
  return {docs,
    collection(name) {return {doc(id) {const key=name+'/'+id;return {key,
      async get() {const value=docs.get(key);return {exists:value!==undefined,data:()=>value};}};}};},
    async runTransaction(callback) {
      const pending = new Map();
      const tx = {
        async get(ref) {
          const value = pending.has(ref.key) ? pending.get(ref.key) : docs.get(ref.key);
          return {exists:value!==undefined, data:()=>value};
        },
        create(ref,value) {
          assert.ok(!docs.has(ref.key) && !pending.has(ref.key));
          pending.set(ref.key,value);
        },
        update(ref,changes) {
          const prev = pending.has(ref.key) ? pending.get(ref.key) : docs.get(ref.key);
          assert.ok(prev !== undefined);
          pending.set(ref.key,{...prev,...changes});
        }
      };
      const result = await callback(tx);
      for (const [key,value] of pending) docs.set(key,value);
      return result;
    }
  };
}
class HttpsError extends Error {
  constructor(code,message) {super(message);this.code=code;}
}
function callable({db=memoryDb(),now=()=>Date.UTC(2026,10,4,20),
  maxImportsPerHour=2,importer,draftStore}={}) {
  const quota=createSourceImportQuota({db,now,maxImportsPerHour});
  let options;
  const fn=createFirebaseV2SourceImportCallable({
    onCall:(opts,handler)=>{options=opts;return handler;}, HttpsError,quota,
    importer:importer??{importHttps:async()=>draft()},
    draftStore:draftStore??{find:async()=>draft()}
  });
  return {fn,db,quota,get options(){return options;}};
}

test('factory is private and App Check enforcement is required', () => {
  const item=callable();
  assert.equal(item.options.enforceAppCheck,true);
  assert.deepEqual(item.options,SOURCE_IMPORT_CALLABLE_OPTIONS);
  assert.equal(item.options.timeoutSeconds,120);
});

test('verified auth, App Check and a strict HTTPS-only request are mandatory', async () => {
  const {fn}=callable();
  for (const bad of [
    {...event(),auth:null},
    {...event(),auth:{uid:'../escape'}},
    {...event(),app:null},
    {...event(),app:{appId:'x',alreadyConsumed:true}},
    {...event(),data:{...payload(),ownerUid:'evil'}},
    {...event(),data:payload(requestId,'http://example.org/a.pdf')},
    {...event(),data:payload(requestId,'https://user:pass@example.org/a.pdf')},
    {...event(),data:payload(requestId,'https://example.org/a.pdf#secret')},
    {...event(),data:payload('not-a-v4-uuid')}
  ]) await assert.rejects(fn(bad),e=>e instanceof HttpsError &&
    ['unauthenticated','permission-denied','invalid-argument'].includes(e.code));
});

test('first import reserves quota then returns an answer-free, canonical review', async () => {
  let called=0;
  const item=callable({importer:{importHttps:async(args)=>{
    called++;assert.deepEqual(args,{ownerUid:owner,url});return draft();
  }}});
  const result=await item.fn(event());
  assert.deepEqual(result,draft());
  assert.equal(called,1);
  const jobs=[...item.db.docs.entries()].filter(([k])=>k.startsWith('sourceImportJobs/'));
  const quotas=[...item.db.docs.entries()].filter(([k])=>k.startsWith('sourceImportQuotaHours/'));
  assert.equal(jobs.length,1); assert.equal(quotas.length,1);
  assert.equal(jobs[0][1].status,'done');
  assert.equal(quotas[0][1].count,1);
  const serialized=JSON.stringify([...item.db.docs.values()]);
  for (const secret of [url,'sourceUrl','correctAnswer','rubric','solution','pdfBase64'])
    assert.ok(!serialized.includes(secret),secret);
});

test('same request is idempotent, conflicting URL fails without paid work', async () => {
  let calls=0;
  const item=callable({importer:{importHttps:async()=>{calls++;return draft();}}});
  await item.fn(event());
  assert.deepEqual(await item.fn(event()),draft());
  assert.equal(calls,1);
  await assert.rejects(item.fn(event(requestId,'https://example.com/other.pdf')),
    e=>e.code==='already-exists');
  assert.equal(calls,1);
});

test('quota is scoped to owner/hour; a second request is rejected', async () => {
  const item=callable({maxImportsPerHour:1});
  await item.fn(event());
  await assert.rejects(item.fn(event(otherId)), e=>e.code==='resource-exhausted');
  assert.deepEqual(await item.fn(event()),draft());
  assert.deepEqual(await item.fn({...event(otherId),auth:{uid:'parent-B'}}),draft());
});

test('pending lease protects against duplicate paid imports; expired lease reclaims without recharge', async () => {
  let instant=Date.UTC(2026,10,4,20);
  const db=memoryDb();
  const quota=createSourceImportQuota({db,now:()=>instant});
  const fingerprint=quota.fingerprint(owner,url);
  const first=await quota.claim({ownerUid:owner,requestId,fingerprint});
  assert.equal(first.state,'claimed');
  assert.deepEqual(await quota.claim({ownerUid:owner,requestId,fingerprint}),{state:'pending'});
  instant+=181_000;
  const reclaimed=await quota.claim({ownerUid:owner,requestId,fingerprint});
  assert.equal(reclaimed.state,'claimed');
  assert.notEqual(reclaimed.leaseId,first.leaseId);
  await assert.rejects(quota.complete({ownerUid:owner,requestId,fingerprint,
    leaseId:first.leaseId,sourceSha256:sha}),/unavailable/);
  await quota.complete({ownerUid:owner,requestId,fingerprint,
    leaseId:reclaimed.leaseId,sourceSha256:sha});
  assert.equal((await quota.claim({ownerUid:owner,requestId,fingerprint})).state,'done');
  assert.equal([...db.docs.values()].filter(v=>v.hour!==undefined)[0].count,1);
});

test('one quota reservation cannot fund unlimited Gemini retries after lease expiry', async () => {
  let instant=Date.UTC(2026,10,4,20);
  const db=memoryDb();
  let paidCalls=0;
  const item=callable({db,now:()=>instant,importer:{importHttps:async()=>{
    paidCalls++;return draft();
  }}});
  const fingerprint=item.quota.fingerprint(owner,url);
  for (let n=0;n<MAX_SOURCE_IMPORT_ATTEMPTS;n++) {
    const claim=await item.quota.claim({ownerUid:owner,requestId,fingerprint});
    assert.equal(claim.state,'claimed');
    instant+=181_000;
  }
  const exhausted=await item.quota.claim({ownerUid:owner,requestId,fingerprint});
  assert.deepEqual(exhausted,{state:'retry_exhausted'});
  const job=[...db.docs.entries()].find(([key])=>key.startsWith('sourceImportJobs/'))[1];
  assert.equal(job.attemptCount,MAX_SOURCE_IMPORT_ATTEMPTS);
  assert.equal([...db.docs.values()].find(value=>value.hour!==undefined).count,1);
  await assert.rejects(item.fn(event()),e=>e.code==='resource-exhausted');
  assert.equal(paidCalls,0,'no further paid model call');
});

test('legacy jobs recover once with an initial count of one; invalid counters fail closed', async () => {
  let instant=Date.UTC(2026,10,4,20);
  const db=memoryDb(), quota=createSourceImportQuota({db,now:()=>instant});
  const fingerprint=quota.fingerprint(owner,url);
  await quota.claim({ownerUid:owner,requestId,fingerprint});
  const [key,legacy]=[...db.docs.entries()].find(([path])=>path.startsWith('sourceImportJobs/'));
  delete legacy.attemptCount;
  instant+=181_000;
  assert.equal((await quota.claim({ownerUid:owner,requestId,fingerprint})).state,'claimed');
  assert.equal(db.docs.get(key).attemptCount,2);
  instant+=181_000;
  db.docs.get(key).attemptCount=Number.MAX_SAFE_INTEGER;
  await assert.rejects(quota.claim({ownerUid:owner,requestId,fingerprint}),/unavailable/);
});

test('account deletion fence blocks reservation and completion', async () => {
  const db=memoryDb();
  const quota=createSourceImportQuota({db,now:()=>Date.UTC(2026,10,4,20)});
  const fingerprint=quota.fingerprint(owner,url);
  const claim=await quota.claim({ownerUid:owner,requestId,fingerprint});
  db.docs.set('accountDeletionJobs/'+owner,{state:'fenced'});
  await assert.rejects(quota.claim({ownerUid:owner,requestId:otherId,fingerprint}),
    /fence/);
  await assert.rejects(quota.complete({ownerUid:owner,requestId,fingerprint,
    leaseId:claim.leaseId,sourceSha256:sha}),/fence/);
});

test('provider failures and non-whitelisted output do not leak private content', async () => {
  const privateMessage='PRIVATE PDF content and https://private.example.org/a.pdf';
  const failure=callable({importer:{importHttps:async()=>{throw Error(privateMessage);}}});
  await assert.rejects(failure.fn(event()),e=>e.code==='internal' &&
    !JSON.stringify(e).includes(privateMessage) && !e.message.includes(privateMessage));
  const malicious=callable({importer:{importHttps:async()=>({...draft(),
    correctAnswer:'secret'})}});
  await assert.rejects(malicious.fn(event()),e=>e.code==='internal');
});

test('runtime composes actual PDF intake, Gemini metadata port and private draft replay', async () => {
  const bytes=Buffer.from('%PDF-1.7\\nsynthetic fixture\\n%%EOF\\n');
  const source={bytes,sha256:createHash('sha256').update(bytes).digest('hex'),
    sizeBytes:bytes.length,mime:'application/pdf',originKind:'https'};
  let modelCalls=0,networkCalls=0;
  const ai={models:{async generateContent(input) {
    modelCalls++;
    assert.equal(input.contents[0].parts[1].inlineData.data,bytes.toString('base64'));
    return {text:JSON.stringify({metadata:candidate,confidence}),
      candidates:[{finishReason:'STOP'}]};
  }}};
  const db=memoryDb();
  const fn=createSourceImportCallableRuntime({
    db,ai,HttpsError,onCall:(_options,handler)=>handler,
    receiveHttps:async location=>{assert.equal(location,url);networkCalls++;return source;}
  });
  const first=await fn(event());
  assert.equal(first.sourceSha256,source.sha256);
  assert.equal(first.status,'needs_confirmation');
  assert.equal(first.publishReady,false);
  assert.equal(modelCalls,1);
  assert.equal(networkCalls,1);
  assert.deepEqual(await fn(event()),first);
  assert.equal(modelCalls,1);
  assert.equal(networkCalls,1);
  assert.deepEqual(await fn(event(otherId)),first);
  assert.equal(networkCalls,2); // A fresh request must revalidate incoming bytes.
  assert.equal(modelCalls,1); // Existing owner + SHA draft skips another model call.
  const docs=JSON.stringify([...db.docs.values()]);
  assert.ok(!docs.includes(url));
  assert.ok(!docs.includes(bytes.toString('base64')));
  for(const forbidden of ['correctAnswer','solution','rubric','pdfBase64'])
    assert.ok(!docs.includes(forbidden));
});

test('runtime refuses missing model transport before Callable registration', () => {
  let registered=0;
  assert.throws(()=>createSourceImportCallableRuntime({
    db:memoryDb(),ai:{},onCall:()=>{registered++;},HttpsError
  }),/Trusted Gemini/);
  assert.equal(registered,0);
});
