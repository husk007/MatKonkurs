import test from 'node:test';
import assert from 'node:assert/strict';
import {collectCompleteOwnerAttemptSnapshots} from './attempt-snapshot-pages.js';

const largeText = 'a'.repeat(95_000);
const rows = (count, label) => Array.from({length:count}, (_, i) => ({id:`${label}-${i}`, data:largeText}));
const collect = (fetchLegacyPage, fetchVersionedPage) => collectCompleteOwnerAttemptSnapshots({
  ownerUid:'parent', sessionIsCurrent:()=>true, fetchLegacyPage, fetchVersionedPage
});

test('two individually valid sources share a cumulative data budget', async () => {
  const legacy = rows(190,'legacy'), v2=rows(190,'v2');
  const error = await collect(
    async () => ({rows:legacy,hasMore:false}),
    async () => ({rows:v2,hasMore:false})
  ).then(()=>null, e=>e);
  assert.equal(error?.code,'attempt/snapshot-incomplete');
  assert.doesNotMatch(error.message, /legacy-|v2-|private|token/);
});

test('normal size data in both sources remains readable and detached', async () => {
  const legacy=rows(75,'legacy'), v2=rows(75,'v2');
  const result=await collect(
    async () => ({rows:legacy,hasMore:false}),
    async () => ({rows:v2,hasMore:false})
  );
  assert.equal(result.legacyDocuments.length,75);
  assert.equal(result.versionedDocuments.length,75);
  assert.notStrictEqual(result.legacyDocuments[0],legacy[0]);
});

test('a large stream across several pages cannot reset budget at page boundaries', async () => {
  const page=rows(130,'legacy');
  let calls=0;
  const error=await collect(async () => {
    calls++;
    return {rows:page,hasMore:calls<3,...(calls<3?{cursor:String(calls)}:{})};
  }, async()=>({rows:[],hasMore:false})).then(()=>null,e=>e);
  assert.equal(error?.code,'attempt/snapshot-incomplete');
  assert.equal(calls,3);
});
