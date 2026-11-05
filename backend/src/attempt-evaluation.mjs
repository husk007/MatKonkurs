// WP-08: backend submit/finish/evaluate core and active-payload audit.
// Not a deployed Cloud Function. The private answer key is loaded only by
// the trusted backend and is never part of an active-attempt response.
import {assertPrivateAnswerKey, isForbiddenGeneratorField} from '../../shared/generator-protocol.mjs';
import {independentAnswersAgree} from './answer-equivalence.mjs';
import {canonicalOmjStatementAnswer} from './omj-statement-answer.mjs';
import {assertSharedAttemptV1} from '../../shared/attempt-contract.mjs';
import {createHash} from 'node:crypto';

export const ATTEMPT_EVALUATION_VERSION = 'attempt-evaluation-v1';
// Same set as Android AnswerReviewPolicy.descriptiveTypes: never string-matched.
export const DESCRIPTIVE_FORMATS = Object.freeze(new Set(['short_text', 'open_reasoning']));
const NEGATIVE_QUARTER = new Set(['kangur', 'alfik']);
const MAX_RESPONSE = 2048;
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const SUBMIT_GRACE_MS = 60_000;
const REVIEW_LEASE_MS = 120_000;
// WP-19 abuse control: clients submit once at finish; this only stops write spam.
export const MAX_SUBMITS_PER_ATTEMPT = 300;
const rec = v => v !== null && typeof v === 'object' && !Array.isArray(v) &&
  Object.getPrototypeOf(v) === Object.prototype;
const label = (v, max = 128) => typeof v === 'string' && v.trim().length > 0 &&
  v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
const fail = message => { throw new TypeError(message); };
const isSkipped = raw => raw === undefined || raw.trim() === '' || raw.trim().toUpperCase() === 'BRAK';

/** Recursive audit: throws if any private answer field reaches the payload. */
export function assertNoAnswerKeyExposure(payload) {
  const seen = new Set();
  (function visit(value, depth) {
    if (depth > 32) fail('Payload too deep');
    if (value === null || typeof value !== 'object') return;
    if (seen.has(value)) fail('Cyclic payload');
    seen.add(value); // ancestor path only: shared sub-objects are allowed
    if (Array.isArray(value)) value.forEach(child => visit(child, depth + 1));
    else if (!rec(value)) fail('Unsupported payload object');
    else for (const [key, child] of Object.entries(value)) {
      if (isForbiddenGeneratorField(key)) fail('Answer key exposure in active payload');
      visit(child, depth + 1);
    }
    seen.delete(value);
  })(payload, 0);
  return payload;
}

/** Validate a client answer map: own string values for known question IDs only. */
export function normalizeResponses(publicTest, responses) {
  if (!rec(responses)) fail('Invalid responses');
  const byId = new Map(publicTest.questions.map(q => [q.id, q]));
  const out = {};
  for (const [id, value] of Object.entries(responses)) {
    if (!byId.has(id) || typeof value !== 'string' || value.length > MAX_RESPONSE ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) fail('Invalid responses');
    // Letter-scored answers must be a strict letter list (or NONE/skip); the
    // backend never invents a score for an unparseable multi-select answer.
    if (byId.get(id).formatId === 'multiple_choice' && !isSkipped(value) &&
        olimpusLetters(value, /^[A-E](?:\s*,\s*[A-E])*$/) === null) fail('Invalid responses');
    out[id] = value;
  }
  return out;
}

// Olimpus multiple choice: strict A-D letter list or NONE; malformed => null.
function olimpusLetters(value, pattern = /^[A-D](?:\s*,\s*[A-D])*$/) {
  const v = value.trim().toUpperCase();
  if (v === 'NONE') return new Set();
  if (!pattern.test(v)) return null;
  const letters = v.split(',').map(x => x.trim());
  return new Set(letters).size === letters.length ? new Set(letters) : null;
}

// Labelled pupil decisions (a:T, b=N ...), any subset of a/b/c, each at most once.
// Same value aliases as the Android scorer. Malformed input => null (0 matches).
const STATEMENT_VALUES = new Map([['T', 'T'], ['P', 'T'], ['1', 'T'], ['TRUE', 'T'], ['TAK', 'T'],
  ['N', 'N'], ['F', 'N'], ['0', 'N'], ['FALSE', 'N'], ['NIE', 'N']]);
