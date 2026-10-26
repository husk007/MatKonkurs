import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {auditRootInstallFiles, validateRootInstallSurface} from './check-root-install-surface.mjs';

const manifest = () => ({name:'matkonkurs-firestore-tests', scripts:{test:'node --test'},
  devDependencies:{'@firebase/rules-unit-testing':'4.0.1',firebase:'11.10.0',
    'firebase-tools':'14.10.1'}});
const lock = () => ({name:'matkonkurs-firestore-tests',lockfileVersion:3,packages:{
  '':{name:'matkonkurs-firestore-tests',devDependencies:{...manifest().devDependencies}},
  ...Object.fromEntries(Object.entries(manifest().devDependencies).map(([name,version])=>[
    'node_modules/' + name,{version,
      resolved:'https://registry.npmjs.org/' + name + '/-/' +
        name.split('/').pop() + '-' + version + '.tgz',
      integrity:'sha512-' + 'A'.repeat(86) + '=='}
  ]))}});

test('accepts the pinned root dev dependency manifest and matching v3 lock',()=>{
  assert.deepEqual(validateRootInstallSurface(manifest(),lock()),{directDependencies:3});
});
test('rejects drift, unpinned and missing direct dependencies',()=>{
  const stale=lock();stale.packages[''].devDependencies.firebase='11.11.0';
  assert.throws(()=>validateRootInstallSurface(manifest(),stale),/not pinned/);
  const absent=lock();delete absent.packages['node_modules/firebase-tools'];
  assert.throws(()=>validateRootInstallSurface(manifest(),absent),/not pinned/);
  const unpinned=manifest();unpinned.devDependencies.firebase='^11.10.0';
  assert.throws(()=>validateRootInstallSurface(unpinned,lock()),/not pinned/);
  const extra=manifest();extra.devDependencies['unexpected']='1.0.0';
  assert.throws(()=>validateRootInstallSurface(extra,lock()),/dependency set/);
});
test('rejects root lockfile identity and policy changes',()=>{
  const bad=lock();bad.lockfileVersion=2;
  assert.throws(()=>validateRootInstallSurface(manifest(),bad),/identity/);
  const alias=lock();alias.packages[''].overrides={'firebase':'0.0.0'};
  assert.throws(()=>validateRootInstallSurface(manifest(),alias),/resolution policy/);
  const workspace=manifest();workspace.workspaces=['../unexpected'];
  assert.throws(()=>validateRootInstallSurface(workspace,lock()),/resolution policy/);
  const changed=manifest();changed.dependencies={hostile:'1.0.0'};
  assert.throws(()=>validateRootInstallSurface(changed,lock()),/dependency group/);
});
test('rejects install lifecycle scripts without blocking test scripts',()=>{
  const bad=manifest();bad.scripts.postinstall='echo arbitrary';
  assert.throws(()=>validateRootInstallSurface(bad,lock()),/lifecycle/);
  const malformed=manifest();malformed.scripts=[];
  assert.throws(()=>validateRootInstallSurface(malformed,lock()),/scripts/);
});
test('local shadow shrinkwrap and npmrc prevent npm ci preflight',()=>{
  const root=mkdtempSync(join(tmpdir(),'wp07-root-lock-'));
  try{
    writeFileSync(join(root,'package.json'),JSON.stringify(manifest()));
    writeFileSync(join(root,'package-lock.json'),JSON.stringify(lock()));
    assert.deepEqual(auditRootInstallFiles(root),{directDependencies:3});
    writeFileSync(join(root,'npm-shrinkwrap.json'),'{}');
    assert.throws(()=>auditRootInstallFiles(root),/npm-shrinkwrap/);
    rmSync(join(root,'npm-shrinkwrap.json'));
    writeFileSync(join(root,'.npmrc'),'registry=https://untrusted.example/');
    assert.throws(()=>auditRootInstallFiles(root),/\.npmrc/);
  } finally{rmSync(root,{recursive:true,force:true});}
});


