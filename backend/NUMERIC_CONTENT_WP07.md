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
