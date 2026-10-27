# WP-07 — rozróżnienie procentów od zwykłej liczby (2026-10-27)

## Problem

Istniejący skorer Android oraz współdzielony helper zgodności numerycznej uznają
brakującą jednostkę za zgodną z jednostką jawną. W efekcie porównują `5%`
z `5` jako równoważne, chociaż procent to jedna setna: 5% = 0,05, nie 5.
Przed poprawką zaufany backend mógł wygenerować arkusz i błędnie zaakceptować
niezależny wynik weryfikacji matematycznej.

## Zakres jednego podpakietu

- `backend/src/percentage-scalar-guard.mjs` rozpoznaje wyłącznie ograniczony
  skalarny zapis procentowy zgodny z dotychczasowym parserem klienta.
- Dla **nowego** `numeric` prywatny klucz w postaci `5%` jest odrzucany
  przed kosztowną niezależną weryfikacją. Nie oznacza to zakazu procentów
  w treści zadań: poprawną liczbę można przedstawić jako `0,05`, jeśli
  dokładnie tego oczekuje pytanie i zatwierdzone reguły oceniania.
- W `single_choice` procentowe **widoczne opcje** pozostają poprawne.
  Klucz `A` albo jednoznaczny tekst `5 %` wciąż wskazuje opcję
  `A=5%`, ale samodzielny `5` już nie.
- Blind verifier stosuje identyczną granicę, nie otrzymując prywatnego
  klucza odpowiedzi. Nie zmieniono ochrony przed `5!` i `5`.
- Zachowano wcześniejszą odmowę publikacji nowego zestawu opcji
  `5` oraz `5%` w jednym pytaniu: obecne klienty oceniałyby je
  jednakowo, mimo matematycznej różnicy.

Nie zmieniono scorerów Android/WWW, helpera zgodności historycznych wyników,
kontraktów v1, Firestore Rules, Room, zależności, prywatnych Sources/PDF,
sekretów ani danych uczniów. Bez wersjonowanego parytetu i migracji nie
należy zmieniać znaczenia już zapisanych odpowiedzi.

## Dowody i ograniczenia

Odtworzono błąd starego helpera oraz starej walidacji klucza i weryfikatora
na rzeczywistym kodzie pobranym z GitHub. Na izolowanych modułach V8
sprawdzono pozytywne i negatywne przypadki, w tym niezmienioną obsługę
silni, zwykłych ułamków dziesiętnych i ID opcji. Dodano testy Node do
bieżącej macierzy backendowej.

W tym przebiegu wykonano natywne testy Node **tylko** nowego helpera
oraz kontrole składni jego implementacji i testu. Kontrole V8 nie są
pełnym testem pakietu na rzeczywistym checkoutcie. GitHub Actions pominięto
z powodu wyczerpanego limitu.

## Dalsze bramki

Na zaufanym pełnym checkoutcie wykonać:

```sh
node --check backend/src/percentage-scalar-guard.mjs
node --check backend/src/answer-equivalence.mjs
node --check backend/src/single-choice-answer-guard.mjs
node --test backend/test/percentage-scalar-guard.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs
node tools/run-offline-tests.mjs
```

Osobno: zatwierdzić brakujący `backend/package-lock.json` i pochodzenie
pakietów, wykonać kontrolowane `npm ci`, Firebase Admin/Rules Emulator,
manualne IAM/billing/TTL/monitoring, Auth/App Check, realny Gemini/Vertex,
wersjonowane poprawki scorerów Android/WWW/PWA i odbiór wdrożenia.
**WP-07 nadal PARTIAL.**
