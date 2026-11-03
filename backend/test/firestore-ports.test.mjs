import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirestorePorts, approvedProfileId, generatorJobId, generationQuotaId} from '../src/firestore-ports.mjs';
import {MAX_FIRESTORE_TIMESTAMP_MS, MAX_FIRESTORE_LEASE_MS} from '../src/firestore-clock.mjs';
import {makeGeneratorSuccess, makeGeneratorError} from '../../shared/generator-protocol.mjs';

function memoryFirestore() {
  const docs=new Map();
  const reference=(name,id)=>({name,id,key:`${name}/${id}`});
  const snapshot=r=>({exists:docs.has(r.key),data:()=>structuredClone(docs.get(r.key))});
  const db={collection(name){return {doc(id){return {...reference(name,id),get:async()=>snapshot(reference(name,id))}}};},
    async runTransaction(callback){
      const writes=[];
      const tx={get:async r=>snapshot(r),create:(r,v)=>writes.push(['create',r,structuredClone(v)]),
        update:(r,v)=>writes.push(['update',r,structuredClone(v)])};
      const output=await callback(tx);
      for(const [op,r,v] of writes){
        if(op==='create'){if(docs.has(r.key))throw Error('Already exists');docs.set(r.key,v);}
        else {if(!docs.has(r.key))throw Error('Missing');docs.set(r.key,{...docs.get(r.key),...v});}
      }
      return output;
    }};
  return {db,docs};
}
const request={schemaVersion:'1.0',requestId:'req_backend_2026_AAAAA1',contestId:'kangur',
  editionId:'2026',grade:3,category:'Maluch',stage:null,mode:'practice',difficulty:'mixed',
  profileVersion:'kangur-2026-v1',executionMode:'online'};
const publicTest={schemaVersion:'1.0',testId:'backend-test-uuid-001',contestId:'kangur',
  editionId:'2026',grade:3,category:'Maluch',stage:null,mode:'practice',title:'Test',
  durationMinutes:15,scoringModel:'kangur',profileVersion:'kangur-2026-v1',
  generatorVersion:'backend-core-v1',startPoints:0,maxPoints:3,
  generatedAt:'2026-10-17T00:00:00Z',instructions:[],isDemoOffline:false,
  questions:[{id:'q1',number:1,formatId:'numeric',prompt:'Oblicz 2 + 3.',
    options:[],statements:[],points:3,difficulty:1,skill:'arytmetyka',subskills:[],visual:null}]};
const response=makeGeneratorSuccess(request,publicTest,'backend');
const key={schemaVersion:'1.0',testId:publicTest.testId,profileVersion:request.profileVersion,
  scoringModel:'kangur',rubricVersion:null,
  answers:[{questionId:'q1',correctAnswer:'5',solution:'2+3=5',rubric:null,distractorReasons:{}}]};
const job={ownerUid:'parent-1',requestId:request.requestId,fingerprint:'a'.repeat(64)};

test('claim is owner scoped, idempotent and rejects parameter conflict',async()=>{
  const {db,docs}=memoryFirestore();const {jobs}=createFirestorePorts({db,clock:()=>0});
  const first=await jobs.claim(job);
  assert.equal(first.state,'claimed');assert.ok(first.leaseId);
  assert.equal((await jobs.claim(job)).state,'pending');
  assert.equal((await jobs.claim({...job,fingerprint:'b'.repeat(64)})).state,'conflict');
  assert.equal((await jobs.claim({...job,ownerUid:'parent-2'})).state,'claimed');
  assert.equal([...docs.keys()].filter(x=>x.startsWith('generationJobs/')).length,2);
  assert.notEqual(generatorJobId('parent-1',request.requestId),generatorJobId('parent-2',request.requestId));
});

test('private key is in backend-only doc, public test contains no answers',async()=>{
  const {db,docs}=memoryFirestore();const {jobs}=createFirestorePorts({db,clock:()=>10});
  const claim=await jobs.claim(job);
  await jobs.finish({...job,leaseId:claim.leaseId,request,response,privateAnswerKey:key});
  const saved=await jobs.claim(job);
  assert.equal(saved.state,'done');assert.deepEqual(saved.response,response);
  const publicDoc=docs.get(`tests/${publicTest.testId}`);
  const answerDoc=docs.get(`privateAnswerKeys/${publicTest.testId}`);
  assert.equal(publicDoc.ownerUserId,'parent-1');
  assert.equal(JSON.stringify(publicDoc).includes('correctAnswer'),false);
  assert.equal(answerDoc.payload.answers[0].correctAnswer,'5');
  assert.equal(JSON.stringify(saved).includes('correctAnswer'),false);
});

