import test from 'node:test';
import assert from 'node:assert/strict';
import {createAttemptEvaluationCallable, createFirestoreAttemptEvaluationPorts,
  parseAttemptEvaluationRequest, attemptSessionId, ATTEMPT_SESSIONS_COLLECTION,
  ATTEMPT_EVALUATION_CALLABLE_OPTIONS} from '../src/attempt-evaluation-firestore.mjs';

const opts = ['A', 'B', 'C', 'D'].map((id, i) => ({id, text: `${i * 10 + 7}`}));
const paper = (testId = 'test-1') => ({schemaVersion: '1.0', testId, contestId: 'kangur', editionId: '2026',
  grade: 4, category: 'Maluch', stage: null, mode: 'practice', title: 'Trening', durationMinutes: 30,
  scoringModel: 'kangur', profileVersion: 'p-1', generatorVersion: 'g-1', startPoints: 4, maxPoints: 12,
  generatedAt: '2026-11-04T06:00:00Z', instructions: [], isDemoOffline: false, questions: [
    {id: 'q1', number: 1, formatId: 'single_choice', prompt: 'Ile?', options: opts, statements: [],
      points: 4, difficulty: 1, skill: 's', subskills: [], visual: null},
    {id: 'q2', number: 2, formatId: 'numeric', prompt: 'Oblicz.', options: [], statements: [],
      points: 4, difficulty: 1, skill: 's', subskills: [], visual: null}]});
const key = (testId = 'test-1') => ({schemaVersion: '1.0', testId, profileVersion: 'p-1',
  scoringModel: 'kangur', rubricVersion: null, answers: [
    {questionId: 'q1', correctAnswer: 'B', solution: 'Bo 17.', rubric: null, distractorReasons: {A: 'Za mało.'}},
    {questionId: 'q2', correctAnswer: '12', solution: '5+7=12.', rubric: null, distractorReasons: {}}]});

function memoryDb() {
  const docs = new Map(), log = [];
  const ref = path => ({path, get: async () => { log.push(['get', path]); return snap(path); },
    collection: name => ({doc: id => ref(`${path}/${name}/${id}`)})});
  const snap = path => ({exists: docs.has(path), data: () => structuredClone(docs.get(path))});
  const db = {
    collection: name => ({doc: id => ref(`${name}/${id}`)}),
    async runTransaction(fn) {
      const writes = [];
      const out = await fn({get: async r => { log.push(['tx.get', r.path]); return snap(r.path); },
        set: (r, data) => writes.push([r.path, structuredClone(data)]),
        create: (r, data) => { if (docs.has(r.path)) throw new Error('ALREADY_EXISTS'); writes.push([r.path, structuredClone(data)]); }});
      for (const [path, data] of writes) docs.set(path, data);
      return out;
    }};
  docs.set('students/pupil-1', {schemaVersion: '1.0', ownerUserId: 'parent-A', studentId: 'pupil-1'});
  docs.set('tests/test-1', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: paper()});
  docs.set('privateAnswerKeys/test-1', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: key()});
  docs.set('tests/test-B', {schemaVersion: '1.0', ownerUserId: 'parent-B', payload: paper('test-B')});
  docs.set('privateAnswerKeys/test-B', {schemaVersion: '1.0', ownerUserId: 'parent-B', payload: key('test-B')});
  return {db, docs, log};
}
class TestHttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
function callable(db, clock = () => 1_000_000) {
  let options;
  const handler = createAttemptEvaluationCallable({db, clock, HttpsError: TestHttpsError,
    onCall: (o, h) => { options = o; return h; }});
  return {handler, options};
}
const ev = (data, uid = 'parent-A') => ({data, auth: uid ? {uid} : undefined, app: {appId: '1:app'}});
const PRIVATE = /correctAnswer|solution|rubric|distractor/;

test('callable path start/submit/finish stores owner-scoped session and hides key while active', async () => {
  const m = memoryDb(), {handler, options} = callable(m.db);
  assert.deepEqual(options, ATTEMPT_EVALUATION_CALLABLE_OPTIONS);
  assert.equal(options.enforceAppCheck, true);
  const started = await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'}));
  const saved = await handler(ev({schemaVersion: '1.0', action: 'submit', attemptId: 'a-1', responses: {q1: 'B', q2: '11'}}));
  for (const active of [started, saved]) assert.doesNotMatch(JSON.stringify(active), PRIVATE);
  assert.equal(m.log.some(([, path]) => path.startsWith('privateAnswerKeys/')), false);
  const sessionPath = `${ATTEMPT_SESSIONS_COLLECTION}/${attemptSessionId('parent-A', 'a-1')}`;
  assert.equal(m.docs.get(sessionPath).status, 'active');
  const done = await handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'}));
  assert.equal(done.status, 'finished');
  assert.equal(done.result.totalPoints, 7); // 4 + 4 - 1
  assert.equal(done.solutions[0].solution, 'Bo 17.');
  assert.equal(m.docs.get(sessionPath).status, 'finished');
  // WP-16: same data domain as Android history, written atomically on finish.
  const shared = m.docs.get('students/pupil-1/attemptsV2/a-1');
  assert.equal(shared.ownerUserId, 'parent-A');
  assert.equal(shared.payload.totalPoints, 7);
  assert.equal(shared.payload.rankingEligible, false);
  assert.equal(shared.payload.source, 'shared-v1');
  assert.equal(shared.payload.rankingKey.scoringModel, 'kangur');
  assert.doesNotMatch(JSON.stringify(shared), /correctAnswer|solution|rubric/);
  await handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'}));
  assert.deepEqual(m.docs.get('students/pupil-1/attemptsV2/a-1'), shared, 'repeat finish writes nothing new');
  const deltaPaths = [...m.docs.keys()].filter(k => k.startsWith('students/pupil-1/attemptsV2/a-1/skillDeltas/'));
  assert.equal(deltaPaths.length, 1, 'one skill in the paper -> one delta');
  const delta = m.docs.get(deltaPaths[0]);
  assert.equal(delta.ownerUserId, 'parent-A');
  assert.deepEqual([delta.payload.attempts, delta.payload.correct, delta.payload.wrong], [2, 1, 1]);
  assert.ok(m.log.some(([op, path]) => op === 'tx.get' && path === 'accountDeletionJobs/parent-A'));
});