test('rejects untrusted root tarballs, missing SRI and path traversal',()=>{
  const hostile=lock();hostile.packages['node_modules/firebase'].resolved='https://evil.invalid/file.tgz';
  assert.throws(()=>validateRootInstallSurface(manifest(),hostile),/resolution or integrity/);
  const noSri=lock();delete noSri.packages['node_modules/firebase'].integrity;
  assert.throws(()=>validateRootInstallSurface(manifest(),noSri),/resolution or integrity/);
  const version=lock();version.packages['node_modules/firebase'].resolved=
    'https://registry.npmjs.org/firebase/-/firebase-0.0.0.tgz';
  assert.throws(()=>validateRootInstallSurface(manifest(),version),/resolution or integrity/);
  const path=lock();path.packages['node_modules/../escape']={...path.packages['node_modules/firebase']};
  assert.throws(()=>validateRootInstallSurface(manifest(),path),/package path/);
});

test('accepts declared npm aliases and rejects silent alias redirection',()=>{
  const named=lock();
  named.packages['node_modules/firebase-tools'].dependencies={pgliteAlias:'npm:@electric-sql/pglite@^0.2.0'};
  named.packages['node_modules/pgliteAlias']={name:'@electric-sql/pglite',version:'0.2.17',
    resolved:'https://registry.npmjs.org/@electric-sql/pglite/-/pglite-0.2.17.tgz',
    integrity:'sha512-' + 'A'.repeat(86) + '=='};
  assert.deepEqual(validateRootInstallSurface(manifest(),named),{directDependencies:3});
  delete named.packages['node_modules/firebase-tools'].dependencies;
  assert.throws(()=>validateRootInstallSurface(manifest(),named),/identity or alias/);
});

test('rejects unsafe transitive npm selectors in every dependency group', () => {
  const forbidden = [
    'file:../payload', 'link:../local', 'workspace:*',
    'git+ssh://example.invalid/dep', 'https://example.invalid/dep.tgz',
    'github:unknown/dep', '../neighbor', '/tmp/elsewhere',
    'npm:strip-ansi@file:../payload', 'npm:strip-ansi@npm:other@1.0.0',
    'npm:strip-ansi@https://evil.invalid/dep.tgz', '', '  ', null, 42
  ];
  for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const selector of forbidden) {
      const poisoned = lock();
      poisoned.packages['node_modules/firebase-tools'][group] = {unsafe: selector};
      assert.throws(() => validateRootInstallSurface(manifest(), poisoned),
        /Non-registry root dependency selector/, group + ': ' + String(selector));
    }
  }
});

test('rejects malformed names for transitive npm dependencies', () => {
  for (const name of ['../escape', '@scope/../escape', 'bad/name',
    'bad%2Fname', 'bad\\name', 'bad name', '.hidden', '@scope/', '@/bad']) {
    for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      const poisoned = lock();
      poisoned.packages['node_modules/firebase-tools'][group] = {[name]: '^1.0.0'};
      assert.throws(() => validateRootInstallSurface(manifest(), poisoned),
        /Invalid root transitive dependency name/, name + ': ' + group);
    }
  }
});

test('preserves registry semver ranges and bounded aliases without allowing nested aliases', () => {
  for (const group of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    const ordinary = lock();
    ordinary.packages['node_modules/firebase-tools'][group] = {
      '@types/node': '>=20.0.0 <24.0.0 || ~25.0.0', sample: 'next'
    };
    assert.deepEqual(validateRootInstallSurface(manifest(), ordinary), {directDependencies:3});
  }
  const named = lock();
  named.packages['node_modules/firebase-tools'].dependencies = {
    alias: 'npm:strip-ansi@^6.0.1'
  };
  named.packages['node_modules/alias'] = {name:'strip-ansi',version:'6.0.1',
    resolved:'https://registry.npmjs.org/strip-ansi/-/strip-ansi-6.0.1.tgz',
    integrity:'sha512-' + 'A'.repeat(86) + '=='};
  assert.deepEqual(validateRootInstallSurface(manifest(), named), {directDependencies:3});
  named.packages['node_modules/firebase-tools'].dependencies.alias = 'npm:strip-ansi@file:../wrong';
  assert.throws(() => validateRootInstallSurface(manifest(), named), /Non-registry root dependency selector/);
});

test('rejects link and bundled lockfile metadata despite canonical tarball fields', () => {
  for (const path of ['', 'node_modules/firebase']) {
    for (const flag of ['link', 'inBundle', 'bundled']) {
      for (const value of [true, false]) {
        const altered = lock();
        altered.packages[path][flag] = value;
        assert.throws(() => validateRootInstallSurface(manifest(), altered),
          /link or bundled metadata/, `${path || '<root>'}: ${flag}=${value}`);
      }
    }
  }
});
