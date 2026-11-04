// WP-18: MatKonkurs app-shell service worker.
// Caches ONLY same-origin static files: the shell document and Vite's hashed
// /assets/ bundles. Everything else (Firebase Auth/Firestore/Functions, AI,
// any non-GET, any cross-origin or query-carrying request) goes straight to
// the network and is never stored, so no answer key, solution, result or
// account data can enter the cache.
'use strict';
const CACHE = 'matkonkurs-shell-v1';
const SHELL = ['/', '/index.html', '/matkonkurs-icon.svg'];

function cachePolicy(request, origin) {
  let url;
  try { url = new URL(request.url); } catch (_) { return 'bypass'; }
  if (request.method !== 'GET' || url.origin !== origin || url.search || url.username || url.password) return 'bypass';
  if (request.mode === 'navigate') return 'shell';
  if (/^\/assets\/[A-Za-z0-9._-]+\.(?:js|css|svg|woff2?)$/.test(url.pathname)) return 'asset';
  if (SHELL.includes(url.pathname)) return 'asset';
  return 'bypass';
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('matkonkurs-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const policy = cachePolicy(event.request, self.location.origin);
  if (policy === 'bypass') return;
  if (policy === 'shell') {
    // Network first so a new release is picked up; offline falls back to the cached shell.
    event.respondWith(fetch(event.request).then(response => {
      if (response.ok && response.type === 'basic') caches.open(CACHE).then(cache => cache.put('/index.html', response.clone()));
      return response;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  // Hashed assets are immutable: cache first.
  event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
    if (response.ok && response.type === 'basic') { const copy = response.clone(); caches.open(CACHE).then(cache => cache.put(event.request, copy)); }
    return response;
  })));
});

if (typeof module !== 'undefined') module.exports = {cachePolicy, CACHE, SHELL};
