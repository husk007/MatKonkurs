import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreAttempt, assertNoAnswerKeyExposure, normalizeResponses, buildServerSkillDeltas,
  createAttemptEvaluationService, ATTEMPT_EVALUATION_VERSION, MAX_SUBMITS_PER_ATTEMPT} from '../src/attempt-evaluation.mjs';

const q = (id, number, formatId, extra = {}) => ({id, number, formatId, prompt: `Zadanie ${number}.`,
  options: [], statements: [], points: 4, difficulty: 2, skill: 'arytmetyka', subskills: [],
  visual: null, ...extra});
const opts = ['A', 'B', 'C', 'D'].map((id, i) => ({id, text: `${i * 10 + 7}`}));
const stmts = ['a', 'b', 'c'].map(id => ({id, text: `Zdanie ${id}.`}));
function paper(scoringModel = 'kangur', more = []) {
  const questions = [
    q('q1', 1, 'single_choice', {options: opts}),
    q('q2', 2, 'numeric'),
    q('q3', 3, 'multiple_choice', {options: opts}),
    q('q4', 4, 'true_false_statements', {statements: stmts}),
    ...more];
  return {schemaVersion: '1.0', testId: 'test-1', contestId: 'kangur', editionId: '2026', grade: 4,
    category: 'Maluch', stage: null, mode: 'practice', title: 'Trening', durationMinutes: 30,
    scoringModel, profileVersion: 'p-1', generatorVersion: 'g-1', startPoints: 16,
    maxPoints: 16 + questions.length * 4, generatedAt: '2026-11-04T06:00:00Z', instructions: [],
    isDemoOffline: false, questions};
}
const answer = (questionId, correctAnswer, rubric = null) => ({questionId, correctAnswer,
  solution: `Rozwiązanie ${questionId}.`, rubric, distractorReasons: {A: 'Błąd rachunkowy.'}});
function key(p, rubricVersion = null, more = []) {
  return {schemaVersion: '1.0', testId: p.testId, profileVersion: p.profileVersion,
    scoringModel: p.scoringModel, rubricVersion, answers: [
      answer('q1', 'B'), answer('q2', '12'), answer('q3', 'A,C'), answer('q4', 'a:T,b:N,c:T'),
      ...more]};
}
const PRIVATE = /correctAnswer|solution|rubric|distractorReasons/;

test('deterministic kangur scoring mirrors Android: +points, -1/4 wrong, 0 skipped, floor 0', () => {
  const p = paper(), k = key(p);
  const all = scoreAttempt({publicTest: p, answerKey: k,
    responses: {q1: 'b', q2: ' 12 ', q3: 'C, A', q4: 'a:T, b:N, c:T'}});
  assert.equal(all.status, 'scored');
  assert.equal(all.evaluationVersion, ATTEMPT_EVALUATION_VERSION);
  assert.equal(all.totalPoints, 32);
  assert.equal(all.correctCount, 4);
  const mixed = scoreAttempt({publicTest: p, answerKey: k,
    responses: {q1: 'A', q2: 'BRAK', q3: 'A', q4: ''}});
  assert.deepEqual(mixed.questions.map(x => [x.status, x.pointsAwarded]),
    [['wrong', -1], ['skipped', 0], ['wrong', -1], ['skipped', 0]]);
  assert.equal(mixed.totalPoints, 14);
  const poor = scoreAttempt({publicTest: {...paper(), startPoints: 0, maxPoints: 16},
    answerKey: k, responses: {q1: 'A'}});
  assert.equal(poor.totalPoints, 0, 'total score is floored at zero');
});

test('scoring is repeatable and independent of response key order', () => {
  const p = paper(), k = key(p);
  const r1 = scoreAttempt({publicTest: p, answerKey: k, responses: {q1: 'B', q3: 'A,C', q2: '11'}});
  const r2 = scoreAttempt({publicTest: structuredClone(p), answerKey: structuredClone(k),
    responses: {q2: '11', q3: 'A,C', q1: 'B'}});
  assert.deepEqual(r1, r2);
});