test('error is cached without creating test or answer key',async()=>{
  const {db,docs}=memoryFirestore();const {jobs}=createFirestorePorts({db,clock:()=>10});
  const claim=await jobs.claim(job);
  await jobs.finish({...job,leaseId:claim.leaseId,request,
    response:makeGeneratorError(request,'GENERATION_FAILED'),privateAnswerKey:null});
  assert.equal([...docs.keys()].filter(x=>x.startsWith('generationJobs/')).length,1);
  assert.equal((await jobs.claim(job)).response.error.code,'GENERATION_FAILED');
});

test('lease expiry recovers and fences the old worker',async()=>{
  const {db}=memoryFirestore();let time=1;
  const {jobs}=createFirestorePorts({db,clock:()=>time,leaseMs:30_000});
  const first=await jobs.claim(job);
  time=30_002;
  const second=await jobs.claim(job);
  assert.equal(second.state,'claimed');assert.notEqual(first.leaseId,second.leaseId);
  await assert.rejects(jobs.finish({...job,leaseId:first.leaseId,request,response,privateAnswerKey:key}),/Stale/);
  await jobs.finish({...job,leaseId:second.leaseId,request,response,privateAnswerKey:key});
  assert.equal((await jobs.claim(job)).state,'done');
});

test('profile lookup requires explicit approval and pinned reference',async()=>{
  const {db,docs}=memoryFirestore();const ports=createFirestorePorts({db});
  const id=approvedProfileId(request.contestId,request.profileVersion);
  assert.equal((await ports.profiles.resolve(request)),null);
  const rec={approved:true,profileVersion:request.profileVersion,
    payload:{contestId:request.contestId,profileVersion:request.profileVersion},policy:{questionCount:1}};
  docs.set(`referenceProfiles/${id}`,rec);
  assert.deepEqual(await ports.profiles.resolve(request),{approved:true,profile:rec.payload,policy:rec.policy});
});

test('service and transactional ports integrate without leaking a private key', async()=>{
  const {createGeneratorService}=await import('../src/generation-core.mjs');
  const {db,docs}=memoryFirestore();
  const id=approvedProfileId(request.contestId,request.profileVersion);
  docs.set(`referenceProfiles/${id}`,{
    approved:true,profileVersion:request.profileVersion,
    payload:{schemaVersion:'1.0',profileVersion:request.profileVersion,
      contestId:request.contestId,editionId:request.editionId,
      grades:[request.grade],category:request.category,stage:request.stage,
      scoringModel:'kangur',questionFormats:['numeric'],features:{
        difficultyDistribution:{easy:1,medium:0,hard:0},
        skills:['arithmetic'],mechanisms:['counting'],
        answerFormats:['number'],visualElements:['none']
      }},
    policy:{title:'Test',questionCount:1,points:[3],startPoints:0,maxPoints:3,
      durationMinutes:15,instructions:[]}
  });
  const storage=createFirestorePorts({db,clock:()=>10});
  let generateCount=0;
  const svc=createGeneratorService({...storage,
    makeId:()=>publicTest.testId,
    clock:()=>publicTest.generatedAt,
    planner:{plan:async()=>({slots:[{skill:'arithmetic',mechanism:'addition',
      formatId:'numeric',difficulty:1}]})},
    writer:{generate:async()=>{
      generateCount++;
      return {questions:[{prompt:'Add 2 and 3.',options:[],statements:[],subskills:[],
        visual:null,answer:{correctAnswer:'5',solution:'2 + 3 = 5',rubric:null,
          distractorReasons:{}}}]};
    }},
    verifier:{verify:async payload=>{
      assert.equal(JSON.stringify(payload).includes('correctAnswer'),false);
      return {qualityPassed:true,answers:[{questionId:'q1',correctAnswer:'5',
        mathChecked:true,visualGrounded:true,reasoning:'Independent calculation'}]};
    }}
  });
  const context={ownerUid:job.ownerUid,appCheckVerified:true,request};
  const generated=await svc(context);
  assert.equal(generated.status,'ok');
  assert.equal(generateCount,1);
  assert.equal(JSON.stringify(generated).includes('correctAnswer'),false);
  assert.equal(docs.get(`privateAnswerKeys/${publicTest.testId}`).payload.answers[0].correctAnswer,'5');
  assert.equal(JSON.stringify(docs.get(`tests/${publicTest.testId}`)).includes('solution'),false);
  assert.deepEqual(await svc(context),generated);
  assert.equal(generateCount,1,'replayed request must not regenerate');
});


