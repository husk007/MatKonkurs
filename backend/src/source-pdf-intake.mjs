// WP-18A: backend-only, private PDF byte intake (no deployed HTTP endpoint).
// Never expose the returned bytes/URL in a client payload, public profile, or log.
import {createHash} from 'node:crypto';
import {lookup} from 'node:dns/promises';
import https from 'node:https';
import {isIP} from 'node:net';

export const PDF_MAX_BYTES = 20 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10000;
const rejectedSuffixes = ['.local', '.localhost', '.internal', '.test', '.invalid', '.example'];
const error = () => new Error('Private PDF intake rejected');

// Fail closed on all non-public IPv4 ranges, including protocol, CGNAT,
// documentation, benchmarking and special-purpose networks.
export function isPublicIpv4(address) {
  if (typeof address !== 'string' || isIP(address) !== 4) return false;
  const [a, b, c] = address.split('.').map(Number);
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2 || c === 88)))) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return !(a === 192 && b === 0 && c === 0);
}

function checkedUrl(raw) {
  if (typeof raw !== 'string' || raw.length > 2048 || raw.trim() !== raw) throw error();
  let url;
  try { url = new URL(raw); } catch { throw error(); }
  if (url.protocol !== 'https:' || url.username || url.password || url.hash ||
      (url.port && url.port !== '443')) throw error();
  const host = url.hostname;
  if (host.length > 253 || isIP(host) !== 0 || host.endsWith('.') ||
      !host.includes('.') || rejectedSuffixes.some(suffix => host.endsWith(suffix)) ||
      host === 'localhost' || !host.split('.').every(label =>
        label.length >= 1 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))) throw error();
  return url;
}

async function pinnedAddress(host, resolveHost) {
  // Only IPv4 sockets are supported in v1; we never dial an unvalidated IPv6
  // or IPv4-mapped address. DNS is resolved per redirect; HTTPS uses this pin.
  let answers;
  let deadline;
  try {
    answers = await Promise.race([
      Promise.resolve().then(() => resolveHost(host, {family: 4, all: true})),
      new Promise((_, reject) => { deadline = setTimeout(() => reject(error()), TIMEOUT_MS); })
    ]);
  } catch { throw error(); }
  finally { clearTimeout(deadline); }
  if (!Array.isArray(answers) || answers.length < 1 ||
      !answers.every(record => record && record.family === 4 && isPublicIpv4(record.address))) throw error();
  return answers[0].address;
}

function pdfFromBytes(input, originKind, maxBytes) {
  if (!(input instanceof Uint8Array) || input.byteLength < 5 || input.byteLength > maxBytes) throw error();
  const bytes = Buffer.from(input); // copy; callers cannot mutate vetted bytes
  if (bytes.toString('ascii', 0, 5) !== '%PDF-') throw error();
  return Object.freeze({
    bytes,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    sizeBytes: bytes.byteLength,
    mime: 'application/pdf',
    originKind
  });
}

export function intakePdfFile(input) {
  return pdfFromBytes(input, 'file', PDF_MAX_BYTES);
}

function downloadOnce(url, address, {request, timeoutMs, maxBytes}) {
  return new Promise((resolve, reject) => {
    let req;
    let ended = false;
    let timer;
    const fail = () => {
      if (ended) return;
      ended = true;
      clearTimeout(timer);
      req?.destroy();
      reject(error());
    };
    try {
      req = request(url, {
        method: 'GET', agent: false, servername: url.hostname, rejectUnauthorized: true,
        lookup: (_hostname, _options, callback) => callback(null, address, 4),
        headers: {Accept: 'application/pdf', 'Accept-Encoding': 'identity'}
      }, response => {
        const status = response.statusCode;
        const redirects = [301, 302, 303, 307, 308];
        const location = response.headers.location;
        if (redirects.includes(status)) {
          if (typeof location !== 'string' || !location || location.length > 2048) return fail();
          ended = true;
          clearTimeout(timer);
          response.destroy(); // never drain an unbounded redirect body
          resolve({redirect: location});
          return;
        }
        const length = response.headers['content-length'];
        const encoding = response.headers['content-encoding'];
        const mime = response.headers['content-type'];
        if (status !== 200 || (typeof mime !== 'string' || !/^application\/pdf(?:\s*;|\s*$)/i.test(mime)) ||
            (encoding && String(encoding).toLowerCase() !== 'identity') ||
            (length !== undefined && (!/^\d+$/.test(String(length)) || Number(length) > maxBytes))) {
          response.resume();
          return fail();
        }
        const chunks = [];
        let size = 0;
        response.on('data', chunk => {
          size += chunk.byteLength;
          if (size > maxBytes) return fail();
          chunks.push(chunk);
        });
        response.on('error', fail);
        response.on('aborted', fail);
        response.on('end', () => {
          if (ended) return;
          if (length !== undefined && size !== Number(length)) return fail();
          ended = true;
          clearTimeout(timer);
          resolve({bytes: Buffer.concat(chunks, size)});
        });
      });
      req.on('socket', socket => socket.once('secureConnect', () => {
        // An unexpected remote address invalidates the DNS pin.
        if (socket.remoteAddress !== address) fail();
      }));
      req.on('error', fail);
      timer = setTimeout(fail, timeoutMs);
      req.end();
    } catch { fail(); }
  });
}

/** Backend-only; never call from a browser/Android or echo the URL in errors. */
export async function intakePdfHttps(rawUrl, {resolveHost = lookup, request = https.request,
  maxBytes = PDF_MAX_BYTES, timeoutMs = TIMEOUT_MS} = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 5 || maxBytes > PDF_MAX_BYTES ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > TIMEOUT_MS) throw error();
  let url = checkedUrl(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const address = await pinnedAddress(url.hostname, resolveHost);
    const result = await downloadOnce(url, address, {request, timeoutMs, maxBytes});
    if (result.bytes) return pdfFromBytes(result.bytes, 'https', maxBytes);
    if (hop === MAX_REDIRECTS) throw error();
    let target;
    try { target = new URL(result.redirect, url).href; } catch { throw error(); }
    url = checkedUrl(target);
  }
  throw error();
}
