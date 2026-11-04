import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameMasterService, createFirestoreGameMasterPorts, createGameMasterCallable,
  GAME_MASTER_MAX_TURNS, GAME_MASTER_CALLABLE_OPTIONS} from '../src/game-master.mjs';
import {createAttemptEvaluationService} from '../src/attempt-evaluation.mjs';

const opts = ['A', 'B', 'C', 'D'].map((id, i) => ({id, text: `${i + 5}`}));
const paper = () => ({schemaVersion: '1.0', testId: 'test-1', contestId: 'kangur', editionId: '2026', grade: 3,
  category: 'Maluch', stage: null, mode: 'practice', title: 'Trening', durationMinutes: null, scoringModel: 'kangur',
  profileVersion: 'p', generatorVersion: 'g', startPoints: 0, maxPoints: 8, generatedAt: '2026-11-04T06:00:00Z',
  instructions: [], isDemoOffline: false, questions: [
    {id: 'q1', number: 1, formatId: 'single_choice', prompt: '2+4=?', options: opts, statements: [], points: 4,
      difficulty: 1, skill: 'dodawanie', subskills: [], visual: null},
    {id: 'q2', number: 2, formatId: 'numeric', prompt: '3*3=?', options: [], statements: [], points: 4,
      difficulty: 1, skill: 'mnożenie', subskills: [], visual: null}]});
const key = () => ({schemaVersion: '1.0', testId: 'test-1', profileVersion: 'p', scoringModel: 'kangur', rubricVersion: null,
  answers: [{questionId: 'q1', correctAnswer: 'B', solution: '2+4=6', rubric: null, distractorReasons: {A: 'Pomyłka o jeden.'}},
    {questionId: 'q2', correctAnswer: '9', solution: '3*3=9', rubric: null, distractorReasons: {}}]});

async function finishedSession({finish = true} = {}) {
  let doc = null;
  const service = createAttemptEvaluationService({now: () => 1000, ownsStudent: async () => true,
    store: {async transact(_, fn) { const out = await fn(doc && structuredClone(doc)); if (out.record) doc = out.record; return out.result; }},
    loadPublicTest: async () => paper(), loadAnswerKey: async () => key()});
  const who = {ownerUid: 'parent-A', attemptId: 'a-1'};
  await service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await service.submit({...who, responses: {q1: 'A', q2: '9'}});
  if (finish) await service.finish(who);
  return () => structuredClone(doc);
}
function fakeAi(reply) {
  const calls = [];
  return {calls, ai: {models: {generateContent: async req => { calls.push(req);
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify(reply)}; }}}};
}
function service(session, ai, turns = {n: 0}) {
  return createGameMasterService({ai, loadSession: async (owner, id) => { const s = session(); return s?.ownerUid === owner && s.attemptId === id ? s : null; },
    loadPublicTest: async (_, owner) => owner === 'parent-A' ? paper() : null,
    loadAnswerKey: async (_, owner) => owner === 'parent-A' ? key() : null,
    consumeTurn: async () => ++turns.n <= GAME_MASTER_MAX_TURNS});
}
const ask = {ownerUid: 'parent-A', attemptId: 'a-1', message: 'Dlaczego w zadaniu 1 źle?'};

test('finished attempt: tutor sees only this attempt, its mistakes and solutions', async () => {
  const f = fakeAi({reply: 'Policz jeszcze raz: 2+4 to 6, czyli B.', suggestedSkills: ['dodawanie']});
  const out = await service(await finishedSession(), f.ai)(ask);
  assert.deepEqual(out, {schemaVersion: '1.0', status: 'ok', reply: 'Policz jeszcze raz: 2+4 to 6, czyli B.', suggestedSkills: ['dodawanie']});
  const sent = JSON.parse(f.calls[0].contents);
  assert.equal(sent.pupilMessage, ask.message);
  assert.equal(sent.attempt.questions[0].pupilAnswer, 'A');
  assert.equal(sent.attempt.questions[0].mistakeHint, 'Pomyłka o jeden.');
  assert.equal(sent.attempt.questions[0].outcome, 'wrong');
  assert.doesNotMatch(f.calls[0].contents, /parent-A|pupil-1|"ownerUid"|"studentId"|"rubric"|"testId"|"attemptId"/);
  assert.match(f.calls[0].config.systemInstruction, /niezaufany/);
});

