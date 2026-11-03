import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeletionExecutionPreview} from '../src/account-deletion-execution-preview.mjs';

const ownerUid='parent-a', operationId='op-7', manualApprovalId='approval-8';
const request={ownerUid,operationId,manualApprovalId,operatorApproved:true};
const markerPath='accountDeletionJobs/' + ownerUid;
function job(extra={}) {return {schemaVersion:'1.0',ownerUid,operationId,
  manualApprovalId,state:'fenced',checkpoint:{phase:'inventory-review',
    version:'1.0',cursor:null,inventoryComplete:false},...extra};}
function page(scopeIndex,pageNumber,paths,extra={}) {
  const scopes=['students','attempts','skillStats','tests','privateAnswerKeys',
    'generationJobs','generationQuotaHours','attemptsV2','users'];
  const id=String(scopeIndex).padStart(2,'0')+'-'+String(pageNumber).padStart(4,'0');
  return [markerPath+'/inventoryPages/'+id,{schemaVersion:'1.0',ownerUid,
    operationId,scope:scopes[scopeIndex],page:pageNumber,paths,...extra}];
}
function fakeStore(entries={}) {
  const docs=new Map(Object.entries(entries));
  const writes=[];
  let serial=Promise.resolve();
  function ref(path) {return {path,
    collection:name=>collection(path+'/'+name)};}
  function snap(path) {return {id:path.split('/').at(-1),ref:ref(path),
    exists:docs.has(path),data:()=>structuredClone(docs.get(path))};}
  function collection(path) {return {
    doc:id=>ref(path+'/'+id),
    orderBy:field=>{assert.equal(field,'__name__');let after=null,limit=null;
      const query={limit:n=>{limit=n;return query;},startAfter:value=>{
        after=value;return query;},async get(){
        return {docs:[...docs.keys()].filter(x=>x.startsWith(path+'/') &&
          x.split('/').length===path.split('/').length+1 &&
          (after===null || x.split('/').at(-1)>after)).sort()
          .slice(0,limit).map(snap)};
      }};return query;
    }};}
  return {docs,writes,db:{collection,runTransaction:callback=>{
    const work=serial.then(async()=>{
      const pending=[];
      const tx={get:target=>target.get ? target.get():Promise.resolve(snap(target.path)),
        update:(target,fields)=>pending.push({path:target.path,fields}),
        delete:()=>{throw Error('Destructive call forbidden');}};
      const result=await callback(tx);
      for(const change of pending){
        assert.ok(docs.has(change.path));
        docs.set(change.path,{...docs.get(change.path),...structuredClone(change.fields)});
        writes.push(change);
      }
      return result;
    });serial=work.catch(()=>{});return work;
  }}};
}
const worker=store=>createAccountDeletionExecutionPreview({db:store.db,clock:()=>1000});

test('previews one page and keeps durable cursor without deletion',async()=>{
  const s=fakeStore({[markerPath]:job(),
    [page(0,0,['students/a','students/b'])[0]]:page(0,0,['students/a','students/b'])[1]});
  const first=await worker(s)(request);
  assert.deepEqual(first,{phase:'firestore-review',advanced:true,
    scannedPages:1,scannedPaths:2,deletionEnabled:false});
  assert.equal(s.docs.get(markerPath).executionPreview.cursor,'00-0000');
  assert.equal(s.writes.length,1);
  assert.ok(s.writes.every(x=>x.path===markerPath));
  assert.deepEqual(s.docs.get(markerPath).checkpoint,job().checkpoint);
});

test('resumes over pages, skips empty scopes, ends with manual gates',async()=>{
  const [k0,v0]=page(0,0,['students/a']);
  const [k1,v1]=page(0,1,['students/b']);
  const [k2,v2]=page(7,0,['students/deleted/attemptsV2/a']);
  const [k3,v3]=page(8,0,['users/' + ownerUid]);
  const s=fakeStore({[markerPath]:job(),[k0]:v0,[k1]:v1,[k2]:v2,[k3]:v3});
  const run=worker(s);
  for(let i=0;i<4;i++) assert.equal((await run(request)).deletionEnabled,false);
  const end=await run(request);
  assert.deepEqual(end,{phase:'manual-gates-required',advanced:true,
    scannedPages:4,scannedPaths:4,deletionEnabled:false});
  const count=s.writes.length;
  assert.deepEqual(await run(request),{...end,advanced:false});
  assert.equal(s.writes.length,count);
});

