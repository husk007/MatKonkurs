import test from 'node:test';
import assert from 'node:assert/strict';
import {presentHistoryScore} from './history-score-text.js';

const valid = {totalPoints: 13.5, maxPoints: 20, percentage: 67.5};

test('valid fractional points remain readable', () => {
  assert.equal(presentHistoryScore(valid), '13.5 / 20 pkt (68%)');
});
test('legitimate negative penalties remain visible', () => {
  assert.equal(presentHistoryScore({totalPoints: -0.25, maxPoints: 10, percentage: 0}), '-0.25 / 10 pkt (0%)');
});
test('an injected local-history total is never reflected as markup', () => {
  const result = presentHistoryScore({...valid, totalPoints: '<img src=x onerror=alert(1)>'});
  assert.equal(result, 'Nieprawid\u0142owe dane punktacji');
  assert.doesNotMatch(result, /<img|onerror|<script/);
});
test('malformed maximum and percentage do not become display text', () => {
  for (const row of [
    {...valid,maxPoints:'<script>alert(1)</script>'},
    {...valid,percentage:Infinity},
    {...valid,percentage:-1},
    {...valid,percentage:101},
    {...valid,totalPoints:21},
    {...valid,totalPoints:NaN},
    {...valid,maxPoints:-2}
  ]) assert.equal(presentHistoryScore(row), 'Nieprawid\u0142owe dane punktacji');
});
test('unsafe objects cannot run custom coercion or leak their diagnostics', () => {
  const dangerous = {toString: () => {throw new Error('/private/Sources/child.pdf token');}};
  assert.equal(presentHistoryScore({...valid,totalPoints:dangerous}), 'Nieprawid\u0142owe dane punktacji');
});
test('throwing getters fail closed', () => {
  const row = {...valid};
  Object.defineProperty(row,'totalPoints',{get(){throw new Error('secret');}});
  assert.equal(presentHistoryScore(row), 'Nieprawid\u0142owe dane punktacji');
});
test('missing history scores do not throw', () => {
  assert.equal(presentHistoryScore(null), 'Nieprawid\u0142owe dane punktacji');
  assert.equal(presentHistoryScore({}), 'Nieprawid\u0142owe dane punktacji');
});
