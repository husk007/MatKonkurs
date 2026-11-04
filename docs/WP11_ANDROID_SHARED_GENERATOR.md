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

## Dowody

- `app/src/test/.../SharedGeneratorContractTest.kt` (JUnit 4, 5 testów) — skompilowany i uruchomiony
  lokalnie przez `kotlinc` 2.1 (JVM, bez Android SDK). **Nie** jest to dowód `gradle testDebugUnitTest`.
- `shared/android-generator-parity.test.mjs` — statyczna zgodność listy pól prywatnych i kształtu
  żądania Kotlin ↔ shared (w macierzy offline).

## Poza zakresem tego przyrostu

Podpięcie w `MatKonkursViewModel` (online → backend, mapowanie `RemotePublicTest` na ekran
egzaminu, ocena przez Callable WP-08 zamiast lokalnego klucza), wizualizacje z `visual`,
kompatybilność historii/Room oraz testy na urządzeniu.
