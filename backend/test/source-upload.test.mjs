import test from 'node:test';
import assert from 'node:assert/strict';
import {createPrivateSourceUploads, createSourceUploadCallableRuntime, uploadObjectPath,
  MAX_UPLOAD_URLS_PER_HOUR, UPLOAD_URL_TTL_MS} from '../src/source-upload.mjs';
import {PDF_MAX_BYTES} from '../src/source-pdf-intake.mjs';

const ID = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
function world() {
  const docs = new Map(), objects = new Map(), signed = [], deleted = [];
  const snap = p => ({exists: docs.has(p), data: () => structuredClone(docs.get(p))});
  const db = {collection: name => ({doc: id => ({path: `${name}/${id}`})}),
    async runTransaction(fn) { const w = [];
      const out = await fn({get: async r => snap(r.path),
        set: (r, d) => w.push([r.path, d, false]), update: (r, d) => w.push([r.path, d, true]),
        create: (r, d) => { if (docs.has(r.path)) throw new Error('exists'); w.push([r.path, d, false]); }});
      for (const [p, d, merge] of w) docs.set(p, merge ? {...docs.get(p), ...d} : d);
      return out; }};
  const bucket = {file: path => ({
    getSignedUrl: async opts => { signed.push({path, opts}); return [`https://storage.example/${path}?sig=1`]; },
    getMetadata: async () => { const o = objects.get(path); if (!o) throw new Error('missing'); return [{size: String(o.bytes.length), contentType: o.type}]; },
    download: async () => [objects.get(path).bytes],
    delete: async () => { deleted.push(path); objects.delete(path); }})};
  let n = 0, t = 1_700_000_000_000;
  const port = createPrivateSourceUploads({bucket, db, now: () => t, newId: () => ID(++n)});
  return {docs, objects, signed, deleted, port, bucket, db, tick: ms => { t += ms; }};
}

test('issue returns a short-lived, size-capped signed PUT for a private owner path', async () => {
  const w = world();
  const out = await w.port.issue({ownerUid: 'parent-A'});
  assert.equal(out.status, 'issued');
  assert.equal(out.method, 'PUT');
  const {path, opts} = w.signed[0];
  assert.equal(path, uploadObjectPath('parent-A', out.uploadId));
  assert.equal(opts.action, 'write');
  assert.equal(opts.version, 'v4');
  assert.equal(opts.contentType, 'application/pdf');
  assert.equal(opts.expires - 1_700_000_000_000, UPLOAD_URL_TTL_MS);
  assert.equal(opts.extensionHeaders['x-goog-content-length-range'], `1,${PDF_MAX_BYTES}`);
  assert.equal(opts.extensionHeaders['x-goog-if-generation-match'], '0', 'create-only signed PUT');
  assert.deepEqual(out.headers, {'content-type': 'application/pdf',
    'x-goog-content-length-range': `1,${PDF_MAX_BYTES}`,
    'x-goog-if-generation-match': '0'});
  for (let i = 1; i < MAX_UPLOAD_URLS_PER_HOUR; i++) await w.port.issue({ownerUid: 'parent-A'});
  assert.equal((await w.port.issue({ownerUid: 'parent-A'})).status, 'rate_limited');
  w.tick(3_600_000);
  assert.equal((await w.port.issue({ownerUid: 'parent-A'})).status, 'issued', 'quota is hourly');
  w.docs.set('accountDeletionJobs/parent-B', {});
  await assert.rejects(() => w.port.issue({ownerUid: 'parent-B'}));
});