function statementDecisions(raw) {
  const parts = raw.trim().split(/\s*[,;]\s*|\s+/).filter(Boolean);
  if (!parts.length || parts.length > 3) return null;
  const out = new Map();
  for (const part of parts) {
    const m = /^([abc])\s*[:=]\s*([A-Za-z0-9]+)$/i.exec(part);
    const value = m && STATEMENT_VALUES.get(m[2].toUpperCase());
    if (!value || out.has(m[1].toLowerCase())) return null;
    out.set(m[1].toLowerCase(), value);
  }
  return out;
}

function validReview(review, question, answerKey) {
  return rec(review) && review.schemaVersion === '1.0' &&
    review.questionId === question.id &&
    typeof review.needsHumanReview === 'boolean' &&
    label(review.modelId) && label(review.modelVersion) &&
    answerKey.rubricVersion !== null && review.rubricVersion === answerKey.rubricVersion &&
    review.maxPoints === question.points &&
    typeof review.awardedPoints === 'number' && Number.isFinite(review.awardedPoints) &&
    review.awardedPoints >= 0 && review.awardedPoints <= review.maxPoints;
}

function scoreClosed(question, key, raw, scoringModel) {
  const points = question.points;
  if (scoringModel === 'olimpus' && question.formatId === 'multiple_choice') {
    const expected = olimpusLetters(key.correctAnswer), actual = olimpusLetters(raw);
    if (expected === null || actual === null) fail('Invalid olimpus answer');
    // Android parity: +1/-1 per letter A-D.
    const earned = ['A', 'B', 'C', 'D'].reduce((s, l) => s + (expected.has(l) === actual.has(l) ? 1 : -1), 0);
    return {earned, correct: earned === 4};
  }
  if (question.formatId === 'true_false_statements') {
    const expected = canonicalOmjStatementAnswer(question.statements, key.correctAnswer);
    if (expected === null) fail('Invalid private answer');
    // Android parity: a pupil may decide only some statements (OMJ partial credit).
    const actual = statementDecisions(raw);
    const matches = actual === null ? 0 :
      ['a', 'b', 'c'].filter((id, i) => actual.get(id) === expected.split(',')[i]).length;
    if (scoringModel === 'omj_test') {
      return {earned: matches === 3 ? 1 : matches === 2 ? 0.5 : 0, correct: matches === 3};
    }
    const correct = matches === 3;
    return {earned: correct ? points : NEGATIVE_QUARTER.has(scoringModel) ? -0.25 * points : 0, correct};
  }
  const correct = independentAnswersAgree(question, key.correctAnswer, raw, scoringModel);
  return {earned: correct ? points : NEGATIVE_QUARTER.has(scoringModel) ? -0.25 * points : 0, correct};
}

/**
 * Deterministic, repeatable score of one submission. Descriptive answers
 * require a versioned review (rubricVersion + model id/version); without it
 * the attempt stays `pending_review` and no partial score is produced.
 */
