// A legacy WWW completion record is local and is NOT server-verifiable evidence.
// Before exporting history, re-evaluate the saved answers and refuse an
// incomplete, stale or inconsistent local snapshot rather than persisting it.
export const MAX_CLIENT_TIMESTAMP_MS = 253_402_300_799_999;
export const validClientTimestamp = value => Number.isSafeInteger(value) &&
  value > 0 && value <= MAX_CLIENT_TIMESTAMP_MS;

const sameNumber = (a, b) => typeof a === 'number' && Number.isFinite(a) &&
  typeof b === 'number' && Number.isFinite(b) &&
  Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const fail = () => { throw new TypeError('Nieprawidlowy zapis zakonczonego testu.'); };

export function validatedAttemptResult(session, evaluateExam) {
  if (!validClientTimestamp(session?.startedAt) ||
      !validClientTimestamp(session?.finishedAt) ||
      session.finishedAt < session.startedAt ||
      typeof evaluateExam !== 'function') fail();

  const exam = session.exam;
  const qs = exam?.questions;
  if (!Array.isArray(qs) || qs.length < 1 || qs.length > 30 ||
      !Number.isFinite(exam.startPoints) || exam.startPoints < 0 ||
      !Number.isFinite(exam.maxPoints) || exam.maxPoints <= 0 ||
      qs.some(q => !q || typeof q.id !== 'string' || !q.id ||
        !Number.isFinite(q.points) || q.points <= 0) ||
      new Set(qs.map(q => q.id)).size !== qs.length ||
      !sameNumber(exam.maxPoints, exam.startPoints + qs.reduce((n, q) => n + q.points, 0)) ||
      !session.answers || typeof session.answers !== 'object' ||
      Array.isArray(session.answers)) fail();

  const saved = session.result;
  if (!saved || typeof saved !== 'object' || Array.isArray(saved) ||
      !Array.isArray(saved.details) || saved.details.length !== qs.length) fail();

  let fresh;
  try { fresh = evaluateExam(exam, session.answers); } catch { fail(); }
  if (!fresh || !Array.isArray(fresh.details) || fresh.details.length !== qs.length ||
      !['startPoints', 'earnedPoints', 'totalPoints', 'maxPoints', 'percentage'].every(
        key => sameNumber(saved[key], fresh[key])) ||
      !['correctCount', 'skippedCount', 'wrongCount', 'totalQuestions'].every(
        key => Number.isInteger(saved[key]) && saved[key] === fresh[key])) fail();

  for (let i = 0; i < qs.length; i++) {
    const a = saved.details[i], b = fresh.details[i];
    if (!a || !b || a.id !== qs[i].id || b.id !== qs[i].id ||
        typeof a.correct !== 'boolean' || a.correct !== b.correct ||
        typeof a.skipped !== 'boolean' || a.skipped !== b.skipped ||
        !sameNumber(a.points, b.points)) fail();
    // Reopening a saved session must not export an earlier answer's score.
    try {
      if (JSON.stringify(a.answer ?? null) !== JSON.stringify(b.answer ?? null)) fail();
    } catch { fail(); }
  }
  return fresh;
}
