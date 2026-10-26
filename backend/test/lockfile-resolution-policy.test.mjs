import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {assertBackendInstallSurface, assertNoAlternateBackendLockfile} from '../scripts/lockfile-install-surface.mjs';

const roots = () => [
  {name:'@matkonkurs/backend',version:'0.1.0',dependencies:{'firebase-admin':'14.5.0'}},
  {name:'@matkonkurs/backend',version:'0.1.0',dependencies:{'firebase-admin':'14.5.0'}}
];

test('reviewed manifest and lockfile root remain acceptable', () => {
  const [manifest, lock] = roots();
  assert.equal(assertBackendInstallSurface(manifest, lock), true);
});

test('npm root overrides, workspaces and packageExtensions cannot silently rewrite dependencies', () => {
  for (const field of ['overrides', 'workspaces', 'packageExtensions']) {
    for (const location of [0, 1]) {
      const [manifest, lock] = roots();
      [manifest, lock][location][field] = {};
      assert.throws(() => assertBackendInstallSurface(manifest, lock),
        new RegExp(`Unreviewed backend .* resolution policy: ${field}`));
    }
  }
});

test('an npm-shrinkwrap.json cannot shadow the reviewed package-lock.json', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mk-backend-lock-'));
  try {
    assert.equal(assertNoAlternateBackendLockfile(dir), true);
    writeFileSync(join(dir, 'npm-shrinkwrap.json'), '{}\n');
    assert.throws(() => assertNoAlternateBackendLockfile(dir), /npm-shrinkwrap.json/);
  } finally {
    rmSync(dir, {recursive:true, force:true});
  }
});

test('invalid backend directory is rejected instead of checking arbitrary working directory', () => {
  for (const directory of [null, undefined, {}, '', 42])
    assert.throws(() => assertNoAlternateBackendLockfile(directory), /Invalid backend installation directory/);
});


test('backend .npmrc cannot override the reviewed registry or install policy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mk-backend-npmrc-'));
  try {
    assert.equal(assertNoAlternateBackendLockfile(dir), true);
    writeFileSync(join(dir, '.npmrc'), 'registry=https://mirror.example.invalid/\n');
    assert.throws(() => assertNoAlternateBackendLockfile(dir), /\.npmrc/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('even empty backend .npmrc needs explicit review', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mk-backend-npmrc-empty-'));
  try {
    writeFileSync(join(dir, '.npmrc'), '');
    assert.throws(() => assertNoAlternateBackendLockfile(dir), /\.npmrc/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
