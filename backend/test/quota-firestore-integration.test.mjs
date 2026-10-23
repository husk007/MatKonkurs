import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirestorePorts,generationQuotaId} from '../src/firestore-ports.mjs';
import {quotaExpiresAt} from '../src/quota-retention.mjs';

function memoryFirestore(){
  const docs=new Map();
  const snapshot=r=>({exists:docs.has(r.key),data:()=>structuredClone(docs.get(r.key))});
  const db={collection(name){return {doc(id){const r={key:`${name}/${id}`};return {...r,get:async()=>snapshot(r)};}};},
    async runTransaction(callback){const writes=[];
      const tx={get:async r=>snapshot(r),create:(r,v)=>writes.push(['create',r,structuredClone(v)]),
        update:(r,v)=>writes.push(['update',r,structuredClone(v)])};
      const output=await callback(tx);
      for(const [op,r,v] of writes){
        if(op==='create'){if(docs.has(r.key))throw Error('Already exists');docs.set(r.key,v);}
        else {if(!docs.has(r.key))throw Error('Missing');docs.set(r.key,{...docs.get(r.key),...v});}
      }return output;
    }};
  return {db,docs};
}
const job={ownerUid:'parent-one',requestId:'requestA',fingerprint:'a'.repeat(64)};
const ms=3_600_000;
test('new quota doc uses native Date TTL after bucket end', async()=>{
  const {db,docs}=memoryFirestore();const now=Date.UTC(2026,9,22,12,25);
  const {jobs}=createFirestorePorts({db,clock:()=>now,maxJobsPerHour:2});
  assert.equal((await jobs.claim(job)).state,'claimed');
  const hour=Math.floor(now/ms);const record=docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,hour)}`);
  assert.equal(record.expiresAt instanceof Date,true);
  assert.equal(record.expiresAt.toISOString(),'2026-10-25T13:00:00.000Z');
  assert.equal(record.count,1);
});
test('increments, retries and reclaims cannot slide retention clock', async()=>{
  const {db,docs}=memoryFirestore();let now=Date.UTC(2026,9,22,12,1);
  const {jobs}=createFirestorePorts({db,clock:()=>now,maxJobsPerHour:2,leaseMs:30_000});
  await jobs.claim(job);const hour=Math.floor(now/ms), k=`generationQuotaHours/${generationQuotaId(job.ownerUid,hour)}`;
  const exp=docs.get(k).expiresAt.getTime();
  now+=1_000;assert.equal((await jobs.claim(job)).state,'pending');
  now+=31_000;assert.equal((await jobs.claim(job)).state,'claimed');
  assert.equal(docs.get(k).count,1);assert.equal(docs.get(k).expiresAt.getTime(),exp);
  assert.equal((await jobs.claim({...job,requestId:'requestB'})).state,'claimed');
  assert.equal(docs.get(k).count,2);assert.equal(docs.get(k).expiresAt.getTime(),exp);
  assert.equal((await jobs.claim({...job,requestId:'requestC'})).state,'rate_limited');
  assert.equal(docs.get(k).expiresAt.getTime(),exp);
});
test('updates a legacy in-hour quota document without overwriting its count', async()=>{
  const {db,docs}=memoryFirestore();const now=Date.UTC(2026,9,22,12,25),hour=Math.floor(now/ms);
  const k=`generationQuotaHours/${generationQuotaId(job.ownerUid,hour)}`;
  docs.set(k,{ownerUid:job.ownerUid,hour,count:1,createdAt:'2026-10-22T12:05:00Z',updatedAt:'2026-10-22T12:05:00Z'});
  const {jobs}=createFirestorePorts({db,clock:()=>now,maxJobsPerHour:2});
  assert.equal((await jobs.claim(job)).state,'claimed');
  assert.equal(docs.get(k).count,2);
  assert.equal(docs.get(k).expiresAt.getTime(),quotaExpiresAt(hour).getTime());
  assert.equal((await jobs.claim({...job,requestId:'other'})).state,'rate_limited');
});
test('quota buckets are independent and expiry increases with UTC hour', async()=>{
  const {db,docs}=memoryFirestore();let now=Date.UTC(2026,9,22,12,59,59,999);
  const {jobs}=createFirestorePorts({db,clock:()=>now,maxJobsPerHour:1});
  await jobs.claim(job);const a=Math.floor(now/ms),x=docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,a)}`);
  now+=1;await jobs.claim({...job,requestId:'next-hour'});
  const y=docs.get(`generationQuotaHours/${generationQuotaId(job.ownerUid,a+1)}`);
  assert.equal(y.expiresAt.getTime()-x.expiresAt.getTime(),ms);
});
