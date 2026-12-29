import './style.css';
import { isShellRoute, renderPrimaryNavigation, renderUtilityLinks } from './platform-shell.ts';
import { contests, profileFor, createExam, rankingKey } from './questions.js';
import { storageKey, readStored, writeStored, newSession, selectAnswer, finishSession, toAttempt, restoreSession, mergeHistory, summary } from './session.js';
import * as cloud from './firebase.js';
import * as ai from './ai.js';
import { synchronizeAccount } from './cloud-utils.js';
import { escapeHtml as e, openPrint, openBatchPrint } from './print.js';
import { generateUniquePapers, MIN_BULK_COUNT, MAX_BULK_COUNT } from './bulk-papers.js';
import { renderVisual } from './visual.js';
import { presentHistoryScore } from './history-score-text.js';
import { withoutAttemptIdentity } from './attempt-identity.js';
import { selectConfirmedStudent } from './student-roster-confirmation.js';
import { resolveTestConfiguration, practiceConfigurationForRequest } from './test-configuration.js';
import { approvedCalibrationNotice } from './approved-practice-profile.js';
import { newServerSession, setServerAnswer, restoreServerSession, finishServerSession, serverSheetHtml } from './server-session.js';
import { renderServerQuiz, renderServerResult, serverPaperRenderable, composeStatements } from './server-quiz-view.js';
import { prepareWebGeneratorRequest, invokeWebGenerator } from './generator-contract.ts';
import { HUSK_MARK } from './husk-mark.js';
import { askGameMaster, renderGameMasterPanel, GAME_MASTER_CALLABLE } from './game-master-client.js';
import { changeRankingPublication, renderRankingPanel, RANKING_PUBLICATION_CALLABLE } from './ranking-publication-client.js';
import { renderSourceImportPanel, importSourceFile, importSourceUrl, metadataFromForm, confirmSourceDraft } from './source-import-client.js';
const app = document.querySelector('#app');
let store;
try { store = window.localStorage; }
catch { const memory = new Map(); store = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }; }
const state = { view: 'home', user: null, students: [], studentsStatus: 'loading', studentId: 'guest', scope: 'guest', authReady: false,
  contest: 'leon', grade: 3, stage: '1', mode: 'full', difficulty: 'mixed', source: 'local', session: null, serverSession: null, gameMasterChat: [], online: navigator.onLine !== false, history: [], busy: false, message: '',
  cloudStatus: 'local', profiles: [], libraryState: 'loading', rankings: [], rankKey: null, diagnostic: null, analysis: null, sourceDraft: null, bulkCount: 10, bulkBatch: null,
  settings: readStored(store, 'matkonkurs-settings-v2', { largeText: false, timer: false }) };
