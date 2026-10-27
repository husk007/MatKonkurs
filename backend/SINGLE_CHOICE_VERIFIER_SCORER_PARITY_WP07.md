# WP-07 — parytet niezależnego weryfikatora single_choice z Androidem

## Problem i zakres

Ścieżka `independentAnswersAgree` rozpoznawała w `single_choice`
wyłącznie dokładny identyfikator opcji albo tekst równy po uproszczeniu
wielkości liter i białych znaków. Istniejący Android
`DeterministicScorer.equivalentScalar` dopuszcza jednak równoważne
zapisy liczby oraz jednostek, np. `5 cm` / `5cm`,
`5 zł` / `5 PLN` i `1,50 m` / `1.5m`. Weryfikator oblicza odpowiedź
samodzielnie bez dostępu do klucza autora. Poprawna odpowiedź
zapisana inaczej niż opcja była odrzucana, prowadząc do niepotrzebnej
regeneracji i dodatkowych płatnych wywołań.

## Rozwiązanie

Przy rozpoznawaniu widocznej opcji `single_choice` używamy istniejącego
`equivalentClientNumericAnswers` **oprócz** porównania ID i tekstu.
Opcja jest rozpoznana wyłącznie, gdy całe widoczne pytanie ma dokładnie
jedno dopasowanie. Zatem archiwalny arkusz z `5 cm` i `5 m` nie
zaakceptuje niejednoznacznego `5`; arkusz z `5` i `5 cm` nie zaakceptuje
`5cm` jako jednoznacznego wyniku. Zgodnie z obecnym klientem
pełnoszerokie `５`, wyrażenia arytmetyczne oraz różne jawne jednostki
nie są uznawane za równoważne.

Zmieniamy tylko ocenę zgodności niezależnej odpowiedzi dla
**nowych** generacji. Generator nadal odrzuca nowe arkusze ze
score-equivalent alternatywami, niezależny model nadal widzi tylko
`PublicTest`, a `correctAnswer`, `solution` i `rubric` zostają
po stronie backendu. Bez zmian kontraktów v1, Firestore/Room,
reguł Firebase, wersji zależności, Sources/PDF i danych historycznych.
Nie jest to dowód parytetu klienta WWW.

## Weryfikacja wykonana 2026-10-26

Na lokalnie odtworzonych **dwóch oryginalnych modułach i dwóch plikach
testów** SHA plików niezmienionych odpowiadały GitHub `main`;
SHA zmodyfikowanego modułu `165290033b83fbc551dab79ba26b8fe7451b9671`,
testów `7345d31b53c51a76cfb3e71e3c43cb9ef146480c`
odpowiadają zapisanym blobom w gałęzi.

- Przed zmianą pierwotny plik `answer-equivalence.test.mjs`: **4/4 PASS**.
- Po dopisaniu regresji na starym kodzie: **5/6 PASS**, konkretny
  przypadek `5 cm` kontra `5cm` reprodukował FAIL.
- Po naprawie, Node.js 22.16.0:
  `node --test backend/test/answer-equivalence.test.mjs backend/test/numeric-answer-equivalence.test.mjs`
  — **10/10 PASS**.
- `node --check` dla zmienionego modułu i testów oraz istniejącego
  helpera — **3/3 PASS**.

Testy uruchomiono natywnie w Node na odtworzonym **podzbiorze**, nie na
pełnym checkoutcie. Nie wykonano całej macierzy
`node tools/run-offline-tests.mjs`, `npm ci`, wszystkich testów
backend/shared, Firestore Admin Emulator, prawdziwego Vertex/Gemini,
Auth/App Check, Android/WWW ani wdrożenia. DNS GitHub/npm w tym
środowisku zwracał odpowiednio brak rozpoznania hosta i `EAI_AGAIN`.
W `main` brak `backend/package-lock.json`. Actions pominięto
z powodu limitu.

## NEXT

Na pełnym checkoutcie wykonać `node tools/run-offline-tests.mjs`.
W zaufanej sieci przygotować i zweryfikować lockfile, uruchomić
`check:lockfile`, `npm ci`, pełne testy backend/shared i
Firestore Admin Emulator. Nadal potrzebny manualny odbiór
IAM, billing, TTL, monitoringu, Auth/App Check, Vertex/Gemini,
latencji/kosztów, integracji Android/WWW i wdrożenia.
WP-07 pozostaje PARTIAL; nie oznaczać DONE bez tych dowodów.

## Uzupełnienie: odpowiedź autora zapisana równoważnym skalarem (2026-10-26)

Niezależny weryfikator i istniejący Android rozpoznawały `5cm` jako
to samo, co widoczna odpowiedź `5 cm`, ale wcześniejszy guard
`hasUnambiguousSingleChoiceAnswer` wymagał od **klucza autora** dokładnie
ID lub prawie dosłownego tekstu opcji. Takie prawidłowe zadania były
odrzucane przed weryfikacją i mogły ponawiać płatną generację.

Dla nowych arkuszy `single_choice` guard używa teraz tego samego,
istniejącego `equivalentClientNumericAnswers` przy wskazywaniu widocznej
opcji przez klucz autora. Dopasowanie musi być **jednoznaczne** dla
całej listy opcji. Pozostaje wcześniejsza kontrola kolidujących opcji:
`5` i `5 cm` nie mogą występować jednocześnie w nowym pytaniu;
`5 cm` i `5 m` nie mogą otrzymać wspólnego klucza `5`.
Jawnie różne jednostki, cyfry Unicode-homoglify i wyrażenia
matematyczne nie otrzymują nowych wyjątków. Klient i prywatny klucz
pozostają oddzielone; model weryfikujący nadal nie widzi odpowiedzi autora.

**Weryfikacja faktycznie wykonana:** natywny Node.js 22.16.0 na
lokalnie odtworzonych oryginalnych plikach GitHub z potwierdzonymi
Git blob SHA: stare testy 9/9 PASS; po dopisaniu regresji do starej
implementacji 10/11 PASS (reprodukcja odrzucenia `5cm`);
po zmianie **12/12 PASS**, pięć kontroli `node --check` PASS.
SHA dwóch zmienionych plików zgodne z blobami gałęzi.
Nie był to pełny checkout ani oryginalny build Androida.

W pełnym checkoutcie uruchom:
```sh
node --test backend/test/single-choice-answer-guard.test.mjs
node tools/run-offline-tests.mjs
```
Wciąż wymagane: zweryfikowany backend lockfile, `npm ci`,
pełne testy backend/shared, Firestore Admin Emulator oraz manualne
Auth/App Check, Vertex/Gemini, IAM, billing, TTL, monitoring,
latencja/koszt i odbiór Android/WWW. GitHub Actions pominięto
z powodu limitu. Status całego WP-07 pozostaje **PARTIAL**.

## WP-07 — opakowane litery odpowiedzi (2026-10-27)

`shared/option-letter-alias.mjs` obsługuje te same ograniczone zapisy
liter, które Android rozpoznaje przez `extractOptionLetter`.
Używa go shared PrivateAnswerKey, serwerowy writer guard i niezależny
weryfikator bez prywatnego klucza. Konflikt ID jednej opcji z tekstem
innej nadal powoduje odmowę. Nie zmieniono multi-select, danych
historycznych ani kontraktów v1.

Testy pomocnicze Node.js: 2/2 PASS i składnia PASS.
Izolowany V8 na zmienionym kodzie: 39/39 PASS.
Pełna macierz Node/emulator/SDK/Android/WWW nieuruchomiona.
