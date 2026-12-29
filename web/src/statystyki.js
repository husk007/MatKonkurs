// Statystyki odwiedzin (Google Analytics) po zgodzie. Tag działa w osobnej ramce statystyki.html,
// więc nie widzi zadań, odpowiedzi, profili uczniów ani danych konta.
const HOST = 'matkonkurs-wvxq.web.app';
const KLUCZ = 'husk-statystyki';

const STYL = `#statystyki-pytanie{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:640px;margin:auto;background:#fff;color:#1d2520;border:1px solid #cbd6cf;border-radius:12px;padding:14px 16px;box-shadow:0 6px 24px rgba(0,0,0,.18);font-size:.9rem}#statystyki-pytanie p{margin:0 0 10px}#statystyki-pytanie div{display:flex;gap:10px;flex-wrap:wrap}#statystyki-pytanie button{font:inherit;font-weight:700;min-height:44px;padding:10px 14px;border:1px solid #cbd6cf;border-radius:10px;background:#e7eee9;color:#183d29;cursor:pointer}button[data-statystyki]{display:block;margin:8px auto;background:none;border:0;padding:10px;color:inherit;font:inherit;font-size:13px;font-weight:400;text-decoration:underline;cursor:pointer}@media print{#statystyki-pytanie,button[data-statystyki]{display:none!important}}`;

export const naProdukcji = () => location.hostname === HOST;

export function licz(strona) {
  if (!naProdukcji() || document.getElementById('statystyki-ramka')) return;
  const f = document.createElement('iframe');
  f.id = 'statystyki-ramka';
  f.hidden = true;
  f.title = 'Statystyki';
  f.referrerPolicy = 'no-referrer';
  f.src = '/statystyki.html?strona=' + strona;
  document.body.append(f);
}

function decyzja(nowa) {
  try {
    if (nowa) localStorage.setItem(KLUCZ, nowa);
    return localStorage.getItem(KLUCZ);
  } catch { return null; }
}

function usunCiasteczka() {
  for (const c of document.cookie.split(';')) {
    const nazwa = c.split('=')[0].trim();
    if (!/^_ga(_|$)/.test(nazwa)) continue;
    for (const d of ['', '; domain=' + location.hostname]) document.cookie = nazwa + '=; path=/; max-age=0' + d;
  }
}

export function pokazPytanie(strona) {
  if (document.getElementById('statystyki-pytanie')) return;
  const p = document.createElement('div');
  p.id = 'statystyki-pytanie';
  p.setAttribute('role', 'region');
  p.setAttribute('aria-label', 'Zgoda na statystyki');
  p.innerHTML = `<p>Pytanie do rodzica lub nauczyciela: czy możemy liczyć odwiedziny przez Google Analytics (pliki cookie)? Nie przekazujemy wyników, pseudonimów ani danych konta.
    <a href="https://husk-labs.com/privacy/" target="_blank" rel="noopener">Prywatność</a></p>
    <div><button type="button" data-zgoda="nie">Nie zgadzam się</button><button type="button" data-zgoda="tak">Zgadzam się</button></div>`;
  p.addEventListener('click', (e) => {
    const wybor = e.target.closest('[data-zgoda]')?.dataset.zgoda;
    if (!wybor) return;
    decyzja(wybor);
    p.remove();
    if (wybor === 'tak') licz(strona);
    else if (document.getElementById('statystyki-ramka')) { document.getElementById('statystyki-ramka').remove(); usunCiasteczka(); }
    else usunCiasteczka();
  });
  document.body.append(p);
}

export function uruchomStatystyki(strona) {
  const styl = document.createElement('style');
  styl.textContent = STYL;
  document.head.append(styl);
  document.addEventListener('click', (e) => { if (e.target.closest('[data-statystyki]')) pokazPytanie(strona); });
  if (!naProdukcji()) return;
  const d = decyzja();
  if (d === 'tak') licz(strona);
  else if (d !== 'nie') pokazPytanie(strona);
}

const plik = typeof location === 'undefined' ? '' : location.pathname;
if (typeof document !== 'undefined') uruchomStatystyki(plik.endsWith('matrix.html') ? 'matryce' : plik.endsWith('descriptive.html') ? 'opisowe' : 'aplikacja');
