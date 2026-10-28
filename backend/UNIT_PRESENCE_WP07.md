# WP-07 — jednostka jest częścią odpowiedzi matematycznej (2026-10-28)

## Problem

Obecny Android/kompatybilny helper `equivalentClientNumericAnswers`
akceptuje brak jednostki po jednej stronie: `5 cm` i `5` uznaje
za równoważne. Stwarza to ryzyko przy **generowaniu nowych** arkuszy:
blind verifier mógł uznać niekompletny wynik za dowód poprawności,
a writer mógł zapisać prywatny klucz `5` dla widocznej opcji `5 cm`.
Wynik bez jednostki nie jest automatycznie tym samym co wynik z jednostką.

## Granica zmiany

Nowy bez-zależnościowy `backend/src/scalar-unit-presence.mjs` rozpoznaje
wyłącznie krótkie zwykłe liczby z opcjonalną jednostką (również m²/m³,
procenty i kropka końcowa). Jeśli oba teksty są rozpoznanymi skalarami,
a jednostkę ma tylko jeden, preflight odrzuca ich równoważność.
Dotyczy `numeric`, identyfikacji opcji `single_choice` przez
niezależnego weryfikatora i dopasowania prywatnego klucza writera
do widocznej opcji. Warianty `5cm`/`5 cm`, `5 PLN`/`5 zł`
oraz dwie liczby bez jednostek nadal mogą być równoważne po
niezmienionym sprawdzeniu zgodności klienta. Odpowiedź ID `A`
nadal wskazuje opcję `A` i nie wymaga jednostki w literze ID.

To celowo **ostrzejszy warunek generowania**, nie nowa wersja
punktacji historycznej: Android/WWW, Room, Firestore, PrivateAnswerKey v1,
profile/scoringModel, reguły i dane już zapisane pozostają bez zmian.
Parser nie prowadzi pełnej analizy wymiarowej ani nie przelicza jednostek;
zapis złożony nie dostaje arbitralnej zgody na równoważność.
Możliwe jest dodatkowe odrzucenie/regeneracja, gdy niezależny model
poda samą liczbę mimo poprawnej jednostkowej odpowiedzi. Należy
sprawdzić jakość, koszty i parytet klientów przed wdrożeniem.

## Faktycznie wykonane kontrole

- Node.js 22.16.0: `node --test backend/test/scalar-unit-presence.test.mjs`
  na odtworzonej dokładnie parze nowego helpera/testów: **3/3 PASS**,
  `node --check` obu: **2/2 PASS**.
- Na rzeczywistych modułach pobranych z GitHub wykonano w izolowanym
  JavaScript V8 **34/34** istniejących i nowych nazwanych callbacków
  testowych (11 answer-equivalence, 17 single-choice, 6 numeric).
  Importy zmapowano w pamięci, a `node:test` i `assert` zastąpiono
  lokalnym harness; to NIE jest pełna natywna suita Node.
- W starym kodzie potwierdzono trzy błędne akceptacje
  (`numeric: 5 cm/5`, `single_choice: A/5`, klucz writera `5`
  przy opcji `5 cm`); kandydat wszystkie trzy odrzuca.

**Nie wykonano:** pełnego checkoutu, `node tools/run-offline-tests.mjs`,
`npm ci`, Firebase Emulator, Gradle, rzeczywistego Gemini/Vertex,
Auth/App Check i ręcznego odbioru chmury/Android/WWW. Brak
`backend/package-lock.json`; npm registry zwraca EAI_AGAIN.
Actions pominięto z uwagi na wyczerpany limit.

Na pełnym checkoutcie uruchomić:

```sh
node --check backend/src/scalar-unit-presence.mjs
node --test backend/test/scalar-unit-presence.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs backend/test/numeric-answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

**Stan WP-07: PARTIAL.** NEXT: pełne lokalne testy, zaufany backend lockfile
i root/backend npm ci, oba emulatory, następnie manualne
IAM/billing/TTL/monitoring/Auth/App Check/live AI, Android/WWW/PWA i deploy.
