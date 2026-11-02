import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacySkillStatsAdminInventory as inspect} from './admin-skillstats-inventory.mjs';

const ordinary = () => ({ownerUserId: 'parent', payload: {studentId: 'pupil'}});
const parent = () => ({studentId: 'pupil', ownerUserId: 'parent'});
function fakeDb({countData = () => ({count: 1}), statData = ordinary,
    parentData = parent} = {}) {
  const snap = {id: 'stat', exists: true, ref: {path: 'skillStats/stat'},
    updateTime: {seconds: 42, nanoseconds: 1}, data: statData};
  const query = {
    count: () => ({get: async () => ({data: countData})}),
    stream: () => (async function* () {yield snap;})()
  };
  return {
    collection: name => {
      assert.equal(name, 'skillStats');
      return query;
    },
    doc: path => {
      assert.equal(path, 'students/pupil');
      return {path, get: async () => ({id: 'pupil', exists: true, ref: {path},
        updateTime: {seconds: 40, nanoseconds: 5}, data: parentData})};
    }
  };
}
const denied = async db => assert.rejects(() => inspect({db}), error =>
  error?.code === 'skillstats/admin-inventory-incomplete' &&
  !/secret|private|pupil|studentId/.test(error.message));
function trapped(data, counter) {
  return new Proxy(data, {
    getPrototypeOf() {counter.calls++; throw Error('secret-side-effect');},
    ownKeys() {counter.calls++; throw Error('secret-side-effect');}
  });
}

test('ordinary records and null-prototype Firestore data remain readable', async () => {
  const asNull = data => Object.assign(Object.create(null), data);
  const db = fakeDb({countData: () => asNull({count: 1}),
    statData: () => asNull({ownerUserId: 'parent', payload: asNull({studentId: 'pupil'})}),
    parentData: () => asNull(parent())});
  assert.deepEqual(await inspect({db}),
    {scanned: 1, linked: 1, missingStudent: 0, ownerMismatch: 0, reviewRequired: false});
});

test('Proxy in aggregate count is refused without executing reflection traps', async () => {
  const counter = {calls: 0};
  await denied(fakeDb({countData: () => trapped({count: 1}, counter)}));
  assert.equal(counter.calls, 0);
});

test('Proxy in skillStats envelope is refused without executing reflection traps', async () => {
  const counter = {calls: 0};
  await denied(fakeDb({statData: () => trapped(ordinary(), counter)}));
  assert.equal(counter.calls, 0);
});

test('Proxy in nested skillStats payload is refused without executing reflection traps', async () => {
  const counter = {calls: 0};
  await denied(fakeDb({statData: () => ({ownerUserId:'parent',
    payload: trapped({studentId:'pupil'}, counter)})}));
  assert.equal(counter.calls, 0);
});

test('Proxy in Student record is refused without executing reflection traps', async () => {
  const counter = {calls: 0};
  await denied(fakeDb({parentData: () => trapped(parent(), counter)}));
  assert.equal(counter.calls, 0);
});
