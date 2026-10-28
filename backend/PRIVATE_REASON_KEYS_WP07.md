# WP-07 — klucze prywatnych uzasadnień dystraktorów

Status całego WP-07: **PARTIAL**. Backend zapisuje `distractorReasons`
wyłącznie w prywatnym kluczu odpowiedzi. Walidatory sprawdzały dotychczas
liczbę pól i treść uzasadnień, ale akceptowały klucze `__proto__`,
`constructor`, `sourceText`, znaczniki niewidoczne i duplikaty
`A/a`. Może to prowadzić do mylących odczytów i nadinterpretacji metadanych.

Wspólny `hasSafePrivateReasonKeys` odrzuca takie nazwy oraz kolizje po
NFKC/uppercase, zachowując zwykłe identyfikatory i polskie nazwy.
Działa przed zapisem PrivateAnswerKey w shared i przy odbiorze
prywatnych uzasadnień od pisarza Gemini. Nie zmienia schematu v1,
punktacji historycznej, Room/Firestore/Rules ani materiałów Sources/PDF.
Aktywny klient nadal nie otrzymuje rozwiązania, rubryki ani prywatnego
klucza. Starszych rekordów nie przepisujemy automatycznie; ich audyt
wymaga osobnego zatwierdzenia.

**Kontrole (2026-10-28):** poprzedni shared guard akceptował 5/5
wskazanych wadliwych nazw w izolowanej rekonstrukcji V8. Kandydat
przeszedł 18/18 izolowanych prób V8 shared i backend, w tym
poprawne warianty. Dodano testy Node do repo, ale nie wykonano ich
na kompletnym checkoutcie; lokalne pobranie repo blokuje DNS.
Pełny odbiór wymaga:

```sh
node --test shared/generator-protocol.test.mjs
node --test backend/test/private-answer-text-guard.test.mjs backend/test/gemini-model-ports.test.mjs
node tools/run-offline-tests.mjs
```

Brakuje zatwierdzonego `backend/package-lock.json`, root/backend
`npm ci`, Firebase Admin/Rules Emulator oraz ręcznych testów
IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex,
Android/WWW/PWA i wdrożenia. Actions pominięto (limit).
**Nie oznaczać WP-07 DONE.**