test('no tutor during an active attempt, for another owner, or after the turn limit', async () => {
  const f = fakeAi({reply: 'x', suggestedSkills: []});
  assert.equal((await service(await finishedSession({finish: false}), f.ai)(ask)).status, 'not_available');
  assert.equal((await service(await finishedSession(), f.ai)({...ask, ownerUid: 'parent-B'})).status, 'not_available');
  assert.equal(f.calls.length, 0, 'model never called without a finished own attempt');
  const turns = {n: GAME_MASTER_MAX_TURNS};
  assert.equal((await service(await finishedSession(), f.ai, turns)(ask)).status, 'limit_reached');
  const finished = await finishedSession();
  await assert.rejects(() => service(finished, f.ai)({...ask, message: 'x'.repeat(1001)}));
});

test('model output is validated: unknown skills or extra fields are not shown', async () => {
  const s = await finishedSession();
  for (const reply of [{reply: 'ok', suggestedSkills: ['hakowanie']}, {reply: 'ok', suggestedSkills: [], extra: 1},
    {reply: '', suggestedSkills: []}])
    assert.equal((await service(s, fakeAi(reply).ai)(ask)).status, 'retry');
});

function memoryDb() {
  const docs = new Map();
  const snap = path => ({exists: docs.has(path), data: () => structuredClone(docs.get(path))});
  const db = {collection: name => ({doc: id => ({path: `${name}/${id}`, get: async () => snap(`${name}/${id}`)})}),
    async runTransaction(fn) { const updates = [];
      const out = await fn({get: async r => snap(r.path), update: (r, d) => updates.push([r.path, d])});
      for (const [p, d] of updates) docs.set(p, {...docs.get(p), ...d}); return out; }};
  return {db, docs};
}

test('Firestore turn counter is transactional, bounded and fenced; callable is strict', async () => {
  const getSession = await finishedSession();
  const m = memoryDb();
  const {createHash} = await import('node:crypto');
  const id = createHash('sha256').update(JSON.stringify(['parent-A', 'a-1'])).digest('hex');
  m.docs.set(`attemptSessions/${id}`, getSession());
  m.docs.set('tests/test-1', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: paper()});
  m.docs.set('privateAnswerKeys/test-1', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: key()});
  const ports = createFirestoreGameMasterPorts({db: m.db});
  for (let i = 0; i < GAME_MASTER_MAX_TURNS; i++) assert.equal(await ports.consumeTurn({ownerUid: 'parent-A', attemptId: 'a-1'}), true);
  assert.equal(await ports.consumeTurn({ownerUid: 'parent-A', attemptId: 'a-1'}), false);
  assert.equal(await ports.consumeTurn({ownerUid: 'parent-B', attemptId: 'a-1'}), false);
  m.docs.set('accountDeletionJobs/parent-A', {});
  await assert.rejects(() => ports.consumeTurn({ownerUid: 'parent-A', attemptId: 'a-1'}));

  class E extends Error { constructor(code) { super(code); this.code = code; } }
  let options;
  const handler = createGameMasterCallable({db: m.db, HttpsError: E, ai: fakeAi({reply: 'x', suggestedSkills: []}).ai,
    onCall: (o, h) => { options = o; return h; }});
  assert.deepEqual(options, GAME_MASTER_CALLABLE_OPTIONS);
  const ev = (data, uid = 'parent-A') => ({data, auth: {uid}, app: {appId: '1:a'}});
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', attemptId: 'a-1', message: 'hej', studentId: 'x'})), e => e.code === 'invalid-argument');
  await assert.rejects(() => handler({...ev({schemaVersion: '1.0', attemptId: 'a-1', message: 'hej'}), app: null}), e => e.code === 'permission-denied');
});
