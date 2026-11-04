# WP-16 — AI „Mistrz Gry” (stan faktyczny, bez deployu)

Moduł `backend/src/game-master.mjs`:

- `createGameMasterService({ai, loadSession, loadPublicTest, loadAnswerKey, consumeTurn})` → `ask({ownerUid,
  attemptId, message})`. Działa **tylko** dla sesji `attemptSessions` właściciela w stanie `finished`; dla
  `active`/`awaiting_review`, obcego właściciela lub braku testu/klucza zwraca `not_available` bez
  wywołania modelu (brak kanału obejścia izolacji answer key w aktywnym teście).
- Kontekst modelu (`gameMasterContext`): treści zadań i opcje, odpowiedzi ucznia, wynik i punkty każdego
  zadania, odpowiedź i rozwiązanie wzorcowe oraz powód dystraktora wybranej opcji — wyłącznie tej
  próby. **Bez** rubryk, `ownerUid`, `studentId`, `testId`, `attemptId` i danych innych użytkowników.
- Przypięty model `gemini-3.8-flash`; wiadomość dziecka (≤ 1000 znaków) jest niezaufanym polem
  `pupilMessage`. Odpowiedź `{reply ≤ 2000, suggestedSkills ≤ 3}`; umiejętność spoza arkusza, dodatkowe pole
  lub obcięta odpowiedź → `retry` (nic nie jest pokazywane). Błędy dostawcy są sanityzowane.
- Limit `GAME_MASTER_MAX_TURNS = 20` na próbę: transakcyjny licznik `gameMasterTurns` w dokumencie
  `attemptSessions` z fence `accountDeletionJobs` (`createFirestoreGameMasterPorts`).
- `createGameMasterCallable` — niezarejestrowana fabryka v2 (`enforceAppCheck`, Auth, żądanie dokładnie
  `{schemaVersion:'1.0', attemptId, message}`).

Testy: `backend/test/game-master.test.mjs` (4; sesja z prawdziwego serwisu WP-08), poziom OFFLINE.

## WWW

`web/src/game-master-client.js` — panel na ekranie wyniku arkusza serwerowego (za flagą
`VITE_SERVER_PAPERS_ENABLED`), Callable `gameMasterV1` przez `callServer`. Rozmowa tylko w pamięci
(nie trafia do autosave), czyszczona przy zmianie konta/profilu/arkusza, każda odpowiedź escapowana;
nieprawidłowa odpowiedź serwera (np. umiejętność spoza arkusza) nie jest pokazywana.
