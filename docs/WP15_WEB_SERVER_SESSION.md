# WP-15 — sesja WWW dla papieru backendu (stan faktyczny)

`web/src/server-session.js` (Callable WP-08 i generatora nie są jeszcze wdrożone):

- `newServerSession({publicTest, attemptId, scope})` przyjmuje wyłącznie `PublicTest v1` z backendu
  (`isDemoOffline:false`); każde pole prywatne na dowolnej głębokości (lista i kanonizacja jak
  `shared/generator-protocol.mjs`) odrzuca papier. W stanie/autosave nie ma klucza odpowiedzi.
- `setServerAnswer` zapisuje odpowiedź jako ciąg w formacie scorera backendu: `single_choice` = ID
  opcji, `multiple_choice` = posortowane `A,C` (`NONE` tylko Olimpus), `true_false_statements` =
  `a:T,b:N,c:T`, `numeric` ≤ 100 znaków, odpowiedzi otwarte jako tekst. Zakończona próba jest tylko do odczytu.
- `restoreServerSession(raw, scope)` — odświeżenie strony nie gubi odpowiedzi; odrzuca obcy zakres,
  nieznane pytania, pola prywatne przed zakończeniem i niespójny „finished” (suma, total, liczniki).
- `finishServerSession(session, callAttempt)` — `submit` + `finish` przez Callable WP-08; brak
  lokalnej punktacji. `expired` nie wywołuje `finish` (bez fałszywego zera), awaria → `unavailable`
  (odpowiedzi zostają), sfałszowany wynik → `rejected`; `awaiting_review` czeka na ocenę otwartych.
- `serverSheetHtml(session, {withSolutions})` — warstwa eksportu druku/PDF sama wymusza granicę:
  rozwiązania tylko dla `finished` z rozwiązaniami z backendu; tekst jest escapowany.

Testy: `web/src/server-session.test.js` (4; pełna ścieżka z prawdziwym serwisem
`backend/src/attempt-evaluation.mjs`), poziom OFFLINE.

## Podpięcie w aplikacji (za flagą)

- `web/src/firebase.js`: `serverPapersEnabled` = `VITE_SERVER_PAPERS_ENABLED === 'true'` (domyślnie
  **wyłączone**); `callServer(name, payload)` dopuszcza tylko `generatePublicTestV1` i
  `attemptEvaluationV1`, wymaga zalogowania; App Check dołącza SDK.
- `web/src/server-quiz-view.js`: widoki `server-quiz`/`server-result` dla wszystkich `formatId`
  (wybór, wielokrotny wybór z „Żadna z A–D” tylko dla Olimpusa, prawda/fałsz z częściowymi
  decyzjami, liczba, krótki tekst, pole tekstowe dla odpowiedzi otwartej), grafiki przez
  `renderVisual`; papier z grafiką, której nie da się narysować, nie jest rozpoczynany.
- `web/src/main.js`: opcja „Arkusz serwerowy” tylko przy włączonej fladze i zalogowanym koncie;
  generowanie przez `invokeWebGenerator` (kontrola sesji konta), `start` próby, autosave pod
  `server-session`, timer z autozakończeniem w terminie backendu, druk/PDF przez `serverSheetHtml`.
  Zmiana konta czyści sesję serwerową z widoku.

Dowody: `cd web && npm ci && npm run check:local` (lint AST + typecheck + 597 testów + build Vite) PASS
lokalnie; smoke Playwright/Chromium buildu (domyślnie flaga wyłączona: brak błędów JS, opcja ukryta,
lokalny trening startuje). Ścieżka z włączoną flagą nie była uruchomiona na żywym Firebase.
