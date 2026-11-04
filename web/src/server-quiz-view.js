// WP-15: HTML views for a backend paper (server-session.js). Pure string
// rendering so the DOM contract is unit-testable in Node. Before finish the
// markup is built only from the public paper and the pupil's own answers.
import {escapeHtml as e} from './print.js';
import {renderVisual} from './visual.js';

/** A paper is offered only when every graphic renders; never show a task without its image. */
export function serverPaperRenderable(paper) {
  try {
    return paper.questions.every(q => q.visual === null || renderVisual(q.visual) !== '');
  } catch { return false; }
}

const statementValue = (answer, id) => (answer ?? '').split(',').find(x => x.startsWith(`${id}:`))?.slice(2) ?? '';

/** Join per-statement selections into the canonical partial form (empty = no answer). */
export function composeStatements(values) {
  return ['a', 'b', 'c'].filter(id => values[id] === 'T' || values[id] === 'N').map(id => `${id}:${values[id]}`).join(',');
}

function controls(q, answer, scoringModel) {
  switch (q.formatId) {
    case 'single_choice':
      return q.options.map(o => `<button class="answer ${answer === o.id.toUpperCase() ? 'active' : ''}" data-server-choice="${e(o.id.toUpperCase())}" aria-pressed="${answer === o.id.toUpperCase()}"><strong>${e(o.id)}</strong><span>${e(o.text)}</span></button>`).join('');
    case 'multiple_choice': {
      const picked = new Set(answer && answer !== 'NONE' ? answer.split(',') : []);
      const none = scoringModel === 'olimpus'
        ? `<button class="button secondary ${answer === 'NONE' ? 'active' : ''}" data-server-none aria-pressed="${answer === 'NONE'}">Żadna z A–D</button>` : '';
      return `<fieldset class="answers"><legend>Zaznacz wszystkie poprawne odpowiedzi.</legend>${q.options.map(o => `<label class="answer"><input type="checkbox" data-server-multi="${e(o.id.toUpperCase())}" ${picked.has(o.id.toUpperCase()) ? 'checked' : ''}> <strong>${e(o.id)}</strong> ${e(o.text)}</label>`).join('')}</fieldset>${none}`;
    }
    case 'true_false_statements':
      return q.statements.map(st => {
        const v = statementValue(answer, st.id);
        return `<label class="statement">${e(st.id)}) ${e(st.text)}<select data-server-tf="${e(st.id)}"><option value="" ${v ? '' : 'selected'}>Wybierz</option><option value="T" ${v === 'T' ? 'selected' : ''}>Prawda</option><option value="N" ${v === 'N' ? 'selected' : ''}>Fałsz</option></select></label>`;
      }).join('');
    case 'numeric':
      return `<label>Twoja odpowiedź<input id="server-text" inputmode="decimal" maxlength="100" value="${e(answer ?? '')}" autocomplete="off"></label>`;
    case 'short_text':
      return `<label>Twoja odpowiedź<input id="server-text" maxlength="500" value="${e(answer ?? '')}" autocomplete="off"></label>`;
    case 'open_reasoning':
      return `<label>Rozwiązanie z uzasadnieniem<textarea id="server-text" rows="8" maxlength="2048">${e(answer ?? '')}</textarea></label><p class="muted">Odpowiedź otwartą oceni serwer po zakończeniu testu.</p>`;
    default:
      return '<p class="notice">Nieobsługiwany typ zadania.</p>';
  }
}

export function renderServerQuiz(session, button) {
  const paper = session.publicTest, q = paper.questions[session.index], n = paper.questions.length;
  const last = session.index === n - 1;
  const status = session.status === 'awaiting_review'
    ? '<p class="notice">Test zakończony. Odpowiedzi otwarte czekają na ocenę; rozwiązania pojawią się po ocenie.</p>' : '';
  return `<div class="flow-top">${button('home', '← Konkursy')}<span>${e(paper.contestId)} · Klasa ${e(paper.grade)} · arkusz serwerowy</span></div>${status}
  <div class="progress"><span style="width:${100 * session.index / n}%"></span></div>
  <section class="panel quiz"><p class="eyebrow">Zadanie ${session.index + 1} / ${n} · ${e(q.points)} pkt</p><p id="timer" class="muted"></p><h2>${e(q.prompt)}</h2>${q.visual === null ? '' : renderVisual(q.visual)}<div class="answers">${controls(q, session.answers[q.id], paper.scoringModel)}</div>
  <div class="actions">${session.index ? button('server-previous', 'Wstecz') : ''}${button('server-clear', 'Wyczyść odpowiedź')}${last ? button('server-finish', session.status === 'awaiting_review' ? 'Sprawdź ocenę' : 'Zakończ i oceń', true) : button('server-next', 'Dalej', true)}${button('server-print', 'Arkusz PDF / druk')}</div></section>
  <div class="question-nav">${paper.questions.map((x, i) => `<button data-server-jump="${i}" class="${i === session.index ? 'active' : ''}" aria-label="Zadanie ${i + 1}">${i + 1}${session.answers[x.id] !== undefined ? ' •' : ''}</button>`).join('')}</div>`;
}

const STATUS_LABEL = {correct: 'poprawnie', wrong: 'błędnie', partial: 'częściowo', skipped: 'pominięte'};

export function renderServerResult(session, button) {
  if (session?.status !== 'finished') return '<p>Najpierw zakończ arkusz.</p>';
  const r = session.result, solutions = new Map(session.solutions.map(s => [s.questionId, s]));
  return `<h1>Twój wynik</h1><p class="score">${e(r.totalPoints)} <span>/ ${e(r.maxPoints)} pkt</span></p><p>${e(r.correctCount)} poprawnych; ${e(r.skippedCount)} pominiętych. Ocenił serwer (${e(r.evaluationVersion)}${r.rubricVersion ? `, rubryka ${e(r.rubricVersion)}` : ''}).</p>
  <div class="actions">${button('home', 'Kolejny trening', true)}${button('server-print', 'Arkusz PDF / druk')}${button('server-solutions', 'Rozwiązania PDF / druk')}</div>
  ${session.publicTest.questions.map((q, i) => { const row = r.questions[i], s = solutions.get(q.id);
    return `<section class="panel"><p class="eyebrow">Zadanie ${i + 1} · ${STATUS_LABEL[row.status]} · ${e(row.pointsAwarded)} pkt</p><h2>${e(q.prompt)}</h2><p>Twoja odpowiedź: ${e(session.answers[q.id] ?? 'brak odpowiedzi')}</p><p><strong>Odpowiedź poprawna:</strong> ${e(s.correctAnswer)}</p><p>${e(s.solution)}</p>${s.distractorReason ? `<p class="muted">${e(s.distractorReason)}</p>` : ''}</section>`; }).join('')}`;
}