test('consume is one-shot, owner-bound, validated and always deletes the object', async () => {
  const w = world();
  const {uploadId} = await w.port.issue({ownerUid: 'parent-A'});
  const path = uploadObjectPath('parent-A', uploadId);
  w.objects.set(path, {bytes: new Uint8Array([37, 80, 68, 70]), type: 'application/pdf'});
  await assert.rejects(() => w.port.consume({ownerUid: 'parent-B', uploadId}), 'foreign owner');
  const bytes = await w.port.consume({ownerUid: 'parent-A', uploadId});
  assert.deepEqual([...bytes], [37, 80, 68, 70]);
  assert.deepEqual(w.deleted, [path]);
  await assert.rejects(() => w.port.consume({ownerUid: 'parent-A', uploadId}), 'second consume refused');

  const second = await w.port.issue({ownerUid: 'parent-A'});
  const p2 = uploadObjectPath('parent-A', second.uploadId);
  w.objects.set(p2, {bytes: new Uint8Array([1]), type: 'text/html'});
  await assert.rejects(() => w.port.consume({ownerUid: 'parent-A', uploadId: second.uploadId}));
  assert.ok(w.deleted.includes(p2), 'rejected upload is deleted too');
  await assert.rejects(() => w.port.consume({ownerUid: 'parent-A', uploadId: '../../etc'}));
});

test('callable: Auth, App Check and exact request shapes; issue works without AI', async () => {
  const w = world();
  class E extends Error { constructor(code) { super(code); this.code = code; } }
  const handler = createSourceUploadCallableRuntime({db: w.db, bucket: w.bucket, HttpsError: E,
    ai: {models: {generateContent: async () => { throw new Error('not used'); }}}, onCall: (o, h) => h});
  const ev = (data, uid = 'parent-A') => ({data, auth: uid ? {uid} : null, app: {appId: '1:a'}});
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'issue'}))).status, 'issued');
  for (const bad of [{schemaVersion: '1.0', action: 'issue', path: 'x'}, {schemaVersion: '1.0', action: 'import', requestId: ID(1)},
    {schemaVersion: '1.0', action: 'import', requestId: 'r', uploadId: ID(1)}, {schemaVersion: '2.0', action: 'issue'}])
    await assert.rejects(() => handler(ev(bad)), e => e.code === 'invalid-argument', JSON.stringify(bad));
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'issue'}, null)), e => e.code === 'unauthenticated');
  // Import of an upload that was never issued fails neutrally (no path or provider detail).
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'import', requestId: ID(77), uploadId: ID(99)})),
    e => e.code === 'internal' && !/privateSourceUploads/.test(e.message));
});

test('signed-upload callable rejects an exhausted stale import lease before consuming bytes', async () => {
  const w=world();
  class E extends Error {constructor(code) {super(code);this.code=code;}}
  let paidCalls=0;
  const handler=createSourceUploadCallableRuntime({
    db:w.db,bucket:w.bucket,HttpsError:E,onCall:(_opts,h)=>h,
    ai:{models:{generateContent:async()=>{paidCalls++;throw Error('unexpected');}}}
  });
  const data={schemaVersion:'1.0',action:'import',requestId:ID(71),uploadId:ID(72)};
  const event={auth:{uid:'parent-A'},app:{appId:'app-1'},data};
  await assert.rejects(handler(event),error=>error.code==='internal',
    'unissued upload fails without leaking Storage details');
  const [key,job]=[...w.docs.entries()].find(([path])=>path.startsWith('sourceImportJobs/'));
  w.docs.set(key,{...job,leaseUntil:0,attemptCount:3});
  await assert.rejects(handler(event),error=>error.code==='resource-exhausted',
    'retries exhausted before accessing Storage or AI');
  assert.equal(paidCalls,0);
});

test('consume fails closed if private PDF deletion fails', async () => {
  const w = world();
  const {uploadId} = await w.port.issue({ownerUid: 'parent-A'});
  const path = uploadObjectPath('parent-A', uploadId);
  w.objects.set(path, {bytes: new Uint8Array([37, 80, 68, 70]), type: 'application/pdf'});
  const originalFile = w.bucket.file;
  w.bucket.file = p => ({...originalFile(p), delete: async () => { throw Error('Storage delete denied'); }});
  await assert.rejects(() => w.port.consume({ownerUid: 'parent-A', uploadId}),
    /Private source upload unavailable/, 'cleanup failure cannot be reported as success');
  assert.ok(w.objects.has(path), 'failed deletion is visible in test fixture');
});