test('hourly quota stops third request atomically',async()=>{
  const {db,docs}=memoryFirestore();
  const {jobs}=createFirestorePorts({db,clock:()=>1_000,maxJobsPerHour:2});
  assert.equal((await jobs.claim({...job,requestId:'first'})).state,'claimed');
  assert.equal((await jobs.claim({...job,requestId:'second'})).state,'claimed');
  assert.deepEqual(await jobs.claim({...job,requestId:'third'}),{state:'rate_limited',retryAfterSeconds:3599});
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,2);
  assert.equal([...docs.keys()].filter(x=>x.startsWith('generationJobs/')).length,2);
});
test('replay, conflict and lease re-claim do not spend another slot',async()=>{
  const {db,docs}=memoryFirestore();let time=0;
  const {jobs}=createFirestorePorts({db,clock:()=>time,leaseMs:30_000,maxJobsPerHour:1});
  const first=await jobs.claim(job);
  assert.equal((await jobs.claim(job)).state,'pending');
  assert.equal((await jobs.claim({...job,fingerprint:'f'.repeat(64)})).state,'conflict');
  time=30_001;
  const reclaimed=await jobs.claim(job);
  assert.equal(reclaimed.state,'claimed');
  assert.notEqual(reclaimed.leaseId,first.leaseId);
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
  assert.equal((await jobs.claim({...job,requestId:'another'})).state,'rate_limited');
});
test('UTC boundary resets hour quota',async()=>{
  let now=12*3600_000;
  const {db,docs}=memoryFirestore();
  const {jobs}=createFirestorePorts({db,clock:()=>now,maxJobsPerHour:1});
  assert.equal((await jobs.claim({...job,requestId:'a'})).state,'claimed');
  now+=3599999;
  assert.deepEqual(await jobs.claim({...job,requestId:'b'}),{state:'rate_limited',retryAfterSeconds:1});
  now++;
  assert.equal((await jobs.claim({...job,requestId:'c'})).state,'claimed');
  for(const hour of [12,13])
    assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,hour)}`).count,1);
});
test('quotas are per owner and quota IDs conceal UID',async()=>{
  const {db,docs}=memoryFirestore();
  const {jobs}=createFirestorePorts({db,clock:()=>0,maxJobsPerHour:1});
  assert.equal((await jobs.claim(job)).state,'claimed');
  assert.equal((await jobs.claim({...job,requestId:'another'})).state,'rate_limited');
  assert.equal((await jobs.claim({...job,requestId:'another',ownerUid:'different-parent'})).state,'claimed');
  const ids=[...docs.keys()].filter(k=>k.startsWith('generationQuotaHours/'));
  assert.equal(ids.length,2);
  assert.equal(ids.some(k=>k.includes('parent')),false);
});
test('invalid caps and corrupted quota fail closed',async()=>{
  const {db,docs}=memoryFirestore();
  for(const cap of [0,-1,1.5,241,'8'])
    assert.throws(()=>createFirestorePorts({db,maxJobsPerHour:cap}),/Trusted Firestore/);
  const {jobs}=createFirestorePorts({db,clock:()=>0,maxJobsPerHour:2});
  docs.set(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`,{ownerUid:job.ownerUid,hour:0,count:-1});
  await assert.rejects(()=>jobs.claim(job),/Invalid quota state/);
  assert.equal(docs.has(`generationJobs/${generatorJobId(job.ownerUid,job.requestId)}`),false);
});
test('lower cap respects already-charged quota record',async()=>{
  const {db,docs}=memoryFirestore();
  const first=createFirestorePorts({db,clock:()=>0,maxJobsPerHour:2});
  await first.jobs.claim({...job,requestId:'a'});
  await first.jobs.claim({...job,requestId:'b'});
  const lower=createFirestorePorts({db,clock:()=>0,maxJobsPerHour:1});
  assert.equal((await lower.jobs.claim({...job,requestId:'c'})).state,'rate_limited');
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,2);
});
test('optimistic transactions serialize concurrent quota claims',async()=>{
  const docs=new Map(),versions=new Map();
  const snapshot=r=>({exists:docs.has(r.key),data:()=>structuredClone(docs.get(r.key))});
  const db={
    collection(name){return {doc(id){const ref={key:`${name}/${id}`};return {...ref,get:async()=>snapshot(ref)};}};},
    async runTransaction(handler){
      for(let i=0;i<8;i++){
        const reads=new Map(),writes=[];
        const tx={
          async get(r){reads.set(r.key,versions.get(r.key)??0);return snapshot(r);},
          create(r,v){writes.push(['create',r,structuredClone(v)]);},
          update(r,v){writes.push(['update',r,structuredClone(v)]);}
        };
        const result=await handler(tx);
        await Promise.resolve();
        if([...reads].some(([k,v])=>(versions.get(k)??0)!==v))continue;
        for(const [op,r,v] of writes){
          if(op==='create'){assert.equal(docs.has(r.key),false);docs.set(r.key,v);}
          else{assert.equal(docs.has(r.key),true);docs.set(r.key,{...docs.get(r.key),...v});}
          versions.set(r.key,(versions.get(r.key)??0)+1);
        }
        return result;
      }
      throw Error('Too many transaction retries');
    }
  };
  for(let n=0;n<10;n++){
    docs.clear();versions.clear();
    const {jobs}=createFirestorePorts({db,clock:()=>0,maxJobsPerHour:1});
    const results=await Promise.all([jobs.claim({...job,requestId:`a${n}`}),jobs.claim({...job,requestId:`b${n}`})]);
    assert.deepEqual(results.map(r=>r.state).sort(),['claimed','rate_limited']);
    assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
  }
});

