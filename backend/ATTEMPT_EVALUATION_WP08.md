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
  3→1, 2→0,5; pominięcie (`""`/`BRAK`) = 0; wynik ≥ 0. Niepoprawny format multi-select jest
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

Testy: `backend/test/attempt-evaluation.test.mjs`, `backend/test/attempt-evaluation-firestore.test.mjs`
(poziom OFFLINE, atrapa Firestore). Poza zakresem: eksport/deploy Callable, port oceny AI, zapis
Attempt v1 do `attemptsV2` i przełączenie klientów Android/WWW (WP-11/WP-15).
