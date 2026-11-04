// WP-16: WWW client for the backend "Mistrz Gry" Callable (gameMasterV1).
// Offered only for a finished server attempt; the chat is kept in memory,
// never written to autosave, and every model reply is escaped on render.
import {escapeHtml as e} from './print.js';

export const GAME_MASTER_CALLABLE = 'gameMasterV1';
const MESSAGES = {
  not_available: 'Mistrz Gry jest dostępny tylko po zakończeniu arkusza.',
  limit_reached: 'Wykorzystano limit rozmów dla tego arkusza.',
  retry: 'Mistrz Gry nie przygotował poprawnej odpowiedzi. Spróbuj zapytać inaczej.'
};

/** Returns {ok:true, reply, skills} or {ok:false, message}; never throws on server data. */
export async function askGameMaster(session, message, call) {
  if (session?.status !== 'finished') return {ok: false, message: MESSAGES.not_available};
  const text = typeof message === 'string' ? message.trim() : '';
  if (!text || text.length > 1000) return {ok: false, message: 'Napisz pytanie (najwyżej 1000 znaków).'};
  let out;
  try { out = await call({schemaVersion: '1.0', attemptId: session.attemptId, message: text}); }
  catch { return {ok: false, message: 'Mistrz Gry jest teraz niedostępny. Spróbuj ponownie.'}; }
  if (out?.schemaVersion !== '1.0') return {ok: false, message: MESSAGES.retry};
  if (out.status !== 'ok') return {ok: false, message: MESSAGES[out.status] ?? MESSAGES.retry};
  const skills = new Set(session.publicTest.questions.map(q => q.skill));
  if (typeof out.reply !== 'string' || !out.reply.trim() || out.reply.length > 2000 ||
      !Array.isArray(out.suggestedSkills) || out.suggestedSkills.some(s => !skills.has(s)))
    return {ok: false, message: MESSAGES.retry};
  return {ok: true, reply: out.reply, skills: out.suggestedSkills};
}

export function renderGameMasterPanel(session, chat, busy) {
  if (session?.status !== 'finished') return '';
  const rows = chat.map(m => `<p class="${m.from === 'pupil' ? 'muted' : ''}"><strong>${m.from === 'pupil' ? 'Ty' : 'Mistrz Gry'}:</strong> ${e(m.text)}${m.skills?.length ? `<br><span class="muted">Do treningu: ${m.skills.map(e).join(', ')}</span>` : ''}</p>`).join('');
  return `<section class="panel"><h2>Mistrz Gry</h2><p class="muted">Zapytaj o swoje błędy w tym arkuszu. AI może się mylić; nie zmienia wyniku.</p>${rows}
  <form id="gm-form"><label>Twoje pytanie<textarea id="gm-message" rows="3" maxlength="1000" required></textarea></label><button class="button primary" ${busy ? 'disabled' : ''}>Zapytaj</button></form></section>`;
}