test('olimpus multiple choice and OMJ statements keep their partial credit rules', () => {
  const p = paper('olimpus'), k = key(p);
  const r = scoreAttempt({publicTest: p, answerKey: k, responses: {q3: 'A', q4: 'a:T,b:T,c:T'}});
  assert.equal(r.questions[2].pointsAwarded, 2);   // A ok, B ok, C wrong, D ok
  assert.equal(r.questions[3].pointsAwarded, 0);   // non-OMJ statement: all or nothing
  for (const malformed of ['A;Z', 'A,A', 'AC', 'odp. A'])
    assert.throws(() => scoreAttempt({publicTest: p, answerKey: k, responses: {q3: malformed}}), /Invalid/);
  assert.throws(() => scoreAttempt({publicTest: p, answerKey: k, responses: {q3: 'E'}}), /olimpus/);
  const none = scoreAttempt({publicTest: p, answerKey: k, responses: {q3: 'NONE'}});
  assert.equal(none.questions[2].pointsAwarded, 0); // B, D right; A, C wrong
  const omj = paper('omj_test'), ok = key(omj);
  const two = scoreAttempt({publicTest: omj, answerKey: ok, responses: {q4: 'a:T,b:N,c:N'}});
  assert.equal(two.questions[3].pointsAwarded, 0.5);
  assert.equal(two.questions[3].status, 'partial');
  // P0 regression (Android parity): two correct decisions with one left blank earn 0.5, not 0.
  for (const partial of ['a:T,b:N', 'b=N; a=TAK', 'a:P c:1'])
    assert.equal(scoreAttempt({publicTest: omj, answerKey: ok, responses: {q4: partial}})
      .questions[3].pointsAwarded, 0.5, partial);
  for (const malformed of ['a:T,a:N', 'a:X,b:N', 'T,N,T', 'a:T,b:N,c:T,d:T'])
    assert.equal(scoreAttempt({publicTest: omj, answerKey: ok, responses: {q4: malformed}})
      .questions[3].pointsAwarded, 0, malformed);
  // Outside OMJ a statement block remains all-or-nothing.
  assert.equal(scoreAttempt({publicTest: p, answerKey: k, responses: {q4: 'a:T,b:N'}}).questions[3].pointsAwarded, 0);
});

test('open answers need a versioned rubric/model review; no string-match fallback', () => {
  const p = paper('kangur', [q('q5', 5, 'open_reasoning')]);
  const k = key(p, 'rubric-v3', [answer('q5', 'Dowód przez indukcję.', 'Pełny dowód: 4 pkt.')]);
  const pending = scoreAttempt({publicTest: p, answerKey: k,
    responses: {q5: 'Dowód przez indukcję.'}});
  assert.deepEqual(pending.pendingQuestionIds, ['q5']);
  assert.equal(pending.status, 'pending_review');
  assert.doesNotMatch(JSON.stringify(pending), PRIVATE);
  const review = {schemaVersion: '1.0', questionId: 'q5', awardedPoints: 3, maxPoints: 4,
    rubricVersion: 'rubric-v3', modelId: 'reviewer', modelVersion: '2026-11', needsHumanReview: false};
  const scored = scoreAttempt({publicTest: p, answerKey: k, responses: {q5: 'x'}, openReviews: {q5: review}});
  assert.equal(scored.rubricVersion, 'rubric-v3');
  assert.deepEqual(scored.questions[4].review, {rubricVersion: 'rubric-v3', modelId: 'reviewer', modelVersion: '2026-11'});
  assert.equal(scored.questions[4].status, 'partial');
  for (const bad of [{rubricVersion: 'rubric-v2'}, {modelVersion: ''}, {awardedPoints: 5}, {maxPoints: 3}])
    assert.throws(() => scoreAttempt({publicTest: p, answerKey: k, responses: {q5: 'x'},
      openReviews: {q5: {...review, ...bad}}}), /review/);
  const human = scoreAttempt({publicTest: p, answerKey: k, responses: {q5: 'x'},
    openReviews: {q5: {...review, needsHumanReview: true}}});
  assert.equal(human.status, 'pending_review');
  const skipped = scoreAttempt({publicTest: p, answerKey: k, responses: {}});
  assert.equal(skipped.status, 'scored', 'skipped open answer needs no AI review');
  assert.equal(skipped.rubricVersion, null);
});

