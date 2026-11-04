import test from 'node:test';
import assert from 'node:assert/strict';
import {changeRankingPublication, renderRankingPanel} from './ranking-publication-client.js';

const button = (a, l) => `<button data-action="${a}">${l}</button>`;
const s = status => ({status, attemptId: 'a-1'});

test('ranking opt-in only for finished attempts; panel follows the server state', async () => {
  let calls = 0;
  const call = async req => { calls++; assert.deepEqual(req, {schemaVersion: '1.0', action: 'publish', attemptId: 'a-1'});
    return {schemaVersion: '1.0', status: 'published'}; };
  assert.equal((await changeRankingPublication(s('active'), 'publish', call)).ok, false);
  assert.equal(renderRankingPanel(s('awaiting_review'), button), '');
  assert.equal(calls, 0);
  const out = await changeRankingPublication(s('finished'), 'publish', call);
  assert.deepEqual([out.ok, out.published], [true, true]);
  assert.match(renderRankingPanel({...s('finished'), rankingPublished: true}, button), /server-rank-withdraw/);
  assert.match(renderRankingPanel(s('finished'), button), /server-rank-publish/);
});

test('ineligible, failing or malformed server replies change nothing', async () => {
  for (const reply of [{schemaVersion: '1.0', status: 'not_eligible'}, {schemaVersion: '1.0', status: 'hacked'}, null])
    assert.equal((await changeRankingPublication(s('finished'), 'publish', async () => reply)).ok, false);
  assert.equal((await changeRankingPublication(s('finished'), 'publish', async () => { throw new Error('x'); })).ok, false);
  assert.equal((await changeRankingPublication(s('finished'), 'delete-all', async () => ({}))).ok, false);
  const w = await changeRankingPublication(s('finished'), 'withdraw', async () => ({schemaVersion: '1.0', status: 'withdrawn'}));
  assert.deepEqual([w.ok, w.published], [true, false]);
});
