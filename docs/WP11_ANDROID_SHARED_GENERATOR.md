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

## Dowody

- `app/src/test/.../SharedGeneratorContractTest.kt` (JUnit 4, 5 testów) — skompilowany i uruchomiony
  lokalnie przez `kotlinc` 2.1 (JVM, bez Android SDK). **Nie** jest to dowód `gradle testDebugUnitTest`.
- `SharedAttemptEvaluationContractTest.kt` (JUnit, 4 testy) — kompilowany razem z prawdziwymi
  `Question.kt`/`VisualSpec.kt` (kotlinc 2.1 + moshi 1.15.2), 9/9 PASS łącznie z testem generatora.
- `shared/android-generator-parity.test.mjs` — zgodność listy pól prywatnych i kształtu żądania
  Kotlin ↔ shared oraz kluczy odpowiedzi rzeczywistego `finish` backendu WP-08 ↔ parser Kotlin.

## Poza zakresem tego przyrostu

Podpięcie w `MatKonkursViewModel` (online → backend, mapowanie `RemotePublicTest` na ekran
egzaminu, ocena przez Callable WP-08 zamiast lokalnego klucza), wizualizacje z `visual`,
kompatybilność historii/Room oraz testy na urządzeniu.

## Transport attemptEvaluationV1 (przyrost klienta Android)

- `SharedAttemptEvaluationClient.kt` koordynuje `start/submit/finish` przez wersjonowane
  fabryki żądań. Sprawdza `ownerUid` przed wysłaniem i ponownie przed doręczeniem
  odpowiedzi; pojedynczy request może wywołać callback najwyżej raz.
- `AndroidSharedAttemptEvaluator.kt` to **nieaktywny jeszcze** adapter Firebase Functions
  `attemptEvaluationV1`; nie eksportuje i nie wdraża żadnego Callable.
- Błąd transportu po rozpoczęciu online pozostaje błędem, **nie** jest zamieniany
  w lokalny wynik ani w arkusz z fikcyjnymi rozwiązaniami. Mapowanie otrzymanych
  payloadów używa `parseAttemptEvaluationResponse` (rozwiązania tylko w `finished`).
- Testy `SharedAttemptEvaluationClientTest.kt`: izolacja kont przy callbackach, ochrona
  przed duplikatem, walidacja requestów i odmowa fikcyjnej oceny po utracie łączności.
- **Nadal brakuje:** połączenia tej ścieżki z `MatKonkursViewModel` i UI aktywnego
  egzaminu oraz jawnego eksportu backendu i potwierdzenia na urządzeniu.
