# WP-19 — audyt Callable: nadużycia, least privilege, logowanie (stan faktyczny)

Żaden Callable nie jest eksportowany ani wdrożony. Wszystkie fabryki v2 wymagają `enforceAppCheck:true`,
zweryfikowanego `auth.uid`, nieodnowionego App Check (`alreadyConsumed !== true`) i dokładnego kształtu
żądania; `ownerUid` nigdy nie pochodzi z JSON klienta; błędy poza zdefiniowanymi kodami są neutralne.

| Callable (nazwa kontraktu) | Limity nadużyć | Koszt AI | Logowanie |
| --- | --- | --- | --- |
| `generatePublicTestV1` (`firebase-v2-adapter.mjs`) | transakcyjna kwota 8 zadań/właściciel/h, lease, idempotentny `requestId` | planner/writer/verifier w ramach kwoty | `generation-telemetry.mjs`: tylko pola z białej listy (bez treści, kluczy, uid) |
| `attemptEvaluationV1` (`attempt-evaluation-firestore.mjs`) | **1 próba na wygenerowany test i właściciela** (`attemptTestClaims`, WP-19), ≤ 300 zapisów `submit`/próbę (WP-19), termin + 60 s, odpowiedzi ≤ 2048 znaków | ocena otwartych tylko dla brakujących recenzji, dzierżawa 120 s | brak |
| `gameMasterV1` (`game-master.mjs`) | tylko `finished`, 20 tur/próbę → przez limit prób ograniczone kwotą generatora | ≤ 20 wywołań na wygenerowany test | brak |
| `rankingPublicationV1` (`ranking-publication.mjs`) | tylko `finished`, idempotentne, 1 wpis/próbę | brak | brak |
| `recoverPublicTestV1` (`public-test-recovery.mjs`) | tylko odczyt własnej próby, transakcja read-only | brak | brak |
| import URL / upload PDF (`source-import-callable.mjs`, `source-upload.mjs`) | 2 importy/h, 6 URL uploadu/h, max 3 próby AI na zadanie, SSRF/limity HTTPS, 20 MiB | metadane AI w ramach kwoty | brak |

Wniosek audytu: przed WP-19 jeden wygenerowany test mógł być rozpoczęty pod dowolną liczbą `attemptId`,
co mnożyło płatne recenzje AI i tury „Mistrza Gry” bez górnej granicy — zamknięte limitem 1 próby na test.

**Least privilege (MANUAL przy wdrożeniu):** osobne konto usługi funkcji z rolami `roles/datastore.user`,
`roles/aiplatform.user` i — tylko dla uploadu — `roles/storage.objectAdmin` na buckecie prywatnym oraz
`iam.serviceAccounts.signBlob` na sobie; bez ról projektowych Owner/Editor; App Check w trybie
enforcement dla Functions, Firestore i Storage; alerty billingowe. Nie da się tego sprawdzić w repo.
