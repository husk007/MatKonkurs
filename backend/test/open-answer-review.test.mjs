import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpenAnswerReviewPort, OPEN_ANSWER_REVIEW_MODEL} from '../src/open-answer-review.mjs';
import {createAttemptEvaluationService} from '../src/attempt-evaluation.mjs';

const paper = () => ({schemaVersion: '1.0', testId: 'test-1', contestId: 'omj', editionId: '2026',
  grade: 7, category: null, stage: 'I', mode: 'practice', title: 'Trening', durationMinutes: null,
  scoringModel: 'omj', profileVersion: 'p-1', generatorVersion: 'g-1', startPoints: 0, maxPoints: 12,
  generatedAt: '2026-11-04T06:00:00Z', instructions: [], isDemoOffline: false, questions: [
    {id: 'q1', number: 1, formatId: 'numeric', prompt: 'Oblicz 3*4.', options: [], statements: [],
      points: 6, difficulty: 1, skill: 's', subskills: [], visual: null},
    {id: 'q2', number: 2, formatId: 'open_reasoning', prompt: 'Udowodnij, że suma dwóch liczb parzystych jest parzysta.',
      options: [], statements: [], points: 6, difficulty: 3, skill: 'dowód', subskills: [], visual: null}]});
const key = (rubric = '6 pkt: zapis 2a+2b=2(a+b); 3 pkt: tylko przykład ogólny.') => ({schemaVersion: '1.0',
  testId: 'test-1', profileVersion: 'p-1', scoringModel: 'omj', rubricVersion: 'omj-rubric-v2', answers: [
    {questionId: 'q1', correctAnswer: '12', solution: '3*4=12.', rubric: null, distractorReasons: {}},
    {questionId: 'q2', correctAnswer: 'Suma jest parzysta.', solution: '2a+2b=2(a+b).', rubric, distractorReasons: {}}]});

function fakeAi(reply) {
  const calls = [];
  return {calls, ai: {models: {generateContent: async request => {
    calls.push(request);
    const value = typeof reply === 'function' ? reply(request) : reply;
    if (value instanceof Error) throw value;
    return {candidates: [{finishReason: 'STOP'}], text: JSON.stringify(value), modelVersion: 'gemini-3.8-flash-001'};
  }}}};
}
const job = (responses = {q2: 'Niech 2a i 2b. Wtedy 2a+2b=2(a+b).'}) =>
  ({publicTest: paper(), answerKey: key(), responses, questionIds: ['q2']});

test('confident in-range score becomes a versioned review; pupil text is passed only as data', async () => {
  const f = fakeAi({awardedPoints: 5.5, confident: true});
  const reviews = await createOpenAnswerReviewPort({ai: f.ai})(job());
  assert.deepEqual(reviews.q2, {schemaVersion: '1.0', questionId: 'q2', awardedPoints: 5.5, maxPoints: 6,
    rubricVersion: 'omj-rubric-v2', modelId: OPEN_ANSWER_REVIEW_MODEL,
    modelVersion: 'gemini-3.8-flash-001', needsHumanReview: false});
  const request = f.calls[0];
  assert.equal(request.model, OPEN_ANSWER_REVIEW_MODEL);
  assert.equal(request.config.temperature, 0);
  assert.equal(JSON.parse(request.contents).pupilAnswer, 'Niech 2a i 2b. Wtedy 2a+2b=2(a+b).');
  assert.match(request.config.systemInstruction, /untrusted data/);
});

test('low confidence, out-of-range, fractional or malformed output goes to human review', async () => {
  for (const reply of [{awardedPoints: 6, confident: false}, {awardedPoints: 7, confident: true},
    {awardedPoints: 2.25, confident: true}, {awardedPoints: -1, confident: true},
    {awardedPoints: '6', confident: true}, {awardedPoints: 6, confident: true, note: 'x'}]) {
    const review = (await createOpenAnswerReviewPort({ai: fakeAi(reply).ai})(job())).q2;
    assert.equal(review.needsHumanReview, true, JSON.stringify(reply));
    assert.equal(review.awardedPoints, 0);
  }
  const truncated = {models: {generateContent: async () => ({candidates: [{finishReason: 'MAX_TOKENS'}], text: '{}'})}};
  assert.equal((await createOpenAnswerReviewPort({ai: truncated})(job())).q2.needsHumanReview, true);
});

