import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeAttemptAdminPreflight as summarize} from './admin-preflight-summary.mjs';
const inventory = () => ({scanned:0,linked:0,missingStudent:0,ownerMismatch:0,reviewRequired:false});
const mirror = () => ({scannedLegacy:0,scannedV2:0,mirrored:0,conflicting:0,legacyOnly:0,versionedOnly:0,reviewRequired:false});
const base = () => ({legacy:inventory(),versioned:inventory(),mirror:mirror(),skillStats:inventory()});
const denied = data => assert.throws(() => summarize(data), e => e?.code === 'attempt/admin-preflight-incomplete' && !/secret|child/i.test(e.message));
test('clean normal and null-proto evidence remains accepted', () => {
  assert.equal(summarize(base()).manualApprovalRequired,true);
  assert.equal(summarize(Object.assign(Object.create(null),base())).reviewRequired,false);
});
test('a Proxy for operator options is refused without calling reflection traps', () => {
  let traps=0;
  const hostile = new Proxy(base(), {getPrototypeOf(){traps++;throw Error('secret-child')},ownKeys(){traps++;throw Error('secret-child')}});
  denied(hostile);assert.equal(traps,0);
});
test('a Proxy for any nested inventory is refused without triggering traps', () => {
  for(const field of ['legacy','versioned','mirror','skillStats']){
    let traps=0;const args=base();args[field]=new Proxy(args[field],{getPrototypeOf(){traps++;return Object.prototype},ownKeys(){traps++;return Reflect.ownKeys(base()[field])}});
    denied(args);assert.equal(traps,0,field);
  }
});
test('nonenumerable required evidence fields are rejected instead of silently used', () => {
  for(const field of ['legacy','versioned','mirror','skillStats']){
    const args=base();const item=args[field];const prop=field==='mirror'?'mirrored':'linked';
    Object.defineProperty(item,prop,{value:0,enumerable:false});
    denied(args);
  }
  const args=base();Object.defineProperty(args,'legacy',{value:inventory(),enumerable:false});denied(args);
});
test('realistic mismatched skill statistics still require human review', () => {
  const args=base();
  args.skillStats={scanned:3,linked:1,missingStudent:1,ownerMismatch:1,reviewRequired:true};
  const report=summarize(args);
  assert.equal(report.reviewRequired,true);
  assert.equal(report.manualApprovalRequired,true);
  assert.equal(report.missingStudentsSkillStats,1);
  assert.equal(report.ownerMismatchSkillStats,1);
  assert.equal(Object.keys(report).includes('studentId'),false);
});