test('renewing a live lease extends it without charging owner quota',async()=>{
  const {db,docs}=memoryFirestore();let time=0;
  const {jobs}=createFirestorePorts({db,clock:()=>time,leaseMs:30_000,maxJobsPerHour:1});
  const first=await jobs.claim(job);
  assert.equal(jobs.leaseHeartbeatMs,10_000);
  time=20_000;
  await jobs.renew({...job,leaseId:first.leaseId});
  time=35_000;
  assert.equal((await jobs.claim(job)).state,'pending');
  await jobs.finish({...job,leaseId:first.leaseId,request,
    response:makeGeneratorError(request,'GENERATION_FAILED')});
  assert.equal((await jobs.claim(job)).state,'done');
  await assert.rejects(jobs.renew({...job,leaseId:first.leaseId}),/Stale job lease/);
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
});
test('expired, superseded and wrong-owner leases cannot be renewed',async()=>{
  const {db,docs}=memoryFirestore();let time=0;
  const {jobs}=createFirestorePorts({db,clock:()=>time,leaseMs:30_000,maxJobsPerHour:1});
  const first=await jobs.claim(job);
  await assert.rejects(jobs.renew({...job,leaseId:'wrong-worker'}),/Stale job lease/);
  await assert.rejects(jobs.renew({...job,ownerUid:'other',leaseId:first.leaseId}),/Stale job lease/);
  time=30_001;
  await assert.rejects(jobs.renew({...job,leaseId:first.leaseId}),/Stale job lease/);
  const second=await jobs.claim(job);
  assert.notEqual(second.leaseId,first.leaseId);
  await assert.rejects(jobs.renew({...job,leaseId:first.leaseId}),/Stale job lease/);
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
});

test('retryable provider errors cannot be finalized as idempotent results', async()=>{
  const {db,docs}=memoryFirestore();
  const {jobs}=createFirestorePorts({db,clock:()=>1000,maxJobsPerHour:1});
  const first=await jobs.claim(job);
  for (const [code,wait] of [['RATE_LIMITED',90],['TEMPORARILY_UNAVAILABLE',15]]) {
    await assert.rejects(jobs.finish({...job,leaseId:first.leaseId,request,
      response:makeGeneratorError(request,code,wait)}),/Retryable failure/);
  }
  const doc=docs.get(`generationJobs/${generatorJobId(job.ownerUid,job.requestId)}`);
  assert.equal(doc.status,'working');
  assert.equal(doc.response,undefined);
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
});

