# WP-15 — sesja WWW dla papieru backendu (stan faktyczny)

`web/src/server-session.js` (nie jest jeszcze podpięty w `main.js`; Callable WP-08 nie jest wdrożony):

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