export function scoreAttempt({publicTest, answerKey, responses, openReviews = {}}) {
  assertPrivateAnswerKey(publicTest, answerKey);
  const answers = normalizeResponses(publicTest, responses);
  if (!rec(openReviews)) fail('Invalid reviews');
  const keyById = new Map(answerKey.answers.map(a => [a.questionId, a]));
  const pending = [];
  const questions = [];
  let reviewed = false;
  for (const question of publicTest.questions) {
    const raw = answers[question.id];
    const key = keyById.get(question.id);
    if (isSkipped(raw)) {
      questions.push({questionId: question.id, status: 'skipped', pointsAwarded: 0, review: null});
      continue;
    }
    if (DESCRIPTIVE_FORMATS.has(question.formatId)) {
      const review = Object.hasOwn(openReviews, question.id) ? openReviews[question.id] : undefined;
      if (review === undefined || review.needsHumanReview === true) {
        pending.push(question.id);
        continue;
      }
      if (!validReview(review, question, answerKey)) fail('Invalid open answer review');
      reviewed = true;
      const full = review.awardedPoints === review.maxPoints;
      questions.push({questionId: question.id,
        status: full ? 'correct' : review.awardedPoints > 0 ? 'partial' : 'wrong',
        pointsAwarded: review.awardedPoints,
        review: {rubricVersion: review.rubricVersion, modelId: review.modelId,
          modelVersion: review.modelVersion}});
      continue;
    }
    const {earned, correct} = scoreClosed(question, key, raw, answerKey.scoringModel);
    questions.push({questionId: question.id,
      status: correct ? 'correct' : earned > 0 ? 'partial' : 'wrong',
      pointsAwarded: earned, review: null});
  }
  if (pending.length) {
    return {schemaVersion: '1.0', status: 'pending_review',
      evaluationVersion: ATTEMPT_EVALUATION_VERSION, pendingQuestionIds: pending};
  }
  const earnedPoints = questions.reduce((s, q) => s + q.pointsAwarded, 0);
  const totalPoints = Math.max(0, publicTest.startPoints + earnedPoints);
  const maxPoints = publicTest.maxPoints;
  return {
    schemaVersion: '1.0', status: 'scored', evaluationVersion: ATTEMPT_EVALUATION_VERSION,
    testId: publicTest.testId, scoringModel: answerKey.scoringModel,
    profileVersion: answerKey.profileVersion,
    rubricVersion: reviewed ? answerKey.rubricVersion : null,
    startPoints: publicTest.startPoints, earnedPoints, totalPoints, maxPoints,
    percentage: maxPoints > 0 ? Math.min(100, Math.max(0, 100 * totalPoints / maxPoints)) : 0,
    correctCount: questions.filter(q => q.status === 'correct').length,
    wrongCount: questions.filter(q => q.status === 'wrong').length,
    skippedCount: questions.filter(q => q.status === 'skipped').length,
    totalQuestions: questions.length, questions
  };
}

/**
 * WP-16: the server-scored result in the shared Attempt v1 shape, so Android and
 * WWW history read one data domain (students/{studentId}/attemptsV2/{attemptId}).
 * Not ranking-eligible until the trusted ranking publication of WP-17.
 */
export function buildServerAttemptV1({record, publicTest, result, finishedAtMs}) {
  const attempt = {
    schemaVersion: '1.0', attemptId: record.attemptId, studentId: record.studentId, testId: publicTest.testId,
    rankingKey: {schemaVersion: '1.0', contestId: publicTest.contestId, editionId: publicTest.editionId,
      grade: publicTest.grade, category: publicTest.category, stage: publicTest.stage, mode: publicTest.mode,
      // Open-answer reviews change the scoring model identity, like Android's reviewed suffix.
      scoringModel: result.rubricVersion ? `${result.scoringModel}+${result.rubricVersion}` : result.scoringModel,
      profileVersion: result.profileVersion},
    startPoints: result.startPoints, earnedPoints: result.earnedPoints, totalPoints: result.totalPoints,
    maxPoints: result.maxPoints, percentage: result.percentage, correctCount: result.correctCount,
    wrongCount: result.wrongCount, skippedCount: result.skippedCount, totalQuestions: result.totalQuestions,
    durationSeconds: Math.max(0, Math.floor((finishedAtMs - record.startedAtMs) / 1000)),
    completedAt: new Date(finishedAtMs).toISOString(), isDemoOffline: false, rankingEligible: false,
    source: 'shared-v1'
  };
  return assertSharedAttemptV1(attempt);
}

/**
 * WP-17: per-skill contributions for shared progress, byte-for-byte the Android
 * rule (AttemptSkillDelta.kt): skillId = sha256(trimmed label), partial = wrong.
 */
export function buildServerSkillDeltas({attempt, publicTest, result}) {
  const groups = new Map();
  for (const [i, q] of publicTest.questions.entries()) {
    const label = q.skill.trim();
    if (!label || label.length > 100 || label.includes('\u0000')) fail('Invalid skill label');
    const counts = groups.get(label) ?? [0, 0, 0];
    const status = result.questions[i].status;
    counts[status === 'skipped' ? 2 : status === 'correct' ? 0 : 1]++;
    groups.set(label, counts);
  }
  return [...groups.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([label, c]) => {
    const skillId = createHash('sha256').update(label, 'utf8').digest('hex');
    return {skillId, payload: {schemaVersion: '1.0', studentId: attempt.studentId, attemptId: attempt.attemptId,
      contestId: attempt.rankingKey.contestId, grade: attempt.rankingKey.grade, skillId, skillLabel: label,
      attempts: c[0] + c[1] + c[2], correct: c[0], wrong: c[1], skipped: c[2], completedAt: attempt.completedAt}};
  });
}

