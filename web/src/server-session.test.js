import test from 'node:test';
import assert from 'node:assert/strict';
import {newServerSession, setServerAnswer, restoreServerSession, finishServerSession,
  serverSheetHtml, hasPrivateField} from './server-session.js';
import {createAttemptEvaluationService} from '../../backend/src/attempt-evaluation.mjs';

const opts = ['A', 'B', 'C', 'D'].map((id, i) => ({id, text: `${i + 10}`}));
const paper = (scoringModel = 'kangur', durationMinutes = 30) => ({schemaVersion: '1.0', testId: 'test-1',
  contestId: 'kangur', editionId: '2026', grade: 4, category: 'Maluch', stage: null, mode: 'practice',
  title: 'Trening <Kangur>', durationMinutes, scoringModel, profileVersion: 'p-1', generatorVersion: 'g-1',
  startPoints: 4, maxPoints: 16, generatedAt: '2026-11-04T06:00:00Z', instructions: [], isDemoOffline: false,
  questions: [
    {id: 'q1', number: 1, formatId: 'single_choice', prompt: 'Ile?', options: opts, statements: [], points: 4,
      difficulty: 1, skill: 's', subskills: [], visual: null},
    {id: 'q2', number: 2, formatId: 'multiple_choice', prompt: 'Które?', options: opts, statements: [], points: 4,
      difficulty: 1, skill: 's', subskills: [], visual: null},
    {id: 'q3', number: 3, formatId: 'true_false_statements', prompt: 'Oceń.', options: [],
      statements: ['a', 'b', 'c'].map(id => ({id, text: `Zdanie ${id}`})), points: 4, difficulty: 1, skill: 's',
      subskills: [], visual: null}]});
const key = p => ({schemaVersion: '1.0', testId: 'test-1', profileVersion: 'p-1', scoringModel: p.scoringModel,
  rubricVersion: null, answers: [
    {questionId: 'q1', correctAnswer: 'B', solution: 'SEKRET-1', rubric: null, distractorReasons: {A: 'Za mało.'}},
    {questionId: 'q2', correctAnswer: 'A,C', solution: 'SEKRET-2', rubric: null, distractorReasons: {}},
    {questionId: 'q3', correctAnswer: 'a:T,b:N,c:T', solution: 'SEKRET-3', rubric: null, distractorReasons: {}}]});

/** The real WP-08 backend service acting as the Callable (Auth handled by the Callable layer). */
function backend(p = paper(), clock = {t: 1_000}) {
  let doc = null;
  const calls = [];
  const service = createAttemptEvaluationService({ownsStudent: async (owner, sid) => sid === 'pupil-1' && owner !== 'parent-B',now: () => clock.t,
    store: {async transact(_, fn) { const out = await fn(doc && structuredClone(doc)); if (out.record) doc = out.record; return out.result; }},
    loadPublicTest: async () => structuredClone(p), loadAnswerKey: async () => key(p)});
  const call = async req => { calls.push(req.action); const {action, schemaVersion, ...rest} = req;
    return service[action]({ownerUid: 'parent-A', ...rest}); };
  return {service, call, calls, clock};
}

