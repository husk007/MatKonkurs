import test from 'node:test';
import assert from 'node:assert/strict';
import {hasConsistentVerificationOutcome} from '../src/verifier-quality-gate.mjs';

const checked = overrides => ({mathChecked: true, visualGrounded: true, ...overrides});

test('successful verification needs every math and visual check', () => {
  assert.equal(hasConsistentVerificationOutcome({qualityPassed:true,
    answers:[checked(),checked()]}), true);
  assert.equal(hasConsistentVerificationOutcome({qualityPassed:true,
    answers:[checked(),checked({mathChecked:false})]}), false);
  assert.equal(hasConsistentVerificationOutcome({qualityPassed:true,
    answers:[checked({visualGrounded:false})]}), false);
});

test('a reported failed batch may document failed checks', () => {
  assert.equal(hasConsistentVerificationOutcome({qualityPassed:false,
    answers:[checked({mathChecked:false,visualGrounded:false})]}), true);
});

test('missing or nonboolean checks cannot count as passed', () => {
  for (const invalid of [
    {qualityPassed:true,answers:[]},
    {qualityPassed:true,answers:[checked({mathChecked:1})]},
    {qualityPassed:true,answers:[checked({visualGrounded:'true'})]},
    {qualityPassed:true,answers:[null]},
    {qualityPassed:'true',answers:[checked()]},
    {qualityPassed:true,answers:null},
    null
  ]) assert.equal(hasConsistentVerificationOutcome(invalid), false);
});

test('throwing model accessors fail closed without propagating diagnostics', () => {
  const answer = {mathChecked:true,
    get visualGrounded() { throw new Error('provider private diagnostics'); }};
  assert.equal(hasConsistentVerificationOutcome({qualityPassed:true,answers:[answer]}), false);
});