/** Post-finish reveal. Rubrics remain backend-only even after the attempt. */
function revealSolutions(answerKey, responses) {
  return answerKey.answers.map(a => {
    const chosen = responses[a.questionId]?.trim().toUpperCase();
    return {questionId: a.questionId, correctAnswer: a.correctAnswer, solution: a.solution,
      distractorReason: chosen && Object.hasOwn(a.distractorReasons, chosen)
        ? a.distractorReasons[chosen] : null};
  });
}

/**
 * submit/finish/evaluate state machine over a transactional store port:
 *   store.transact({ownerUid, attemptId}, fn(record) => {record?, result}) — atomic RMW.
 *   loadPublicTest(testId, ownerUid), loadAnswerKey(testId, ownerUid) — trusted
 *   backend reads returning null unless the test belongs to ownerUid.
 * `openReviews` passed to finish() must come from the trusted AI/human review
 * port, NEVER from the client request.
 * Record: {schemaVersion, ownerUid, attemptId, testId, status, startedAtMs,
 *   responses, openReviews, result}.
 */
export function createAttemptEvaluationService({store, loadPublicTest, loadAnswerKey, ownsStudent, now,
  reviewOpenAnswers = null} = {}) {
  if (typeof store?.transact !== 'function' || typeof loadPublicTest !== 'function' ||
      typeof loadAnswerKey !== 'function' || typeof ownsStudent !== 'function' || typeof now !== 'function' ||
      (reviewOpenAnswers !== null && typeof reviewOpenAnswers !== 'function'))
    throw new TypeError('Trusted attempt evaluation ports required');
  const identity = ({ownerUid, attemptId}) => {
    if (!label(ownerUid) || !ID.test(attemptId ?? '')) fail('Invalid attempt identity');
  };
  const owned = (record, ownerUid, attemptId) => record?.schemaVersion === '1.0' &&
    record.ownerUid === ownerUid && record.attemptId === attemptId;
  const notFound = () => ({schemaVersion: '1.0', status: 'not_found'});

  async function start({ownerUid, attemptId, testId, studentId}) {
    identity({ownerUid, attemptId});
    if (!ID.test(testId ?? '') || !ID.test(studentId ?? '')) fail('Invalid test id');
    // The result is written under this pupil, so the owner must hold the profile now.
    if (await ownsStudent(ownerUid, studentId) !== true) return notFound();
    const publicTest = await loadPublicTest(testId, ownerUid);
    if (!publicTest) return notFound();
    return store.transact({ownerUid, attemptId}, record => {
      if (record) return {result: owned(record, ownerUid, attemptId) && record.testId === testId &&
        record.studentId === studentId
        ? assertNoAnswerKeyExposure({schemaVersion: '1.0', status: record.status, attemptId, publicTest})
        : notFound()};
      const created = {schemaVersion: '1.0', ownerUid, attemptId, testId, studentId, status: 'active',
        startedAtMs: now(), responses: {}, openReviews: {}, result: null};
      return {record: created, result: assertNoAnswerKeyExposure(
        {schemaVersion: '1.0', status: 'active', attemptId, publicTest})};
    });
  }

  async function submit({ownerUid, attemptId, responses}) {
    identity({ownerUid, attemptId});
    return store.transact({ownerUid, attemptId}, async record => {
      if (!owned(record, ownerUid, attemptId)) return {result: notFound()};
      if (record.status !== 'active') return {result: {schemaVersion: '1.0', status: record.status, attemptId}};
      const publicTest = await loadPublicTest(record.testId, ownerUid);
      if (!publicTest) return {result: notFound()};
      const deadline = publicTest.durationMinutes === null ? Infinity :
        record.startedAtMs + publicTest.durationMinutes * 60_000 + SUBMIT_GRACE_MS;
      if (now() > deadline) return {result: {schemaVersion: '1.0', status: 'expired', attemptId}};
      const submits = record.submitCount ?? 0;
      if (!Number.isSafeInteger(submits) || submits < 0) fail('Invalid attempt state');
      if (submits >= MAX_SUBMITS_PER_ATTEMPT) return {result: {schemaVersion: '1.0', status: 'rate_limited', attemptId}};
      const merged = {...record.responses, ...normalizeResponses(publicTest, responses)};
      return {record: {...record, responses: merged, submitCount: submits + 1}, result: assertNoAnswerKeyExposure(
        {schemaVersion: '1.0', status: 'active', attemptId, savedCount: Object.keys(merged).length})};
    });
  }

  async function finish({ownerUid, attemptId, openReviews = {}}) {
    return finishPass({ownerUid, attemptId, openReviews, aiPass: false});
  }

  // Pass 1 locks the attempt and may claim a review lease; the paid model call
  // runs OUTSIDE the transaction (no retried/duplicated billing), and pass 2
  // stores only reviews still missing, never overwriting existing ones.
  async function finishPass({ownerUid, attemptId, openReviews, aiPass}) {
    identity({ownerUid, attemptId});
    if (!rec(openReviews)) fail('Invalid reviews');
    let job = null;
    const response = await store.transact({ownerUid, attemptId}, async record => {
      job = null;
      if (!owned(record, ownerUid, attemptId)) return {result: notFound()};
      const publicTest = await loadPublicTest(record.testId, ownerUid);
      const answerKey = publicTest ? await loadAnswerKey(record.testId, ownerUid) : null;
      if (!publicTest || !answerKey) return {result: notFound()};
      // Idempotent: a finished attempt returns the same frozen result.
      if (record.status === 'finished') return {result: {schemaVersion: '1.0', status: 'finished',
        attemptId, result: record.result, solutions: revealSolutions(answerKey, record.responses)}};
      const added = aiPass ? Object.fromEntries(Object.entries(openReviews)
        .filter(([id]) => !Object.hasOwn(record.openReviews, id))) : openReviews;
      const reviews = {...record.openReviews, ...added};
      const result = scoreAttempt({publicTest, answerKey, responses: record.responses, openReviews: reviews});
      let reviewLeaseUntilMs = aiPass ? null : record.reviewLeaseUntilMs ?? null;
      if (result.status === 'pending_review') {
        const missing = result.pendingQuestionIds.filter(id => !Object.hasOwn(reviews, id));
        if (!aiPass && reviewOpenAnswers && missing.length &&
            !(Number.isFinite(reviewLeaseUntilMs) && reviewLeaseUntilMs > now())) {
          reviewLeaseUntilMs = now() + REVIEW_LEASE_MS;
          job = {publicTest, answerKey, responses: record.responses, questionIds: missing};
        }
        // Responses are locked; no solutions until every open answer is reviewed.
        return {record: {...record, status: 'awaiting_review', openReviews: reviews, reviewLeaseUntilMs},
          result: assertNoAnswerKeyExposure({schemaVersion: '1.0', status: 'awaiting_review',
            attemptId, pendingQuestionIds: result.pendingQuestionIds})};
      }
      const attempt = buildServerAttemptV1({record, publicTest, result, finishedAtMs: now()});
      const skillDeltas = buildServerSkillDeltas({attempt, publicTest, result});
      return {record: {...record, status: 'finished', openReviews: reviews, result, reviewLeaseUntilMs: null, attempt, skillDeltas},
        result: {schemaVersion: '1.0', status: 'finished', attemptId, result,
          solutions: revealSolutions(answerKey, record.responses)}};
    });
    if (!job) return response;
    let produced;
    try { produced = await reviewOpenAnswers(job); } catch { return response; } // lease expires; retry later
    if (!rec(produced)) return response;
    const accepted = Object.fromEntries(job.questionIds
      .filter(id => Object.hasOwn(produced, id)).map(id => [id, produced[id]]));
    return finishPass({ownerUid, attemptId, openReviews: accepted, aiPass: true});
  }

  return Object.freeze({start, submit, finish});
}
