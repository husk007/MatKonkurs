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

## Doprecyzowanie: niesparowane nawiasy w odpowiedzi (2026-10-28)

Warunek dopasowania początku liczby był niewystarczający dla nowych
odpowiedzi numeric: dopuszczał niedomknięte współrzędne (2,3
i [2,3, dodatkowe 5) oraz źle zagnieżdżone (1+[2*3).
Bez zmiany zgodnościowych zasad Androida/WWW nowy helper sprawdza
parowanie zwykłych nawiasów okrągłych i kwadratowych (także
zagnieżdżonych) w całej odpowiedzi, do istniejącego limitu 2048
znaków. To nie stanowi kompletnej walidacji matematycznej.

Faktyczne testy Node.js 22.16.0 na dokładnych kopiach nowego modułu
i testu: 7/7 PASS, składnia 2/2 PASS. Git blob SHA potwierdzone.
Dodane regresje integracyjne writera i blind verifier nie zostały
uruchomione na pełnym checkoutcie. Nie uruchomiono też npm ci,
pełnej macierzy offline, emulatorów, live API, Gradle ani Actions.
Zależności, schematy, klienci, Firestore/Room, prywatne źródła PDF
i sekrety pozostają niezmienione. WP-07 pozostaje PARTIAL.

## Preflight: niedokończony operator na końcu (2026-10-28)

Po kontroli numerycznego początku i nawiasów nowy helper odrzuca
odpowiedź zakończoną operatorem `+`, `-`, `−`, `*`, `/`, `^`,
`=`, `:`, `×`, `÷` lub `·` (także ze spacjami).
Dotyczy NOWEGO klucza `numeric` i blind verifier, a nie
historycznych wyników i klientów. Zachowano `5+3`, `5/2`,
`3:1`, `x=5`, `(2,3)`, `10.` i `5 cm`.
Filtr nadal nie rozpoznaje wszystkich błędów składni/matematyki.

**Dowody:** na Git blob-identycznym starym helperze nowy test miał
1/2 PASS (błąd odtworzony). Po poprawce oryginalnych siedem testów
i dwa nowe testy uruchomione natywnie Node.js 22.16.0:
**9/9 PASS**, dwa `node --check` PASS. Do testów writer/verifier
dodano regresje, lecz nie uruchomiono ich na pełnym checkoutcie.
Brak pełnej macierzy, audytu backend lockfile, `npm ci`,
Firebase Emulator, rzeczywistych usług i manualnego evidence;
GitHub Actions pominięte (limit).

NEXT: pełny checkout/offline suite, audyt zależności, emulatory,
manualny odbiór bezpieczeństwa i Android/WWW/PWA. WP-07 PARTIAL.

## Interior operator and prose operand preflight (2026-10-28)

Po kontroli początku odpowiedzi, bilansu nawiasów i końcowego
operatora nowy klucz `numeric` jest odrzucany również dla
niepoprawnych operatorów wewnętrznych (`5*/2`, `5//2`,
`5==2`, `5×÷2`) i wyrazów zastępujących argument matematyczny
(`5+owoc`, `2/sekret`). Zachowano prefiks liczbowy,
unary `+`/`-`, pojedyncze symbole zmiennych, `π`, zapis funkcji
z nawiasami, współrzędne, jednostki i polskie odpowiedzi ilościowe.
Jest to tylko kontrola leksykalna, nie parser, a niewspierane formy
mogą spowodować regenerację zadania.

Nowe `backend/test/numeric-internal-operator.test.mjs` sprawdza
regresje oraz poprawne formy. Na dokładnie odtworzonym helperze
i trzech plikach testowych Node.js 22.16.0:
**12/12 PASS**, `node --check` czterech plików **4/4 PASS**.
Przed poprawką dwa nowe testy wykazały fałszywe akceptacje.
Zapisano również integracyjne testy w `answer-equivalence.test.mjs`
i `single-choice-answer-guard.test.mjs`; **nie wykonywano** ich
na pełnym checkoutcie z zależnościami. Brak backend lockfile,
`npm ci`, pełnej macierzy, emulatorów i manualnego odbioru.
Bez zmiany historycznej punktacji Android/WWW, danych, sekretów,
profilów i Sources/PDF. WP-07 PARTIAL.

## WP-07 — zachowanie prostych odpowiedzi symbolicznych (2026-10-28)

**WP-07 PARTIAL.** NOWY backendowy generator akceptuje proste, jednoznaczne
formy matematyczne, które poprzedni numeryczny preflight błędnie odrzucał:
√(2), √(π), √π, x=π, π+e, e/π i x=√(2).
Dwa nowe, zakotwiczone pełnym dopasowaniem wzorce nie interpretują
dowolnych wyrażeń: √(owoc), √(2)tekst i π+owoc nadal
są odrzucane. Dotyczy tylko kwalifikacji nowo generowanych odpowiedzi
`numeric` we writerze i niezależnej weryfikacji; nie dowodzi
poprawności rachunkowej ani nie zmienia historycznego scoringu.
Bez zmian wersji kontraktów, zależności, Firestore/Room, Rules,
uprawnień, aktywnego PublicTest i prywatnych Sources/PDF.

**Wykonano:** Node.js 22.16.0 na lokalnej rekonstrukcji helpera
zweryfikowanej względem blob SHA GitHub i dwóch istniejących plików
testów o identycznych SHA: **13/13 PASS** (7 obecnych testów helpera,
3 istniejące regresje operatorów, 3 nowe testy symboliczne).
Nowe regresje miały **2/3 PASS przed zmianą**, **3/3 PASS po**.
Oba nowe pliki miały poprawną składnię `node --check` (**2/2 PASS**);
19 pozytywnych i 16 negatywnych prób przechodzi też w izolowanym V8.
Zapisano integracyjne regresje writer/verifier, lecz nie uruchomiono
ich na pełnym checkoutcie. Nie wykonano `node tools/run-offline-tests.mjs`,
`npm ci`, Firebase Emulator, Gradle, prawdziwego Gemini/Vertex ani Actions
(limit). Brak zatwierdzonego `backend/package-lock.json`;
manualne IAM, billing, TTL, monitoring, Auth/App Check, Android/WWW/PWA
i wdrożenie pozostają otwarte.

**NEXT:** pełny checkout i macierz offline, zaufany backend lockfile,
kontrolowane instalacje root/backend i Admin/Rules Emulator,
następnie produkcyjny odbiór manualny. **WP-07 nie jest DONE.**

---

## WP-07 — niewidoczne znaczniki w odpowiedziach numeric (2026-10-28)

Dotychczasowy preflight serwerowy dopuszczał jako nowy klucz numeryczny
ciągi typu `5<U+200B>`, `x=5<U+2060>`, `5<U+FE0F>` oraz znaki
sterujące w środku odpowiedzi, chociaż wyglądają one jak prawidłowe liczby,
a istniejący skorer Android/WWW nie musi ich zaakceptować. Ślepy verifier
mógł zaakceptować taki sam ukryty ciąg po obu stronach.

Na granicy **nowo generowanych** kluczy `numeric` pomocniczy walidator
odrzuca Unicode Default_Ignorable_Code_Point oraz niedrukowalne C0/C1/DEL
(z wyjątkiem zwykłego TAB, LF i CR). Zwykłe separatory, jednostki,
indeksy kwadratowe, współrzędne, pierwiastki i proste stałe pozostają
dopuszczalne. To dodatkowy filtr widoczności/zgodności ze skorerem,
nie parser matematyczny. Nie ingeruje w historyczne próby ani scoring,
nie migruje danych i nie zmienia kontraktów, Room, Rules lub zależności.

Kontrole wykonane w tym podpakiecie: natywny Node.js 22.16.0 na
odtworzonym podzbiorze helper + stary test + nowy test: **9/9 PASS**
(przed zmianą **8/9 PASS**), kontrole składni helpera i nowego testu
**2/2 PASS**. Na rzeczywistym kodzie helpera odczytanym z GitHub
wykonano osobne sondy JavaScript V8: 10/10 niepoprawnych zapisów
odrzuconych po poprawce i 10/10 poprawnych zachowanych.
Regresje integracyjne writera i blind verifier zapisano, lecz nie
uruchomiono ich na pełnym checkoutcie. GitHub Actions pominięte (limit).
Nie wykonano pełnej macierzy offline, `npm ci`, Firebase Emulator,
Gradle ani testów rzeczywistych SDK/AI.

**WP-07 PARTIAL. NEXT:** pełny checkout i
`node tools/run-offline-tests.mjs`, audyt i zatwierdzenie
`backend/package-lock.json`, instalacje root/backend, Admin/Rules
Emulator, a następnie manualne IAM/billing/TTL/monitoring,
Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie.

## Preflight: kodopodobne znaczniki w nowej odpowiedzi numeric (2026-10-28)

W `backend/src/numeric-answer-content.mjs` dodatkowo odrzucamy odpowiedzi numeryczne zawierające znaki `< > { } @ #`, cudzysłowy, apostrofy, backslash/backtick lub Unicode `Extended_Pictographic`. Przed zmianą odpowiedzi `5<iframe>`, `5@admin`, `5#1` i `5😀` przechodziły, ponieważ zaczynały się od liczby. Takie teksty są teraz nieakceptowalne zarówno w nowym prywatnym kluczu writera, jak i we weryfikacji answer-blind. Zachowano normalne `5 cm`, `5 jabłek`, ułamki, współrzędne, proste symbole matematyczne i `5°`. Nie jest to parser ani escaping HTML: wolno odrzucić nieobsługiwany zapis i zregenerować pytanie, lecz nie wolno twierdzić, że pozostałe wyniki są zawsze matematycznie poprawne.

Nowy test: `node --test backend/test/numeric-markup-boundary.test.mjs`. Rzeczywiście uruchomiony natywnie w Node 22.16.0 na odtworzonym module i teście: **2/2 PASS**, składnia obu plików **2/2 PASS**, 29 izolowanych prób V8 poprawnych. Cała macierz i integracje z Firebase **nieuruchomione**, lokalny checkout niedostępny z powodu DNS. WP-07 nadal PARTIAL; przed zamknięciem wymagane: backend/package-lock.json, kontrolowane instalacje, emulatory i manualne odbiory. Zmiana nie rusza historii klientów, schematów, zależności ani Sources/PDF.

