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
    'node_modules/' + name,{version}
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
