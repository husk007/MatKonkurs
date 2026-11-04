# WP-18 — Offline/PWA (stan faktyczny)

- `web/public/sw.js` — service worker app-shell (`matkonkurs-shell-v1`). Zapisuje w cache **tylko**
  same-origin `GET` bez parametrów: dokument shell (`/`, `/index.html`, nawigacje — network-first z
  powrotem do zapisanego shell offline) i haszowane pliki Vite `/assets/*.{js,css,svg,woff,woff2}`
  (cache-first). Każde inne żądanie — Firebase Auth/Firestore/Functions, AI, cross-origin, `POST`,
  zapytania z `?` — omija service worker i nigdy nie trafia do cache, więc answer key, rozwiązania,
  wyniki i dane kont nie są cache'owane. Aktywacja usuwa starsze cache `matkonkurs-*`.
- Rejestracja tylko w buildzie produkcyjnym (`import.meta.env.PROD`).
- `main.js` rozróżnia online/offline (`navigator.onLine` + zdarzenia). Offline: komunikat i jawne
  ograniczenia — działa lokalny bank treningowy i zapisane arkusze; generowanie AI, arkusze serwerowe,
  zakończenie arkusza serwerowego, ranking i synchronizacja wymagają sieci (odpowiedzi arkusza
  serwerowego zostają w autosave).
- Synchronizacja: istniejąca kolejka `pending` (idempotentna po tożsamości próby) wysyła się po
  zdarzeniu `online`; zakończenie arkusza serwerowego jest idempotentne po stronie backendu (WP-08).

Dowody: `web/src/service-worker.test.js` (prawdziwy `sw.js` w piaskownicy `vm`), `npm run check:local`
PASS, Playwright/Chromium na buildzie: rejestracja SW, cache tylko shell, przeładowanie offline
działa, komunikat offline, lokalny trening startuje offline, brak błędów JS.
