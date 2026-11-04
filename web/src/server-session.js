// WP-15: WWW session for a backend PublicTest v1 (no answer key on the client).
// Autosave holds only the public paper and the pupil's answers. Scoring and
// solutions come exclusively from the WP-08 `finish` response; print/PDF with
// solutions is re-checked here, not only hidden in the UI.
import {isForbiddenGeneratorField} from '../../shared/generator-protocol.mjs';
import {escapeHtml} from './print.js';

export const SERVER_SESSION_VERSION = 'server-session-v1';
const ID = /^[A-Za-z0-9_-]{1,128}$/;
const rec = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const fail = message => { throw new TypeError(message); };

/** Recursive guard over any value that may reach state, DOM or storage before finish. */
export function hasPrivateField(value, depth = 0) {
  if (depth > 24) return true;
  if (Array.isArray(value)) return value.some(v => hasPrivateField(v, depth + 1));
  if (!rec(value)) return false;
  return Object.entries(value).some(([k, v]) => isForbiddenGeneratorField(k) || hasPrivateField(v, depth + 1));
}

function assertPaper(paper) {
  if (!rec(paper) || paper.schemaVersion !== '1.0' || !ID.test(paper.testId ?? '') ||
      paper.isDemoOffline !== false || !Array.isArray(paper.questions) || !paper.questions.length ||
      paper.questions.length > 50 || hasPrivateField(paper)) fail('Invalid public test');
  const ids = paper.questions.map(q => q?.id);
  if (ids.some(id => !ID.test(id ?? '')) || new Set(ids).size !== ids.length) fail('Invalid public test');
}

export function newServerSession({publicTest, attemptId, scope, now = Date.now()}) {
  assertPaper(publicTest);
  if (!ID.test(attemptId ?? '') || typeof scope !== 'string' || !scope || !Number.isSafeInteger(now))
    fail('Invalid server session');
  return {version: SERVER_SESSION_VERSION, scope, attemptId, publicTest: structuredClone(publicTest),
    answers: {}, index: 0, startedAt: now, status: 'active', result: null, solutions: null};
}

const choiceIds = q => q.options.map(o => String(o.id).toUpperCase());

/** Store one answer in the shape the backend scorer expects (always a string). */
export function setServerAnswer(session, questionId, value) {
  if (session?.status !== 'active') return false;
  const q = session.publicTest.questions.find(x => x.id === questionId);
  if (!q || typeof value !== 'string' || value.length > 2048) return false;
  const v = value.trim();
  if (v === '') { delete session.answers[questionId]; return true; }
  switch (q.formatId) {
    case 'single_choice':
      if (!choiceIds(q).includes(v.toUpperCase())) return false;
      break;
    case 'multiple_choice': {
      if (v.toUpperCase() === 'NONE') { if (session.publicTest.scoringModel !== 'olimpus') return false; break; }
      const picked = v.toUpperCase().split(',').map(x => x.trim());
      if (new Set(picked).size !== picked.length || picked.some(x => !choiceIds(q).includes(x))) return false;
      session.answers[questionId] = picked.sort().join(',');
      return true;
    }
    case 'true_false_statements': {
      // Any labelled subset (OMJ partial credit); stored in canonical a,b,c order.
      const parts = v.split(',');
      const decided = new Map();
      for (const part of parts) {
        const m = /^([abc]):([TN])$/.exec(part);
        if (!m || decided.has(m[1])) return false;
        decided.set(m[1], m[2]);
      }
      session.answers[questionId] = ['a', 'b', 'c'].filter(id => decided.has(id)).map(id => `${id}:${decided.get(id)}`).join(',');
      return true;
    }
    case 'numeric':
      if (v.length > 100) return false;
      break;
    case 'short_text': case 'open_reasoning':
      break;
    default:
      return false;
  }
  session.answers[questionId] = v;
  return true;
}

/** Restore autosave; anything private outside a finished session's solutions is refused. */
export function restoreServerSession(raw, scope) {
  try {
    if (!rec(raw) || raw.version !== SERVER_SESSION_VERSION || raw.scope !== scope ||
        !['active', 'awaiting_review', 'finished'].includes(raw.status) ||
        !rec(raw.answers) || !Number.isInteger(raw.index)) return null;
    assertPaper(raw.publicTest);
    if (raw.index < 0 || raw.index >= raw.publicTest.questions.length) return null;
    const ids = new Set(raw.publicTest.questions.map(q => q.id));
    if (Object.entries(raw.answers).some(([k, v]) => !ids.has(k) || typeof v !== 'string' || v.length > 2048)) return null;
    if (raw.status !== 'finished') {
      if (raw.result !== null || raw.solutions !== null || hasPrivateField(raw)) return null;
    } else if (!consistentResult(raw.result, raw.publicTest) || !validSolutions(raw.solutions, raw.publicTest)) return null;
    return raw;
  } catch { return null; }
}