test('full WWW server path: autosave holds no key, finish uses WP-08, solutions only afterwards', async () => {
  const b = backend();
  const started = await b.service.start({ownerUid: 'parent-A', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'});
  const s = newServerSession({publicTest: started.publicTest, attemptId: 'a-1', scope: 'u:pupil', now: 1_000});
  assert.ok(setServerAnswer(s, 'q1', 'b'));
  assert.ok(setServerAnswer(s, 'q2', 'C, A'));
  assert.ok(setServerAnswer(s, 'q3', 'a:T,b:N,c:T'));
  assert.equal(s.answers.q2, 'A,C');
  // Refresh: the stored JSON restores the same answers and contains no private data.
  const stored = JSON.parse(JSON.stringify(s));
  assert.doesNotMatch(JSON.stringify(stored), /SEKRET|correctAnswer|"solution"/);
  const restored = restoreServerSession(stored, 'u:pupil');
  assert.deepEqual(restored.answers, s.answers);
  assert.throws(() => serverSheetHtml(restored, {withSolutions: true}), /only after/);
  assert.doesNotMatch(serverSheetHtml(restored), /SEKRET/);
  assert.match(serverSheetHtml(restored), /Trening &lt;Kangur&gt;/);

  assert.equal(await finishServerSession(restored, b.call), 'finished');
  assert.equal(restored.result.totalPoints, 16);
  assert.match(serverSheetHtml(restored, {withSolutions: true}), /SEKRET-1/);
  assert.equal(setServerAnswer(restored, 'q1', 'A'), false, 'finished attempt is read-only');
  const reloaded = restoreServerSession(JSON.parse(JSON.stringify(restored)), 'u:pupil');
  assert.equal(reloaded.status, 'finished');
  assert.deepEqual(b.calls, ['submit', 'finish']);
});

test('answers are validated per format before autosave', () => {
  const s = newServerSession({publicTest: paper(), attemptId: 'a-1', scope: 'x', now: 1});
  for (const [id, bad] of [['q1', 'E'], ['q2', 'A,A'], ['q2', 'NONE'], ['q3', 'a:T,a:N'], ['q3', 'a:X'], ['qX', 'A']])
    assert.equal(setServerAnswer(s, id, bad), false, `${id}=${bad}`);
  const olimpus = newServerSession({publicTest: paper('olimpus'), attemptId: 'a-1', scope: 'x', now: 1});
  assert.ok(setServerAnswer(olimpus, 'q2', 'NONE'));
  assert.ok(setServerAnswer(s, 'q3', 'c:N,a:T'));
  assert.equal(s.answers.q3, 'a:T,c:N', 'partial statements kept in canonical order');
  assert.ok(setServerAnswer(s, 'q1', 'A'));
  assert.ok(setServerAnswer(s, 'q1', ''));
  assert.equal(Object.hasOwn(s.answers, 'q1'), false);
});

test('tampered or leaking autosave is refused', () => {
  const s = newServerSession({publicTest: paper(), attemptId: 'a-1', scope: 'u:pupil', now: 1});
  const clone = () => JSON.parse(JSON.stringify(s));
  assert.equal(restoreServerSession(clone(), 'u:other'), null);
  const leak = clone(); leak.publicTest.questions[0].visual = {Correct_Answer: 'B'};
  assert.equal(restoreServerSession(leak, 'u:pupil'), null);
  const fake = clone(); fake.status = 'finished'; fake.solutions = []; fake.result = {};
  assert.equal(restoreServerSession(fake, 'u:pupil'), null);
  const unknown = clone(); unknown.answers.qX = 'A';
  assert.equal(restoreServerSession(unknown, 'u:pupil'), null);
  assert.throws(() => newServerSession({publicTest: {...paper(), rubric: 'x'}, attemptId: 'a-1', scope: 'x'}));
  assert.ok(hasPrivateField({a: [{b: {fullSolution: 1}}]}));
});

test('expired submit, outage and malformed finish never produce a score', async () => {
  const b = backend(paper('kangur', 1));
  await b.service.start({ownerUid: 'parent-A', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'});
  const s = newServerSession({publicTest: paper('kangur', 1), attemptId: 'a-1', scope: 'x', now: 1});
  setServerAnswer(s, 'q1', 'B');
  b.clock.t += 2 * 60_000 + 1;
  assert.equal(await finishServerSession(s, b.call), 'expired');
  assert.deepEqual(b.calls, ['submit'], 'finish not called after expiry');
  assert.equal(s.status, 'active');
  assert.equal(s.result, null);
  assert.equal(await finishServerSession(s, async () => { throw new Error('offline'); }), 'unavailable');
  const forged = async req => req.action === 'submit'
    ? {schemaVersion: '1.0', status: 'active', attemptId: 'a-1', savedCount: 1}
    : {schemaVersion: '1.0', status: 'finished', attemptId: 'a-1', result: {schemaVersion: '1.0', status: 'scored',
        testId: 'test-1', questions: [], totalPoints: 999}, solutions: []};
  assert.equal(await finishServerSession(s, forged), 'rejected');
  assert.equal(s.result, null);
});
