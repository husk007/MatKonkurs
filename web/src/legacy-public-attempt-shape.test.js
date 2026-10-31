import test from 'node:test';
import assert from 'node:assert/strict';
import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';

function canonical() {
  return {
    schemaVersion:'1.0', attemptId:'a', studentId:'s', testId:'t',
    rankingKey: {schemaVersion:'1.0', contestId:'kangur', editionId:null, grade:4,
      category:null, stage:null, mode:'full', scoringModel:'kangur-v1', profileVersion:'p1'},
    startPoints:0, earnedPoints:4, totalPoints:4, maxPoints:10, percentage:40,
    correctCount:1, wrongCount:0, skippedCount:0, totalQuestions:1,
    durationSeconds:20, completedAt:'2026-10-31T08:00:00+01:00',
    isDemoOffline:true, rankingEligible:false, source:'web-history-v0'
  };
}

test('accepts full contract and conservative pre-versioned public subsets', () => {
  assert.equal(isValidPublicLegacyAttemptShape(canonical()), true);
  assert.equal(isValidPublicLegacyAttemptShape({attemptId:'a', studentId:'s'}), true);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', rankingKey:{contestId:'kangur'}}), true);
});

test('a claimed v1 must provide every contract field and a complete ranking key', () => {
  const base = canonical();
  for (const key of ['totalQuestions','testId','completedAt','rankingKey']) {
    const row = {...base}; delete row[key];
    assert.equal(isValidPublicLegacyAttemptShape(row), false, key);
  }
  const partialRanking = {...base, rankingKey:{contestId:'kangur'}};
  assert.equal(isValidPublicLegacyAttemptShape(partialRanking), false);
});

test('invalid field types, bounds and timestamp are rejected even in older rows', () => {
  for (const row of [
    {studentId:32}, {studentId:''}, {startPoints:'2'}, {percentage:101},
    {durationSeconds:1.5}, {correctCount:-1}, {rankingEligible:'false'},
    {source:'untrusted'}, {schemaVersion:'9.0'},
    {completedAt:'2026-02-30T10:00:00Z'}, {rankingKey:{grade:13}},
    {rankingKey:{contestId:7}}, {rankingKey:{editionId:7}}
  ]) assert.equal(isValidPublicLegacyAttemptShape(row), false, JSON.stringify(row));
});

test('inconsistent final scores and response counts cannot pass a claimed v1', () => {
  for (const change of [
    {percentage:99}, {totalPoints:11}, {maxPoints:0},
    {correctCount:2}, {wrongCount:-1}, {totalQuestions:2}
  ]) assert.equal(isValidPublicLegacyAttemptShape({...canonical(), ...change}), false, JSON.stringify(change));
});

test('does not mutate the accepted attempt or its nested compatibility key', () => {
  const row = canonical(), snapshot = structuredClone(row);
  assert.equal(isValidPublicLegacyAttemptShape(row), true);
  assert.deepEqual(row, snapshot);
});

test('demo/offline rows cannot claim production ranking eligibility', () => {
  const base = canonical();
  assert.equal(isValidPublicLegacyAttemptShape({...base, rankingEligible:true}), false);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', isDemoOffline:true, rankingEligible:true}), false);
  assert.equal(isValidPublicLegacyAttemptShape({...base, isDemoOffline:false, rankingEligible:true}), false);
  assert.equal(isValidPublicLegacyAttemptShape({...base, source:'shared-v1', isDemoOffline:false, rankingEligible:true}), true);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', source:'web-history-v0', isDemoOffline:false, rankingEligible:true}), false);
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', source:'web-history-v0', isDemoOffline:false, rankingEligible:false}), true);
  assert.equal(isValidPublicLegacyAttemptShape({...base, isDemoOffline:true, rankingEligible:false}), true);
  // An old partial record with no eligibility claim remains readable.
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', isDemoOffline:true}), true);
});
