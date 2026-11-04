import test from 'node:test';
import assert from 'node:assert/strict';
import {askGameMaster, renderGameMasterPanel} from './game-master-client.js';

const session = status => ({status, attemptId: 'a-1', publicTest: {questions: [{skill: 'dodawanie'}]}});

test('Mistrz Gry is offered and called only for a finished server attempt', async () => {
  let calls = 0;
  const call = async req => { calls++; assert.deepEqual(Object.keys(req), ['schemaVersion', 'attemptId', 'message']);
    return {schemaVersion: '1.0', status: 'ok', reply: 'Policz <jeszcze> raz.', suggestedSkills: ['dodawanie']}; };
  for (const status of ['active', 'awaiting_review']) {
    assert.equal((await askGameMaster(session(status), 'Pomóż', call)).ok, false);
    assert.equal(renderGameMasterPanel(session(status), [], false), '');
  }
  assert.equal(calls, 0);
  const ok = await askGameMaster(session('finished'), '  Dlaczego źle?  ', call);
  assert.deepEqual(ok, {ok: true, reply: 'Policz <jeszcze> raz.', skills: ['dodawanie']});
  const html = renderGameMasterPanel(session('finished'), [{from: 'tutor', text: ok.reply, skills: ok.skills}], false);
  assert.match(html, /Policz &lt;jeszcze&gt; raz/);
  assert.match(html, /id="gm-form"/);
});

test('bad input, outages and invalid server replies are reported, never rendered', async () => {
  const s = session('finished');
  assert.equal((await askGameMaster(s, '', async () => ({}))).ok, false);
  assert.equal((await askGameMaster(s, 'x'.repeat(1001), async () => ({}))).ok, false);
  assert.match((await askGameMaster(s, 'hej', async () => { throw new Error('net'); })).message, /niedostępny/);
  assert.match((await askGameMaster(s, 'hej', async () => ({schemaVersion: '1.0', status: 'limit_reached'}))).message, /limit/);
  for (const bad of [{schemaVersion: '1.0', status: 'ok', reply: '', suggestedSkills: []},
    {schemaVersion: '1.0', status: 'ok', reply: 'x', suggestedSkills: ['hakowanie']}, null])
    assert.equal((await askGameMaster(s, 'hej', async () => bad)).ok, false);
});
