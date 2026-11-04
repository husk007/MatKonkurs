import test from 'node:test';
import assert from 'node:assert/strict';
import {renderServerQuiz, renderServerResult, serverPaperRenderable, composeStatements} from './server-quiz-view.js';
import {newServerSession, setServerAnswer, finishServerSession} from './server-session.js';
import {createAttemptEvaluationService} from '../../backend/src/attempt-evaluation.mjs';

const button = (action, label) => `<button data-action="${action}">${label}</button>`;
const q = (id, number, formatId, extra = {}) => ({id, number, formatId, prompt: `Zadanie <${id}>`, options: [],
  statements: [], points: 3, difficulty: 1, skill: 's', subskills: [], visual: null, ...extra});
const opts = ['A', 'B', 'C', 'D'].map((id, i) => ({id, text: `opcja ${i}`}));
const paper = () => ({schemaVersion: '1.0', testId: 'test-1', contestId: 'omj', editionId: null, grade: 7,
  category: null, stage: 'I', mode: 'practice', title: 'OMJ', durationMinutes: null, scoringModel: 'olimpus',
  profileVersion: 'p', generatorVersion: 'g', startPoints: 0, maxPoints: 18, generatedAt: '2026-11-04T06:00:00Z',
  instructions: [], isDemoOffline: false, questions: [
    q('q1', 1, 'single_choice', {options: opts}), q('q2', 2, 'multiple_choice', {options: opts}),
    q('q3', 3, 'true_false_statements', {statements: ['a', 'b', 'c'].map(id => ({id, text: `zdanie ${id}`}))}),
    q('q4', 4, 'numeric'), q('q5', 5, 'short_text'), q('q6', 6, 'open_reasoning')]});
const key = () => ({schemaVersion: '1.0', testId: 'test-1', profileVersion: 'p', scoringModel: 'olimpus',
  rubricVersion: null, answers: [['q1', 'B'], ['q2', 'A,C'], ['q3', 'a:T,b:N,c:T'], ['q4', '12'], ['q5', 'trójkąt'], ['q6', 'Dowód.']]
    .map(([questionId, correctAnswer]) => ({questionId, correctAnswer, solution: `TAJNE-${questionId}`, rubric: null, distractorReasons: {}}))});

test('every question format renders controls without any private data before finish', () => {
  const s = newServerSession({publicTest: paper(), attemptId: 'a-1', scope: 'x', now: 1});
  setServerAnswer(s, 'q2', 'C,A');
  const html = [0, 1, 2, 3, 4, 5].map(i => { s.index = i; return renderServerQuiz(s, button); }).join('\n');
  for (const marker of ['data-server-choice="B"', 'data-server-multi="C" checked', 'data-server-none',
    'data-server-tf="a"', 'id="server-text" inputmode="decimal"', '<textarea id="server-text"', 'server-finish'])
    assert.ok(html.includes(marker), marker);
  assert.match(html, /Zadanie &lt;q1&gt;/);
  assert.doesNotMatch(html, /TAJNE|correctAnswer|solution/i);
  assert.equal(composeStatements({a: 'T', b: '', c: 'N'}), 'a:T,c:N');
  assert.equal(composeStatements({}), '');
  assert.ok(serverPaperRenderable(paper()));
  const bad = paper(); bad.questions[0].visual = {type: 'hologram'};
  assert.equal(serverPaperRenderable(bad), false);
});

test('result view appears only after a WP-08 finish and then shows solutions', async () => {
  let doc = null;
  const service = createAttemptEvaluationService({ownsStudent: async (owner, sid) => sid === 'pupil-1' && owner !== 'parent-B',now: () => 1,
    store: {async transact(_, fn) { const out = await fn(doc && structuredClone(doc)); if (out.record) doc = out.record; return out.result; }},
    loadPublicTest: async () => paper(), loadAnswerKey: async () => key()});
  const started = await service.start({ownerUid: 'u', attemptId: 'a-1', testId: 'test-1', studentId: 'pupil-1'});
  const s = newServerSession({publicTest: started.publicTest, attemptId: 'a-1', scope: 'x', now: 1});
  assert.match(renderServerResult(s, button), /Najpierw zakończ/);
  setServerAnswer(s, 'q1', 'B');
  const call = ({action, schemaVersion, ...rest}) => service[action]({ownerUid: 'u', ...rest});
  assert.equal(await finishServerSession(s, call), 'finished');
  const html = renderServerResult(s, button);
  assert.match(html, /TAJNE-q1/);
  assert.match(html, /server-solutions/);
});
