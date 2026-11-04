# WP-08 — submit/finish/evaluate i rozdzielenie answer key (stan faktyczny)

Moduł: `backend/src/attempt-evaluation.mjs` (nieeksportowany jako Cloud Function; brak deployu).

- `createAttemptEvaluationService({store, loadPublicTest, loadAnswerKey, now})` — automat stanu próby
  `active → (awaiting_review) → finished` na transakcyjnym porcie `store.transact(attemptId, fn)`.
  - `start` zwraca wyłącznie `PublicTest`; `submit` scala odpowiedzi tylko w stanie `active` i przed
    `durationMinutes` + 60 s; po terminie zwraca `expired`, po zakończeniu bieżący status bez zmian.
  - Answer key jest ładowany **wyłącznie** w `finish`. Każda odpowiedź aktywnej próby przechodzi
    rekurencyjny audyt `assertNoAnswerKeyExposure` (te same nazwy pól co granica `PublicTest`).
  - `finish` jest idempotentny; po zakończeniu ujawnia `correctAnswer`, `solution` i powód dystraktora
    wybranej opcji. `rubric` nigdy nie opuszcza backendu.
  - Obcy właściciel / nieznana próba → `not_found` bez odczytu answer key.
- `scoreAttempt(...)` — deterministyczna punktacja zgodna z Android `DeterministicScorer`:
  `kangur`/`alfik` −¼ za błąd, `olimpus` multiple choice ±1 za literę A–D, `omj_test` prawda/fałsz
  3→1, 2→0,5 (jak w Androidzie liczone są też odpowiedzi częściowe, np. `a:T,b:N` bez `c`; etykiety
  i aliasy T/P/1/TAK, N/F/0/NIE; powtórzony lub nieznany identyfikator = 0 trafień); pominięcie (`""`/`BRAK`) = 0; wynik ≥ 0. Niepoprawny format multi-select jest
  odrzucany (`invalid`), a nie zgadywany.
- `short_text`/`open_reasoning` nie mają dopasowania tekstowego: wymagają recenzji
  `{schemaVersion, questionId, awardedPoints, maxPoints, rubricVersion, modelId, modelVersion,
  needsHumanReview}` z `rubricVersion` równym kluczowi. Bez niej (lub przy `needsHumanReview`)
  próba ma status `awaiting_review` i nie ujawnia rozwiązań. Pominięta odpowiedź otwarta nie
  wymaga oceny AI.

- Porty ładują `tests`/`privateAnswerKeys` tylko gdy `ownerUserId` jest właścicielem próby
  (inaczej `not_found`).

## Firestore i Callable (`backend/src/attempt-evaluation-firestore.mjs`)

- `createFirestoreAttemptEvaluationPorts({db})` — sesje w `attemptSessions` (patrz
  `docs/DATA_MODEL.md`), transakcja z fence `accountDeletionJobs`.
- `createAttemptEvaluationCallable({onCall, HttpsError, db})` — **niezarejestrowana** fabryka v2
  (`enforceAppCheck:true`); wymaga Auth i App Check; żądanie
  `{schemaVersion:'1.0', action:'start'|'submit'|'finish', attemptId, testId|responses}` z dokładnym
  zestawem pól. Klient **nie może** przesłać `openReviews`. Błąd walidacji → `invalid-argument`,
  pozostałe → neutralne `internal`.

## Ocena AI odpowiedzi otwartych (`backend/src/open-answer-review.mjs`)

- `createOpenAnswerReviewPort({ai})` — serwerowy port Google GenAI z przypiętym modelem
  `gemini-3.8-flash`, `temperature:0`, schematem JSON `{awardedPoints, confident}`. Wejście:
  treść zadania, rubryka, rozwiązanie wzorcowe i odpowiedź ucznia jako **niezaufane dane**.
- Recenzja ma `rubricVersion` klucza, `modelId` i `modelVersion` (z odpowiedzi dostawcy lub
  przypięty identyfikator). Niska pewność, wynik spoza `[0, maxPoints]`, nie-wielokrotność 0,5,
  obcięta/niepoprawna odpowiedź albo brak rubryki → `needsHumanReview:true` (bez wywołania AI
  przy braku rubryki). Błędy dostawcy są sanityzowane.
- `finish` wywołuje port tylko dla brakujących recenzji, **poza transakcją**, z dzierżawą
  `reviewLeaseUntilMs` (120 s) chroniącą przed podwójnym płatnym wywołaniem; drugi przebieg
  dopisuje wyłącznie brakujące recenzje. Recenzja `needsHumanReview` nie jest ponownie wysyłana
  do modelu — czeka na człowieka (narzędzie operatora poza zakresem repo).

Testy: `backend/test/attempt-evaluation.test.mjs`, `backend/test/attempt-evaluation-firestore.test.mjs`,
`backend/test/open-answer-review.test.mjs` (poziom OFFLINE, atrapy Firestore/GenAI).
Poza zakresem: eksport/deploy Callable, live Vertex, narzędzie recenzji człowieka, zapis
Attempt v1 do `attemptsV2` i przełączenie klientów Android/WWW (WP-11/WP-15).

## WP-16: wynik w tej samej domenie danych

- `start` wymaga `studentId` profilu ucznia należącego do właściciela (port `ownsStudent`); obcy
  profil → `not_found`. Żądanie Callable `start` ma pola `schemaVersion, action, attemptId, testId, studentId`.
- Przy przejściu do `finished` serwis buduje `Attempt v1` (`buildServerAttemptV1`, walidacja
  `shared/attempt-contract.mjs`; `source:'shared-v1'`, `isDemoOffline:false`, `rankingEligible:false`
  do WP-17; ocena z recenzją ma `scoringModel` = `<model>+<rubricVersion>`), a adapter Firestore w tej
  samej transakcji ponownie sprawdza właściciela ucznia i robi `create` dokumentu
  `students/{studentId}/attemptsV2/{attemptId}` = `{ownerUserId, payload}` (ta sama koperta co Android).
  Utrata profilu przed `finish` → błąd, brak zapisu; ponowny `finish` nie zapisuje drugi raz.