const same = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6;
function consistentResult(r, paper) {
  if (!rec(r) || r.schemaVersion !== '1.0' || r.status !== 'scored' || r.testId !== paper.testId ||
      !Array.isArray(r.questions) || r.questions.length !== paper.questions.length || hasPrivateField(r)) return false;
  let earned = 0;
  const counts = {correct: 0, wrong: 0, skipped: 0, partial: 0};
  for (const [i, q] of r.questions.entries()) {
    if (!rec(q) || q.questionId !== paper.questions[i].id || !Object.hasOwn(counts, q.status) ||
        !Number.isFinite(q.pointsAwarded)) return false;
    earned += q.pointsAwarded; counts[q.status]++;
  }
  return same(r.earnedPoints, earned) && same(r.totalPoints, Math.max(0, r.startPoints + earned)) &&
    r.correctCount === counts.correct && r.wrongCount === counts.wrong && r.skippedCount === counts.skipped &&
    r.totalQuestions === paper.questions.length && same(r.maxPoints, paper.maxPoints);
}
function validSolutions(list, paper) {
  return Array.isArray(list) && list.length === paper.questions.length && list.every((s, i) =>
    rec(s) && Object.keys(s).length === 4 && s.questionId === paper.questions[i].id &&
    typeof s.correctAnswer === 'string' && typeof s.solution === 'string' &&
    (s.distractorReason === null || typeof s.distractorReason === 'string'));
}

/**
 * Submit then finish through the injected WP-08 Callable. Never scores locally.
 * Returns the new status: 'finished' | 'awaiting_review' | 'expired' | 'unavailable' | 'rejected'.
 */
export async function finishServerSession(session, callAttempt) {
  if (!['active', 'awaiting_review'].includes(session?.status) || typeof callAttempt !== 'function') return 'rejected';
  const base = {schemaVersion: '1.0', attemptId: session.attemptId};
  let saved, done;
  try {
    if (session.status === 'active') {
      saved = await callAttempt({...base, action: 'submit', responses: {...session.answers}});
      const locked = rec(saved) && Object.keys(saved).length === 3 && saved.attemptId === session.attemptId &&
        ['finished', 'awaiting_review'].includes(saved.status);
      if (!locked) {
        if (saved?.status === 'expired' && saved.attemptId === session.attemptId) return 'expired'; // never a false zero
        if (!rec(saved) || saved.status !== 'active' || saved.attemptId !== session.attemptId || hasPrivateField(saved))
          return 'rejected';
      }
    }
    done = await callAttempt({...base, action: 'finish'});
  } catch { return 'unavailable'; }
  if (!rec(done) || done.schemaVersion !== '1.0' || done.attemptId !== session.attemptId) return 'rejected';
  if (done.status === 'awaiting_review') {
    if (hasPrivateField(done) || !Array.isArray(done.pendingQuestionIds)) return 'rejected';
    session.status = 'awaiting_review';
    return session.status;
  }
  if (done.status !== 'finished' || !consistentResult(done.result, session.publicTest) ||
      !validSolutions(done.solutions, session.publicTest)) return 'rejected';
  session.result = done.result;
  session.solutions = done.solutions;
  session.status = 'finished';
  return session.status;
}

/**
 * Printable sheet HTML. The export layer itself enforces the boundary: solutions are
 * rendered only for a finished session that holds backend-provided solutions.
 */
export function serverSheetHtml(session, {withSolutions = false} = {}) {
  if (withSolutions && (session?.status !== 'finished' || !Array.isArray(session.solutions)))
    fail('Solutions are available only after the attempt is finished');
  const paper = session.publicTest;
  const solutions = withSolutions ? new Map(session.solutions.map(s => [s.questionId, s])) : null;
  const rows = paper.questions.map(q => {
    const choices = [...q.options, ...q.statements].map(o => `<li>${escapeHtml(o.id)}. ${escapeHtml(o.text)}</li>`).join('');
    const s = solutions?.get(q.id);
    const extra = s ? `<p class="solution"><strong>Odpowiedź:</strong> ${escapeHtml(s.correctAnswer)}</p><p>${escapeHtml(s.solution)}</p>` : '';
    return `<section><h2>Zadanie ${q.number} (${escapeHtml(q.points)} pkt)</h2><p>${escapeHtml(q.prompt)}</p>${choices ? `<ol>${choices}</ol>` : ''}${extra}</section>`;
  }).join('');
  return `<h1>${escapeHtml(paper.title)}</h1>${rows}`;
}
