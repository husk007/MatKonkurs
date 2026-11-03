import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDeletionCoverageAudit} from '../src/account-deletion-coverage-audit.mjs';
const UID='parent-a';
const INPUT={ownerUid:UID,operationId:'op-1',manualApprovalId:'review-1',operatorApproved:true};
const MARKER={schemaVersion:'1.0',ownerUid:UID,operationId:'op-1',
  manualApprovalId:'review-1',state:'fenced',
  checkpoint:{phase:'inventory-review',version:'1.0',cursor:null,inventoryComplete:false}};
function fakeStore(rows={}, {extraRoots=[],failList=false}={}) {
 const values=new Map(Object.entries({['accountDeletionJobs/'+UID]:MARKER,...rows}));
 const snap=path=>({ref:{path},exists:values.has(path),
   data:()=>structuredClone(values.get(path))});
 function query(name,group){
   let size=101;
   const q={orderBy(field){assert.equal(field,'__name__');return q;},
     limit(n){size=n;return q;},
     async get(){
       const paths=[...values.keys()].filter(p=>{
         const a=p.split('/');
         return group?a.length>=4&&a.at(-2)===name:a.length===2&&a[0]===name;
       }).sort();
       return {docs:paths.slice(0,size).map(snap)};
     }};
   return q;
 }
 const collection=name=>({doc:id=>({get:async()=>snap(name+'/'+id)}),
   orderBy:()=>query(name,false)});
 const db={collection,collectionGroup:name=>({orderBy:()=>query(name,true)}),
   async listCollections(){
     if(failList)throw Error('sensitive SDK error');
     const roots=new Set([...values.keys()].map(path=>path.split('/')[0]));
     for(const id of extraRoots)roots.add(id);
     return [...roots].map(id=>({id}));
   }};
 return {db,values};
}
const run=s=>createAccountDeletionCoverageAudit({db:s.db})(INPUT);
test('private owner-linked paths counted, no student content returned',async()=>{
 const s=fakeStore({'students/s1':{studentId:'s1',ownerUserId:UID,displayName:'CHILD SECRET'},
   'students/s1/attemptsV2/a1':{ownerUserId:UID,studentId:'s1'},
   'attempts/old1':{ownerUserId:UID,payload:{studentId:'s1'}},
   ['users/'+UID]:{email:'PRIVATE EMAIL'}});
 const r=await run(s);
 assert.equal(r.scopes.attemptsV2.matchedOwner,1);
 assert.equal(r.scopes.attemptsV2.brokenStudentLinks,0);
 assert.equal(r.scopes.attempts.brokenStudentLinks,0);
 assert.equal(r.ownerUserDocumentPresent,true);
 assert.equal(r.deletionEnabled,false);
 assert.ok(!JSON.stringify(r).includes('CHILD SECRET'));
 assert.ok(!JSON.stringify(r).includes('PRIVATE EMAIL'));
});
test('missing and malformed owner fields are visible as aggregate counts',async()=>{
 const r=await run(fakeStore({'students/no':{displayName:'x'},
   'students/bad':{ownerUserId:99},'students/other':{ownerUserId:'other'}}));
 assert.equal(r.scopes.students.missingOwner,1);
 assert.equal(r.scopes.students.malformedOwner,1);
 assert.equal(r.scopes.students.matchedOwner,0);
});
test('orphan and cross-owner student references are flagged',async()=>{
 const r=await run(fakeStore({'attempts/a':{ownerUserId:UID,payload:{studentId:'gone'}},
   'students/s2':{ownerUserId:'someone-else'},
   'students/s2/attemptsV2/b':{ownerUserId:UID,studentId:'s2'}}));
 assert.equal(r.scopes.attempts.brokenStudentLinks,1);
 assert.equal(r.scopes.attemptsV2.brokenStudentLinks,1);
});
test('unknown root collections counted and never inspected',async()=>{
 const r=await run(fakeStore({}, {extraRoots:['unknownRoot']}));
 assert.equal(r.unknownRootCollections,1);
 assert.equal(r.status,'manual-review-required');
});
test('bounded sample remains explicitly incomplete',async()=>{
 const rows={};for(let i=0;i<101;i++)rows['students/s'+String(i).padStart(3,'0')]={ownerUserId:UID};
 const r=await run(fakeStore(rows));
 assert.equal(r.scopes.students.examined,100);
 assert.equal(r.scopes.students.truncated,true);
 assert.equal(r.ownershipAuditComplete,false);
 assert.equal(r.inventoryComplete,false);
});
test('absence of marker denies audit',async()=>{
 const s=fakeStore();s.values.delete('accountDeletionJobs/'+UID);
 await assert.rejects(()=>run(s));
});
test('wrong operation or missing manual flag denies audit',async()=>{
 const s=fakeStore(),audit=createAccountDeletionCoverageAudit({db:s.db});
 await assert.rejects(()=>audit({...INPUT,operationId:'other'}));
 await assert.rejects(()=>audit({...INPUT,operatorApproved:false}));
});
test('inventory not in review phase denies audit',async()=>{
 const s=fakeStore();
 s.values.set('accountDeletionJobs/'+UID,{...MARKER,checkpoint:{phase:'inventory',cursor:null}});
 await assert.rejects(()=>run(s));
});
test('SDK metadata failure gives no partial report',async()=>{
 await assert.rejects(()=>run(fakeStore({}, {failList:true})));
});
