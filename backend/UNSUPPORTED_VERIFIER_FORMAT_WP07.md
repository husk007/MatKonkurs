# WP-07 — jawna lista formatów niezależnej weryfikacji (2026-10-28)

## Powód

`backend/src/answer-equivalence.mjs` dotąd używał `default` w `switch`
do porównywania tekstu. Obejmuje to jednak również puste, błędne
i przyszłe `formatId`; dwa jednakowe ciągi pozwalały wtedy uzyskać
`independentAnswersAgree(...) === true` nawet dla nieobsługiwanego typu
pytania. Walidator struktury jest osobną bramką, ale zaufany backend
nie powinien polegać wyłącznie na kolejności wywołań.

## Zmiana

Zgodność tekstowa jest ograniczona do jawnie wspieranych formatów
`short_text` i `open_reasoning`. Dla brakującego/nieznanego typu
funkcja odmawia (`false`) bez zgadywania. Obsługa `single_choice`,
`multiple_choice`, `true_false_statements`, `numeric` i reguły
zbieżności punktacji klientów nie uległy zmianie. Nie zmieniono
schematów v1, Firestore Rules, Room, wersji profili, zależności,
uprawnień ani prywatnych Sources/PDF. Answer key nadal pozostaje
wyłącznie po stronie serwera.

## Kontrole i granice dowodu

Na kodzie odczytanym z GitHub i zmienionym w pamięci wykonano 15
ukierunkowanych prób w izolowanym środowisku JavaScript V8:
poprzednia implementacja 6/15, poprawiona **15/15 PASS**.
Importy zewnętrzne zostały zastąpione stubami, dlatego te próby
obejmują wyłącznie rozdział `formatId`, a nie pełny pipeline.

Do repo dodano regresję w
`backend/test/answer-equivalence.test.mjs`. Na pełnym checkoutcie
uruchomić:

```sh
node --check backend/src/answer-equivalence.mjs
node --test backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

W tym przebiegu **nie wykonano** tych trzech komend natywnie
na pełnym checkoutcie, instalacji npm, Firebase Emulator, live
Gemini/Vertex, Auth/App Check, Gradle ani testów Android/WWW/PWA.
GitHub Actions pominięto ze względu na limit.

WP-07 pozostaje **PARTIAL**. Główne blokujące odbiór kroki:
zweryfikowany `backend/package-lock.json`, kompletna macierz testów,
kontrolowane `npm ci`, oba emulatory, a następnie manualne
IAM/billing/TTL/monitoring, konfiguracja Auth/App Check/Vertex,
audyt wyników/profili, integracja klientów i wdrożenie.