test('answer key must be bound to the paper and responses must be well-formed', () => {
  const p = paper();
  assert.throws(() => scoreAttempt({publicTest: p, answerKey: {...key(p), testId: 'other'}, responses: {}}));
  assert.throws(() => scoreAttempt({publicTest: p, answerKey: {...key(p), scoringModel: 'olimpus'}, responses: {}}));
  for (const bad of [null, [], {qX: 'A'}, {q1: 1}, {q1: 'x'.repeat(2049)}, {q1: 'A\u0000'},
    Object.create({q1: 'A'})])
    assert.throws(() => normalizeResponses(p, bad));
});

test('active payload audit rejects nested and aliased answer-key fields', () => {
  assert.doesNotThrow(() => assertNoAnswerKeyExposure({status: 'active', publicTest: paper()}));
  for (const leak of [{correctAnswer: 'B'}, {questions: [{visual: {Correct_Answer: 'B'}}]},
    {deep: [[{fullSolution: 'x'}]]}, {rubric: null}, {x: {ｓｏｌｕｔｉｏｎ: 'x'}}])
    assert.throws(() => assertNoAnswerKeyExposure(leak), /exposure/);
  const cyclic = {}; cyclic.self = cyclic;
  assert.throws(() => assertNoAnswerKeyExposure(cyclic));
});

function harness(p = paper(), k = key(p)) {
  const docs = new Map(), keyReads = [];
  let clock = 1_000_000;
  const store = {async transact({ownerUid, attemptId: id}, fn) {
    assert.ok(ownerUid);
    const before = docs.has(id) ? structuredClone(docs.get(id)) : null;
    const out = await fn(before);
    if (out.record) docs.set(id, structuredClone(out.record));
    return out.result;
  }};
  const service = createAttemptEvaluationService({ownsStudent: async (owner, sid) => sid === 'pupil-1' && owner !== 'parent-B',store, now: () => clock,
    loadPublicTest: async (id, owner) => id === p.testId && owner === 'parent-A' ? structuredClone(p) : null,
    loadAnswerKey: async (id, owner) => { keyReads.push(id); return owner === 'parent-A' ? structuredClone(k) : null; }});
  return {service, docs, keyReads, tick: ms => { clock += ms; }};
}
const who = {ownerUid: 'parent-A', attemptId: 'attempt-1'};

test('full start/submit/finish path never returns answer key before finish', async () => {
  const h = harness();
  const started = await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  const saved = await h.service.submit({...who, responses: {q1: 'B', q2: '12'}});
  const again = await h.service.submit({...who, responses: {q3: 'A,C'}});
  for (const active of [started, saved, again]) {
    assert.doesNotMatch(JSON.stringify(active), PRIVATE);
    assert.equal(active.status, 'active');
  }
  assert.equal(again.savedCount, 3);
  assert.deepEqual(h.keyReads, [], 'answer key is not even loaded while active');
  const done = await h.service.finish(who);
  assert.equal(done.status, 'finished');
  assert.equal(done.result.totalPoints, 28);
  assert.equal(done.solutions[0].correctAnswer, 'B');
  assert.doesNotMatch(JSON.stringify(done), /rubric"|"Pełny dowód/);
  const late = await h.service.submit({...who, responses: {q4: 'a:T,b:N,c:T'}});
  assert.equal(late.status, 'finished');
  assert.deepEqual(await h.service.finish(who), done, 'finish is idempotent and frozen');
});

test('other owners, unknown attempts and expired submissions get no data', async () => {
  const h = harness();
  await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  const intruder = {ownerUid: 'parent-B', attemptId: 'attempt-1'};
  assert.deepEqual(await h.service.submit({...intruder, responses: {q1: 'B'}}), {schemaVersion: '1.0', status: 'not_found'});
  assert.deepEqual(await h.service.finish(intruder), {schemaVersion: '1.0', status: 'not_found'});
  assert.deepEqual(await h.service.start({...intruder, testId: 'test-1', studentId: 'pupil-1'}), {schemaVersion: '1.0', status: 'not_found'});
  assert.deepEqual(await h.service.start({...intruder, attemptId: 'attempt-2', testId: 'test-1', studentId: 'pupil-1'}),
    {schemaVersion: '1.0', status: 'not_found'}, 'foreign test is never served');
  assert.equal(h.docs.has('attempt-2'), false);
  assert.deepEqual(h.keyReads, []);
  h.tick(31 * 60_000 + 1);
  assert.equal((await h.service.submit({...who, responses: {q1: 'B'}})).status, 'expired');
  assert.deepEqual(h.docs.get('attempt-1').responses, {});
  await assert.rejects(() => h.service.submit({ownerUid: '', attemptId: 'attempt-1', responses: {}}));
});

