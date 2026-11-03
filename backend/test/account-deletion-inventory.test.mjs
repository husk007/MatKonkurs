import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeletionInventoryWorker}
  from '../src/account-deletion-inventory.mjs';

const OWNER='parent-a';
const REQUEST={ownerUid:OWNER,operationId:'op1',manualApprovalId:'review-1',operatorApproved:true};
function fakeStore(data={}) {
  const documents = new Map(Object.entries(data));
  const writes=[];
  let serial=Promise.resolve();
  let failRead=false;
  function doc(path) {
    return {path,collection:sub => ({doc:id=>doc(path+'/'+sub+'/'+id)})};
  }
  function snapshot(path) {return {ref:doc(path),exists:documents.has(path),
    data:()=>structuredClone(documents.get(path))};}
  function query(scope,group) {
    let ownerField,uid,cap,after;
    const q={where(f,op,v){assert.equal(op,'==');ownerField=f;uid=v;return q;},
      orderBy(name){assert.equal(name,'__name__');return q;},
      limit(n){assert.equal(n,50);cap=n;return q;},
      startAfter(ref){after=ref.path;return q;},
      async get(){if(failRead)throw Error('SDK unavailable');
        const paths=[...documents.keys()].filter(p=>{
          const parts=p.split('/');
          return group ? parts.length>=4 && parts.length%2===0 &&
            parts.at(-2)===scope : parts.length===2 && parts[0]===scope;
        }).filter(p=>documents.get(p)?.[ownerField]===uid)
          .filter(p=>after===undefined || p>after).sort();
        return {docs:paths.slice(0,cap).map(snapshot)};
      }};
    return q;
  }
  const db={doc,collection:n=>({doc:id=>doc(n+'/'+id),where:(...args)=>query(n,false).where(...args)}),
    collectionGroup:n=>({where:(...args)=>query(n,true).where(...args)}),
    runTransaction:callback=>{
      const work=serial.then(async()=>{
        const pending=[];
        const tx={get:v=>v.get?v.get():Promise.resolve(snapshot(v.path)),
          create:(ref,value)=>pending.push(['create',ref.path,value]),
          update:(ref,value)=>pending.push(['update',ref.path,value])};
        const result=await callback(tx);
        for(const [op,path,body] of pending){
          if(op==='create'&&documents.has(path))throw Error('Already exists');
          documents.set(path,op==='update'?{...documents.get(path),...structuredClone(body)}:structuredClone(body));
          writes.push({op,path});
        }
        return result;
      });
      serial=work.catch(()=>{});
      return work;
    }
  };
  return {db,documents,writes,setFailRead:v=>{failRead=v;}};
}
function fenced(extra={}) {return {schemaVersion:'1.0',ownerUid:OWNER,
  operationId:REQUEST.operationId,manualApprovalId:REQUEST.manualApprovalId,
  state:'fenced',checkpoint:{phase:'inventory',cursor:null},...extra};}
const path='accountDeletionJobs/'+OWNER;
const worker=s=>createAccountDeletionInventoryWorker({db:s.db,clock:()=>0});

test('page persists paths but never student contents, advances checkpoint',async()=>{
  const s=fakeStore({[path]:fenced(),
    'students/s1':{ownerUserId:OWNER,displayName:'private child'},
    'students/s2':{ownerUserId:OWNER},
    'students/b1':{ownerUserId:'other'}});
  const result=await worker(s)(REQUEST);
  assert.deepEqual(result,{phase:'inventory',advanced:true,scope:'students',count:2,inventoryComplete:false});
  assert.deepEqual(s.documents.get(path).checkpoint,
    {phase:'inventory',version:'1.0',scopeIndex:1,page:0,cursor:null});
  const manifest=s.documents.get(path+'/inventoryPages/00-0000');
  assert.deepEqual(manifest.paths,['students/s1','students/s2']);
  assert.equal(manifest.ownerUid,OWNER);
  assert.ok(!JSON.stringify(manifest).includes('private child'));
  assert.ok(!s.writes.some(x=>x.op==='delete'));
});

test('50-document pages survive replay; second call uses durable cursor',async()=>{
  const docs={[path]:fenced()};
  for(let i=0;i<51;i++) docs['students/s'+String(i).padStart(3,'0')]={ownerUserId:OWNER};
  const s=fakeStore(docs),run=worker(s);
  const first=await run(REQUEST);
  assert.equal(first.count,50);
  assert.equal(s.documents.get(path).checkpoint.cursor,'students/s049');
  const next=await run(REQUEST);
  assert.equal(next.count,1);
  assert.equal(s.documents.get(path).checkpoint.scopeIndex,1);
  assert.equal(s.documents.get(path+'/inventoryPages/00-0001').paths[0],'students/s050');
  assert.equal(s.documents.get(path+'/inventoryPages/00-0000').paths.length,50);
});

