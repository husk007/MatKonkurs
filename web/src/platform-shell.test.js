import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { isShellRoute, renderPrimaryNavigation, renderUtilityLinks } from './platform-shell.ts';

test('routes are a closed set; unknown navigation is rejected', () => {
  for (const route of ['home', 'quiz', 'result', 'history', 'rankings', 'settings', 'tools', 'account']) assert.equal(isShellRoute(route), true);
  for (const route of ['admin', '__proto__', '<img>', undefined, {}, '']) assert.equal(isShellRoute(route), false);
});

test('student navigation does not expose tools and carries a single current view', () => {
  const nav = renderPrimaryNavigation('home', false);
  assert.match(nav, /data-nav="home"[^>]*aria-current="page"/);
  assert.doesNotMatch(nav, /data-nav="tools"|descriptive\.html|pdf-form/);
  assert.equal((nav.match(/aria-current="page"/g) || []).length, 1);
});

test('tools are reached through settings; busy disables every primary destination', () => {
  const nav = renderPrimaryNavigation('tools', true);
  assert.match(nav, /data-nav="settings"[^>]*aria-current="page"/);
  assert.equal((nav.match(/disabled/g) || []).length, 5);
});

test('auxiliary routes are explicit and contain no user-provided HTML', () => {
  const links = renderUtilityLinks();
  assert.match(links, /aria-label="Dodatkowe narzędzia"/);
  assert.equal((links.match(/<a href=/g) || []).length, 8);
  assert.doesNotMatch(links, /https?:|sourcePdf|correctAnswer/);
});

test('PWA metadata contains no offline or answer-key caching claim', () => {
  const manifest = JSON.parse(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.ok(manifest.icons.some(icon => icon.type === 'image/svg+xml'));
  assert.equal('serviceworker' in manifest, false);
});

test('PWA manifest is served from public/ so the production build includes it', () => {
  assert.ok(existsSync(new URL('../public/manifest.webmanifest', import.meta.url)));
  assert.equal(existsSync(new URL('../manifest.webmanifest', import.meta.url)), false, 'root manifest is not copied by Vite');
});
