import './style.css';
import { HUSK_MARK } from './husk-mark.js';
import { contests, createExam } from './questions.js';
import { storageKey, readStored, writeStored, mergeHistory } from './session.js';
import { escapeHtml as e, openPrint } from './print.js';
import * as cloud from './firebase.js';
import * as ai from './ai.js';
import { REVIEW_VERSION } from './answer-review.js';
import { commitOmj } from './omj-core.js';
const root = document.querySelector('#app');
let storage, memoryOnly = false;
try { storage = window.localStorage; } catch { memoryOnly = true; const mem = new Map(); storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }; }
let epoch = 0;
const state = { user: null, ready: false, students: [], studentId: '', busy: false, message: '', session: null };
const scope = () => `${state.user?.uid || 'guest'}:${state.studentId}`;
const key = () => storageKey(scope(), 'descriptive-session');
const current = (uid, student, token) => state.user?.uid === uid && state.studentId === student && epoch === token;
const opt = (values, selected) => values.map(([id, label]) => `<option value="${e(id)}" ${String(id) === String(selected) ? 'selected' : ''}>${e(label)}</option>`).join('');
const disabled = () => state.busy ? 'disabled' : '';
function save() {
  if (state.session && !writeStored(storage, key(), state.session)) throw Error('Brak miejsca na lokalny zapis. Nie zamykaj strony.');
}
function restore() {
  const value = readStored(storage, key(), null);
  state.session = value?.scope === scope() && value?.version === REVIEW_VERSION && Array.isArray(value.exam?.questions) && value.exam.questions.length <= 30 && value.answers && typeof value.answers === 'object' ? value : null;
}
function render() {
  let body = !state.ready ? '<p>Wczytywanie konta...</p>' : !state.user ? '<p>Zaloguj si\u0119 w zak\u0142adce Konto na stronie g\u0142\u00f3wnej.</p><button data-action="login">Zaloguj przez Google</button>' :
    `<label>Profil ucznia<select id="student" ${disabled()}>${opt(state.students.map(s => [s.studentId, s.displayName]), state.studentId)}</select></label>`;
  if (state.user && !state.students.length && state.ready) body += '<p>Dodaj najpierw profil ucznia w zak\u0142adce Konto.</p>';
  if (state.studentId && !state.session) body += `<section class="panel"><form id="generate"><label>Konkurs<select name="contest">${opt(contests.map(c => [c.id, c.name]), 'puchacz')}</select></label><label>Klasa<input name="grade" type="number" min="1" max="8" value="3" required></label><label>Etap Puchacza<select name="stage">${opt(['1','2','3'].map(x => [x, x]), '1')}</select></label><label>Zakres<select name="mode">${opt([['short','5 zada\u0144'],['ten','10 zada\u0144'],['full','Pe\u0142na d\u0142ugo\u015b\u0107 treningu']], 'short')}</select></label><label>Odpowiedzi<select name="type">${opt([['open_reasoning','Wynik i uzasadnienie'],['short_text','Tylko wynik, w\u0142asnymi s\u0142owami']], 'open_reasoning')}</select></label><label>Generator<select name="generator">${opt([['ai','AI z matrycą Sources'],['local','Lokalny skończony bank (OMJ)']], 'ai')}</select></label><p>Autorski trening, nie oficjalny arkusz konkursowy. AI generuje zadania, a potem dwa wywo\u0142ania oceniaj\u0105 odpowiedzi. Generowanie i ocena zu\u017cywaj\u0105 limit AI.</p><button class="button primary" ${disabled()}>Wygeneruj trening</button></form></section>`;
  const s = state.session;
  if (s) {
    body += `<p class="notice">${s.exam.profile.scoring === 'omj_open' ? 'OMJ — treningowe przybliżenie skali źródłowej: 3 pkt za pełne poprawne rozwiązanie, 1 pkt za istotny poprawny postęp, 0 pkt za sam wynik bez poprawnego uzasadnienia.' : s.exam.questions[0].type === 'open_reasoning' ? 'Rubryka treningowa: 50% za wynik, 50% za uzasadnienie; niepełne poprawne rozumowanie daje połowę jego części.' : 'Oceniany jest sens końcowej odpowiedzi, nie brzmienie zdania.'} Nie jest to oficjalna punktacja konkursowa. Wynik nie trafia do rankingu.</p>`;
    if (s.result) body += `<h2>Wynik: ${s.result.totalPoints} / ${s.result.maxPoints} pkt</h2><p>${s.result.correctCount} poprawnych, ${s.result.partialCount} cz\u0119\u015bciowych, ${s.result.wrongCount} b\u0142\u0119dnych, ${s.result.skippedCount} pomini\u0119tych.</p>`;
    body += s.exam.questions.map((q, i) => {
      const row = s.result?.details[i];
      return `<section class="panel"><h2>Zadanie ${i + 1}</h2><p>${e(q.prompt)}</p>${row ? `<p><strong>${row.skipped ? 'Pomini\u0119te' : row.correct ? 'Poprawna odpowied\u017a' : row.partial ? 'Cz\u0119\u015bciowo poprawna' : 'B\u0142\u0119dna'}: ${row.points} pkt</strong></p><p>Twoja odpowied\u017a: ${e(s.answers[q.id] || '')}</p><p>Odpowied\u017a wzorcowa: ${e(q.correct)}</p><p>${e(row.feedback)}</p><details><summary>Rozwi\u0105zanie</summary><p>${e(q.explanation)}</p></details>` : `<label>Twoja odpowied\u017a<textarea data-answer="${e(q.id)}" rows="5" maxlength="8000" ${disabled()}>${e(s.answers[q.id] || '')}</textarea></label>`}</section>`;
    }).join('');
    body += s.result ? `<button class="button" data-action="print">Arkusz do PDF / druku</button><button class="button" data-action="solutions">Rozwi\u0105zania PDF / druk</button><button class="button" data-action="new">Nowy trening</button>` :
      `<p>Przed ocen\u0105 zapytamy o zgod\u0119 na wys\u0142anie tre\u015bci zada\u0144 i odpowiedzi do Google AI. Nie wpisuj danych osobowych.</p><button class="button primary" data-action="assess" ${disabled()}>Oce\u0144 odpowiedzi z AI</button>`;
  }
  root.innerHTML = `<header><h1>MatKonkurs: trening opisowy</h1><a href="/">Powr\u00f3t: konkursy, konto i historia</a></header><p role="status" class="notice">${e(state.message)}</p>${memoryOnly ? '<p class="notice">Pami\u0119\u0107 przegl\u0105darki jest niedost\u0119pna. Nie zamykaj ani nie od\u015bwie\u017caj tej karty: lokalne odpowiedzi znikn\u0105.</p>' : ''}${body}${HUSK_MARK}<button type="button" data-statystyki>Ustawienia statystyk</button>`;
}
function operation(work) {
  if (state.busy) return;
  const uid = state.user?.uid, student = state.studentId, token = epoch;
  state.busy = true; render();
  const isCurrent = () => current(uid, student, token);
  const progress = text => { if (isCurrent()) { state.message = text; render(); } };
  Promise.resolve().then(() => work({ isCurrent, progress, uid, student })).catch(error => {
    if (isCurrent()) state.message = error?.message || 'Operacja nie powiod\u0142a si\u0119. Odpowiedzi zachowano.';
  }).finally(() => { if (isCurrent()) { state.busy = false; render(); } });
}
async function record(s, uid, student, isCurrent) {
  const r = s.result, p = s.exam.profile;
  // v1 history has no partialCount. Preserve its not-fully-correct count contract;
  // detailed practice results distinguish partials on this screen and in local session.
  const payload = { schemaVersion: '1.0', attemptId: s.exam.id, studentId: student, testId: s.exam.id,
    rankingKey: { schemaVersion: '1.0', contestId: p.contestId, editionId: p.editionId, grade: p.grade,
      category: p.category, stage: p.stage, mode: s.exam.mode, scoringModel: p.scoring === 'omj_open' ? 'omj_open-' + REVIEW_VERSION : REVIEW_VERSION, profileVersion: p.profileVersion },
    startPoints: 0, earnedPoints: r.earnedPoints, totalPoints: r.totalPoints, maxPoints: r.maxPoints, percentage: r.percentage,
    correctCount: r.correctCount, wrongCount: r.wrongCount + r.partialCount, skippedCount: r.skippedCount, totalQuestions: r.totalQuestions,
    durationSeconds: Math.max(0, Math.floor((s.finishedAt - s.startedAt) / 1000)), completedAt: new Date(s.finishedAt).toISOString(),
    isDemoOffline: s.exam.isDemoOffline, rankingEligible: false, source: 'shared-v1' };
  if (!isCurrent()) return;
  const historyKey = storageKey(uid, 'history'), pendingKey = storageKey(uid, 'pending');
  if (!writeStored(storage, historyKey, mergeHistory([payload], readStored(storage, historyKey, []))) ||
      !writeStored(storage, pendingKey, mergeHistory([payload], readStored(storage, pendingKey, [])))) throw Error('Wynik widoczny, lecz zapis lokalnej historii si\u0119 nie uda\u0142. Nie zamykaj strony.');
  try {
    await cloud.saveAttempt(payload, uid);
    if (!isCurrent()) return;
    writeStored(storage, pendingKey, readStored(storage, pendingKey, []).filter(x => x.attemptId !== payload.attemptId));
    state.message = 'Ocena zako\u0144czona. Podsumowanie zapisano na koncie; szczeg\u00f3\u0142y pozostaj\u0105 na tym urz\u0105dzeniu.';
  } catch {
    if (isCurrent()) state.message = 'Ocena zako\u0144czona. Wynik zapisano lokalnie w kolejce. Pon\u00f3w synchronizacj\u0119 w Historii na stronie g\u0142\u00f3wnej.';
  }
}
root.addEventListener('input', event => {
  const id = event.target.dataset.answer;
  if (!id || state.busy || !state.session || state.session.result) return;
  state.session.answers[id] = event.target.value.slice(0, 8000);
  try { save(); } catch (error) { state.message = error.message; root.querySelector('[role=status]').textContent = state.message; }
});
root.addEventListener('change', event => {
  if (event.target.id === 'student' && !state.busy) {
    epoch++; state.studentId = event.target.value; restore(); state.message = ''; render();
  }
});
root.addEventListener('submit', event => {
  if (event.target.id !== 'generate') return;
  event.preventDefault(); const f = new FormData(event.target);
  const contestId = String(f.get('contest')), grade = Number(f.get('grade')), mode = String(f.get('mode')), type = String(f.get('type')), generator = String(f.get('generator') || 'ai');
  operation(async ({ isCurrent, progress }) => {
    const omjOpen = contestId === 'omj';
    if (omjOpen && type !== 'open_reasoning') throw Error('Zadania otwarte OMJ wymagają odpowiedzi z uzasadnieniem.');
    if (generator === 'local' && !omjOpen) throw Error('Lokalny bank odpowiedzi opisowych jest obecnie dostępny dla OMJ.');
    if (generator === 'ai') { const reason = ai.unavailableReason(); if (reason) throw Error(reason); }
    let exam = createExam({ contestId, grade, mode, stage: contestId === 'puchacz' ? String(f.get('stage')) : omjOpen ? 'open' : '1' });
    const recentKey = storageKey(scope(), 'descriptive-recent');
    if (omjOpen) {
      exam = generator === 'local' ? commitOmj(exam, scope(), storage) :
        await ai.generate(exam, { isCurrent, progress, recent: readStored(storage, recentKey, []) });
    } else {
      exam = { ...exam, startPoints: 0, maxPoints: exam.questions.length, profile: { ...exam.profile, type: 'numeric', scoring: 'unit' },
        questions: exam.questions.map(q => ({ ...q, type: 'numeric', options: [], correct: q.numericCorrect ?? q.correct, points: 1 })) };
      exam = await ai.generate(exam, { isCurrent, progress, recent: readStored(storage, recentKey, []) });
    }
    if (!isCurrent()) return;
    exam.questions = exam.questions.map(q => ({ ...q, type, correct: String(q.correct), options: [],
      prompt: q.prompt + (type === 'open_reasoning' && !q.prompt.toLowerCase().includes('wykaż') && !q.prompt.toLowerCase().includes('udowodnij') ? ' Zapisz wynik i wyjaśnij, jak go otrzymano.' : '') }));
    exam.profile.profileVersion += '-' + REVIEW_VERSION;
    exam.profile.notice += exam.profile.scoring === 'omj_open'
      ? ' Treningowe przybliżenie źródłowej skali 3/1/0; AI nie zastępuje jury OMJ.'
      : type === 'open_reasoning' ? ' Rubryka treningowa: 50% za wynik i 50% za uzasadnienie.' : ' Oceniamy sens odpowiedzi, nie jej doslowne brzmienie.';
    exam.mode = 'descriptive-' + mode;
    state.session = { version: REVIEW_VERSION, scope: scope(), exam, answers: {}, startedAt: Date.now(), finishedAt: null, result: null };
    writeStored(storage, recentKey, exam.questions.map(q => q.prompt)); save(); state.message = memoryOnly ? 'Arkusz gotowy. Odpowiedzi pozostaj\u0105 tylko w tej otwartej karcie.' : 'Arkusz gotowy. Odpowiedzi s\u0105 zapisywane lokalnie.';
  });
});
root.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action || state.busy) return;
  if (action === 'login') return operation(() => cloud.loginGoogle());
  if (action === 'new') { state.session = null; writeStored(storage, key(), null); return render(); }
  if (action === 'print' || action === 'solutions') { try { openPrint(state.session, action === 'solutions'); } catch (error) { state.message = error.message; render(); } return; }
  if (action !== 'assess' || !state.session || state.session.result) return;
  if (!confirm('Wys\u0142a\u0107 tre\u015bci zada\u0144 i odpowiedzi do Google AI w celu oceny? Nie wysy\u0142amy pseudonimu ani identyfikatora profilu. Operacja zu\u017cywa limit AI.')) return;
  try { save(); } catch (error) { state.message = error.message; render(); return; }
  operation(async ({ isCurrent, progress, uid, student }) => {
    const s = state.session;
    const result = await ai.review(s.exam, { ...s.answers }, { isCurrent, progress });
    if (!isCurrent()) return;
    s.result = result; s.finishedAt = Date.now(); save();
    await record(s, uid, student, isCurrent);
  });
});
cloud.watchUser(async user => {
  const token = ++epoch;
  state.user = user; state.students = []; state.studentId = ''; state.session = null; state.busy = false; state.ready = !user; state.message = ''; render();
  if (!user) return;
  try {
    const students = await cloud.listStudents();
    if (token !== epoch) return;
    state.students = students; state.studentId = students[0]?.studentId || ''; restore();
  } catch (error) { if (token === epoch) state.message = cloud.friendlyError(error); }
  if (token === epoch) { state.ready = true; render(); }
});
render();
