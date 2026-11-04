import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Execute the real public/sw.js in a sandbox with fake caches/fetch.
function load() {
  const listeners = {}, stores = new Map(), fetched = [];
  const cacheFor = name => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name);
    return {addAll: async urls => urls.forEach(u => m.set(u, `shell:${u}`)), put: async (req, res) => m.set(typeof req === 'string' ? req : req.url, res)}; };
  const sandbox = {module: {exports: {}}, URL, Promise,
    self: {location: {origin: 'https://app.example'}, addEventListener: (t, f) => { listeners[t] = f; },
      skipWaiting: async () => {}, clients: {claim: async () => {}}},
    caches: {open: async n => cacheFor(n), keys: async () => [...stores.keys()], delete: async n => stores.delete(n),
      match: async req => { for (const m of stores.values()) { const v = m.get(typeof req === 'string' ? req : req.url); if (v) return v; } }},
    fetch: async req => { fetched.push(req.url); if (sandbox.offline) throw new Error('offline');
      return {ok: true, type: 'basic', clone() { return this; }, body: `net:${req.url}`}; }};
  vm.runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), sandbox);
  return {sandbox, listeners, stores, fetched, policy: sandbox.module.exports.cachePolicy};
}
const req = (url, extra = {}) => ({url, method: 'GET', mode: 'cors', ...extra});
const O = 'https://app.example';

test('only same-origin shell and hashed assets are cacheable; data and Firebase always bypass', () => {
  const {policy} = load();
  assert.equal(policy(req(`${O}/`, {mode: 'navigate'}), O), 'shell');
  assert.equal(policy(req(`${O}/assets/index-AbC123.js`), O), 'asset');
  assert.equal(policy(req(`${O}/matkonkurs-icon.svg`), O), 'asset');
  for (const r of [
    req('https://europe-west1-proj.cloudfunctions.net/attemptEvaluationV1', {method: 'POST'}),
    req('https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/privateAnswerKeys/t'),
    req('https://identitytoolkit.googleapis.com/v1/accounts:lookup'),
    req(`${O}/assets/index.js`, {method: 'POST'}),
    req(`${O}/assets/x.js?answer=1`),
    req(`${O}/api/tests/test-1`),
    req(`${O}/../assets/x.json`),
    req('not a url')])
    assert.equal(policy(r, O), 'bypass', r.url);
});

test('install caches the shell, activate drops old versions, offline navigation gets the shell', async () => {
  const w = load();
  w.stores.set('matkonkurs-shell-v0', new Map([['/', 'old']]));
  const wait = [];
  const ev = extra => ({waitUntil: p => wait.push(p), ...extra});
  w.listeners.install(ev()); await Promise.all(wait);
  w.listeners.activate(ev()); await Promise.all(wait);
  assert.deepEqual([...w.stores.keys()], ['matkonkurs-shell-v1']);
  w.sandbox.offline = true;
  let response;
  w.listeners.fetch({request: req(`${O}/history`, {mode: 'navigate'}), respondWith: p => { response = p; }});
  assert.equal(await response, 'shell:/index.html');
  let bypassed = true;
  w.listeners.fetch({request: req('https://firestore.googleapis.com/x'), respondWith: () => { bypassed = false; }});
  assert.equal(bypassed, true, 'Firestore requests are not intercepted');
});
