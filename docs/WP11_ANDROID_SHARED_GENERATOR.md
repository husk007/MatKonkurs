# WP-11 — Android na wspólnym generatorze (stan faktyczny)

## W repo

- `app/src/main/java/com/example/data/generator/SharedGeneratorContract.kt` — czysty Kotlin
  (bez Firebase/Android) dla `GeneratorRequest/Response v1`:
  - `buildSharedGeneratorRequest(...)` waliduje pola jak `generator-request.schema.json`
    (`executionMode:'online'`, `difficulty` 1–5 albo `mixed`); `toWire()` = kształt fixture
    `shared/fixtures/v1/generator-request-online.json`.
  - `parseSharedGeneratorResponse(raw, request)` → `Online(RemotePublicTest)` tylko dla odpowiedzi
    skorelowanej z żądaniem (requestId, konkurs, klasa, kategoria, etap, tryb, profil),
    `origin:'backend'`, `isDemoOffline:false`, z dokładnym zestawem pól i poprawnymi ID formatów;
    `Failed(code, retryable, retryAfterSeconds)` dla błędów protokołu; `Rejected` dla każdego
    naruszenia — w tym **dowolnego pola prywatnego na dowolnej głębokości** (lista i kanonizacja
    nazw jak `BAD` w `shared/generator-protocol.mjs`).
  - Każdy wynik inny niż `Online` → `allowsOfflineFallback()`; lokalny generator offline działa
    jak dotąd i pozostaje `isDemoOffline`, poza rankingiem.
- `AndroidSharedGenerator.kt` — uśpiony klient Callable `generatePublicTestV1` (nazwa = wersjonowany
  kontrakt wdrożeniowy; backend jeszcze go nie eksportuje). Sprawdza konto przed i po wywołaniu;
  błąd sieci/Functions → `Failed("TRANSPORT_FAILURE")`.

- `SharedAttemptEvaluationContract.kt` (czysty Kotlin) — strona Androida Callable WP-08
  `attemptEvaluationV1` (nazwa = kontrakt wdrożeniowy; backend jeszcze go nie eksportuje):
  - `RemotePublicTest.toClientTest(contestName, parseVisual)` mapuje papier backendu na istniejący
    `ClientTest` bez odpowiedzi; zwraca `null` (→ fallback offline) dla grafiki, której aplikacja nie
    umie narysować, albo punktów ułamkowych. Parser grafiki jest wstrzykiwany (w aplikacji:
    `GeneratedVisualParser`).
  - `attemptStartRequest/SubmitRequest/FinishRequest` — ścisłe żądania; `finish` nigdy nie wysyła
    recenzji.
  - `parseAttemptEvaluationResponse` — `Active`/`AwaitingReview`/`Expired`/`NotFound`/`Finished`;
    pola prywatne przed `finished` → `Rejected`; wynik `finished` musi być wewnętrznie spójny
    (suma punktów, total, liczniki, kolejność rozwiązań), inaczej `Rejected`.

- `SharedOnlineExamFlow.kt` (czysty Kotlin, wstrzyknięte transporty `suspend`):
  - `prepare(request, contestName, attemptId)` → `Online(ClientTest, attemptId)` albo
    `UseOffline(reason)` dla: wyłączonej flagi, błędu protokołu/sieci, odrzuconej odpowiedzi,
    nieobsługiwanej grafiki lub nieudanego `start` → dotychczasowy generator offline bez zmian.
  - `finish(attemptId, answers)` — `submit` + `finish`; ponowny `finish` na zablokowanej próbie jest
    idempotentny; `expired` przy `submit` **nie** wywołuje `finish` (spóźnione odpowiedzi nie zostały
    zapisane, więc ocena dałaby fałszywe zero); błąd sieci → `Unavailable` (odpowiedzi zostają na
    urządzeniu, brak wyniku 0).

## Dowody

- `app/src/test/.../SharedGeneratorContractTest.kt` (JUnit 4, 5 testów) — skompilowany i uruchomiony
  lokalnie przez `kotlinc` 2.1 (JVM, bez Android SDK). **Nie** jest to dowód `gradle testDebugUnitTest`.
- `SharedAttemptEvaluationContractTest.kt` (4) i `SharedOnlineExamFlowTest.kt` (3, atrapa automatu
  WP-08) — kompilowane razem z prawdziwymi `Question.kt`/`VisualSpec.kt` (kotlinc 2.1, moshi 1.15.2,
  kotlinx-coroutines 1.6.4), **12/12 PASS** łącznie z testem generatora.
- `shared/android-generator-parity.test.mjs` — zgodność listy pól prywatnych i kształtu żądania
  Kotlin ↔ shared oraz kluczy odpowiedzi rzeczywistego `finish` backendu WP-08 ↔ parser Kotlin.

## Poza zakresem tego przyrostu

Podpięcie `SharedOnlineExamFlow` w `MatKonkursViewModel` (`generateTest` → `prepare`, przy
`UseOffline` dotychczasowa ścieżka; `submitExam` dla papieru online → `finish` zamiast
`DeterministicScorer`), zapis wyniku online w historii/Room i testy na urządzeniu. Wymaga środowiska
z Android SDK i Google Maven, bo zmiany UI muszą być skompilowane (`gradle testDebugUnitTest`).