test('open answers lock the attempt in awaiting_review without revealing solutions', async () => {
  const p = paper('kangur', [q('q5', 5, 'open_reasoning')]);
  const k = key(p, 'rubric-v3', [answer('q5', 'Dowód.', 'Pełny dowód: 4 pkt.')]);
  const h = harness(p, k);
  await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await h.service.submit({...who, responses: {q5: 'Mój dowód.'}});
  const waiting = await h.service.finish(who);
  assert.equal(waiting.status, 'awaiting_review');
  assert.doesNotMatch(JSON.stringify(waiting), PRIVATE);
  assert.equal((await h.service.submit({...who, responses: {q1: 'B'}})).status, 'awaiting_review');
  const done = await h.service.finish({...who, openReviews: {q5: {schemaVersion: '1.0', questionId: 'q5',
    awardedPoints: 4, maxPoints: 4, rubricVersion: 'rubric-v3', modelId: 'reviewer',
    modelVersion: '2026-11', needsHumanReview: false}}});
  assert.equal(done.status, 'finished');
  assert.equal(done.result.rubricVersion, 'rubric-v3');
  assert.equal(done.result.questions[4].pointsAwarded, 4);
  // WP-16: Attempt v1 for the shared history; reviewed scoring is a distinct scoring version.
  const attempt = h.docs.get('attempt-1').attempt;
  assert.equal(attempt.studentId, 'pupil-1');
  assert.equal(attempt.rankingKey.scoringModel, 'kangur+rubric-v3');
  assert.equal(attempt.rankingEligible, false);
  assert.equal(attempt.totalPoints, done.result.totalPoints);
});

test('WP-17 skill deltas follow the Android rule and the shared schema', async () => {
  const {createHash} = await import('node:crypto');
  const {readFileSync} = await import('node:fs');
  const schema = JSON.parse(readFileSync(new URL('../../shared/contracts/v1/attempt-skill-delta.schema.json', import.meta.url)));
  const p = paper('omj_test');
  p.questions[0].skill = ' geometria '; p.questions[1].skill = 'arytmetyka'; p.questions[2].skill = 'arytmetyka';
  const result = {questions: [{status: 'correct'}, {status: 'partial'}, {status: 'skipped'}, {status: 'wrong'}]};
  const attempt = {studentId: 'pupil-1', attemptId: 'a-1', completedAt: '2026-11-04T06:00:00.000Z',
    rankingKey: {contestId: 'kangur', grade: 4}};
  const deltas = buildServerSkillDeltas({attempt, publicTest: p, result});
  assert.deepEqual(deltas.map(d => d.payload.skillLabel), ['arytmetyka', 'geometria']);
  const arith = deltas[0].payload;
  assert.equal(deltas[0].skillId, createHash('sha256').update('arytmetyka', 'utf8').digest('hex'));
  assert.deepEqual([arith.attempts, arith.correct, arith.wrong, arith.skipped], [3, 0, 2, 1], 'partial counts as wrong');
  assert.deepEqual(Object.keys(arith).sort(), [...schema.properties.payload.required].sort());
});

test('WP-19: submit writes per attempt are capped without losing saved answers', async () => {
  const h = harness();
  await h.service.start({...who, testId: 'test-1', studentId: 'pupil-1'});
  await h.service.submit({...who, responses: {q1: 'B'}});
  h.docs.get('attempt-1').submitCount = MAX_SUBMITS_PER_ATTEMPT;
  assert.deepEqual(await h.service.submit({...who, responses: {q1: 'A'}}),
    {schemaVersion: '1.0', status: 'rate_limited', attemptId: 'attempt-1'});
  assert.equal(h.docs.get('attempt-1').responses.q1, 'B');
  assert.equal((await h.service.finish(who)).status, 'finished', 'finish still works after the cap');
});
