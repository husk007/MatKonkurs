# WP-07 — matematyczne 5! nie oznacza liczby 5 (2026-10-27)

## Problem i granica zgodności

W aktualnym kliencie Android `DeterministicScorer.scalar` dopuszcza
opcjonalną końcową kropkę **lub wykrzyknik** przy odczycie liczby:
`[.!]?`. Analogicznie działa zgodnościowy
`shared/numeric-answer-equivalence.mjs`. Dla tego samego tekstu
`5!` (silnia, czyli 120) i `5` (liczba pięć) starszy scorer może
zwrócić równoważność, chociaż matematycznie wyniki są inne.
Problem dotyczy też wariantu z jednostką, np. `5 cm!`.

Nie wolno zmieniać znaczenia już zapisanych wyników ani rozjeżdżać
serwera względem wdrożonego klienta bez wersjonowania scoringu.
W tym podpakiecie uszczelniono **tylko nowe generowanie**:

- `backend/src/factorial-scalar-guard.mjs` identyfikuje samodzielną
  liczbę dziesiętną z opcjonalną jednostką i końcowym `!`.
- Backendowy walidator nowego `numeric` odmawia takiego prywatnego
  klucza przed niezależną weryfikacją i zapisem.
- `single_choice` odrzuca nowe odpowiedzi oraz widoczne warianty
  zawierające taki niejednoznaczny zapis, nawet gdy klucz to `A`.
- Niezależny blind verifier odmawia uznania dopasowania numerycznego
  lub wskazania opcji opartego na `5!` / `5`. Model otrzymuje
  wyłącznie publiczną treść zadania, bez `PrivateAnswerKey`.
- Wyrażenie z silnią w **treści zadania** i rozwiązaniu, np. oblicz
  `5!`, pozostaje dozwolone. Poprawny klucz liczbowy wynosi wtedy
  `120`. Zwykły `5.` nadal pozostaje zgodny z klientem.

Ta odmowa jest konserwatywna: model może użyć `!` jako znaku
interpunkcyjnego po liczbie. W nowych odpowiedziach wymagamy wtedy
niejednoznacznego wykrzyknika nie używać — wolimy nową próbę generowania
niż fałszywą zgodę matematyczną.

## Nie zmieniono

Nie zmieniono klientowego scorera Android/WWW, wspólnego helpera
zgodności starych odpowiedzi, schematów v1, wersji profili, reguł
Firestore/Storage, Room, zależności, danych dzieci ani materiałów
Sources/PDF. Nie nastąpiła migracja lub przeliczenie wyników.
Starszy klient może nadal zaakceptować ręcznie podane `5!` zamiast
`5` w już istniejącym teście: **pełna korekta wymaga osobnej,
wersjonowanej zmiany punktacji i testów Android/WWW**.

## Faktycznie wykonane kontrole

- Odtworzono problem na aktualnym wcześniejszym `main`:
  `equivalentClientNumericAnswers('5!', '5') === true`, a walidatory
  nowego `numeric` i `single_choice` przepuszczały tę wartość.
- Natywny Node.js 22.16.0: `node --test
  backend/test/factorial-scalar-guard.test.mjs` **3/3 PASS**
  i `node --check` dwóch odtworzonych plików **2/2 PASS**.
  Git blob SHA obu plików są zgodne z gałęzią.
- Izolowany silnik JavaScript V8: **62/62 PASS** ukierunkowanych
  asercji na rzeczywistych plikach nowej gałęzi (helper, writer
  guard, blind verifier i pozytywne regresje).
- Dodano regresje do istniejących
  `backend/test/single-choice-answer-guard.test.mjs` i
  `backend/test/numeric-answer-equivalence.test.mjs`, ale **nie
  wykonano ich natywnie na pełnym checkoutcie**.
- GitHub Actions pominięto świadomie ze względu na limit.

Nie wykonano `node tools/run-offline-tests.mjs` na pełnym checkoutcie,
`npm ci`, Firebase Emulator, Gradle, live Gemini/Vertex ani testów
Android/WWW. Brakuje zweryfikowanego `backend/package-lock.json`.

## NEXT / bramki

Najpierw pełna offline suite, recenzja backendowego lockfile,
kontrolowane instalacje root/backend i Firebase Admin/Rules Emulator.
Osobno wymagany odbiór IAM, billing/TTL/monitoringu, Auth/App Check,
realnych Gemini/Vertex, wersjonowanej poprawy scorerów klienckich,
historycznych danych oraz testów Android/WWW/PWA i wdrożenia.
**WP-07 pozostaje PARTIAL — nie oznaczać DONE.**
