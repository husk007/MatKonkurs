import test from 'node:test';
import assert from 'node:assert/strict';
import {isValidPublicLegacyAttemptShape} from './legacy-public-attempt-shape.js';

function canonical() {
  return {schemaVersion:'1.0', attemptId:'a', studentId:'s', testId:'t',
    rankingKey:{schemaVersion:'1.0', contestId:'kangur', editionId:null, grade:4,
      category:null, stage:null, mode:'full', scoringModel:'kangur-v1', profileVersion:'p1'},
    startPoints:0, earnedPoints:4, totalPoints:4, maxPoints:10, percentage:40,
    correctCount:1, wrongCount:0, skippedCount:0, totalQuestions:1,
    durationSeconds:20, completedAt:'2026-10-31T08:00:00+01:00',
    isDemoOffline:false, rankingEligible:false, source:'web-history-v0'};
}

test('full WWW v0 source cannot claim ranking even when not demo', () => {
  assert.equal(isValidPublicLegacyAttemptShape({...canonical(), rankingEligible:true}), false);
});
test('partial WWW v0 source cannot claim ranking even when not demo', () => {
  assert.equal(isValidPublicLegacyAttemptShape({studentId:'s', source:'web-history-v0', isDemoOffline:false, rankingEligible:true}), false);
});
test('valid old WWW v0 history remains readable, including offline demo', () => {
  assert.equal(isValidPublicLegacyAttemptShape(canonical()), true);
  assert.equal(isValidPublicLegacyAttemptShape({...canonical(), isDemoOffline:true, rankingEligible:false}), true);
});
test('non-WWW sources retain possibility of independently verified ranking', () => {
  for (const source of ['android-room-v3', 'shared-v1']) {
    assert.equal(isValidPublicLegacyAttemptShape({...canonical(), source, rankingEligible:true}), true, source);
  }
});

import {confirmedLegacyAttemptPage} from './legacy-history-server-snapshot.js';
const confirmed = () => ({fromCache:false, hasPendingWrites:false});
function page(payloads) {
  const docs = payloads.map((payload, idx) => {
    const id = payload.attemptId ?? String(idx);
    return {id, ref:{path:'attempts/' + id}, metadata:confirmed(),
      data:() => ({ownerUserId:'parent',payload})};
  });
  return {docs,size:docs.length,metadata:confirmed()};
}
test('active server page rejects all rows when later WWW v0 source is falsely eligible', () => {
  const good = {...canonical(), attemptId:'good', rankingEligible:false};
  for (const bad of [
    {...canonical(), attemptId:'bad', rankingEligible:true},
    {attemptId:'bad', studentId:'s', source:'web-history-v0', isDemoOffline:false, rankingEligible:true}
  ]) assert.throws(() => confirmedLegacyAttemptPage(page([good,bad]), 'parent'),
    error => error?.code === 'history/owner-review-required');
  assert.deepEqual(confirmedLegacyAttemptPage(page([good]), 'parent'), [good]);
});
