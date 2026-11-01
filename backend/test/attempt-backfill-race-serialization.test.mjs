import test from 'node:test';
import assert from 'node:assert/strict';
import {assertRaceSerialization} from '../emulator-tests/assert-race-serialization.mjs';

const stamp = (seconds, nanoseconds = 0) => ({seconds, nanoseconds});
const snapshot = ({exists = true, createTime, updateTime, data = {safe: true}} = {}) => ({
  exists, createTime, updateTime, data: () => data
});
const rejection = {status: 'rejected', reason: {code: 'attempt/backfill-review-required'}};
const success = {status: 'fulfilled', value: true};
const refuse = error => error?.code === 'attempt/backfill-review-required';
const run = (results, target, changed, expected = {safe: true}) =>
  assertRaceSerialization({results, target, changed, expected, isRefusal: refuse});

test('owner/source updated before writer reads: refused with no target', () => {
  assert.equal(run([rejection, success], snapshot({exists: false}),
    snapshot({updateTime: stamp(11)})), 'refused');
});

test('pessimistic Firestore transaction serializes copy before outside update', () => {
  assert.equal(run([success, success], snapshot({createTime: stamp(10, 100)}),
    snapshot({updateTime: stamp(10, 200)})), 'created-first');
});

test('a target created after the ownership/source update is invalid', () => {
  assert.throws(() => run([success, success], snapshot({createTime: stamp(11)}),
    snapshot({updateTime: stamp(10)})), /copy must commit before/);
});

test('same-second ordering is checked with nanoseconds, not rounded milliseconds', () => {
  assert.throws(() => run([success, success], snapshot({createTime: stamp(10, 1)}),
    snapshot({updateTime: stamp(10, 0)})), /copy must commit before/);
  assert.equal(run([success, success], snapshot({createTime: stamp(10, 1)}),
    snapshot({updateTime: stamp(10, 1)})), 'created-first');
});

test('writer refusal cannot be reported when a target was nevertheless created', () => {
  assert.throws(() => run([rejection, success], snapshot({createTime: stamp(10)}),
    snapshot({updateTime: stamp(11)})), /target requires a successful writer/);
});

test('writer success cannot be reported when target is missing', () => {
  assert.throws(() => run([success, success], snapshot({exists: false}),
    snapshot({updateTime: stamp(11)})), /no target requires a refused writer/);
});

test('uncommitted outside update and non-neutral writer refusal are rejected', () => {
  assert.throws(() => run([rejection, rejection], snapshot({exists: false}),
    snapshot({updateTime: stamp(11)})), /competing update must commit/);
  assert.throws(() => run([{status: 'rejected', reason: {code: 'raw-error'}}, success],
    snapshot({exists: false}), snapshot({updateTime: stamp(11)})), /writer must fail closed/);
});

test('invalid Firestore timestamps never count as serialization evidence', () => {
  for (const invalid of [undefined, stamp(10, -1), stamp(10, 1_000_000_000),
    {seconds: '10', nanoseconds: 0}]) {
    assert.throws(() => run([success, success], snapshot({createTime: invalid}),
      snapshot({updateTime: stamp(11)})), /copy must commit before/);
  }
});

test('copy must exactly match the expected legacy snapshot', () => {
  assert.throws(() => run([success, success], snapshot({createTime: stamp(10),data: {safe: false}}),
    snapshot({updateTime: stamp(11)})), /target must contain the unchanged snapshot/);
});