let authEpoch = 0, syncing = null;
const button = (action, label, primary = false) => `<button class="button ${primary ? 'primary' : 'secondary'}" data-action="${action}" ${state.busy ? 'disabled' : ''}>${label}</button>`;
const options = (items, selected) => items.map(([v, label]) => `<option value="${e(v)}" ${String(v) === String(selected) ? 'selected' : ''}>${e(label)}</option>`).join('');
const dataFor = kind => storageKey(state.user?.uid || 'guest', kind);
const scopeFor = () => state.user ? `${state.user.uid}:${state.studentId}` : 'guest';
const validContext = (uid, epoch) => state.user?.uid === uid && authEpoch === epoch;
function restore() {
  state.scope = scopeFor(); state.gameMasterChat = [];
  state.session = restoreSession(readStored(store, storageKey(state.scope, 'session'), null), state.scope);
  state.serverSession = cloud.serverPapersEnabled && state.user
    ? restoreServerSession(readStored(store, storageKey(state.scope, 'server-session'), null), state.scope) : null;
  const rows = readStored(store, dataFor('history'), []);
  state.history = mergeHistory(Array.isArray(rows) ? rows : [], []);
}
function persist() {
  if (state.session && !writeStored(store, storageKey(state.scope, 'session'), state.session)) state.message = 'Nie mo\u017cna zapisa\u0107 sesji na tym urz\u0105dzeniu. Nie zamykaj karty przed zako\u0144czeniem.';
  // Server papers: autosave holds only the public paper and answers (no answer key).
  if (state.serverSession && !writeStored(store, storageKey(state.scope, 'server-session'), state.serverSession)) state.message = 'Nie mo\u017cna zapisa\u0107 sesji na tym urz\u0105dzeniu. Nie zamykaj karty przed zako\u0144czeniem.';
}
const historyForStudent = () => state.history.filter(x => x.studentId === state.studentId);
function profileSelect() {
  if (!state.user) return '<p class="muted">Trening go\u015bcia jest zapisywany tylko na tym urz\u0105dzeniu. Zaloguj si\u0119, aby zapisywa\u0107 post\u0119py na koncie.</p>';
  if (state.studentsStatus === 'loading') return '<p role="status">Wczytywanie profili uczni\u00f3w...</p>';
  if (state.studentsStatus === 'error') return `<div class="notice">Nie uda\u0142o si\u0119 odczyta\u0107 profili. Nie oznacza to usuni\u0119cia danych. ${button('sync', 'Pon\u00f3w odczyt')}</div>`;
  if (!state.students.length) return `<div class="notice">Konto jest zalogowane. Dodaj pierwszy profil ucznia, aby zapisywa\u0107 jego post\u0119py. ${button('account', 'Dodaj profil ucznia')}</div>`;
  return `<label>Profil ucznia<select id="student-select" ${state.busy ? 'disabled' : ''}>${options(state.students.map(s => [s.studentId, s.displayName]), state.studentId)}</select></label>`;
}
function home() {
  const contest = contests.find(c => c.id === state.contest), p = profileFor(state.contest, state.grade, state.stage);
  return `<section class="hero"><p class="eyebrow">Trenuj we w\u0142asnym tempie</p><h1>Matematyka na dobry start</h1><p>Wybierz konkurs, klas\u0119 i spos\u00f3b tworzenia arkusza.</p></section>${profileSelect()}
  <section class="panel"><div class="form-grid">
  <label>Konkurs<select id="contest">${options(contests.map(c => [c.id, c.name]), state.contest)}</select></label>
  <label>Klasa<select id="grade">${options(contest.grades.map(g => [g, `Klasa ${g}`]), state.grade)}</select></label>
  ${state.contest === 'puchacz' ? `<label>Etap<select id="stage">${options(['1', '2', '3'].map(s => [s, `Etap ${s}`]), state.stage)}</select></label>` : ''}
  ${state.contest === 'olimpus' ? `<label>Sesja<select id="stage">${options([['1', 'Sesja jesienna'], ['zima', 'Sesja zimowa']], state.stage)}</select></label>` : ''}
  <label>D\u0142ugo\u015b\u0107<select id="mode">${options([['short', 'Do 5 zada\u0144'], ['ten', 'Do 10 zada\u0144'], ['full', `Pe\u0142na d\u0142ugo\u015b\u0107: ${p.count} zada\u0144`]], state.mode)}</select></label>
  <label>Trudność<select id="difficulty">${options(state.contest === 'puchacz'
    ? [['mixed', 'Mieszana (lokalny profil treningowy)']]
    : [['mixed', 'Mieszana (1–5)'], [1, '1 — łatwiejsza'], [2, '2'], [3, '3'], [4, '4'], [5, '5 — trudniejsza']], state.difficulty)}</select></label>
  <label>Generator<select id="source">${options([['local', 'Lokalny bank treningowy'], ['ai', 'Nowe zadania AI (online)'], ...(cloud.serverPapersEnabled && state.user ? [['server', 'Arkusz serwerowy (ocena na serwerze)']] : [])], state.source)}</select></label></div>
  <p class="muted">Kategoria: ${e(p.category)} · Etap: ${e(p.stage)} · Wersja profilu treningowego: ${e(p.profileVersion)}. Poziom trudności jest celem treningu, nie gwarancją poziomu konkursowego.</p>
  <p class="muted">${e(p.notice)}</p>
  ${state.source === 'ai' ? `<p class="notice">Nowe zadania tworzy Firebase AI Logic, a osobne wywo\u0142anie sprawdza odpowiedzi i j\u0119zyk. AI mo\u017ce si\u0119 myli\u0107. To trening, nie ranking centralny. Wysy\u0142amy klas\u0119 i parametry arkusza, bez imienia ucznia. Wywo\u0142ania zu\u017cywaj\u0105 limit AI.</p><p>${e(ai.unavailableReason())}</p>` : ''}
  ${state.online ? '' : '<p class="notice">Jesteś offline. Działa lokalny bank treningowy i zapisane arkusze; nowe zadania AI, arkusze serwerowe, ranking i synchronizacja wymagają internetu. Wyniki zsynchronizują się po powrocie sieci.</p>'}
  <div class="actions">${button('start', state.source === 'ai' ? 'Wygeneruj arkusz AI' : 'Rozpocznij trening', true)}${state.serverSession ? button('server-resume', state.serverSession.status === 'finished' ? 'Wynik arkusza serwerowego' : 'Wzn\u00f3w arkusz serwerowy') : ''}${state.session ? button('resume', state.session.finishedAt === null ? 'Wzn\u00f3w arkusz' : 'Ostatni wynik') : ''}</div></section>
  ${state.source === 'local' ? `<section class="panel"><h2>Drukowanie wielu arkuszy</h2><p class="muted">Dla nauczyciela lub opiekuna: od razu kilka r\u00f3\u017cnych, niepowtarzaj\u0105cych si\u0119 arkuszy tej samej konkurencji i klasy do wydrukowania. Nie zapisuje si\u0119 w historii ucznia. Najpierw \u201eGeneruj\u201d dla uczni\u00f3w, potem \u201eKlucz odpowiedzi\u201d \u2014 dotyczy dok\u0142adnie tej samej partii.</p>
  <label>Liczba arkuszy (od ${MIN_BULK_COUNT} do ${MAX_BULK_COUNT})<input type="number" id="bulk-count" min="${MIN_BULK_COUNT}" max="${MAX_BULK_COUNT}" value="${state.bulkCount}" ${state.busy ? 'disabled' : ''}></label>
  <div class="actions">${button('bulk-print', `Generuj ${state.bulkCount} arkuszy (PDF)`, true)}${button('bulk-key', 'Pobierz klucz odpowiedzi (PDF)')}</div></section>` : ''}`;
}
function quiz() {
  const s = state.session; if (!s) return '<p>Najpierw utw\u00f3rz arkusz.</p>';
  const q = s.exam.questions[s.index], answer = s.answers[q.id];
  let controls;
  if (q.type === 'numeric') controls = `<label>Twoja odpowied\u017a<input id="numeric" inputmode="decimal" maxlength="100" value="${e(answer ?? '')}" autocomplete="off"></label>`;
  else if (q.type === 'tf') controls = q.options.map((text, i) => `<label class="statement">${e(text)}<select data-tf="${i}">${options([['', 'Wybierz'], ['T', 'Prawda'], ['N', 'Fa\u0142sz']], answer?.[i] || '')}</select></label>`).join('');
  else if (q.type === 'multi') {
    const explicitNone = answer === 'NONE', hasNoneOption = ['olimpus', 'fenek'].includes(s.exam.profile.contestId);
    controls = `<fieldset class="answers"><legend>${hasNoneOption ? 'Zaznacz wszystkie poprawne A-D. Brak zaznaczenia oznacza wstrzymanie się od pytania (0 pkt).' : 'Zaznacz wszystkie poprawne odpowiedzi.'}</legend>${q.options.map((v, i) => `<label class="answer"><input type="checkbox" data-multi="${i}" ${Array.isArray(answer) && answer.includes(i) ? 'checked' : ''}><strong>${String.fromCharCode(65 + i)}</strong><span>${e(v)}</span></label>`).join('')}${hasNoneOption ? `<button type="button" class="answer ${explicitNone ? 'active' : ''}" data-none="1" aria-pressed="${explicitNone}"><strong>Ø</strong><span>Żadna z A-D nie jest poprawna</span></button>` : ''}</fieldset>`;
  }
  else controls = q.options.map((v, i) => `<button class="answer ${String(answer) === String(v) ? 'active' : ''}" data-answer="${e(v)}" aria-pressed="${String(answer) === String(v)}"><strong>${String.fromCharCode(65 + i)}</strong><span>${e(v)}</span></button>`).join('');
  return `<div class="flow-top">${button('home', '\u2190 Konkursy')}<span>${e(s.exam.profile.contestId)} \u00b7 Klasa ${s.exam.profile.grade}</span></div>
  <div class="progress"><span style="width:${100 * s.index / s.exam.questions.length}%"></span></div>
  <section class="panel quiz"><p class="eyebrow">Zadanie ${s.index + 1} / ${s.exam.questions.length}</p><p id="timer" class="muted"></p><h2>${e(q.prompt)}</h2>${renderVisual(q.visual)}<div class="answers">${controls}</div>
  <div class="actions">${s.index ? button('previous', 'Wstecz') : ''}${button('clear', 'Wyczy\u015b\u0107 odpowied\u017a')}${button(s.index === s.exam.questions.length - 1 ? 'finish' : 'next', s.index === s.exam.questions.length - 1 ? 'Zobacz wynik' : 'Dalej', true)}</div></section>
  <div class="question-nav">${s.exam.questions.map((x, i) => `<button data-jump="${i}" class="${i === s.index ? 'active' : ''}" aria-label="Zadanie ${i + 1}">${i + 1}${s.answers[x.id] !== undefined ? ' \u2022' : ''}</button>`).join('')}</div><div class="actions">${button('print', 'Arkusz do PDF / druku')}</div><p class="muted">${e(s.exam.profile.notice)}</p>`;
}
function answerLabel(q, value, answerKey = false) {
  if (value === 'NONE') return 'żadna z A-D';
  if (answerKey && q.type === 'multi' && Array.isArray(value) && !value.length) return 'żadna z A-D';
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return 'brak odpowiedzi';
  return Array.isArray(value) ? q.type === 'tf' ? value.map(x => x || '?').join(', ') : value.map(i => String.fromCharCode(65 + i)).join(', ') : String(value);
}
function result() {
  const s = state.session; if (!s || s.finishedAt === null) return '<p>Najpierw zako\u0144cz arkusz.</p>';
  return `<h1>Tw\u00f3j wynik</h1><p class="score">${e(s.result.totalPoints)} <span>/ ${e(s.result.maxPoints)} pkt</span></p><p>${s.result.correctCount} poprawnych odpowiedzi; ${s.result.skippedCount} pomini\u0119tych.</p><p class="notice">${e(s.exam.profile.notice)}</p>
  <div class="actions">${button('home', 'Kolejny trening', true)}${button('print', 'Arkusz PDF / druk')}${button('solutions', 'Rozwi\u0105zania PDF / druk')}</div>
  ${s.exam.questions.map((q, i) => { const row = s.result.details[i]; return `<section class="panel"><p class="eyebrow">Zadanie ${i + 1} \u00b7 ${row.correct ? 'poprawnie' : row.skipped ? 'pomini\u0119te' : 'sprawd\u017a rozwi\u0105zanie'}</p><h2>${e(q.prompt)}</h2>${renderVisual(q.visual)}<p>Twoja odpowied\u017a: <strong>${e(answerLabel(q, row.answer))}</strong></p><p>Poprawna odpowied\u017a: <strong>${e(answerLabel(q, q.correct, true))}</strong></p><p>${e(q.explanation)}</p></section>`; }).join('')}`;
}
function history() {
  const rows = historyForStudent(), stats = summary(rows);
  const averageText = stats.counted ? `${stats.average.toFixed(0)}%` : '—';
  const bestText = stats.counted ? `${stats.best.toFixed(0)}%` : '—';
  return `<h1>Historia i post\u0119py</h1>${profileSelect()}<p class="muted">Synchronizowane s\u0105 podsumowania (ostatnie 500 na konto). Szczeg\u00f3\u0142owe rozwi\u0105zania ostatniego arkusza pozostaj\u0105 na tym urz\u0105dzeniu. Status: <span id="sync-status">${e(state.cloudStatus)}</span>.</p>
  ${cloud.historyReadMode === 'owner-only' ? '<p class="notice">Historia zosta\u0142a odczytana w trybie zast\u0119pczym, bez indeksu z\u0142o\u017conego. Indeks mo\u017ce jeszcze si\u0119 budowa\u0107.</p>' : ''}
  <div class="stats"><div>Arkusze<strong>${stats.total}</strong></div><div>\u015arednia<strong>${averageText}</strong></div><div>Najlepszy wynik<strong>${bestText}</strong></div></div>
  <p class="muted">To prywatny przegl\u0105d trening\u00f3w. Wynik\u00f3w r\u00f3\u017cnych konkurs\u00f3w i tryb\u00f3w nie nale\u017cy por\u00f3wnywa\u0107 jak jednego rankingu.</p>
  ${stats.invalidCount ? `<p class="notice">${stats.invalidCount} zapisanych wyników ma niespójną punktację. Rekordy zachowano, ale nie uwzględniono ich w średniej i najlepszym wyniku.</p>` : ''}
  <div class="actions">${state.user ? button('sync', 'Synchronizuj teraz') : ''}${button('export', 'Pobierz kopi\u0119 historii JSON')}</div>
  ${rows.length ? rows.map(row => `<section class="panel"><h2>${e(row.rankingKey.contestId)} \u00b7 Klasa ${e(row.rankingKey.grade)}</h2><p>${e(new Date(row.completedAt).toLocaleString('pl-PL'))} \u00b7 ${e(presentHistoryScore(row))}</p><p class="muted">${row.isDemoOffline ? 'Trening lokalny' : 'Trening AI'} \u00b7 profil ${e(row.rankingKey.profileVersion)} \u00b7 punktacja ${e(row.rankingKey.scoringModel)} \u00b7 bez rankingu centralnego</p><button class="button" data-delete="${e(row.attemptId)}" ${state.busy ? 'disabled' : ''}>Usu\u0144 ten wynik</button></section>`).join('') : '<section class="panel">Nie ma jeszcze uko\u0144czonych arkuszy dla tego profilu.</section>'}`;
}
function account() {
  if (!state.user) return `<h1>Konto rodzica</h1><p>Dzieci mog\u0105 korzysta\u0107 z profili na Twoim koncie. U\u017cywaj pseudonim\u00f3w, bez nazwisk i danych szko\u0142y.</p>
  <section class="panel">${button('google', 'Zaloguj przez Google', true)}<form id="auth-form"><label>E-mail<input type="email" name="email" required autocomplete="email"></label><label>Has\u0142o<input type="password" name="password" autocomplete="current-password" minlength="6"></label><div class="actions"><button class="button primary" name="login" ${state.busy ? 'disabled' : ''}>Zaloguj</button><button class="button" name="register" ${state.busy ? 'disabled' : ''}>Za\u0142\u00f3\u017c konto</button><button class="button" name="reset" ${state.busy ? 'disabled' : ''}>Resetuj has\u0142o</button></div></form></section>`;
  return `<h1>Konto i profile uczni\u00f3w</h1><p>${e(state.user.email || 'Zalogowano')}</p>${profileSelect()}<section class="panel"><h2>Dodaj profil ucznia</h2><form id="student-form"><label>Pseudonim<input name="name" maxlength="80" required autocomplete="off"></label><button class="button primary" ${state.busy ? 'disabled' : ''}>Zapisz profil</button></form></section>
  ${state.students.map(s => `<section class="panel"><strong>${e(s.displayName)}</strong> <button class="button" data-rename="${e(s.studentId)}" ${state.busy ? 'disabled' : ''}>Zmie\u0144 pseudonim</button></section>`).join('')}<div class="actions">${button('logout', 'Wyloguj')}${button('sync', 'Od\u015bwie\u017c profile')}</div>`;
}
function settings() {
  return `<h1>Ustawienia</h1><section class="panel"><label class="check"><input type="checkbox" id="large-text" ${state.settings.largeText ? 'checked' : ''}>Wi\u0119kszy tekst</label><label class="check"><input type="checkbox" id="timer-setting" ${state.settings.timer ? 'checked' : ''}>Limit czasu dla nowych arkuszy</label></section>
  <section class="panel"><h2>Narzędzia opiekuna</h2><p>Diagnostyka Firebase i AI, import plików PDF oraz dodatkowe matryce konkursów są poza głównym treningiem ucznia.</p><button type="button" class="button" data-nav="tools" ${state.busy ? 'disabled' : ''}>Otwórz narzędzia</button></section>`;
}
function tools() {
  return `<div class="flow-top"><button type="button" class="button" data-nav="settings">← Ustawienia</button></div><h1>Narzędzia opiekuna</h1><p class="notice">Dodatkowe funkcje techniczne. Pliki źródłowe pozostają prywatne; publikacja do wspólnej biblioteki nie jest tutaj dostępna.</p>
  <section class="panel"><h2>Firebase i AI</h2><p>Projekt: ${e(cloud.firebaseApp?.options?.projectId || 'brak konfiguracji')} \u00b7 baza: ${e(cloud.databaseId)}</p><p>${e(ai.unavailableReason() || 'AI skonfigurowane w aplikacji. Test poni\u017cej sprawdza rzeczywiste po\u0142\u0105czenie.')}</p><p class="muted">Test AI wykonuje jedno kr\u00f3tkie wywo\u0142anie modelu, bez danych ucznia.</p><div class="actions">${button('diagnostics', 'Sprawd\u017a baz\u0119 i App Check')}${button('probe-ai', 'Sprawd\u017a po\u0142\u0105czenie AI')}</div>${state.diagnostic ? `<pre style="white-space:pre-wrap;overflow-wrap:anywhere">${e(JSON.stringify(state.diagnostic, null, 2))}</pre>` : ''}</section>
  <section class="panel"><h2>Analiza arkusza PDF przez AI</h2><p>Dodaj pusty arkusz bez danych dzieci (do 10 MB). Po potwierdzeniu plik zostanie przes\u0142any do us\u0142ugi Google AI. Nie jest publikowany ani zapisywany w bazie aplikacji. Zapisujemy wy\u0142\u0105cznie potwierdzone metadane, lokalnie na tym urz\u0105dzeniu.</p>
  <form id="pdf-form"><label>Plik PDF<input type="file" name="pdf" accept="application/pdf,.pdf" required></label><button class="button primary" ${state.busy ? 'disabled' : ''}>Przeanalizuj PDF</button></form>
  ${state.analysis ? `<p>Propozycja AI wymaga sprawdzenia. Pewno\u015b\u0107 modelu nie jest gwarancj\u0105.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${e(JSON.stringify(state.analysis, null, 2))}</pre><div class="actions">${button('confirm-reference', 'Potwierd\u017a metadane')}${button('discard-reference', 'Odrzu\u0107')}</div>` : ''}</section>
  <section class="panel"><h2>Wsp\u00f3lna biblioteka</h2><p>Stan: ${e(state.libraryState)}; potwierdzone profile: ${state.profiles.length}.</p><p class="muted">Import z adresu internetowego, publiczne udost\u0119pnianie profili z WWW i pe\u0142na historia Android \u2194 WWW pozostaj\u0105 do wdro\u017cenia.</p></section>
  ${renderSourceImportPanel({enabled:cloud.sourceImportEnabled, signedIn:!!state.user, online:state.online, busy:state.busy, draft:state.sourceDraft})}
  ${renderUtilityLinks()}`;
}
function rankings() {
  const keys = [...new Map(state.history.map(r => [JSON.stringify(r.rankingKey), r.rankingKey])).values()];
  return `<h1>Ranking centralny</h1><p class="notice">Ranking przyjmuje tylko wyniki ocenione przez zaufany serwer. Trening lokalny i obecny trening AI nie s\u0105 do niego wysy\u0142ane. Publikowanie takich wynik\u00f3w wymaga jeszcze backendu.</p>
  ${keys.length ? `<label>Por\u00f3wnywalna grupa<select id="ranking-key">${options(keys.map(k => [JSON.stringify(k), `${k.contestId}, klasa ${k.grade}, ${k.mode}, ${k.profileVersion}`]), state.rankKey ? JSON.stringify(state.rankKey) : JSON.stringify(keys[0]))}</select></label>${button('load-ranking', 'Odczytaj ranking')}` : '<p>Brak grup do wy\u015bwietlenia. Najpierw uko\u0144cz arkusz.</p>'}
  ${state.rankings.map((r, i) => `<section class="panel">${i + 1}. ${e(r.displayName || 'Ucze\u0144')} \u2014 ${e(r.percentage)}%</section>`).join('')}`;
}
function openServerPrint(session, withSolutions) {
  const html = serverSheetHtml(session, {withSolutions});
  const win = window.open('', '_blank');
  if (!win) throw Error('Przegl\u0105darka zablokowa\u0142a nowe okno. Zezw\u00f3l na nie i spr\u00f3buj ponownie.');
  win.opener = null; win.document.open();
  win.document.write(`<!doctype html><html lang="pl"><meta charset="utf-8"><title>Arkusz</title><body><button id="print-button">Drukuj / zapisz PDF</button>${html}</body></html>`);
  win.document.close();
  win.document.getElementById('print-button').addEventListener('click', () => win.print());
}
function navigate(view) { persist(); state.view = view; state.message = ''; render(); window.scrollTo(0, 0); }
function render() {
  document.documentElement.classList.toggle('large-text', !!state.settings.largeText);
  const views = { home, quiz, result, history, account, settings, tools, rankings,
    'server-quiz': () => state.serverSession ? renderServerQuiz(state.serverSession, button) : '<p>Najpierw utw\u00f3rz arkusz.</p>',
    'server-result': () => renderServerResult(state.serverSession, button) + renderRankingPanel(state.serverSession, button) + renderGameMasterPanel(state.serverSession, state.gameMasterChat, state.busy) };
  app.innerHTML = `<div class="shell"><header><a class="brand" href="#" data-nav="home">Mat<span>Konkurs</span></a>${renderPrimaryNavigation(state.view, state.busy)}</header><main aria-busy="${state.busy}"><div class="message" role="status" aria-live="polite">${e(state.message)}</div>${views[state.view]()}</main><footer><strong>MatKonkurs</strong><p>Autorskie materia\u0142y treningowe. To nie s\u0105 oficjalne arkusze konkurs\u00f3w.</p>${HUSK_MARK}<button type="button" data-statystyki>Ustawienia statystyk</button></footer></div>`;
  if (state.busy) app.querySelectorAll('input, select, button').forEach(el => { el.disabled = true; });
  if (!state.authReady) app.querySelector('[data-action="start"]')?.setAttribute('disabled', '');
  app.querySelectorAll('[data-nav]').forEach(el => el.onclick = ev => { ev.preventDefault(); if (!state.busy && isShellRoute(el.dataset.nav)) navigate(el.dataset.nav); });
  app.querySelectorAll('[data-action]').forEach(el => el.onclick = () => runAction(el.dataset.action));
  app.querySelector('#student-select')?.addEventListener('change', ev => { persist(); state.studentId = ev.target.value; writeStored(store, dataFor('selected'), state.studentId); restore(); render(); });
  app.querySelector('#bulk-count')?.addEventListener('change', ev => { state.bulkCount = Math.min(MAX_BULK_COUNT, Math.max(MIN_BULK_COUNT, Math.round(Number(ev.target.value)) || state.bulkCount)); render(); });
  for (const id of ['contest', 'grade', 'stage', 'mode', 'difficulty', 'source']) app.querySelector('#' + id)?.addEventListener('change', ev => {
    state[id] = id === 'grade' ? Number(ev.target.value) : id === 'difficulty' && ev.target.value !== 'mixed' ? Number(ev.target.value) : ev.target.value;
    if (id === 'contest') { const c = contests.find(x => x.id === state.contest); if (!c.grades.includes(state.grade)) state.grade = c.grades[0]; state.stage = '1'; if (state.contest === 'puchacz') state.difficulty = 'mixed'; }
    render();
  });
  const q = state.view === 'quiz' ? state.session?.exam.questions[state.session.index] : null;
  if (q) {
    const save = value => { selectAnswer(state.session, q.id, value); persist(); };
    app.querySelector('#numeric')?.addEventListener('input', ev => save(ev.target.value));
    app.querySelectorAll('[data-answer]').forEach(el => el.onclick = () => { save(el.dataset.answer); render(); });
    app.querySelectorAll('[data-multi]').forEach(el => el.onchange = () => { save([...app.querySelectorAll('[data-multi]:checked')].map(x => Number(x.dataset.multi))); render(); });
    app.querySelector('[data-none]')?.addEventListener('click', () => { save(state.session.answers[q.id] === 'NONE' ? [] : 'NONE'); render(); });
    app.querySelectorAll('[data-tf]').forEach(el => el.onchange = () => save([...app.querySelectorAll('[data-tf]')].map(x => x.value)));
    app.querySelectorAll('[data-jump]').forEach(el => el.onclick = () => { state.session.index = Number(el.dataset.jump); persist(); render(); });
  }
  const sq = state.view === 'server-quiz' && state.serverSession?.status === 'active'
    ? state.serverSession.publicTest.questions[state.serverSession.index] : null;
  if (sq) {
    const save = value => { if (setServerAnswer(state.serverSession, sq.id, value)) persist(); };
    app.querySelector('#server-text')?.addEventListener('input', ev => save(ev.target.value));
    app.querySelectorAll('[data-server-choice]').forEach(el => el.onclick = () => { save(el.dataset.serverChoice); render(); });
    app.querySelectorAll('[data-server-multi]').forEach(el => el.onchange = () => { save([...app.querySelectorAll('[data-server-multi]:checked')].map(x => x.dataset.serverMulti).join(',')); render(); });
    app.querySelector('[data-server-none]')?.addEventListener('click', () => { save(state.serverSession.answers[sq.id] === 'NONE' ? '' : 'NONE'); render(); });
    app.querySelectorAll('[data-server-tf]').forEach(el => el.onchange = () => save(composeStatements(Object.fromEntries([...app.querySelectorAll('[data-server-tf]')].map(x => [x.dataset.serverTf, x.value])))));
  }
  app.querySelectorAll('[data-server-jump]').forEach(el => el.onclick = () => { state.serverSession.index = Number(el.dataset.serverJump); persist(); render(); });
  app.querySelector('#gm-form')?.addEventListener('submit', ev => { ev.preventDefault();
    const s = state.serverSession, message = app.querySelector('#gm-message')?.value ?? '';
    runAsync(async () => {
      const uid = state.user?.uid, epoch = authEpoch;
      const out = await askGameMaster(s, message, payload => cloud.callServer(GAME_MASTER_CALLABLE, payload));
      if (!validContext(uid, epoch) || state.serverSession !== s) return;
      if (out.ok) state.gameMasterChat = [...state.gameMasterChat, {from: 'pupil', text: message.trim()},
        {from: 'tutor', text: out.reply, skills: out.skills}].slice(-20);
      else state.message = out.message;
    });
  });
  app.querySelector('#auth-form')?.addEventListener('submit', ev => { ev.preventDefault(); const form = new FormData(ev.target), action = ev.submitter?.name || 'login';
    runAsync(async () => { const email = String(form.get('email')).trim(), password = String(form.get('password') || ''); if (action === 'reset') { await cloud.resetPassword(email); state.message = 'Sprawd\u017a skrzynk\u0119 e-mail, je\u015bli konto istnieje.'; } else if (action === 'register') { await cloud.registerEmail(email, password); state.message = 'Konto utworzone. Sprawd\u017a wiadomo\u015b\u0107 potwierdzaj\u0105c\u0105 e-mail.'; } else await cloud.loginEmail(email, password); });
  });
  app.querySelector('#student-form')?.addEventListener('submit', ev => { ev.preventDefault(); const name = new FormData(ev.target).get('name'); runAsync(async () => {
    const uid = state.user.uid, epoch = authEpoch;
    const saved = await cloud.saveStudent(name);
    if (!validContext(uid, epoch)) return;
    await refreshStudents(uid, epoch, saved, true);
    if (validContext(uid, epoch)) state.message = 'Profil potwierdzony. Możesz rozpocząć trening.';
  }); });
  app.querySelectorAll('[data-rename]').forEach(el => el.onclick = () => {
    const student = state.students.find(s => s.studentId === el.dataset.rename);
    if (!student) return;
    const name = prompt('Nowy pseudonim', student.displayName);
    if (name === null) return;
    runAsync(async () => {
      const uid = state.user.uid, epoch = authEpoch;
      const saved = await cloud.saveStudent(name, student);
      if (!validContext(uid, epoch)) return;
      await refreshStudents(uid, epoch, saved);
    });
  });
  app.querySelectorAll('[data-delete]').forEach(el => el.onclick = () => { if (confirm('Usun\u0105\u0107 ten wynik z historii?')) runAsync(() => deleteAttempt(el.dataset.delete, state.studentId)); });
  for (const [id, key] of [['large-text', 'largeText'], ['timer-setting', 'timer']]) app.querySelector('#' + id)?.addEventListener('change', ev => { state.settings[key] = ev.target.checked; writeStored(store, 'matkonkurs-settings-v2', state.settings); render(); });
  app.querySelector('#pdf-form')?.addEventListener('submit', ev => { ev.preventDefault(); const file = new FormData(ev.target).get('pdf'); if (!confirm('Wyślesz ten PDF do Google AI. Użyj pustego arkusza bez danych uczniów. Kontynuować?')) return; runAsync(async () => { const uid = state.user?.uid, epoch = authEpoch; const analysis = await ai.analyze(file); if (validContext(uid, epoch)) state.analysis = analysis; }); });
  const sourceReady = () => cloud.sourceImportEnabled && !!state.user && state.online && state.view === 'tools';
  const sourceRequestId = () => {
    if (!globalThis.crypto?.randomUUID) throw Error('Bezpieczny identyfikator importu jest niedostępny.');
    return globalThis.crypto.randomUUID();
  };
  app.querySelector('#source-file-form')?.addEventListener('submit', ev => {
    ev.preventDefault();
    if (!sourceReady()) return;
    const file = new FormData(ev.currentTarget).get('pdf');
    if (!confirm('Wyślesz pusty PDF do prywatnego importera AI. Nie dołączaj danych dzieci. Kontynuować?')) return;
    const uid = state.user.uid, epoch = authEpoch;
    runAsync(async () => {
      const draft = await importSourceFile(file, {call: cloud.callSourceImport, requestId: sourceRequestId()});
      if (validContext(uid, epoch) && state.view === 'tools') {
        state.sourceDraft = draft; state.message = 'Szkic gotowy. Sprawdź metadane przed zatwierdzeniem.';
      }
    });
  });
  app.querySelector('#source-url-form')?.addEventListener('submit', ev => {
    ev.preventDefault();
    if (!sourceReady()) return;
    const url = new FormData(ev.currentTarget).get('sourceUrl');
    if (!confirm('Serwer pobierze PDF z podanego adresu HTTPS do prywatnej analizy. Kontynuować?')) return;
    const uid = state.user.uid, epoch = authEpoch;
    runAsync(async () => {
      const draft = await importSourceUrl(url, {call: cloud.callSourceImport, requestId: sourceRequestId()});
      if (validContext(uid, epoch) && state.view === 'tools') {
        state.sourceDraft = draft; state.message = 'Szkic gotowy. Sprawdź metadane przed zatwierdzeniem.';
      }
    });
  });
  app.querySelector('#source-review-form')?.addEventListener('submit', ev => {
    ev.preventDefault();
    if (!sourceReady() || !state.sourceDraft || state.sourceDraft.status === 'confirmed') return;
    const fields = new FormData(ev.currentTarget), draft = state.sourceDraft;
    const uid = state.user.uid, epoch = authEpoch;
    runAsync(async () => {
      const metadata = metadataFromForm(fields);
      const updated = await confirmSourceDraft(draft, metadata, cloud.callSourceImport);
      if (validContext(uid, epoch) && state.view === 'tools' && state.sourceDraft === draft) {
        state.sourceDraft = updated;
        state.message = 'Metadane potwierdzone. Profil nie został opublikowany.';
      }
    });
  });
}
async function runAsync(fn) {
  if (state.busy) return;
  state.busy = true; state.message = ''; render();
  try { await fn(); } catch (error) { state.message = cloud.friendlyError(error); }
  finally { state.busy = false; render(); }
}
async function refreshStudents(uid = state.user?.uid, epoch = authEpoch, confirmation = null, selectWritten = false) {
  try {
    const students = await cloud.listStudents();
    if (!validContext(uid, epoch)) return;
    // A write is visible only after an owner-scoped SERVER roster read.
    const selected = selectConfirmedStudent(students, {
      ownerUid: uid, currentId: state.studentId,
      storedId: readStored(store, dataFor('selected'), ''),
      confirmation, selectWritten
    });
    if (!validContext(uid, epoch)) return;
    persist();
    state.students = students; state.studentsStatus = 'ready';
    state.studentId = selected;
    writeStored(store, dataFor('selected'), selected);
    restore();
  } catch (error) {
    if (validContext(uid, epoch)) {
      state.studentsStatus = 'error';
      state.cloudStatus = 'błąd odczytu profili';
    }
    throw error;
  }
}
async function sync() {
  if (!state.user) return;
  const uid = state.user.uid, epoch = authEpoch;
  if (syncing?.uid === uid && syncing.epoch === epoch) return syncing.promise;
  const key = storageKey(uid, 'pending');
  const record = { uid, epoch, promise: null }; syncing = record;
  record.promise = synchronizeAccount({
    isCurrent: () => validContext(uid, epoch), pending: () => { const rows = readStored(store, key, []); return Array.isArray(rows) ? rows : []; },
    save: row => cloud.saveAttempt(row, uid),
    acknowledge: row => { const rows = readStored(store, key, []); writeStored(store, key, withoutAttemptIdentity(rows, row)); },
    load: () => cloud.loadHistory(),
    merge: remote => { state.history = mergeHistory(state.history, remote); writeStored(store, storageKey(uid, 'history'), state.history); },
    status: text => { state.cloudStatus = text; }
  });
  try { return await record.promise; } finally { if (syncing === record) syncing = null; }
}
function finish() {
  const s = state.session; if (!s || s.finishedAt !== null) return;
  finishSession(s); persist(); const row = toAttempt(s, state.studentId);
  state.history = mergeHistory(state.history, [row]); writeStored(store, dataFor('history'), state.history);
  if (state.user) { const key = dataFor('pending'), rows = readStored(store, key, []); writeStored(store, key, mergeHistory(Array.isArray(rows) ? rows : [], [row])); sync().catch(error => { state.message = cloud.friendlyError(error); }).finally(render); }
  navigate('result');
}
async function deleteAttempt(id, studentId) {
  const uid = state.user?.uid, epoch = authEpoch;
  const identity = { attemptId: id, studentId };
  if (state.user) {
    if (syncing?.uid === uid) await syncing.promise.catch(() => {});
    if (!validContext(uid, epoch)) return;
    await cloud.removeAttempt(id, studentId); if (!validContext(uid, epoch)) return;
    const key = dataFor('pending'); writeStored(store, key, withoutAttemptIdentity(readStored(store, key, []), identity));
  }
  state.history = withoutAttemptIdentity(state.history, identity); writeStored(store, dataFor('history'), state.history);
}
function runAction(action) {
  if (state.busy) return;
  if (action === 'start' && !state.authReady) return;
  if (['home', 'account'].includes(action)) return navigate(action);
  if (action === 'resume') return navigate(state.session?.finishedAt === null ? 'quiz' : 'result');
  if (action === 'clear') { delete state.session.answers[state.session.exam.questions[state.session.index].id]; persist(); return render(); }
  if (action === 'next' || action === 'previous') { state.session.index += action === 'next' ? 1 : -1; persist(); render(); return window.scrollTo(0, 0); }
  if (action === 'finish') return finish();
  if (action === 'server-resume') return navigate(state.serverSession?.status === 'finished' ? 'server-result' : 'server-quiz');
  if (action === 'server-clear' && state.serverSession) { setServerAnswer(state.serverSession, state.serverSession.publicTest.questions[state.serverSession.index].id, ''); persist(); return render(); }
  if ((action === 'server-next' || action === 'server-previous') && state.serverSession) { state.serverSession.index += action === 'server-next' ? 1 : -1; persist(); render(); return window.scrollTo(0, 0); }
  // Export layer re-checks the solutions boundary; window.open stays in the user gesture.
  if ((action === 'server-print' || action === 'server-solutions') && state.serverSession) { try { openServerPrint(state.serverSession, action === 'server-solutions'); } catch (error) { state.message = cloud.friendlyError(error); render(); } return; }
  // window.open must stay in the user gesture, before asynchronous work.
  if (action === 'print' || action === 'solutions') { try { openPrint(state.session, action === 'solutions'); } catch (error) { state.message = cloud.friendlyError(error); render(); } return; }
  if (action === 'bulk-print' || action === 'bulk-key') {
    // The answer key must match exactly the papers already handed to students, so 'bulk-key'
    // reuses the last 'bulk-print' batch instead of generating a fresh, different one.
    const signature = JSON.stringify([state.contest, state.grade, state.stage, state.mode, state.difficulty, state.bulkCount]);
    if (action === 'bulk-key') {
      if (!confirm('Plik b\u0119dzie zawiera\u0142 rozwi\u0105zania \u2014 nie rozdawaj go uczniom. Kontynuowa\u0107?')) return;
      if (!state.bulkBatch || state.bulkBatch.signature !== signature) {
        state.message = 'Najpierw wygeneruj arkusze przyciskiem \u201eGeneruj\u201d \u2014 klucz odpowiedzi dotyczy ostatnio wygenerowanej partii.';
        return render();
      }
      try { openBatchPrint(state.bulkBatch.exams, true); } catch (error) { state.message = cloud.friendlyError(error); render(); }
      return;
    }
    try {
      const config = resolveTestConfiguration({contestId: state.contest, grade: state.grade,
        stage: state.stage, mode: state.mode, difficulty: state.difficulty}, profileFor, contests);
      const { exams } = generateUniquePapers(config, state.bulkCount);
      state.bulkBatch = { signature, exams };
      openBatchPrint(exams, false);
    } catch (error) { state.message = cloud.friendlyError(error); render(); }
    return;
  }
  if (action === 'export') { const url = URL.createObjectURL(new Blob([JSON.stringify(historyForStudent(), null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = 'matkonkurs-historia.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return; }
  if (action === 'discard-reference') { state.analysis = null; return render(); }
  if (action === 'confirm-reference' && state.analysis) { writeStored(store, dataFor('reference'), state.analysis); state.analysis = null; state.message = 'Metadane zapisane lokalnie. Umiej\u0119tno\u015bci b\u0119d\u0105 u\u017cyte przy generowaniu AI dla zgodnego konkursu i klasy.'; return render(); }
  const selectedRanking = app.querySelector('#ranking-key')?.value;
  runAsync(async () => {
    // WP-18: explicit offline limits — only the local generator works without a network.
    if (!state.online && (['server-finish', 'server-rank-publish', 'server-rank-withdraw', 'sync', 'load-ranking'].includes(action) ||
        (action === 'start' && state.source !== 'local')))
      throw Error('Ta funkcja wymaga internetu. Offline możesz korzystać z lokalnego banku treningowego.');
    if (action === 'server-rank-publish' || action === 'server-rank-withdraw') {
      const s = state.serverSession, uid = state.user?.uid, epoch = authEpoch;
      if (action === 'server-rank-publish' && !confirm('Opublikowa\u0107 wynik w rankingu centralnym pod pseudonimem ucznia?')) return;
      const out = await changeRankingPublication(s, action === 'server-rank-publish' ? 'publish' : 'withdraw',
        payload => cloud.callServer(RANKING_PUBLICATION_CALLABLE, payload));
      if (!validContext(uid, epoch) || state.serverSession !== s) return;
      if (out.ok) { s.rankingPublished = out.published; persist(); }
      state.message = out.message;
    } else if (action === 'server-finish') {
      const s = state.serverSession, uid = state.user?.uid, epoch = authEpoch;
      if (!s) return;
      const status = await finishServerSession(s, payload => cloud.callServer('attemptEvaluationV1', payload));
      if (!validContext(uid, epoch) || state.serverSession !== s) return;
      persist();
      if (status === 'finished') { state.view = 'server-result'; window.scrollTo(0, 0); }
      else state.message = {awaiting_review: 'Test zako\u0144czony. Odpowiedzi otwarte czekaj\u0105 na ocen\u0119; sprawd\u017a ponownie p\u00f3\u017aniej.',
        expired: 'Czas arkusza min\u0105\u0142 i serwer nie przyj\u0105\u0142 odpowiedzi. Nie zapisano wyniku 0.',
        unavailable: 'Serwer jest teraz niedost\u0119pny. Odpowiedzi pozostaj\u0105 w arkuszu; spr\u00f3buj ponownie.',
        rejected: 'Serwer zwr\u00f3ci\u0142 nieprawid\u0142ow\u0105 ocen\u0119. Nie zapisano wyniku.'}[status] || '';
    } else if (action === 'start' && state.source === 'server') {
      if (!state.user || !state.studentId || state.studentsStatus !== 'ready') throw Error('Arkusz serwerowy wymaga zalogowania i wybranego profilu ucznia.');
      if (state.serverSession && state.serverSession.status !== 'finished' && !confirm('Zast\u0105pi\u0107 niezako\u0144czony arkusz serwerowy?')) return;
      const scope = state.scope, epoch = authEpoch, uid = state.user.uid;
      const isCurrent = () => state.scope === scope && validContext(uid, epoch);
      const config = resolveTestConfiguration({contestId: state.contest, grade: state.grade,
          stage: state.stage, mode: state.mode, difficulty: state.difficulty}, profileFor, contests);
      const projected = practiceConfigurationForRequest(config);
      const id = () => `web_${crypto.randomUUID().replaceAll('-', '')}`;
      const request = prepareWebGeneratorRequest({profile: projected.profile, mode: projected.mode,
        difficulty: projected.difficulty}, id());
      const response = await invokeWebGenerator(request, payload => cloud.callServer('generatePublicTestV1', payload), isCurrent);
      if (response.status !== 'ok') throw Error(response.error.retryable
        ? 'Serwer generatora jest chwilowo niedost\u0119pny. Mo\u017cesz u\u017cy\u0107 lokalnego banku treningowego.'
        : 'Serwer nie przygotowa\u0142 arkusza. Mo\u017cesz u\u017cy\u0107 lokalnego banku treningowego.');
      if (!serverPaperRenderable(response.publicTest)) throw Error('Arkusz zawiera grafik\u0119, kt\u00f3rej nie mo\u017cna wy\u015bwietli\u0107. U\u017cyj lokalnego banku treningowego.');
      const attemptId = id();
      const started = await cloud.callServer('attemptEvaluationV1', {schemaVersion: '1.0', action: 'start', attemptId, testId: response.publicTest.testId, studentId: state.studentId});
      if (!isCurrent()) return;
      if (started?.status !== 'active' || started.attemptId !== attemptId) throw Error('Serwer nie rozpocz\u0105\u0142 pr\u00f3by. Spr\u00f3buj ponownie.');
      state.serverSession = newServerSession({publicTest: response.publicTest, attemptId, scope}); state.gameMasterChat = [];
      persist(); state.view = 'server-quiz'; window.scrollTo(0, 0);
    } else if (action === 'start') {
      if (state.user && (!state.studentId || state.studentsStatus !== 'ready')) throw Error('Najpierw dodaj lub wybierz profil ucznia w zak\u0142adce Konto.');
      if (state.session?.finishedAt === null && !confirm('Zast\u0105pi\u0107 niezako\u0144czony arkusz?')) return;
      const scope = state.scope, epoch = authEpoch, uid = state.user?.uid;
      const recentKey = storageKey(scope, 'recent'), old = readStored(store, recentKey, []);
      const config = resolveTestConfiguration({contestId: state.contest, grade: state.grade,
          stage: state.stage, mode: state.mode, difficulty: state.difficulty}, profileFor, contests);
      const projected = practiceConfigurationForRequest(config);
      const calibration = await cloud.loadApprovedPracticeProfile(config);
      if (state.scope !== scope || !validContext(uid, epoch)) return;
      let exam = createExam({contestId: config.contestId, grade: config.grade, stage: config.stage,
        mode: config.mode, level: config.localLevel, recent: Array.isArray(old) ? old : []});
      // Never let a stale UI value or a second resolution mix incompatible profiles.
      if (exam.profile.profileVersion !== projected.profile.profileVersion ||
          exam.profile.editionId !== projected.profile.editionId ||
          exam.profile.category !== projected.profile.category ||
          exam.profile.stage !== projected.profile.stage) {
        throw new Error('Profil konkursu zmienił się. Wybierz konfigurację ponownie.');
      }
      exam = {...exam, difficulty: projected.difficulty};
      if (state.source === 'ai') {
        const reference = readStored(store, dataFor('reference'), null), recentPrompts = readStored(store, storageKey(scope, 'ai-recent'), []);
        exam = await ai.generate(exam, { reference: reference?.contestId === state.contest && reference.grades?.includes(state.grade) ? reference : null,
          recent: Array.isArray(recentPrompts) ? recentPrompts : [], isCurrent: () => state.scope === scope && validContext(uid, epoch),
          progress: text => { state.message = text; render(); } });
        if (state.scope !== scope || !validContext(uid, epoch)) return;
        writeStored(store, storageKey(scope, 'ai-recent'), [...(Array.isArray(recentPrompts) ? recentPrompts : []), ...exam.questions.map(q => q.prompt)].slice(-30));
      }
      state.session = newSession(exam, scope);
      if (state.settings.timer) state.session.deadline = state.session.startedAt + (state.mode === 'full' ? exam.profile.minutes : Math.max(15, exam.questions.length * 3)) * 60000;
      writeStored(store, recentKey, exam.questions.map(q => q.template)); persist(); state.view = 'quiz'; state.message = approvedCalibrationNotice(calibration); window.scrollTo(0, 0);
    } else if (action === 'google') await cloud.loginGoogle();
    else if (action === 'logout') await cloud.logout();
    else if (action === 'sync') { await refreshStudents(); await sync(); state.message = 'Odczyt profili i synchronizacja zako\u0144czone.'; }
    else if (action === 'diagnostics') { const uid = state.user?.uid, epoch = authEpoch, data = await cloud.diagnostics(); if (validContext(uid, epoch)) state.diagnostic = data; }
    else if (action === 'probe-ai') { const uid = state.user?.uid, epoch = authEpoch, message = await ai.probe(); if (validContext(uid, epoch)) state.message = message; }
    else if (action === 'load-ranking') { if (!selectedRanking) throw Error('Wybierz grup\u0119 rankingu.'); const uid = state.user?.uid, epoch = authEpoch; const key = JSON.parse(selectedRanking), rows = await cloud.loadRankings(key); if (validContext(uid, epoch)) { state.rankKey = key; state.rankings = rows; if (!rows.length) state.message = 'Brak wynik\u00f3w ocenionych przez serwer dla tej grupy.'; } }
  });
}
restore(); render();
cloud.watchUser(async user => {
  const epoch = ++authEpoch; persist(); state.user = user; state.authReady = true; state.students = []; state.studentsStatus = user ? 'loading' : 'ready';
  state.studentId = user ? '' : 'guest'; state.session = null; state.serverSession = null; state.gameMasterChat = []; state.rankings = []; state.rankKey = null; state.analysis = null; state.diagnostic = null; state.sourceDraft = null;
  state.cloudStatus = user ? 'wczytywanie' : 'local'; state.message = ''; if (['quiz', 'result', 'server-quiz', 'server-result'].includes(state.view)) state.view = 'home'; restore(); render();
  if (!user) return;
  try { await refreshStudents(user.uid, epoch); if (!validContext(user.uid, epoch)) return; await sync(); }
  catch (error) { if (!validContext(user.uid, epoch)) return; state.message = cloud.friendlyError(error); }
  if (validContext(user.uid, epoch)) render();
});
cloud.loadProfiles().then(data => { state.profiles = data.items; state.libraryState = data.state; if (state.view === 'tools') render(); });
window.addEventListener('offline', () => { state.online = false; render(); });
// App-shell cache only (public/sw.js); never registered in dev to avoid stale modules.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
window.addEventListener('online', () => { state.online = true; render(); if (state.user) sync().catch(error => { state.message = cloud.friendlyError(error); }).finally(render); });
window.addEventListener('beforeunload', persist);
let serverAutoFinish = null;
setInterval(() => {
  // Server paper: the backend deadline is authoritative (start + durationMinutes, 60 s grace).
  const ss = state.serverSession;
  if (ss?.status === 'active' && ss.publicTest.durationMinutes !== null && state.view === 'server-quiz') {
    const deadline = ss.startedAt + ss.publicTest.durationMinutes * 60000;
    if (Date.now() >= deadline) { if (serverAutoFinish !== ss.attemptId && !state.busy) { serverAutoFinish = ss.attemptId; runAction('server-finish'); } }
    else { const el = document.querySelector('#timer'); if (el) { const remaining = Math.ceil((deadline - Date.now()) / 1000); el.textContent = `Pozosta\u0142o: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`; } }
  }
  const s = state.session; if (!s || s.finishedAt !== null || !s.deadline) return;
  if (Date.now() >= s.deadline) return finish();
  const el = document.querySelector('#timer'); if (el) { const remaining = Math.ceil((s.deadline - Date.now()) / 1000); el.textContent = `Pozosta\u0142o: ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`; }
}, 1000);
