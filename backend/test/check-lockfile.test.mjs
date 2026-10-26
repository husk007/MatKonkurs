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
    const segments = path.split('/');
    const name = segments.at(-2).startsWith('@') ?
      `${segments.at(-2)}/${segments.at(-1)}` : segments.at(-1);
    lock.packages[path] = {version:'1.2.3',
      resolved:`https://registry.npmjs.org/${name}/-/${name.split('/').at(-1)}-1.2.3.tgz`, integrity};
  }
  assert.equal(validateBackendLockfile(pkg, lock).lockedPackages, 6);
});

test('registry tarball must refer to the package and version in each lock entry', () => {
  for (const resolved of [
    'https://registry.npmjs.org/unrelated/-/unrelated-14.5.0.tgz',
    'https://registry.npmjs.org/firebase-admin/-/firebase-admin-13.0.0.tgz',
    'https://registry.npmjs.org/firebase-admin/-/other-14.5.0.tgz',
    'https://registry.npmjs.org/firebase-admin/-/firebase-admin-14.5.0.tgz/extra'
  ]) {
    const lock = valid(); lock.packages['node_modules/firebase-admin'].resolved = resolved;
    assert.throws(() => validateBackendLockfile(pkg, lock), /Untrusted/);
  }
});

test('scoped canonical npm registry URL permits encoded scope slash', () => {
  const lock = valid();
  lock.packages['node_modules/@google/genai'].resolved =
    'https://registry.npmjs.org/@google%2fgenai/-/genai-2.30.0.tgz';
  assert.equal(validateBackendLockfile(pkg, lock).lockedPackages, 3);
});

test('lock metadata cannot alias a different tarball package name', () => {
  const lock = valid(); lock.packages['node_modules/firebase-admin'].name = 'unrelated';
  assert.throws(() => validateBackendLockfile(pkg, lock), /Untrusted/);
});


test('transitive lockfile specs must not switch npm ci to local, Git, URL or npm alias sources', () => {
  const bad = [
    'file:../../payload', 'link:../other', 'workspace:*',
    'git+ssh://git.example/hostile', 'https://elsewhere.example/hostile.tgz',
    'github:attacker/project', 'npm:replacement@1.2.3', '../neighbor',
    '/tmp/outside', '\\tmp\\outside', '', '  '
  ];
  for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const selector of bad) {
      const lock = valid();
      lock.packages['node_modules/firebase-admin'][group] = {hostile: selector};
      assert.throws(() => validateBackendLockfile(pkg, lock),
        /Non-registry backend lock dependency selector/, group + ': ' + selector);
    }
    const malformed = valid();
    malformed.packages['node_modules/firebase-admin'][group] = [];
    assert.throws(() => validateBackendLockfile(pkg, malformed),
      /Invalid backend lock dependency metadata/);
  }
});

test('ordinary bounded transitive ranges and dependency tags remain allowed', () => {
  const lock = valid();
  lock.packages['node_modules/firebase-admin'].dependencies = {
    '@google-cloud/firestore': '^7.1.0 || ~8.0.0',
    'node-fetch': '>=2.0.0 <4.0.0'
  };
  lock.packages['node_modules/firebase-admin'].optionalDependencies = {'feature': '*'};
  lock.packages['node_modules/firebase-admin'].peerDependencies = {'tool': 'next'};
  assert.equal(validateBackendLockfile(pkg, lock).lockedPackages, 3);
  const nonString = valid();
  nonString.packages['node_modules/firebase-admin'].dependencies = {'bad': null};
  assert.throws(() => validateBackendLockfile(pkg, nonString),
    /Non-registry backend lock dependency selector/);
});


test('registry dependency names must not represent paths or malformed npm package ids', () => {
  for (const key of [
    '../escape', './local', '@scope/../escape', '@scope/', '@/bad',
    'nested/name', 'a b', 'name%2Fescape', 'a\\\\b', '.hidden'
  ]) {
    for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      const lock = valid();
      lock.packages['node_modules/firebase-admin'][group] = {[key]: '^1.0.0'};
      assert.throws(() => validateBackendLockfile(pkg, lock),
        /Non-registry backend lock dependency selector/, key + ': ' + group);
    }
  }
});

test('installed paths and direct manifest names are validated as registry package ids', () => {
  for (const path of [
    'node_modules/name with spaces', 'node_modules/@scope/.hidden',
    'node_modules/name%2Ftrick', 'node_modules/@scope/pkg/extra',
    'node_modules/pkg:alias'
  ]) {
    const lock = valid();
    lock.packages[path] = {version: '1.0.0',
      resolved: 'https://registry.npmjs.org/example/-/example-1.0.0.tgz', integrity};
    assert.throws(() => validateBackendLockfile(pkg, lock),
      /Invalid backend lock entry/, path);
  }
  const poisonedManifest = structuredClone(pkg);
  poisonedManifest.dependencies['../unexpected'] = '1.0.0';
  const poisonedLock = valid();
  poisonedLock.packages[''].dependencies['../unexpected'] = '1.0.0';
  assert.throws(() => validateBackendLockfile(poisonedManifest, poisonedLock),
    /Non-registry backend lock dependency selector/);
});

test('valid registry package names support scoped and historical mixed-case paths', () => {
  const lock = valid();
  lock.packages['node_modules/JSONStream'] = {version: '1.0.0',
    resolved: 'https://registry.npmjs.org/JSONStream/-/JSONStream-1.0.0.tgz',
    integrity};
  lock.packages['node_modules/JSONStream'].dependencies = {
    '@types/node': '^22.0.0', 'readable-stream': '>=2.0.0 <5.0.0'
  };
  assert.equal(validateBackendLockfile(pkg, lock).lockedPackages, 4);
});
