import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSourceMetadataAi} from '../src/source-metadata-ai.mjs';
import {createSourceImportService} from '../src/source-import-service.mjs';

const bytes = Buffer.from('%PDF-1.7\nsynthetic, no source paper\n%%EOF\n');
const source = {bytes, sha256:createHash('sha256').update(bytes).digest('hex'),
  sizeBytes:bytes.length, mime:'application/pdf', originKind:'file'};
const metadata = {contestId:'kangur', editionId:'2025', grade:3, category:'maluch', stage:null, documentType:'test'};
const confidence = Object.fromEntries(Object.keys(metadata).map(k => [k,0.99]));
const output = value => ({text:JSON.stringify(value), candidates:[{finishReason:'STOP'}]});
const model = () => output({metadata,confidence});

function setup(reply = model()) {
  const calls = [];
  const ai = {models:{async generateContent(request) {calls.push(request);return reply;}}};
  return {port:createSourceMetadataAi({ai}),calls};
}

test('uses trusted Gemini with only private PDF, no source name/URL or secrets',async()=>{
  const {port,calls}=setup();
  const result=await port.extract({source});
  assert.deepEqual(result,{metadata,confidence});
  assert.equal(calls.length,1);
  assert.equal(calls[0].config.responseMimeType,'application/json');
  assert.equal(calls[0].contents[0].parts[1].inlineData.mimeType,'application/pdf');
  assert.equal(calls[0].contents[0].parts[1].inlineData.data,bytes.toString('base64'));
  assert.ok(!JSON.stringify(result).includes('PDF'));
});

test('bad bytes, incorrect digest and extra source keys stop before billing',async()=>{
  const {port,calls}=setup();
  for(const invalid of [{...source,sha256:'a'.repeat(64)}, {...source,bytes:Buffer.from('hello')},
    {...source,sourceUrl:'https://private.invalid/a.pdf'}, {...source,sizeBytes:10}]) {
    await assert.rejects(port.extract({source:invalid}),/rejected/);
  }
  assert.equal(calls.length,0);
});

test('requires real model port and pinned model before constructing adapter',()=>{
  assert.throws(()=>createSourceMetadataAi(),/Trusted/);
  assert.throws(()=>createSourceMetadataAi({ai:{models:{generateContent(){}}},model:'custom-model'}),/Trusted/);
});

test('rejects prompt injection output, answer keys and extra fields',async()=>{
  for(const value of [
    {metadata:{...metadata,correctAnswer:'A'},confidence},
    {metadata,confidence:{...confidence,rubric:0.95}},
    {metadata:{...metadata,grade:42},confidence},
    {metadata,confidence:{...confidence,grade:1.5}},
    {metadata:{...metadata,editionId:'secret URL'},confidence}
  ]) await assert.rejects(setup(output(value)).port.extract({source}),/rejected/);
});

test('rejects truncated/censored/multiple AI candidates and hides provider diagnostic',async()=>{
  for(const result of [
    {text:JSON.stringify({metadata,confidence}),candidates:[{finishReason:'MAX_TOKENS'}]},
    {text:JSON.stringify({metadata,confidence}),candidates:[{finishReason:'STOP'},{finishReason:'STOP'}]},
    {text:'{',candidates:[{finishReason:'STOP'}]}
  ]) await assert.rejects(setup(result).port.extract({source}),/rejected/);
  const port=createSourceMetadataAi({ai:{models:{generateContent:async()=>{throw Error('SECRET_PDF_PROMPT')}}}});
  await assert.rejects(port.extract({source}),e=>!e.message.includes('SECRET'));
});

test('nullable ambiguous metadata remains unapproved and needs confirmation',async()=>{
  const raw={metadata:{...metadata,contestId:null},confidence:{...confidence,contestId:0}};
  assert.deepEqual(await setup(output(raw)).port.extract({source}),raw);
});

test('service finds prior draft before AI; never provides bytes to Firestore',async()=>{
  let hits=0;let analyzed=0;let written=null;
  const service=createSourceImportService({
    draftStore:{find:async()=>{hits++;return hits===2?{status:'confirmed'}:null;},create:async arg=>{written=arg;return {status:'needs_confirmation'};}},
    metadataAi:{extract:async()=>{analyzed++;return {metadata,confidence};}},
    receiveFile:()=>source,receiveHttps:()=>source
  });
  const result=await service.importFile({ownerUid:'owner1',bytes});
  assert.equal(result.status,'needs_confirmation');
  assert.equal(analyzed,1);
  assert.deepEqual(Object.keys(written.source).sort(),['mime','originKind','sha256','sizeBytes']);
  assert.equal(written.ownerUid,'owner1');
  assert.equal((await service.importHttps({ownerUid:'owner1',url:'https://example.org/a.pdf'})).status,'confirmed');
  assert.equal(analyzed,1);
});

test('service rejects invalid owner before network and sanitizes all errors',async()=>{
  let invoked=0;
  const service=createSourceImportService({
    draftStore:{find:async()=>null,create:async()=>{}},
    metadataAi:{extract:async()=>{throw Error('SECRET_PDF_BODY')}},
    receiveFile:()=>{invoked++;return source;},receiveHttps:()=>{invoked++;return source;}
  });
  await assert.rejects(service.importHttps({ownerUid:'../escape',url:'https://secret.invalid/path'}),/unavailable/);
  assert.equal(invoked,0);
  await assert.rejects(service.importFile({ownerUid:'parent',bytes}),e=>!e.message.includes('SECRET'));
});
