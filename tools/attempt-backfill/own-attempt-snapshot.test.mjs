import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {matchesOwnAttemptSnapshot} from './own-attempt-snapshot.mjs';

const record = () => ({ownerUserId: 'parent-1', payload: {
  schemaVersion:'1.0', studentId:'pupil-1',attemptId:'attempt-1', testId:'test-1',
  rankingKey:{schemaVersion:'1.0', contestId:'kangur', editionId:null,
    grade:3, category:null,stage:null,mode:'training',scoringModel:'kangur-v1',profileVersion:'1.0'},
  startPoints:0,earnedPoints:2,totalPoints:2,maxPoints:10,percentage:20,
  correctCount:1,wrongCount:0,skippedCount:1,totalQuestions:2,
  durationSeconds:90,completedAt:'2026-10-29T18:00:00Z',
  isDemoOffline:true,rankingEligible:false,source:'web-history-v0'
}});
const same = (input, expected=record()) => matchesOwnAttemptSnapshot(input,expected);

test('plain Admin document matches exact validated Attempt envelope', () => {
  assert.equal(same(record()),true);
});
test('a matching getter used to pass Node deep equality and must never execute', () => {
  const raw=record(); let count=0;
  Object.defineProperty(raw.payload,'testId',{enumerable:true, get(){count++; return 'test-1';}});
  assert.equal(same(raw),false); assert.equal(count,0);
  // Prove the actual pre-fix comparison accepts this malicious descriptor.
  assert.equal(isDeepStrictEqual(raw,record()),true);
  assert.ok(count>0);
});
test('nested ranking getter and top-level getter are not called', () => {
  for (const path of [['payload','rankingKey','grade'],['payload'],['ownerUserId']]) {
    const raw=record();let count=0;
    const parent=path.slice(0,-1).reduce((cur,p)=>cur[p],raw);
    Object.defineProperty(parent,path.at(-1),{enumerable:true,get(){count++;throw Error('secret');}});
    assert.equal(same(raw),false,path.join('.')); assert.equal(count,0);
  }
});
test('Proxy at any nested level is rejected without invoking traps', () => {
  for (const field of ['envelope','payload','rankingKey']) {
    let count=0;const raw=record();const proxy=obj=>new Proxy(obj,{get(){count++;throw Error('trap');},ownKeys(){count++;throw Error('trap');}});
    let selected=raw;
    if(field==='rankingKey') {raw.payload.rankingKey=proxy(raw.payload.rankingKey);}
    else if(field==='payload') raw.payload=proxy(raw.payload);
    else selected=proxy(raw);
    assert.equal(same(selected),false,field);assert.equal(count,0);
  }
  const {proxy,revoke}=Proxy.revocable(record(),{});revoke();assert.equal(same(proxy),false);
});
test('unexpected keys, symbols and non-enumerable fields fail closed', () => {
  const extra=record();extra.payload.correctAnswer='secret';assert.equal(same(extra),false);
  const symbol=record();symbol.payload[Symbol('private')]=42;assert.equal(same(symbol),false);
  const hidden=record();Object.defineProperty(hidden.payload,'testId',{
    value:'test-1',enumerable:false});assert.equal(same(hidden),false);
  const inherited=Object.create({ownerUserId:'parent-1'});inherited.payload=record().payload;
  assert.equal(same(inherited),false);
});
test('value changes or wrong scalar types are rejected without traversal', () => {
  const modified=record();modified.payload.completedAt='2026-10-30T18:00:00Z';assert.equal(same(modified),false);
  const malformed=record();let count=0;
  malformed.payload.testId={get secret(){count++;throw Error('secret');}};
  assert.equal(same(malformed),false);assert.equal(count,0);
  const missing=record();delete missing.payload.rankingKey.profileVersion;assert.equal(same(missing),false);
});
test('ordinary null-prototype data can match without untrusted prototype methods', () => {
  const makeNull=o=>{
    if (o&&typeof o==='object') {
      const n=Object.create(null);
      for(const [k,v] of Object.entries(o))n[k]=makeNull(v);
      return n;
    }
    return o;
  };
  assert.equal(same(makeNull(record())),true);
});
