import test from 'node:test';
import assert from 'node:assert/strict';
import {isCoherentAttemptPointBreakdown} from './attempt-score-integrity.js';
import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';

function full() {
  return {schemaVersion:'1.0',attemptId:'a',studentId:'s',testId:'t',
    rankingKey:{schemaVersion:'1.0',contestId:'kangur',editionId:null,grade:4,
      category:null,stage:null,mode:'full',scoringModel:'kangur-v1',profileVersion:'p1'},
    startPoints:0,earnedPoints:4,totalPoints:4,maxPoints:10,percentage:40,
    correctCount:1,wrongCount:0,skippedCount:0,totalQuestions:1,
    durationSeconds:20,completedAt:'2026-10-31T08:00:00+01:00',
    isDemoOffline:false,rankingEligible:false,source:'shared-v1'};
}

test('full Attempt v1 cannot claim incompatible starting and earned points', () => {
  assert.equal(isValidPublicLegacyAttemptShape({...full(),startPoints:3}), false);
});

test('partial unversioned history checks arithmetic when all components exist', () => {
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s',startPoints:2,earnedPoints:3,totalPoints:4}), false);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s',startPoints:2,totalPoints:4}), true);
});

test('negative penalties and fractional rounding remain valid', () => {
  assert.equal(isValidPublicLegacyAttemptShape({...full(),startPoints:3,earnedPoints:-1.5,totalPoints:1.5,percentage:15}), true);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s',startPoints:0.1,earnedPoints:0.2,totalPoints:0.3}), true);
});

test('arithmetic helper rejects overflow and non-finite numbers', () => {
  assert.equal(isCoherentAttemptPointBreakdown({startPoints:1e308,earnedPoints:1e308,totalPoints:1e308}), false);
  assert.equal(isCoherentAttemptPointBreakdown({startPoints:0,earnedPoints:NaN,totalPoints:0}), false);
});

test('arithmetic helper returns false for hostile accessors without surfacing details', () => {
  const value = {startPoints:0,earnedPoints:4};
  Object.defineProperty(value,'totalPoints',{get() {throw Error('private child data');}});
  assert.equal(isCoherentAttemptPointBreakdown(value), false);
});

test('checking arithmetic does not mutate archived rows', () => {
  const value = full(), before = structuredClone(value);
  assert.equal(isValidPublicLegacyAttemptShape(value), true);
  assert.deepEqual(value, before);
});
