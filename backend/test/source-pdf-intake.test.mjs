import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {intakePdfFile, intakePdfHttps, isPublicIpv4, PDF_MAX_BYTES} from '../src/source-pdf-intake.mjs';

const pdf = Buffer.from('%PDF-1.7\nsynthetic fixture\n%%EOF\n');
const dns = async () => [{address: '8.8.8.8', family: 4}];

function network(routes, onCall = () => {}) {
  let calls = 0;
  const request = (url, options, response) => {
    const req = new EventEmitter();
    req.destroy = () => {};
    req.end = () => {
      const responseSpec = routes[calls++];
      onCall(url, options, calls);
      process.nextTick(() => {
        const socket = new EventEmitter();
        socket.remoteAddress = responseSpec?.remoteAddress ?? '8.8.8.8';
        req.emit('socket', socket);
        socket.emit('secureConnect');
        const stream = new PassThrough();
        stream.statusCode = responseSpec?.status ?? 200;
        stream.headers = responseSpec?.headers ?? {'content-type': 'application/pdf'};
        response(stream);
        if (responseSpec?.body) stream.end(responseSpec.body);
        else stream.end();
      });
    };
    return req;
  };
  return {request, callCount: () => calls};
}

test('file intake copies bytes, verifies signature/size and SHA-256', () => {
  const input = Uint8Array.from(pdf);
  const result = intakePdfFile(input);
  assert.equal(result.sha256, createHash('sha256').update(pdf).digest('hex'));
  assert.equal(result.originKind, 'file');
  assert.equal(result.mime, 'application/pdf');
  input[0] = 0;
  assert.equal(result.bytes.toString('ascii', 0, 5), '%PDF-');
  assert.throws(() => intakePdfFile(Buffer.from('not a PDF')));
  assert.throws(() => intakePdfFile(Buffer.alloc(PDF_MAX_BYTES + 1)));
});

test('rejects RFC1918, loopback, link-local, CGNAT, benchmark, reserved and IP literals', async () => {
  for (const ip of ['0.1.2.3', '10.0.0.1', '127.0.0.1', '100.64.1.2',
    '172.17.0.1', '192.168.1.1', '169.254.169.254', '198.18.0.1',
    '203.0.113.1', '224.1.1.1', '255.255.255.255', '::1', '::ffff:127.0.0.1']) {
    assert.equal(isPublicIpv4(ip), false, ip);
  }
  assert.equal(isPublicIpv4('8.8.8.8'), true);
  const spy = network([]);
  for (const url of ['http://example.org/x.pdf', 'https://localhost/p.pdf',
    'https://127.0.0.1/p.pdf', 'https://[::1]/p.pdf',
    'https://example.org:8443/p.pdf', 'https://user:pass@example.org/x',
    'https://local.internal/x', 'https://example.org/x#fragment']) {
    await assert.rejects(intakePdfHttps(url, {resolveHost: dns, request: spy.request}), /rejected/);
  }
  assert.equal(spy.callCount(), 0);
});

test('all DNS A records must be public before any socket is opened', async () => {
  const spy = network([]);
  const resolveHost = async () => [{address: '8.8.8.8', family: 4}, {address: '10.0.0.3', family: 4}];
  await assert.rejects(intakePdfHttps('https://cdn.example.org/doc.pdf', {resolveHost, request: spy.request}), /rejected/);
  assert.equal(spy.callCount(), 0);
});

test('TLS uses pinned public DNS address with verified hostname, no automatic redirects', async () => {
  const spy = network([{body: pdf}], (url, opts) => {
    assert.equal(url.hostname, 'cdn.example.org');
    assert.equal(opts.agent, false);
    assert.equal(opts.rejectUnauthorized, true);
    assert.equal(opts.servername, url.hostname);
    assert.equal(opts.headers['Accept-Encoding'], 'identity');
    opts.lookup('cdn.example.org', {}, (_error, address, family) => {
      assert.equal(address, '8.8.8.8'); assert.equal(family, 4);
    });
  });
  const got = await intakePdfHttps('https://cdn.example.org/doc.pdf', {resolveHost: dns, request: spy.request});
  assert.equal(got.bytes.toString(), pdf.toString());
  assert.equal(got.originKind, 'https');
  assert.equal(spy.callCount(), 1);
});

test('HTTPS redirects resolve and validate each hop independently', async () => {
  const hosts = [];
  const resolveHost = async host => { hosts.push(host); return dns(); };
  const spy = network([
    {status: 302, headers: {location: 'https://mirror.example.org/real.pdf'}},
    {body: pdf}
  ]);
  const result = await intakePdfHttps('https://cdn.example.org/x', {resolveHost, request: spy.request});
  assert.equal(result.sha256.length, 64);
  assert.deepEqual(hosts, ['cdn.example.org', 'mirror.example.org']);
  const blocked = network([{status: 302, headers: {location: 'http://localhost/private'} }]);
  await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {resolveHost: dns, request: blocked.request}), /rejected/);
  assert.equal(blocked.callCount(), 1);
});

test('rechecked DNS blocks redirects that lead to private IP', async () => {
  const spy = network([{status: 307, headers: {location: '/another.pdf'}}]);
  let count = 0;
  const resolveHost = async () => (++count === 1 ? dns() : [{address: '127.0.0.1', family: 4}]);
  await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {resolveHost, request: spy.request}), /rejected/);
  assert.equal(spy.callCount(), 1);
});

test('rejects wrong MIME, encoded response, misleading length, non-PDF and byte overflow', async () => {
  for (const spec of [
    {headers: {'content-type': 'text/html'}, body: pdf},
    {headers: {'content-type': 'application/pdf', 'content-encoding': 'gzip'}, body: pdf},
    {headers: {'content-type': 'application/pdf', 'content-length': '99999999'}, body: pdf},
    {body: Buffer.from('<html>invalid</html>')},
    {body: pdf}
  ]) {
    const spy = network([spec]);
    await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {
      resolveHost: dns, request: spy.request, maxBytes: spec === undefined ? 20 : 20
    }), /rejected/);
  }
});

test('refuses unexpected TLS remoteAddress despite DNS pin', async () => {
  const spy = network([{body: pdf, remoteAddress: '127.0.0.1'}]);
  await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {resolveHost: dns, request: spy.request}), /rejected/);
});

test('rejects redirect loops beyond cap', async () => {
  const spy = network(Array.from({length: 4}, () => ({status: 302, headers: {location: '/repeat'}})));
  await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {resolveHost: dns, request: spy.request}), /rejected/);
  assert.equal(spy.callCount(), 4);
});

test('rejects DNS failure without echoing user URL', async () => {
  const url = 'https://cdn.example.org/private-unique-token';
  await assert.rejects(intakePdfHttps(url, {resolveHost: async () => {throw Error('secrets!')}}), err =>
    !err.message.includes('secrets!') && !err.message.includes('private-unique-token'));
});

test('refuses incomplete responses despite valid PDF signature', async () => {
  const spy = network([{body: pdf, headers: {'content-type': 'application/pdf', 'content-length': String(pdf.length + 1)}}]);
  await assert.rejects(intakePdfHttps('https://cdn.example.org/x', {resolveHost: dns, request: spy.request}), /rejected/);
});
