// WP-17: owner opt-in for publishing a FINISHED server-scored attempt in the
// central ranking (pseudonym + scores only), and withdrawal of that consent.
export const RANKING_PUBLICATION_CALLABLE = 'rankingPublicationV1';
const MESSAGES = {
  published: 'Wynik opublikowano w rankingu pod pseudonimem ucznia.',
  withdrawn: 'Wynik usunięto z rankingu.',
  not_published: 'Ten wynik nie był opublikowany.',
  not_eligible: 'Tego wyniku nie można opublikować (tylko zakończone arkusze serwerowe aktualnego profilu).'
};

export async function changeRankingPublication(session, action, call) {
  if (session?.status !== 'finished' || !['publish', 'withdraw'].includes(action))
    return {ok: false, message: MESSAGES.not_eligible};
  let out;
  try { out = await call({schemaVersion: '1.0', action, attemptId: session.attemptId}); }
  catch { return {ok: false, message: 'Ranking jest teraz niedostępny. Spróbuj ponownie.'}; }
  if (out?.schemaVersion !== '1.0' || !Object.hasOwn(MESSAGES, out.status))
    return {ok: false, message: 'Serwer zwrócił nieprawidłową odpowiedź.'};
  const published = out.status === 'published' ? true : ['withdrawn', 'not_published'].includes(out.status) ? false : null;
  return {ok: published !== null, published, message: MESSAGES[out.status]};
}

export function renderRankingPanel(session, button) {
  if (session?.status !== 'finished') return '';
  return `<section class="panel"><h2>Ranking centralny</h2><p class="muted">Publikacja jest dobrowolna. Widoczne będą tylko pseudonim ucznia, wynik i rodzaj arkusza. Zgodę można wycofać.</p>
  <div class="actions">${session.rankingPublished === true ? button('server-rank-withdraw', 'Usuń z rankingu') : button('server-rank-publish', 'Opublikuj w rankingu')}</div></section>`;
}
