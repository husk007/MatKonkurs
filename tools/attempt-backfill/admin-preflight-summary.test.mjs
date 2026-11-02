import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeAttemptAdminPreflight as summarize} from './admin-preflight-summary.mjs';
const inventory = (scanned = 0, missingStudent = 0, ownerMismatch = 0) => ({
  scanned, linked: scanned - missingStudent - ownerMismatch, missingStudent, ownerMismatch,
  reviewRequired: missingStudent + ownerMismatch > 0
});
const mirror = (scannedLegacy = 0, scannedV2 = 0, mirrored = 0, conflicting = 0,
  legacyOnly = scannedLegacy - mirrored - conflicting,
  versionedOnly = scannedV2 - mirrored - conflicting) => ({
  scannedLegacy, scannedV2, mirrored, conflicting, legacyOnly, versionedOnly,
  reviewRequired: conflicting + legacyOnly + versionedOnly > 0
});
const audit = (legacy = inventory(), versioned = inventory(), matches = mirror(),
  skillStats = inventory()) =>
  summarize({legacy, versioned, mirror: matches, skillStats});
const refuse = args => {
  // Preserve hostile descriptors/getters in the original input rather than
  // spreading or reading them while completing the expected four reports.
  if (!Object.hasOwn(args, 'skillStats')) {
    Object.defineProperty(args, 'skillStats', {value: inventory(), enumerable: true});
  }
  return assert.throws(() => summarize(args), error =>
    error?.code === 'attempt/admin-preflight-incomplete' &&
    !/child|secret|pupil|students\//i.test(error.message));
};
test('empty stores remain subject to manual approval', () => {
  assert.deepEqual(audit(), {
    scannedLegacy:0, scannedV2:0, mirrored:0, conflicting:0, legacyOnly:0,
    versionedOnly:0, missingStudentsLegacy:0, ownerMismatchLegacy:0,
    missingStudentsV2:0, ownerMismatchV2:0,
    scannedSkillStats:0, linkedSkillStats:0, missingStudentsSkillStats:0,
    ownerMismatchSkillStats:0, reviewRequired:false,
    manualApprovalRequired:true
  });
});
test('identical mirrors and owned students do not imply automatic migration', () => {
  const result = audit(inventory(2), inventory(2), mirror(2,2,2));
  assert.equal(result.reviewRequired, false);
  assert.equal(result.manualApprovalRequired, true);
  assert.equal(result.mirrored, 2);
});
test('old or missing parent is flagged even with byte-identical copies', () => {
  const result = audit(inventory(2,1,1), inventory(2,0,1), mirror(2,2,2));
  assert.equal(result.reviewRequired, true);
  assert.deepEqual([result.missingStudentsLegacy,result.ownerMismatchLegacy,
    result.ownerMismatchV2], [1,1,1]);
});
test('conflicting, legacy-only and v2-only copies require review', () => {
  const result = audit(inventory(3), inventory(3), mirror(3,3,1,1,1,1));
  assert.equal(result.reviewRequired, true);
  assert.deepEqual([result.conflicting,result.legacyOnly,result.versionedOnly], [1,1,1]);
});
test('cross-inventory counts disagreeing at different read times fail closed', () => {
  refuse({legacy:inventory(2),versioned:inventory(1),mirror:mirror(1,1,1)});
  refuse({legacy:inventory(1),versioned:inventory(2),mirror:mirror(1,1,1)});
});
test('inconsistent subtotals and dishonest review flags fail closed', () => {
  refuse({legacy:{...inventory(2),linked:1},versioned:inventory(2),mirror:mirror(2,2,2)});
  refuse({legacy:inventory(1),versioned:inventory(1),mirror:{...mirror(1,1,1),mirrored:0}});
  refuse({legacy:{...inventory(1,0,1),reviewRequired:false},versioned:inventory(1),mirror:mirror(1,1,1)});
  refuse({legacy:inventory(1),versioned:inventory(1),mirror:{...mirror(1,1,1),reviewRequired:true}});
});
test('invalid counts and booleans are rejected instead of coerced', () => {
  for (const value of [-1, 0.5, '1', Infinity, Number.MAX_SAFE_INTEGER]) {
    refuse({legacy:{...inventory(1),scanned:value},versioned:inventory(1),mirror:mirror(1,1,1)});
  }
  refuse({legacy:{...inventory(),reviewRequired:0},versioned:inventory(),mirror:mirror()});
});
test('getters cannot execute and no child identifiers are exposed', () => {
  let ran = false;
  const hostile = Object.defineProperty({...inventory()},'linked',{get(){ran=true;throw Error('secret child');}});
  refuse({legacy:hostile,versioned:inventory(),mirror:mirror()});
  assert.equal(ran, false);
});
test('unexpected fields and non-plain reports never escape', () => {
  refuse({legacy:{...inventory(),childName:'hidden'},versioned:inventory(),mirror:mirror()});
  refuse({legacy:Object.assign(new Date(),inventory()),versioned:inventory(),mirror:mirror()});
  refuse({legacy:inventory(),versioned:inventory(),mirror:{...mirror(),privateAnswerKey:'hidden'}});
});

test('top-level legacy accessor is rejected without running a getter or leaking details', () => {
  let evaluated = 0;
  const input = {versioned:inventory(), mirror:mirror()};
  Object.defineProperty(input, 'legacy', {get() {
    evaluated++;
    throw Error('private-child-secret');
  }});
  refuse(input);
  assert.equal(evaluated, 0);
});

test('inherited summary accessor cannot run before the neutral error boundary', () => {
  let evaluated = 0;
  const proto = Object.defineProperty({}, 'legacy', {get() {
    evaluated++;
    throw Error('private-child-secret');
  }});
  const input = Object.assign(Object.create(proto), {versioned:inventory(), mirror:mirror()});
  refuse(input);
  assert.equal(evaluated, 0);
});

test('skill-stat orphans and transferred pupils force review even with clean attempts', () => {
  const report = audit(inventory(), inventory(), mirror(), inventory(3, 1, 1));
  assert.deepEqual([report.scannedSkillStats, report.linkedSkillStats,
    report.missingStudentsSkillStats, report.ownerMismatchSkillStats], [3, 1, 1, 1]);
  assert.equal(report.reviewRequired, true);
  assert.equal(report.manualApprovalRequired, true);
});

test('skillStats totals, flag, hidden fields and accessors fail closed', () => {
  const base = {legacy:inventory(), versioned:inventory(), mirror:mirror()};
  refuse({...base, skillStats:{...inventory(2), linked:1}});
  refuse({...base, skillStats:{...inventory(1,1), reviewRequired:false}});
  refuse({...base, skillStats:{...inventory(), studentName:'secret'}});
  let called = 0;
  const hostile = Object.defineProperty({...inventory()}, 'ownerMismatch', {
    enumerable:true, get() {called++; throw Error('private-child-secret');}
  });
  refuse({...base, skillStats:hostile});
  assert.equal(called, 0);
});

test('omitting the fourth required audit is not accepted as a clean preflight', () => {
  assert.throws(() => summarize({legacy:inventory(), versioned:inventory(), mirror:mirror()}),
    error => error?.code === 'attempt/admin-preflight-incomplete');
  refuse({legacy:inventory(), versioned:inventory(), mirror:mirror(), skillStats:null});
});