test('foreign tests, foreign sessions and fenced accounts are refused', async () => {
  const m = memoryDb(), {handler} = callable(m.db);
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-1', testId: 'test-B', studentId: 'pupil-1'}))).status, 'not_found');
  await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'}));
  // Same client attempt ID for another owner maps to a different document.
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'}, 'parent-B'))).status, 'not_found');
  assert.equal(m.log.some(([, path]) => path === 'privateAnswerKeys/test-1' ), false);
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-9', testId: 'test-B',
    studentId: 'pupil-1'}, 'parent-B'))).status, 'not_found', 'cannot attach a result to a foreign pupil');
  // Pupil transferred away before finish: no result is written under the new owner.
  // WP-19: a second attempt on the same generated test is refused and creates nothing.
  assert.deepEqual(await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-2', testId: 'test-1', studentId: 'pupil-1'})),
    {schemaVersion: '1.0', status: 'not_found'});
  assert.equal([...m.docs.keys()].filter(k => k.startsWith('attemptSessions/')).length, 1);
  assert.equal([...m.docs.keys()].filter(k => k.startsWith('attemptTestClaims/')).length, 1);
  // Restarting the SAME attempt id is still idempotent.
  assert.equal((await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'}))).status, 'active');
  m.docs.set('tests/test-C', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: paper('test-C')});
  m.docs.set('privateAnswerKeys/test-C', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: key('test-C')});
  await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-2', testId: 'test-C', studentId: 'pupil-1'}));
  m.docs.set('students/pupil-1', {schemaVersion: '1.0', ownerUserId: 'parent-C', studentId: 'pupil-1'});
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-2'})), err => err.code === 'internal');
  assert.equal(m.docs.has('students/pupil-1/attemptsV2/a-2'), false);
  m.docs.set('accountDeletionJobs/parent-A', {schemaVersion: '1.0'});
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'})),
    err => err.code === 'internal');
});

test('requests are strict and never accept client-supplied open reviews', async () => {
  const m = memoryDb(), {handler} = callable(m.db);
  for (const bad of [
    {schemaVersion: '1.0', action: 'finish', attemptId: 'a-1', openReviews: {q1: {awardedPoints: 4}}},
    {schemaVersion: '1.0', action: 'start', attemptId: 'a-1'},
    {schemaVersion: '1.0', action: 'submit', attemptId: 'a-1', responses: []},
    {schemaVersion: '2.0', action: 'finish', attemptId: 'a-1'},
    {schemaVersion: '1.0', action: 'evaluate', attemptId: 'a-1'},
    {schemaVersion: '1.0', action: 'finish', attemptId: '../x'}]) {
    assert.equal(parseAttemptEvaluationRequest(bad), null);
    await assert.rejects(() => handler(ev(bad)), err => err.code === 'invalid-argument');
  }
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'}, null)),
    err => err.code === 'unauthenticated');
  await assert.rejects(() => handler({...ev({schemaVersion: '1.0', action: 'finish', attemptId: 'a-1'}), app: undefined}),
    err => err.code === 'permission-denied');
  await handler(ev({schemaVersion: '1.0', action: 'start', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'}));
  await assert.rejects(() => handler(ev({schemaVersion: '1.0', action: 'submit', attemptId: 'a-1', responses: {qX: 'A'}})),
    err => err.code === 'invalid-argument');
});

test('ports reject documents whose owner, schema or embedded testId do not match', async () => {
  const m = memoryDb(), ports = createFirestoreAttemptEvaluationPorts({db: m.db});
  assert.equal(await ports.loadPublicTest('test-1', 'parent-B'), null);
  assert.equal(await ports.loadAnswerKey('test-1', 'parent-B'), null);
  m.docs.set('tests/test-X', {schemaVersion: '1.0', ownerUserId: 'parent-A', payload: paper('test-1')});
  assert.equal(await ports.loadPublicTest('test-X', 'parent-A'), null);
  assert.equal(await ports.loadPublicTest('../tests', 'parent-A'), null);
  assert.throws(() => createFirestoreAttemptEvaluationPorts({db: {}}));
});