test('legacy terminal transient error is reclaimed after cooldown without extra charge',async()=>{
  for (const [code,wait] of [['RATE_LIMITED',90],['TEMPORARILY_UNAVAILABLE',15]]) {
    const {db,docs}=memoryFirestore();let now=1000;
    const {jobs}=createFirestorePorts({db,clock:()=>now,leaseMs:30_000,maxJobsPerHour:1});
    const first=await jobs.claim(job);
    const path=`generationJobs/${generatorJobId(job.ownerUid,job.requestId)}`;
    const saved=docs.get(path);
    Object.assign(saved,{status:'done',leaseId:null,leaseUntil:null,
      updatedAt:new Date(now).toISOString(),
      response:makeGeneratorError(request,code,wait)});
    now=29_999;
    assert.equal((await jobs.claim(job)).state,'pending');
    now=31_000;
    const recovered=await jobs.claim(job);
    assert.equal(recovered.state,'claimed');
    assert.notEqual(recovered.leaseId,first.leaseId);
    assert.equal(docs.get(path).response,null);
    assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
    await assert.rejects(jobs.finish({...job,leaseId:first.leaseId,request,response,
      privateAnswerKey:key}),/Stale job lease/);
    await jobs.finish({...job,leaseId:recovered.leaseId,request,response,privateAnswerKey:key});
    assert.equal((await jobs.claim(job)).state,'done');
    assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,0)}`).count,1);
  }
});

test('legacy recovery fails closed on malformed and future completion timestamps',async()=>{
  const {db,docs}=memoryFirestore();let now=1000;
  const {jobs}=createFirestorePorts({db,clock:()=>now,leaseMs:30_000});
  await jobs.claim(job);
  const saved=docs.get(`generationJobs/${generatorJobId(job.ownerUid,job.requestId)}`);
  Object.assign(saved,{status:'done',response:makeGeneratorError(request,'RATE_LIMITED',90)});
  saved.updatedAt='invalid';
  await assert.rejects(jobs.claim(job),/Invalid legacy retry timestamp/);
  saved.updatedAt=new Date(40_000).toISOString();
  await assert.rejects(jobs.claim(job),/Invalid legacy retry timestamp/);
});

test('bad private keys fail before any test/answer write and remain retryable', async () => {
  const corruptions = [
    k => { k.profileVersion = 'different-version'; },
    k => { k.scoringModel = 'different-model'; },
    k => { k.source_text = 'PRIVATE PDF'; },
    k => { delete k.answers[0].solution; },
    k => { k.answers[0].correctAnswer = null; },
    k => { k.answers[0].distractorReasons = { A: 5 }; },
    k => { k.answers[0].correctAnswer = ''; },
    k => { k.answers[0].solution = 'x'.repeat(8193); },
    k => { k.answers[0].distractorReasons = Object.fromEntries(
      Array.from({length: 21}, (_, i) => ['d' + i, 'reason'])); }
  ];
  for (const corrupt of corruptions) {
    const {db, docs} = memoryFirestore();
    const {jobs} = createFirestorePorts({db, clock: () => 100});
    const lease = await jobs.claim(job);
    const invalid = structuredClone(key);
    corrupt(invalid);
    await assert.rejects(
      jobs.finish({...job, leaseId: lease.leaseId, request,
        response, privateAnswerKey: invalid}),
      /Invalid generator contract payload/
    );
    assert.equal(docs.has(`tests/${publicTest.testId}`), false);
    assert.equal(docs.has(`privateAnswerKeys/${publicTest.testId}`), false);
    assert.equal(docs.get(`generationJobs/${generatorJobId(job.ownerUid, job.requestId)}`).status, 'working');
    await jobs.finish({...job, leaseId: lease.leaseId, request,
      response, privateAnswerKey: key});
    assert.equal((await jobs.claim(job)).state, 'done');
  }
});

test('oversized PublicTest rejects before Firestore success transaction', async () => {
  const {db, docs} = memoryFirestore();
  const {jobs} = createFirestorePorts({db, clock: () => 100});
  const lease = await jobs.claim(job);
  const huge = structuredClone(response);
  huge.publicTest.maxPoints = 150;
  huge.publicTest.questions = Array.from({length: 50}, (_, i) => ({
    ...publicTest.questions[0], id: 'q' + (i + 1), number: i + 1,
    prompt: 'P'.repeat(4000),
    visual: {labels: ['a'.repeat(7000), 'b'.repeat(7000), 'c'.repeat(5000)]}
  }));
  assert.ok(Buffer.byteLength(JSON.stringify(huge.publicTest), 'utf8') > 1_048_576);
  await assert.rejects(jobs.finish({...job, leaseId: lease.leaseId, request,
    response: huge, privateAnswerKey: key}), /Invalid generator contract payload/);
  assert.equal(docs.has('tests/' + publicTest.testId), false);
  assert.equal(docs.has('privateAnswerKeys/' + publicTest.testId), false);
  assert.equal(docs.get('generationJobs/' + generatorJobId(job.ownerUid, job.requestId)).status, 'working');
});

test('read-only lease probe fences missing, expired, reclaimed and completed jobs', async () => {
  const {db} = memoryFirestore();
  let now = 100;
  const {jobs} = createFirestorePorts({db, clock: () => now, leaseMs: 30_000});
  const first = await jobs.claim(job);
  const identity = {...job, leaseId: first.leaseId};
  assert.equal(await jobs.isActive(identity), true);
  assert.equal(await jobs.isActive({...identity, ownerUid: 'another-owner'}), false);
  assert.equal(await jobs.isActive({...identity, fingerprint: 'other-fingerprint'}), false);
  assert.equal(await jobs.isActive({...identity, leaseId: 'stolen-lease'}), false);
  await assert.rejects(jobs.isActive({...identity, leaseId: ''}), TypeError);
  now += 30_000;
  assert.equal(await jobs.isActive(identity), false, 'expiration is strict at leaseUntil');
  const reclaimed = await jobs.claim(job);
  assert.equal(reclaimed.state, 'claimed');
  assert.equal(await jobs.isActive(identity), false, 'old owner token is fenced');
  const newer = {...job, leaseId: reclaimed.leaseId};
  assert.equal(await jobs.isActive(newer), true);
  await jobs.finish({...newer, request, response, privateAnswerKey: key});
  assert.equal(await jobs.isActive(newer), false, 'completed jobs are never active');
});

test('Firestore lease probe fails closed when the clock or document is corrupt', async () => {
  const {db, docs} = memoryFirestore();
  let now = 0;
  const {jobs} = createFirestorePorts({db, clock: () => now});
  const claim = await jobs.claim(job);
  const identity = {...job, leaseId: claim.leaseId};
  const ref = `generationJobs/${generatorJobId(job.ownerUid, job.requestId)}`;
  docs.set(ref, {...docs.get(ref), leaseUntil: 'invalid'});
  assert.equal(await jobs.isActive(identity), false);
  now = NaN;
  await assert.rejects(jobs.isActive(identity), TypeError);
});

test('invalid completion clock never persists a test or private answer key', async () => {
  for (const bad of [-1, 1.5, '100', Number.MAX_SAFE_INTEGER]) {
    const {db, docs} = memoryFirestore();
    let now = 100;
    const {jobs} = createFirestorePorts({db, clock: () => now});
    const claim = await jobs.claim(job);
    now = bad;
    await assert.rejects(
      jobs.finish({...job, leaseId: claim.leaseId, request, response,
        privateAnswerKey: key}),
      /Invalid Firestore clock/
    );
    assert.equal(docs.has('tests/' + publicTest.testId), false);
    assert.equal(docs.has('privateAnswerKeys/' + publicTest.testId), false);
    assert.equal(docs.get('generationJobs/' +
      generatorJobId(job.ownerUid, job.requestId)).status, 'working');
  }
});


test('claim and renew fail closed when a valid clock cannot extend the lease', async () => {
  const now = MAX_FIRESTORE_TIMESTAMP_MS - 20;
  const {db, docs} = memoryFirestore();
  const {jobs} = createFirestorePorts({db, clock: () => now, leaseMs: 30_000});
  const path = `generationJobs/${generatorJobId(job.ownerUid, job.requestId)}`;
  const record = {
    ...job, status: 'working', leaseId: 'old-worker', leaseUntil: now - 1
  };
  docs.set(path, structuredClone(record));
  await assert.rejects(jobs.claim(job), /Invalid Firestore lease deadline/);
  assert.deepEqual(docs.get(path), record, 'claim must not stage a new lease');
  docs.get(path).leaseUntil = now + 10;
  const current = structuredClone(docs.get(path));
  await assert.rejects(jobs.renew({...job, leaseId: 'old-worker'}),
    /Invalid Firestore lease deadline/);
  assert.deepEqual(docs.get(path), current, 'renew must not extend an invalid lease');
  assert.equal([...docs.keys()].some(key => key.startsWith('privateAnswerKeys/')), false);
});

test('inflated future lease is not usable for model work or answer-key persistence', async () => {
  const now = 100_000;
  for (const deadline of [now + MAX_FIRESTORE_LEASE_MS + 1,
    MAX_FIRESTORE_TIMESTAMP_MS + 1]) {
    const {db, docs} = memoryFirestore();
    const {jobs} = createFirestorePorts({db, clock: () => now, leaseMs: 30_000});
    const lease = await jobs.claim(job);
    const identity = {...job, leaseId: lease.leaseId};
    const path = `generationJobs/${generatorJobId(job.ownerUid, job.requestId)}`;
    docs.get(path).leaseUntil = deadline;
    assert.equal(await jobs.isActive(identity), false, 'cannot start another paid model stage');
    await assert.rejects(jobs.renew(identity), /Stale job lease/);
    await assert.rejects(jobs.claim(job), /Invalid lease/,
      'an inflated stored deadline must not cause perpetual pending');
    await assert.rejects(jobs.finish({...identity, request, response,
      privateAnswerKey: key}), /Stale job lease/);
    assert.equal(docs.has(`tests/${publicTest.testId}`), false);
    assert.equal(docs.has(`privateAnswerKeys/${publicTest.testId}`), false);
    assert.equal(docs.get(path).status, 'working');
    assert.equal(docs.get(path).leaseUntil, deadline, 'corrupt records require review, not silent rewrite');
  }
});

test('maximum valid lease still expires and can be reclaimed without new quota', async () => {
  const {db, docs} = memoryFirestore();
  let now = 100_000;
  const {jobs} = createFirestorePorts({db, clock: () => now,
    leaseMs: MAX_FIRESTORE_LEASE_MS, maxJobsPerHour: 1});
  const first = await jobs.claim(job);
  const identity = {...job, leaseId: first.leaseId};
  assert.equal(await jobs.isActive(identity), true);
  assert.equal((await jobs.claim(job)).state, 'pending');
  now += MAX_FIRESTORE_LEASE_MS;
  assert.equal(await jobs.isActive(identity), false);
  const second = await jobs.claim(job);
  assert.equal(second.state, 'claimed');
  assert.notEqual(first.leaseId, second.leaseId);
  assert.equal(docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid, 0)}`).count, 1);
});

test('WP-09 account erasure marker fences generator claim, lease and private-key writes', async()=>{
  const {db,docs}=memoryFirestore();
  const {jobs}=createFirestorePorts({db,clock:()=>10});
  const first=await jobs.claim(job);
  docs.set('accountDeletionJobs/parent-1',{schemaVersion:'1.0',ownerUid:'parent-1',state:'fenced'});
  assert.equal(await jobs.isActive({...job,leaseId:first.leaseId}),false);
  await assert.rejects(jobs.renew({...job,leaseId:first.leaseId}),/fence/);
  await assert.rejects(jobs.claim({...job,requestId:'after-fence'}),/fence/);
  await assert.rejects(jobs.finish({...job,leaseId:first.leaseId,
    request,response,privateAnswerKey:key}),/fence/);
  assert.equal(docs.has('tests/'+publicTest.testId),false);
  assert.equal(docs.has('privateAnswerKeys/'+publicTest.testId),false);
  assert.equal(docs.get('generationJobs/'+generatorJobId(job.ownerUid,job.requestId)).status,'working');
  assert.equal((await jobs.claim({...job,ownerUid:'another-parent'})).state,'claimed');
});