test('concurrent calls serialize; manifest IDs are not duplicated',async()=>{
  const s=fakeStore({[path]:fenced(),'students/s1':{ownerUserId:OWNER}});
  const run=worker(s);
  const results=await Promise.all([run(REQUEST),run(REQUEST)]);
  assert.deepEqual(results.map(x=>x.scope),['students','attempts']);
  assert.equal([...s.documents.keys()].filter(x=>x.includes('/inventoryPages/')).length,1);
});

test('owner isolation and collectionGroup include detached attemptsV2',async()=>{
  const s=fakeStore({[path]:fenced({checkpoint:{phase:'inventory',version:'1.0',scopeIndex:7,page:0,cursor:null}}),
    'students/orphan/attemptsV2/v1':{ownerUserId:OWNER,payload:{correctAnswer:'SECRET'}},
    'students/other/attemptsV2/v2':{ownerUserId:'other'}});
  const result=await worker(s)(REQUEST);
  assert.equal(result.count,1);
  assert.deepEqual(s.documents.get(path+'/inventoryPages/07-0000').paths,
    ['students/orphan/attemptsV2/v1']);
  assert.ok(!JSON.stringify(s.documents.get(path+'/inventoryPages/07-0000')).includes('SECRET'));
  assert.equal(s.documents.get(path).checkpoint.scopeIndex,8);
});

test('user record inventory ends in manual-review, not DONE or deletion',async()=>{
  const s=fakeStore({[path]:fenced({checkpoint:{phase:'inventory',version:'1.0',scopeIndex:8,page:0,cursor:null}}),
    ['users/'+OWNER]:{schemaVersion:'1.0'}}),run=worker(s);
  const result=await run(REQUEST);
  assert.equal(result.phase,'inventory-review');
  assert.equal(result.inventoryComplete,false);
  assert.equal(s.documents.get(path).state,'fenced');
  assert.deepEqual(s.documents.get(path+'/inventoryPages/08-0000').paths,['users/'+OWNER]);
  const count=s.writes.length;
  assert.deepEqual(await run(REQUEST),{phase:'inventory-review',advanced:false,inventoryComplete:false});
  assert.equal(s.writes.length,count);
});

test('wrong operation or missing approval cannot read or write',async()=>{
  const s=fakeStore({[path]:fenced()}),run=worker(s);
  for(const request of [{...REQUEST,operatorApproved:false},
    {...REQUEST,operationId:'different'},{...REQUEST,manualApprovalId:'other'},
    {...REQUEST,ownerUid:'../other'}]) await assert.rejects(run(request),/refused/);
  assert.equal(s.writes.length,0);
});

test('corrupt fence, checkpoint or unknown schema refuses to advance',async()=>{
  for(const changes of [{state:'done'}, {schemaVersion:'2.0'},
    {checkpoint:{phase:'inventory',version:'1.0',scopeIndex:0,page:1,cursor:null}},
    {checkpoint:{phase:'inventory',version:'1.0',scopeIndex:0,page:0,cursor:'students/s1'}},
    {checkpoint:{phase:'inventory',version:'1.0',scopeIndex:0,page:41,cursor:'students/s1'}}]) {
    const s=fakeStore({[path]:fenced(changes)});
    await assert.rejects(worker(s)(REQUEST),/refused/);
    assert.equal(s.writes.length,0);
  }
});

test('SDK failure cannot create a partial checkpoint or page',async()=>{
  const s=fakeStore({[path]:fenced()});s.setFailRead(true);
  await assert.rejects(worker(s)(REQUEST),/SDK unavailable/);
  assert.equal(s.writes.length,0);
  assert.deepEqual(s.documents.get(path).checkpoint,{phase:'inventory',cursor:null});
});

test('missing marker and invalid SDK fail closed',async()=>{
  const s=fakeStore();await assert.rejects(worker(s)(REQUEST),/refused/);
  assert.throws(()=>createAccountDeletionInventoryWorker(),/Admin Firestore/);
  assert.equal(s.writes.length,0);
});


test('limit accepts 2000 paths and rejects 2001st without overclaiming completeness',async()=>{
  const documents={[path]:fenced()};
  for(let i=0;i<2001;i++) documents['students/s'+String(i).padStart(4,'0')]={ownerUserId:OWNER};
  const s=fakeStore(documents),run=worker(s);
  for(let i=0;i<40;i++) assert.equal((await run(REQUEST)).count,50);
  assert.equal(s.documents.get(path).checkpoint.page,40);
  await assert.rejects(run(REQUEST),/refused/);
  assert.equal(s.documents.get(path).checkpoint.page,40);
  assert.equal([...s.documents.keys()].filter(x=>x.startsWith(path+'/inventoryPages/')).length,40);
  // With exactly 2000 rows, the final empty probe completes this scope.
  s.documents.delete('students/s2000');
  const last=await run(REQUEST);
  assert.equal(last.count,0);
  assert.equal(s.documents.get(path).checkpoint.scopeIndex,1);
});
