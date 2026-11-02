import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacyAttemptAdminInventory as inspect} from './admin-legacy-inventory.mjs';

const attempt = () => ({ownerUserId:'owner', payload:{studentId:'student', attemptId:'a'}});
const parent = () => ({studentId:'student', ownerUserId:'owner'});
function fakeDb({countData=()=>({count:1}), attemptData=attempt, parentData=parent}={}) {
  const row = {id:'a', exists:true, ref:{path:'attempts/a'},
    updateTime:{seconds:42,nanoseconds:1}, data:attemptData};
  const query = {
    count:() => ({get:async()=>({data:countData})}),
    stream:() => (async function* () {yield row;})()
  };
  return {
    collection(name) {assert.equal(name,'attempts');return query;},
    doc(path) {
      assert.equal(path,'students/student');
      return {path, get:async()=>({id:'student',exists:true,ref:{path},
        updateTime:{seconds:40,nanoseconds:5},data:parentData})};
    }
  };
}
const denied = db => assert.rejects(()=>inspect({db}), error=>
  error?.code==='attempt/legacy-admin-inventory-incomplete' &&
  !/secret|private|student|owner|attempts\//i.test(error.message));
function trapped(value,counter) {
  return new Proxy(value, {
    getPrototypeOf(){counter.calls++;throw Error('secret-reflection');},
    ownKeys(){counter.calls++;throw Error('secret-reflection');},
    get(target,key,receiver){counter.calls++;return Reflect.get(target,key,receiver);}
  });
}

test('ordinary and null-prototype Firestore records remain accepted',async()=>{
  const nullRecord = value => Object.assign(Object.create(null),value);
  const db=fakeDb({countData:()=>nullRecord({count:1}),
    attemptData:()=>nullRecord({ownerUserId:'owner',payload:nullRecord({studentId:'student',attemptId:'a'})}),
    parentData:()=>nullRecord(parent())});
  assert.deepEqual(await inspect({db}),
    {scanned:1,linked:1,missingStudent:0,ownerMismatch:0,reviewRequired:false});
});
test('Proxy count data is rejected without executing traps',async()=>{
  const counter={calls:0};
  await denied(fakeDb({countData:()=>trapped({count:1},counter)}));
  assert.equal(counter.calls,0);
});
test('Proxy attempt envelope is rejected without executing traps',async()=>{
  const counter={calls:0};
  await denied(fakeDb({attemptData:()=>trapped(attempt(),counter)}));
  assert.equal(counter.calls,0);
});
test('Proxy nested attempt payload is rejected without executing traps',async()=>{
  const counter={calls:0};
  await denied(fakeDb({attemptData:()=>({ownerUserId:'owner',payload:trapped(attempt().payload,counter)})}));
  assert.equal(counter.calls,0);
});
test('Proxy current student record is rejected without executing traps',async()=>{
  const counter={calls:0};
  await denied(fakeDb({parentData:()=>trapped(parent(),counter)}));
  assert.equal(counter.calls,0);
});
test('hidden required data fields are not accepted as inventory evidence',async()=>{
  const hidden=(obj,key)=>Object.defineProperty(obj,key,{value:obj[key],enumerable:false});
  await denied(fakeDb({countData:()=>hidden({count:1},'count')}));
  await denied(fakeDb({attemptData:()=>hidden(attempt(),'payload')}));
  await denied(fakeDb({attemptData:()=>({ownerUserId:'owner',payload:hidden(attempt().payload,'attemptId')})}));
  await denied(fakeDb({parentData:()=>hidden(parent(),'ownerUserId')}));
});
test('count accessors are rejected without reading the getter',async()=>{
  let reads=0;
  const countData=()=>Object.defineProperty({},'count',{enumerable:true,get(){reads++;return 1;}});
  await denied(fakeDb({countData}));
  assert.equal(reads,0);
});
