import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRankingPublicationPort, createRankingPublicationCallable, rankingEntryId,
  rankingEntryFromAttempt, RANKING_PUBLICATION_CALLABLE_OPTIONS} from '../src/ranking-publication.mjs';
import {createAttemptEvaluationService} from '../src/attempt-evaluation.mjs';

const paper = () => ({schemaVersion: '1.0', testId: 'test-1', contestId: 'kangur', editionId: '2026', grade: 3,
  category: 'Maluch', stage: null, mode: 'full', title: 'T', durationMinutes: null, scoringModel: 'kangur',
  profileVersion: 'p-1', generatorVersion: 'g', startPoints: 0, maxPoints: 4, generatedAt: '2026-11-04T06:00:00Z',
  instructions: [], isDemoOffline: false, questions: [{id: 'q1', number: 1, formatId: 'numeric', prompt: '2+2?',
    options: [], statements: [], points: 4, difficulty: 1, skill: 's', subskills: [], visual: null}]});
const key = () => ({schemaVersion: '1.0', testId: 'test-1', profileVersion: 'p-1', scoringModel: 'kangur',
  rubricVersion: null, answers: [{questionId: 'q1', correctAnswer: '4', solution: '2+2=4', rubric: null, distractorReasons: {}}]});
const sid = (o, a) => createHash('sha256').update(JSON.stringify([o, a])).digest('hex');

async function world({finish = true} = {}) {
  const docs = new Map();
  const snap = path => ({exists: docs.has(path), data: () => structuredClone(docs.get(path))});
  const db = {collection: name => ({doc: id => ({path: `${name}/${id}`})}),
    async runTransaction(fn) {
      const writes = [];
      const out = await fn({get: async r => snap(r.path),
        create: (r, d) => { if (docs.has(r.path)) throw new Error('exists'); writes.push(['set', r.path, d]); },
        delete: r => writes.push(['del', r.path])});
      for (const [op, p, d] of writes) op === 'set' ? docs.set(p, structuredClone(d)) : docs.delete(p);
      return out;
    }};
  docs.set('students/pupil-1', {schemaVersion: '1.0', studentId: 'pupil-1', ownerUserId: 'parent-A', displayName: 'Lis'});
  let record = null;
  const service = createAttemptEvaluationService({now: () => 5000, ownsStudent: async () => true,
    store: {async transact(_, fn) { const out = await fn(record && structuredClone(record)); if (out.record) record = out.record; return out.result; }},
    loadPublicTest: async () => paper(), loadAnswerKey: async () => key()});
  const who = {ownerUid: 'parent-A', attemptId: 'a-1'};
  await service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await service.submit({...who, responses: {q1: '4'}});
  if (finish) await service.finish(who);
  docs.set(`attemptSessions/${sid('parent-A', 'a-1')}`, record);
  return {db, docs, port: createRankingPublicationPort({db, clock: () => 9000})};
}

test('opt-in publication writes a minimal public entry and a private owner record', async () => {
  const w = await world();
  assert.deepEqual(await w.port.publish({ownerUid: 'parent-A', attemptId: 'a-1'}), {schemaVersion: '1.0', status: 'published'});
  const id = rankingEntryId('parent-A', 'a-1');
  const entry = w.docs.get(`rankings/${id}`);
  assert.equal(entry.rankingEligible, true);
  assert.equal(entry.isDemoOffline, false);
  assert.equal(entry.displayName, 'Lis');
  assert.equal(entry.percentage, 100);
  assert.deepEqual(Object.keys(entry.rankingKey), ['schemaVersion', 'contestId', 'editionId', 'grade', 'category',
    'stage', 'mode', 'scoringModel', 'profileVersion']);
  assert.doesNotMatch(JSON.stringify(entry), /parent-A|pupil-1|a-1|test-1|ownerU|studentId|attemptId/);
  assert.equal(w.docs.get(`rankingPublications/${id}`).ownerUid, 'parent-A');
  // Idempotent: a second publish does not duplicate.
  assert.equal((await w.port.publish({ownerUid: 'parent-A', attemptId: 'a-1'})).status, 'published');
  assert.equal([...w.docs.keys()].filter(k => k.startsWith('rankings/')).length, 1);
  // Withdrawal removes both, and only for the owner.
  assert.equal((await w.port.withdraw({ownerUid: 'parent-B', attemptId: 'a-1'})).status, 'not_published');
  assert.equal((await w.port.withdraw({ownerUid: 'parent-A', attemptId: 'a-1'})).status, 'withdrawn');
  assert.equal(w.docs.has(`rankings/${id}`) || w.docs.has(`rankingPublications/${id}`), false);
});

test('unfinished, foreign, transferred, fenced or demo attempts are never ranked', async () => {
  const active = await world({finish: false});
  assert.equal((await active.port.publish({ownerUid: 'parent-A', attemptId: 'a-1'})).status, 'not_eligible');
  const w = await world();
  assert.equal((await w.port.publish({ownerUid: 'parent-B', attemptId: 'a-1'})).status, 'not_eligible');
  w.docs.set('students/pupil-1', {...w.docs.get('students/pupil-1'), ownerUserId: 'parent-C'});
  assert.equal((await w.port.publish({ownerUid: 'parent-A', attemptId: 'a-1'})).status, 'not_eligible');
  const f = await world();
  f.docs.set('accountDeletionJobs/parent-A', {});
  await assert.rejects(() => f.port.publish({ownerUid: 'parent-A', attemptId: 'a-1'}));
  const attempt = (await world()).docs.get(`attemptSessions/${sid('parent-A', 'a-1')}`).attempt;
  assert.equal(rankingEntryFromAttempt({...attempt, isDemoOffline: true}, 'Lis', 'x'), null);
  assert.equal(rankingEntryFromAttempt({...attempt, source: 'web-history-v0'}, 'Lis', 'x'), null);
  assert.equal(rankingEntryFromAttempt(attempt, '', 'x'), null);
});

test('callable requires Auth, App Check and an exact request', async () => {
  const w = await world();
  class E extends Error { constructor(code) { super(code); this.code = code; } }
  let options;
  const handler = createRankingPublicationCallable({db: w.db, HttpsError: E, onCall: (o, h) => { options = o; return h; }});
  assert.deepEqual(options, RANKING_PUBLICATION_CALLABLE_OPTIONS);
  const ev = (data, uid = 'parent-A') => ({data, auth: uid ? {uid} : null, app: {appId: '1:a'}});
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'publish', attemptId: 'a-1'}))).status, 'published');
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'publish', attemptId: 'a-1', percentage: 100})), e => e.code === 'invalid-argument');
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'publish', attemptId: 'a-1'}, null)), e => e.code === 'unauthenticated');
  await assert.rejects(() => handler({...ev({schemaVersion: '1.0', action: 'publish', attemptId: 'a-1'}), app: {}}), e => e.code === 'permission-denied');
});