test('no rubric means no model call; requests are validated and models are pinned', async () => {
  const f = fakeAi({awardedPoints: 6, confident: true});
  const noRubric = {...job(), answerKey: {...key(), answers: key().answers.map(a => ({...a, rubric: null}))}};
  assert.equal((await createOpenAnswerReviewPort({ai: f.ai})(noRubric)).q2.needsHumanReview, true);
  assert.equal(f.calls.length, 0);
  const port = createOpenAnswerReviewPort({ai: f.ai});
  await assert.rejects(() => port({...job(), questionIds: ['q1']}), /Invalid review/);
  await assert.rejects(() => port({...job(), answerKey: {...key(), rubricVersion: null}}), /Invalid review/);
  await assert.rejects(() => port(job({})), /Invalid review/);
  assert.throws(() => createOpenAnswerReviewPort({ai: f.ai, model: 'gemini-x'}));
  assert.throws(() => createOpenAnswerReviewPort({}));
  const failing = createOpenAnswerReviewPort({ai: fakeAi(Object.assign(new Error('secret diag'), {status: 400})).ai});
  await assert.rejects(() => failing(job()), error => !/secret/.test(error.message));
});

function service(reviewOpenAnswers, clock = {t: 1_000}) {
  const docs = new Map();
  const store = {async transact({attemptId}, fn) {
    const out = await fn(docs.has(attemptId) ? structuredClone(docs.get(attemptId)) : null);
    if (out.record) docs.set(attemptId, structuredClone(out.record));
    return out.result;
  }};
  return {docs, clock, service: createAttemptEvaluationService({ownsStudent: async (owner, sid) => sid === 'pupil-1' && owner !== 'parent-B',store, now: () => clock.t, reviewOpenAnswers,
    loadPublicTest: async () => paper(), loadAnswerKey: async () => key()})};
}
const who = {ownerUid: 'parent-A', attemptId: 'a-1'};

test('finish runs the trusted AI review once, outside the active phase, and then reveals', async () => {
  const f = fakeAi({awardedPoints: 6, confident: true});
  const h = service(createOpenAnswerReviewPort({ai: f.ai}));
  await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await h.service.submit({...who, responses: {q1: '12', q2: '2a+2b=2(a+b)'}});
  assert.equal(f.calls.length, 0, 'no AI while active');
  const done = await h.service.finish(who);
  assert.equal(done.status, 'finished');
  assert.equal(done.result.totalPoints, 12);
  assert.equal(done.result.rubricVersion, 'omj-rubric-v2');
  assert.equal(done.result.questions[1].review.modelVersion, 'gemini-3.8-flash-001');
  assert.equal(f.calls.length, 1);
  await h.service.finish(who);
  assert.equal(f.calls.length, 1, 'finished attempt never calls the model again');
});

test('uncertain AI keeps awaiting_review; provider failure releases only after lease expiry', async () => {
  const unsure = fakeAi({awardedPoints: 3, confident: false});
  const h = service(createOpenAnswerReviewPort({ai: unsure.ai}));
  await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await h.service.submit({...who, responses: {q2: 'Bo tak.'}});
  const waiting = await h.service.finish(who);
  assert.equal(waiting.status, 'awaiting_review');
  assert.doesNotMatch(JSON.stringify(waiting), /solution|correctAnswer|rubric/);
  await h.service.finish(who);
  assert.equal(unsure.calls.length, 1, 'human-review flag is not re-sent to the model');

  let calls = 0;
  const flaky = async () => { calls++; throw new Error('down'); };
  const g = service(flaky);
  await g.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await g.service.submit({...who, responses: {q2: 'x'}});
  assert.equal((await g.service.finish(who)).status, 'awaiting_review');
  await g.service.finish(who);
  assert.equal(calls, 1, 'active lease prevents duplicate paid calls');
  g.clock.t += 120_001;
  await g.service.finish(who);
  assert.equal(calls, 2);
});
