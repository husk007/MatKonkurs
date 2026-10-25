import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBackendLockfile} from '../scripts/check-lockfile.mjs';

const integrity = `sha512-${Buffer.alloc(64, 7).toString('base64')}`;
const pkg = {name: '@matkonkurs/backend', version: '0.1.0',
  dependencies: {'@google/genai': '2.30.0', 'firebase-admin': '14.5.0',
    'firebase-functions': '7.4.0'}};
const valid = () => ({name: pkg.name, version: pkg.version, lockfileVersion: 3,
  packages: {'': {name: pkg.name, version: pkg.version,
    dependencies: {...pkg.dependencies}},
    ...Object.fromEntries(Object.entries(pkg.dependencies).map(([name, version]) => [
      `node_modules/${name}`, {version,
        resolved: `https://registry.npmjs.org/${name}/-/${name.split('/').at(-1)}-${version}.tgz`,
        integrity}
    ]))}});

test('offline lock structure accepts exact backend pins and verified registry metadata shape', () => {
  assert.deepEqual(validateBackendLockfile(pkg, valid()), {directDependencies: 3, lockedPackages: 3});
});

test('root identity and lockfile version are required', () => {
  const old = valid(); old.lockfileVersion = 2;
  assert.throws(() => validateBackendLockfile(pkg, old), /root package mismatch/);
  const wrong = valid(); wrong.packages[''].version = '0.2.0';
  assert.throws(() => validateBackendLockfile(pkg, wrong), /root package mismatch|direct dependency set/);
});

test('unpinned, omitted and mismatched direct dependencies fail closed', () => {
  const unpinned = structuredClone(pkg); unpinned.dependencies['@google/genai'] = '^2.30.0';
  assert.throws(() => validateBackendLockfile(unpinned, valid()), /pinned/);
  const missing = valid(); delete missing.packages['node_modules/firebase-admin'];
  assert.throws(() => validateBackendLockfile(pkg, missing), /Missing\/mismatched/);
  const divergent = valid(); divergent.packages[''].dependencies['firebase-admin'] = '14.4.0';
  assert.throws(() => validateBackendLockfile(pkg, divergent), /pinned/);
  const unexpected = valid(); unexpected.packages[''].dependencies['unexpected'] = '1.0.0';
  assert.throws(() => validateBackendLockfile(pkg, unexpected), /dependency set/);
});

test('non-HTTPS, alternate hosts, credentials and missing integrity are rejected', () => {
  const path = 'node_modules/firebase-functions';
  for (const url of [
    'http://registry.npmjs.org/firebase-functions/-/firebase-functions-7.4.0.tgz',
    'https://evil.example/firebase-functions/-/firebase-functions-7.4.0.tgz',
    'https://user:secret@registry.npmjs.org/firebase-functions/-/firebase-functions-7.4.0.tgz',
    'https://registry.npmjs.org/firebase-functions/-/firebase-functions-7.4.0.tgz?token=test'
  ]) {
    const lock = valid(); lock.packages[path].resolved = url;
    assert.throws(() => validateBackendLockfile(pkg, lock), /Untrusted/);
  }
  const noIntegrity = valid(); delete noIntegrity.packages[path].integrity;
  assert.throws(() => validateBackendLockfile(pkg, noIntegrity), /SHA-512/);
  const shortIntegrity = valid(); noIntegrity.packages[path].integrity = 'sha512-YWJj';
  assert.throws(() => validateBackendLockfile(pkg, noIntegrity), /SHA-512/);
});

test('external links and malformed transitive package entries are rejected', () => {
  const linked = valid(); linked.packages['node_modules/custom'] = {link: true, resolved:'../elsewhere'};
  assert.throws(() => validateBackendLockfile(pkg, linked), /Invalid backend lock entry/);
  const malformed = valid(); malformed.packages['../escape'] = {version:'1.0.0'};
  assert.throws(() => validateBackendLockfile(pkg, malformed), /Invalid backend lock entry/);
  const traversal = valid(); traversal.packages['node_modules/../node_modules/escape'] = {version:'1.0.0'};
  assert.throws(() => validateBackendLockfile(pkg, traversal), /Invalid backend lock entry/);
});


test('scoped and unscoped nested registry dependencies are accepted', () => {
  const lock = valid();
  for (const path of [
    'node_modules/@firebase/app/node_modules/@grpc/grpc-js',
    'node_modules/firebase-admin/node_modules/@google-cloud/firestore',
    'node_modules/@scope/one/node_modules/two'
  ]) {
    lock.packages[path] = {version:'1.2.3',
      resolved:'https://registry.npmjs.org/two/-/two-1.2.3.tgz', integrity};
  }
  assert.equal(validateBackendLockfile(pkg, lock).lockedPackages, 6);
});
