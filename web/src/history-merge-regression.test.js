import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeArchivedHistory} from './history-score-text.js';
const row = (studentId, attemptId, percentage = 20, completedAt='2026-10-28T12:00:00.000Z') => ({
  studentId, attemptId, percentage, totalPoints: 2, maxPoints: 10,
  completedAt, rankingKey: {contestId:'kangur'}
});
test('duplicate attempt IDs from different pupils retain both private histories', () => {
  assert.equal(mergeArchivedHistory([row('a','same')], [row('b','same')]).length, 2);
});
test('corrupt restored local score must not replace coherent server history', () => {
  const good = row('a','same'), corrupt = row('a','same',99);
  assert.equal(mergeArchivedHistory([corrupt], [good])[0], good);
});
test('local coherent record retains legacy precedence over another coherent copy', () => {
  const original = row('a','same',20), local = row('a','same',20,'2026-10-29T12:00:00.000Z');
  assert.equal(mergeArchivedHistory([local], [original])[0],local);
});
test('bad remote is replaced by coherent local and invalid unique rows are retained', () => {
  const valid = row('a','same'), corrupt = row('a','same',99);
  assert.equal(mergeArchivedHistory([valid], [corrupt])[0],valid);
  assert.equal(mergeArchivedHistory([corrupt],[])[0],corrupt);
});
test('stable sorting and exact duplicate are preserved', () => {
  const earlier = row('a','1'), later = row('a','2',20,'2026-10-29T12:00:00.000Z');
  assert.deepEqual(mergeArchivedHistory([earlier,earlier], [later]),[later,earlier]);
});
test('malformed rows and throwing accessors do not break the merge', () => {
  const dangerous = new Proxy(row('a','bad'), {get(){throw Error('private/Sources.pdf');}});
  assert.deepEqual(mergeArchivedHistory([dangerous,null,{},row('a','good')], 'bad'),[row('a','good')]);
});
test('a volatile date accessor is inspected only once and cannot alter ordering later', () => {
  const changing = row('a','volatile');
  let calls=0;
  Object.defineProperty(changing,'completedAt',{get(){calls++;if(calls>1)throw Error('secret');return '2026-10-29T12:00:00.000Z';}});
  assert.equal(mergeArchivedHistory([changing,row('a','earlier')],[])[0],changing);
  assert.equal(calls,1);
});
