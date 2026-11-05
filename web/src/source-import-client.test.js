import test from 'node:test';
import assert from 'node:assert/strict';
import {assertPublicSourceDraft, parseSourceUrl, assertPdfFile, importSourceFile, importSourceUrl,
  metadataFromForm, confirmSourceDraft, renderSourceImportPanel, SOURCE_IMPORT_ENDPOINTS} from './source-import-client.js';
const SHA='a'.repeat(64);
const metadata={contestId:'kangur',editionId:'2026',grade:3,category:'Maluch',stage:null,documentType:'test'};
const fields=Object.keys(metadata);
const draft=()=>({schemaVersion:'1.0',sourceSha256:SHA,status:'needs_confirmation',candidate:{...metadata},confidence:Object.fromEntries(fields.map(k=>[k,.8])),reviewFields:['category'],confirmedMetadata:null,publishReady:false});
const req='123e4567-e89b-42d3-a456-426614174000', upload='123e4567-e89b-42d3-a456-426614174001';
const file={size:10,type:'application/pdf',slice(){return{async arrayBuffer(){return new TextEncoder().encode('%PDF-').buffer;}}}};
const ticket={schemaVersion:'1.0',status:'issued',uploadId:upload,uploadUrl:'https://storage.googleapis.com/bucket/private?X-Goog-Signature=x',method:'PUT',headers:{'content-type':'application/pdf','x-goog-content-length-range':'1,20971520','x-goog-if-generation-match':'0'},expiresAtMs:Date.now()+600_000};
test('source response rejects extra fields, private content, and wrong schema',()=>{
 assert.equal(assertPublicSourceDraft(draft()).status,'needs_confirmation');
 assert.throws(()=>assertPublicSourceDraft({...draft(),answerKey:'x'}));
 assert.throws(()=>assertPublicSourceDraft({...draft(),candidate:{...metadata,prompt:'private'}}));
 assert.throws(()=>assertPublicSourceDraft({...draft(),confidence:{...draft().confidence,grade:1.5}}));
 assert.throws(()=>assertPublicSourceDraft({...draft(),publishReady:true}));
});
test('render is disabled without export and escapes metadata',()=>{
 const html=renderSourceImportPanel({enabled:false,signedIn:true,online:true});
 assert.match(html,/disabled/);assert.match(html,/nie jest jeszcze uruchomiony/);
 const malicious=draft();malicious.candidate.category='<script>';
 assert.throws(()=>renderSourceImportPanel({enabled:true,signedIn:true,online:true,draft:malicious}));
 assert.doesNotMatch(renderSourceImportPanel({enabled:true,signedIn:true,online:true,draft:draft()}),/sourceProfilePublisher/);
});
test('URL parsing avoids credentials, fragments and insecure schemes',()=>{
 assert.equal(parseSourceUrl('https://example.org/a.pdf'),'https://example.org/a.pdf');
 for (const url of ['http://example.org/a','https://u:p@example.org/a','https://example.org/a#x',' https://example.org/a']) assert.throws(()=>parseSourceUrl(url));
});
test('PDF requires magic header, valid size and MIME',async()=>{
 await assertPdfFile(file);
 await assert.rejects(()=>assertPdfFile({...file,type:'text/plain'}));
 await assert.rejects(()=>assertPdfFile({...file,size:21*1024*1024}));
 await assert.rejects(()=>assertPdfFile({...file,slice(){return {arrayBuffer:async()=>new TextEncoder().encode('wrong').buffer}}}));
});
test('signed upload PUT and import only private draft (no filename sent)',async()=>{
 const calls=[];const puts=[];
 const out=await importSourceFile(file,{requestId:req,call:async(n,p)=>{calls.push([n,p]);return p.action==='issue'?ticket:draft();},put:async(...args)=>{puts.push(args);return {ok:true}}});
 assert.equal(out.sourceSha256,SHA);assert.equal(calls.length,2);
 assert.deepEqual(calls[0],[SOURCE_IMPORT_ENDPOINTS.upload,{schemaVersion:'1.0',action:'issue'}]);
 assert.deepEqual(calls[1][1],{schemaVersion:'1.0',action:'import',requestId:req,uploadId:upload});
 assert.equal(puts[0][1].redirect,'error');assert.equal(puts[0][1].credentials,'omit');
 assert.equal(puts[0][1].headers['x-goog-if-generation-match'],'0');
});
test('tampered create-only signed header is rejected before PUT',async()=>{
 for(const headers of [
  {'content-type':'application/pdf','x-goog-content-length-range':'1,20971520'},
  {...ticket.headers,'x-goog-if-generation-match':'1'}]){
  let used=false;
  await assert.rejects(()=>importSourceFile(file,{requestId:req,call:async()=>({...ticket,headers}),put:()=>{used=true;}}));
  assert.equal(used,false);
 }
});
test('hostile signed upload target is rejected before PUT',async()=>{
 let put=false;
 await assert.rejects(()=>importSourceFile(file,{requestId:req,call:async()=>({...ticket,uploadUrl:'https://evil.example.com/malware'}),put:()=>{put=true;}}));
 assert.equal(put,false);
});
test('HTTPS import sends only URL, requestId, schemaVersion',async()=>{
 const calls=[];
 await importSourceUrl('https://example.org/blank.pdf',{requestId:req,call:async(...args)=>{calls.push(args);return draft();}});
 assert.deepEqual(calls,[[SOURCE_IMPORT_ENDPOINTS.url,{schemaVersion:'1.0',requestId:req,url:'https://example.org/blank.pdf'}]]);
});
test('review cannot silently infer missing metadata or overwrite confirmed',async()=>{
 assert.deepEqual(metadataFromForm({get:k=>String(metadata[k]??'')}),metadata);
 assert.throws(()=>metadataFromForm({get:k=>k==='grade'?'0':String(metadata[k]??'')}));
 const answer=await confirmSourceDraft(draft(),metadata,async(n,p)=>{assert.equal(n,SOURCE_IMPORT_ENDPOINTS.confirm);assert.deepEqual(p.metadata,metadata);return {...draft(),status:'confirmed',confirmedMetadata:{...metadata}};});
 assert.equal(answer.status,'confirmed');
 await assert.rejects(()=>confirmSourceDraft(answer,metadata,async()=>draft()));
});
