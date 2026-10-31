import {isCoherentAttemptScore, isCoherentAttemptPointBreakdown} from './attempt-score-integrity.js';
import {isValidAttemptCompletedAt} from './attempt-completed-at.js';

// The active legacy reader still encounters pre-versioned WWW history. Check
// every field that exists; apply the full Attempt v1 contract when the record
// explicitly declares schemaVersion 1.0. Input must already be detached from
// Firestore by detachedPublicLegacyAttempt (no accessors/private fields).
const ATTEMPT_FIELDS = [
  'schemaVersion', 'attemptId', 'studentId', 'testId', 'rankingKey',
  'startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage',
  'correctCount', 'wrongCount', 'skippedCount', 'totalQuestions',
  'durationSeconds', 'completedAt', 'isDemoOffline', 'rankingEligible', 'source'
];
const RANKING_FIELDS = [
  'schemaVersion', 'contestId', 'editionId', 'grade', 'category',
  'stage', 'mode', 'scoringModel', 'profileVersion'
];
const TEXT_FIELDS = ['attemptId', 'studentId', 'testId'];
const RANKING_TEXT = ['contestId', 'mode', 'scoringModel', 'profileVersion'];
const COUNTS = ['correctCount', 'wrongCount', 'skippedCount', 'totalQuestions', 'durationSeconds'];
const SCORES = ['startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage'];
const OPTIONAL_RANKING_TEXT = ['editionId', 'category', 'stage'];
const SOURCES = new Set(['android-room-v3', 'web-history-v0', 'shared-v1']);
const own = (obj, key) => Object.hasOwn(obj, key);
const everyPresent = (obj, names, predicate) => names.every(key => !own(obj, key) || predicate(obj[key]));
const finite = value => typeof value === 'number' && Number.isFinite(value);
const nonempty = value => typeof value === 'string' && value.length > 0;
const nonnegativeInt = value => Number.isSafeInteger(value) && value >= 0;

export function isValidPublicLegacyAttemptShape(attempt) {
  try {
    if (!attempt || typeof attempt !== 'object' || Array.isArray(attempt)) return false;
    if (!everyPresent(attempt, TEXT_FIELDS, nonempty) ||
        !everyPresent(attempt, SCORES, finite) ||
        !everyPresent(attempt, COUNTS, nonnegativeInt) ||
        !everyPresent(attempt, ['isDemoOffline', 'rankingEligible'], value => typeof value === 'boolean') ||
        // Firestore already forbids this on create. Never accept a contradictory
        // historical/demo record as eligible for a production ranking on read.
        (attempt.isDemoOffline === true && attempt.rankingEligible === true) ||
        // The WWW v0 migration lacks a verified scoring/profile provenance.
        // Its source label can never authorize production ranking eligibility,
        // even if an archived row incorrectly claims isDemoOffline: false.
        (attempt.source === 'web-history-v0' && attempt.rankingEligible === true) ||
        (own(attempt, 'schemaVersion') && attempt.schemaVersion !== '1.0') ||
        (own(attempt, 'source') && !SOURCES.has(attempt.source)) ||
        (own(attempt, 'completedAt') && !isValidAttemptCompletedAt(attempt.completedAt)) ||
        (own(attempt, 'maxPoints') && attempt.maxPoints < 0) ||
        (own(attempt, 'percentage') && (attempt.percentage < 0 || attempt.percentage > 100))) return false;

    // Pre-versioned history can be incomplete, but fields that are present
    // must not contradict one another. Apply these invariants independently
    // of schemaVersion; do not fabricate missing archived fields.
    if (own(attempt, 'totalPoints') && own(attempt, 'maxPoints') &&
        attempt.totalPoints > attempt.maxPoints) return false;
    if (['startPoints', 'earnedPoints', 'totalPoints'].every(key => own(attempt, key)) &&
        !isCoherentAttemptPointBreakdown(attempt)) return false;
    if (['totalPoints', 'maxPoints', 'percentage'].every(key => own(attempt, key)) &&
        !isCoherentAttemptScore(attempt)) return false;
    if (own(attempt, 'totalQuestions')) {
      const knownAnswers = ['correctCount', 'wrongCount', 'skippedCount'];
      const presentAnswers = knownAnswers.filter(key => own(attempt, key));
      const counted = presentAnswers.reduce((sum, key) => sum + attempt[key], 0);
      if (counted > attempt.totalQuestions ||
          (presentAnswers.length === knownAnswers.length && counted !== attempt.totalQuestions)) return false;
    }

    if (own(attempt, 'rankingKey')) {
      const ranking = attempt.rankingKey;
      if (!ranking || typeof ranking !== 'object' || Array.isArray(ranking) ||
          !everyPresent(ranking, RANKING_TEXT, nonempty) ||
          !everyPresent(ranking, OPTIONAL_RANKING_TEXT, v => v === null || typeof v === 'string') ||
          (own(ranking, 'schemaVersion') && ranking.schemaVersion !== '1.0') ||
          (own(ranking, 'grade') && (!Number.isSafeInteger(ranking.grade) || ranking.grade < 1 || ranking.grade > 12))) return false;
    }
    if (attempt.schemaVersion === '1.0') {
      if (ATTEMPT_FIELDS.some(key => !own(attempt, key)) ||
          RANKING_FIELDS.some(key => !own(attempt.rankingKey, key)) ||
          attempt.correctCount + attempt.wrongCount + attempt.skippedCount !== attempt.totalQuestions ||
          !isCoherentAttemptScore(attempt)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
