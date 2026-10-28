# WP-07 — numeryczny charakter nowej odpowiedzi (2026-10-28)

Nowy serwerowy generator nie może uznać `owoc` i `OWOC` za dowód
poprawności pytania `numeric`. Dotychczasowy helper zgodności
historycznego scoringu akceptuje jednak identyczne wyrazy.

Przy nowych odpowiedziach `numeric` writer i niezależny verifier
wymagają cyfry ASCII lub samodzielnej stałej `π`, `e`, `∞`
(z opcjonalnym znakiem). Istniejące wyrażenia z cyframi, ułamki,
liczby z jednostkami i współrzędne nadal przechodzą ten wstępny filtr.
To ograniczona kontrola leksykalna, **nie** dowód matematyczny i nie
parser wyrażeń; symboliczne wyrażenia bez cyfr mogą wymagać regeneracji.

Nie zmieniono wspólnego skorera ani punktacji Android/WWW,
PublicTest/PrivateAnswerKey v1, Firestore, Room, Rules, zależności,
profili, uprawnień ani prywatnych Sources/PDF. Prywatny klucz odpowiedzi
nie trafia do aktywnego testu i nie jest przekazywany weryfikatorowi.

Kontrole: Node.js 22.16.0, natywne testy nowego helpera **3/3 PASS**,
dwa `node --check` **PASS**. Wykonano osobne ukierunkowane próby
V8 funkcji backendowych z atrapami niezwiązanych zależności.
Nie wykonano pełnej macierzy Node na rzeczywistym checkoutcie,
`npm ci`, Firebase Emulator, live AI/Auth/App Check, Gradle,
odbioru na urządzeniu ani GitHub Actions (limit).

NEXT: `node --test backend/test/numeric-answer-content.test.mjs
backend/test/answer-equivalence.test.mjs
backend/test/single-choice-answer-guard.test.mjs`,
`node tools/run-offline-tests.mjs`, zatwierdzony
`backend/package-lock.json`, root/backend `npm ci`, oba emulatory,
manualne IAM/billing/TTL/monitoring/Vertex/Android/WWW/PWA/deploy.
WP-07 pozostaje PARTIAL.

## Doprecyzowanie: cyfry ukryte w zwykłym tekście (2026-10-28)

Sam warunek obecności cyfry przepuszczał na przykład `owoc5`,
`wynik to 2` i `abc=5`; w porównaniu dwóch identycznych zapisów
legacy skorer mógł to zaakceptować jako odpowiedź na pytanie `numeric`.
Teraz nowy generator wymaga sygnału liczbowego **na początku odpowiedzi**
(z dopuszczonym znakiem, nawiasem i pierwiastkiem) lub prostego
przypisania jednej zmiennej, np. `x=5`. Nadal dopuszcza `1/2`,
`(2,3)`, `√2`, `π/2`, `e^2`, `5 cm` i samodzielne stałe.
Reguła nie interpretuje pełnej matematycznej treści; wynik typu
`5 nieprawidłowych słów` nadal wymaga kontroli jakości modelu.
Odrzucenie bardziej złożonego zapisu jest bezpiecznym powodem
regeneracji pytania, a nie migracji wcześniejszych odpowiedzi.

Kontrola natywna w Node.js 22.16.0 na dokładnych kopiach zmienionego
helpera i jego testu: przed poprawką 4/5 PASS (nowy test FAIL),
po poprawce **5/5 PASS**; `node --check` **2/2 PASS**.
Zgodność bajtów z GitHub sprawdzono przez Git blob SHA.
Regresje integracyjne dla writera i blind verifier dodano do repo,
ale nie uruchomiono ich na pełnym checkoutcie. Nie uruchomiono pełnej
macierzy Node, `npm ci`, Firebase Emulator, live AI, Gradle ani Actions.
Brak zatwierdzonego backendowego lockfile i odbioru manualnego.

Zmiana nie dotyczy scoringu historycznego, schematów, Firestore Rules,
Room, uprawnień, dzieci, materiałów Sources/PDF ani zależności.
**WP-07 PARTIAL**. NEXT: pełna macierz offline na checkoutcie,
audyt backend/package-lock.json, kontrolowane instalacje i emulatory,
następnie odbiór ręczny usług i klientów.
