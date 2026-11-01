import assert from 'node:assert/strict';

// Server-side Firestore transactions may hold pessimistic read locks. Never
// await an outside update *inside* a transaction callback: that can deadlock.
// A concurrent update is valid in either serial order. If a copy was created,
// its creation must precede the conflicting source/owner modification.
function notAfter(left, right) {
  const valid = value => value && Number.isSafeInteger(value.seconds) &&
    Number.isInteger(value.nanoseconds) && value.nanoseconds >= 0 &&
    value.nanoseconds < 1_000_000_000;
  return Boolean(valid(left) && valid(right) && (
    left.seconds < right.seconds ||
    (left.seconds === right.seconds && left.nanoseconds <= right.nanoseconds)
  ));
}

export function assertRaceSerialization({results, target, changed, expected, isRefusal}) {
  assert.equal(results?.length, 2, 'exactly writer and competing update are expected');
  assert.equal(results[1].status, 'fulfilled', 'competing update must commit');
  assert.equal(changed?.exists, true, 'updated document must still exist');
  if (target?.exists !== true) {
    assert.equal(target?.exists, false, 'target snapshot must be authoritative');
    assert.equal(results[0].status, 'rejected', 'no target requires a refused writer');
    assert.equal(isRefusal(results[0].reason), true, 'writer must fail closed');
    return 'refused';
  }
  assert.equal(results[0].status, 'fulfilled', 'target requires a successful writer');
  assert.deepEqual(target.data(), expected, 'target must contain the unchanged snapshot');
  assert.ok(notAfter(target.createTime, changed.updateTime),
    'copy must commit before a conflicting owner/source update');
  return 'created-first';
}