test('concurrent previews cannot process same page twice',async()=>{
  const [p,v]=page(0,0,['students/a']);
  const s=fakeStore({[markerPath]:job(),[p]:v});
  const results=await Promise.all([worker(s)(request),worker(s)(request)]);
  assert.deepEqual(results.map(x=>x.scannedPages),[1,1]);
  assert.equal(results[1].phase,'manual-gates-required');
});

test('invalid approval/identity never advances',async()=>{
  const s=fakeStore({[markerPath]:job()});
  for(const changed of [{operatorApproved:false},{ownerUid:'../other'},
    {operationId:'wrong'},{manualApprovalId:'wrong'},
    {ownerUid:'other'}]) await assert.rejects(worker(s)({...request,...changed}),/refused/);
  assert.equal(s.writes.length,0);
});

test('requires closed inventory review and existing fence',async()=>{
  for(const value of [job({checkpoint:{phase:'inventory',cursor:null}}),
    job({checkpoint:{phase:'inventory-review',inventoryComplete:true}}),
    job({state:'done'}),job({schemaVersion:'2.0'}),null]) {
    const s=fakeStore(value ? {[markerPath]:value}:{});
    await assert.rejects(worker(s)(request),/refused/);
    assert.equal(s.writes.length,0);
  }
});

test('rejects missing ledger page sequence, avoids false completeness',async()=>{
  const [p,v]=page(0,1,['students/a']);
  const s=fakeStore({[markerPath]:job(),[p]:v});
  await assert.rejects(worker(s)(request),/refused/);
  assert.equal(s.writes.length,0);
});

test('rejects manipulated owner, operation and scope',async()=>{
  for(const extra of [{ownerUid:'other'},{operationId:'other'},
    {scope:'users'},{page:4},{paths:['attempts/x']}]) {
    const [p,v]=page(0,0,['students/a'],extra);
    const s=fakeStore({[markerPath]:job(),[p]:v});
    await assert.rejects(worker(s)(request),/refused/);
    assert.equal(s.writes.length,0);
  }
});

test('rejects cross-page duplicates, unsorted paths and malformed paths',async()=>{
  for(const paths of [['students/b','students/a'],['students/a','students/a'],
    ['students/a','students/../x'],['users/parent-a']]) {
    const [p,v]=page(0,0,paths);
    const s=fakeStore({[markerPath]:job(),[p]:v});
    await assert.rejects(worker(s)(request),/refused/);
    assert.equal(s.writes.length,0);
  }
  const [p,v]=page(0,1,['students/a']);
  const prev={version:'1.0',phase:'firestore-review',cursor:'00-0000',
    scopeIndex:0,page:0,lastPath:'students/a',scannedPages:1,scannedPaths:1};
  const s=fakeStore({[markerPath]:job({executionPreview:prev}),[p]:v});
  await assert.rejects(worker(s)(request),/refused/);
});

test('malformed checkpoint, oversized or missing page fails closed',async()=>{
  for(const executionPreview of [{phase:'done',version:'1.0'},
    {phase:'firestore-review',version:'1.0',cursor:'00-9999',scopeIndex:0,
      page:0,lastPath:'students/a',scannedPages:1,scannedPaths:1}]){
    const s=fakeStore({[markerPath]:job({executionPreview})});
    await assert.rejects(worker(s)(request),/refused/);
    assert.equal(s.writes.length,0);
  }
  const [p,v]=page(0,0,Array.from({length:51},(_,i)=>'students/' + i));
  const s=fakeStore({[markerPath]:job(),[p]:v});
  await assert.rejects(worker(s)(request),/refused/);
});

test('no Firestore, Storage, Auth deletion APIs even with forged completion flags',async()=>{
  const s=fakeStore({[markerPath]:job({inventoryComplete:true,
    ownershipAuditComplete:true,backupApproved:true,retentionApproved:true})});
  const result=await worker(s)(request);
  assert.equal(result.phase,'manual-gates-required');
  assert.equal(result.deletionEnabled,false);
  assert.deepEqual([...s.docs.keys()],[markerPath]);
  assert.equal(s.writes.length,1);
  assert.throws(()=>createAccountDeletionExecutionPreview(),/Trusted Admin/);
});
