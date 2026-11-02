## WP-07 — natywny odbiór deskryptora portu lease (2026-11-02)

Na pełnym checkoutcie Node >=22 uruchomić `node --test backend/test/lease-probe.test.mjs backend/test/claim-state.test.mjs backend/test/lease-port-descriptor.test.mjs` i `node tools/run-offline-tests.mjs`. Nowa suite wymaga braku uruchamiania getterów i pułapek Proxy podczas wyboru autorytatywnego `jobs.isActive`, ale zachowuje dotychczasowe zwykłe funkcje Admin portu. Na izolowanej, SHA-zgodnej kopii faktycznie wykonano 23/23 testy PASS i 2/2 syntax PASS. Pełny checkout, audyt zależności, lockfile, `npm ci`, dwa emulatory, usługi live i ręczne evidence — **niewykonane**. WP-07 PARTIAL.

---

## WP-07 — Proxy w zmiennych środowiska offline (2026-11-02)

`tools/offline-environment.mjs` odrzuca teraz Proxy przed pobraniem deskryptorów, aby nie wykonywać pułapek `ownKeys` / `getOwnPropertyDescriptor` w wejściowym obiekcie. Natywny Node 22 na izolowanej kopii: 4/4 nowych regresji i 14/14 obu suit oraz 2/2 syntax PASS; testy istniejącej suite na pełnym repo oraz osiem etapów offline nie zostały uruchomione. Wymagany pełny `node tools/run-offline-tests.mjs`, audyt `backend/package-lock.json` i `npm ci`, rzeczywiste emulatory i manualna akceptacja WP-07. To nie jest dowód na bezpieczny deploy ani sandbox; stare Firestore Rules nadal pozwalają na bezpośredni odczyt dawnemu właścicielowi.

---

## WP-07 — kompletna lokalna kontrola składni narzędzi historii (2026-10-31)

Lokalny test `tools/check-offline-syntax.test.mjs` potwierdza od 2026-10-31, że nawet nieimportowany moduł w `tools/attempt-backfill` jest poddawany natywnemu `node --check`. Przed poprawką etap składni go nie obejmował. Wykonano na odtworzonym podzbiorze Node 22.16.0: 8/8 testów PASS, 1/1 osobna reprodukcja PASS, 3/3 kontrole składni PASS. Pełnej ośmioetapowej macierzy na checkoutcie nie uruchomiono (DNS GitHub). Nie jest to przegląd `backend/package-lock.json`, npm ci, Firebase Emulator, wdrożenie ani manualny odbiór; WP-07 PARTIAL.

---

## WP-07 — testy logiki WWW/PWA w lokalnej macierzy (2026-10-29)

**WP-07 PARTIAL.** Macierz `node tools/run-offline-tests.mjs` ma teraz osiem
etapów: do kontroli shared/backend/importera/bezpieczeństwa i składni dochodzą
rzeczywiste testy `node:test` z `web/src/*.test.js` (bez instalowania
Firebase ani Vite). Wymagane są `web/package.json` z `type: module`
i co najmniej jeden test WWW. Sprawdzane są wyniki TAP także dla plików
`.test.js`: brak zarejestrowanych testów, pominięcia, TODO i błędy
kończą się FAIL, zamiast fałszywego PASS. Proces otrzymuje minimalne
środowisko bez sekretów. Testy uruchamiają kod WWW i dane testowe
— to nie jest sandbox ani test działającej przeglądarki.

**Wykonano:** na lokalnym, odtworzonym podzbiorze runnera w Node.js
22.16.0: 13/13 testów PASS oraz 3/3 kontrole `node --check`.
Syntetyczna macierz 8/8 PASS; wstrzyknięte błędy backendu i WWW,
plik JS bez testów oraz niepoprawny moduł web zostały odrzucone.
Nie wykonano pełnej macierzy na checkoutcie, wszystkich testów WWW,
root/backend `npm ci`, Firebase Admin/Rules Emulator, Gradle ani usług
live. GitHub Actions pominięto (limit). Nadal brak zatwierdzonego
`backend/package-lock.json` i manualnych dowodów IAM, billing, TTL,
monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenia.

**NEXT:** pełny checkout, `node tools/run-offline-tests.mjs` (8 etapów),
przegląd backend lockfile, kontrolowane `npm ci`, emulatory i odbiór
manualny. **Nie oznaczać całego WP-07 jako DONE.**

---

## WP-07 — dodatkowa kontrola składni WWW/CJS (2026-10-28)

Siódmy etap offline parsuje teraz także `.js` i `.cjs` w kodzie WWW
(`web/src` i Vite), lokalnych narzędziach Firebase i testach CJS.
Nie importuje ani nie wykonuje tych plików. Przed rozszerzonym odbiorem
na rzeczywistym checkoutcie uruchom `node --test tools/check-offline-syntax.test.mjs` oraz
`node tools/run-offline-tests.mjs`.

Faktycznie: Node.js 22.16.0 — **6/6 PASS**, `node --check`
**2/2 PASS** na kopiach źródeł identycznych z GitHub. Celowo uszkodzone
JS/CJS wykryte. Brak pełnego checkoutu/macierzy, zatwierdzonego
`backend/package-lock.json`, root/backend `npm ci`, emulatorów,
live/Gradle i ręcznego evidence. GitHub Actions pominięto (limit).
WP-07 pozostaje **PARTIAL**.

---

## WP-07 — dodatkowy etap składni w lokalnej macierzy (2026-10-28)

`node tools/run-offline-tests.mjs` uruchamia obecnie **7 grup**:
dotychczasowe 6 oraz pełny przegląd składni `.mjs` kodu backend,
shared, lokalnych narzędzi i importera Sources. Komenda
`node tools/check-offline-syntax.mjs` wywołuje natywne `node --check`
bez importowania SDK i bez uruchamiania kodu analizowanych modułów.
Nie obejmuje kompilacji Kotlin/Gradle, testów Firestore Rules ani
rozwiązywania zależności npm. Jej sukces nie jest odbiorem WP-07.

Wykonane w tym cyklu: testy Node 22.16.0 na fiksturach
**15/15 PASS** (5 testów nowego modułu + 10 regresji runnera),
składnia **4/4 PASS**; SHA czterech testowanych plików są identyczne
z GitHub. Syntetyczny pełny przebieg **7/7 PASS**, kontrolowane
uszkodzenie składni **6/7 PASS** z raportem FAIL.
Pełny checkout, cała macierz offline i integracje nie zostały wykonane.
`backend/package-lock.json` nadal nie istnieje — wygeneruj go w
zaufanym środowisku, przejrzyj, zweryfikuj i dopiero potem wykonaj
`npm ci`, pełne zestawy testów oraz dwa emulatory. Wciąż wymagany
manualny odbiór IAM/billing/TTL/monitoringu, Auth/App Check,
Gemini/Vertex i klientów Android/WWW/PWA. Actions pominięte (limit).
**WP-07 PARTIAL; nie oznaczać DONE.**

---

## WP-07 — preflight znaczników w nowych odpowiedziach numeric (2026-10-28)

Zgodnie z `backend/NUMERIC_CONTENT_WP07.md`, format `numeric` odrzuca teraz kodopodobne znaczniki i piktogramy po prefiksie liczby. Przed pełnym odbiorem uruchom na kompletnym checkoutcie `node --test backend/test/numeric-markup-boundary.test.mjs backend/test/numeric-answer-content.test.mjs backend/test/answer-equivalence.test.mjs` i `node tools/run-offline-tests.mjs`. W tym podpakiecie natywnie uruchomiono tylko nowy test **2/2 PASS**, `node --check` dwóch plików **2/2 PASS**. Nie wykonano całej macierzy, `npm ci`, emulatorów ani testów live. Lockfile backendu i manualne bramki nadal są wymagane; **WP-07 PARTIAL**.

---

## WP-07 — blokada NODE_ENV/NODE_PATH przed npm ci (2026-10-28)

Przed root i backend `npm ci` skrypt `tools/npm-execution-guard.mjs`
odrzuca teraz także niepuste `NODE_ENV` oraz `NODE_PATH` (niezależnie
od wielkości liter). `NODE_ENV=production` powoduje pomijanie
devDependencies, a `NODE_PATH` pozwala zmienić wyszukiwanie modułów
dla kodu uruchamianego w Node. Aby uruchomić pełny odbiór, wyczyść
te ustawienia w **środowisku nadrzędnym**; nie wyłączaj bramki.
Puste wartości są dozwolone. Zachowano wcześniejsze blokady
`NODE_OPTIONS`, `NODE_EXTRA_CA_CERTS`, TLS i `npm_config_*`.
To tylko preflight, nie dowód bezpiecznej instalacji pakietów.

Faktycznie wykonano: Node.js 22.16.0, dokładne pliki modułu i testów:
przed zmianą **9/11 PASS** (dwa nowe przypadki odtworzyły błąd),
po zmianie **11/11 PASS**, `node --check` **2/2 PASS**.
Natywne `NODE_ENV=production npm config get omit` potwierdziło
`dev`, a bez ustawienia NODE_ENV brak pomijania (bez instalacji).
Nie wykonano pełnego checkoutu, kompletnej macierzy, npm ci,
Firebase Emulator, Gradle, live SDK/Gemini ani manualnych odbiorów;
GitHub Actions świadomie pominięto (limit).
`backend/package-lock.json` pozostaje brakującą bramką. WP-07 PARTIAL.

---

## WP-07 — ograniczenie środowiska macierzy offline (2026-10-28)

`node tools/run-offline-tests.mjs` nie przekazuje podprocesom żadnych
dowolnych zmiennych operatora, tokenów, `npm_config_*` ani `NODE_*`.
Lista dopuszczona: podstawowe ustawienia systemowe/locale/Java/terminala.
Pełny `node tools/verify-wp07-local.mjs --full --reviewed-lockfiles`
nadal wymaga osobnego, rzeczywistego przeglądu obu lockfile oraz
manualnych bramek chmurowych. Nie należy traktować izolacji zmiennych
jako sandboxu, przeprowadzonego audytu npm ani dowodu Firebase Emulator.
Natywne testy helpera: 4/4 PASS w Node 22.16.0, składnia 2/2 PASS;
pełna macierz i testy integracyjne runnera nieuruchomione.
WP-07 PARTIAL.

---

## WP-07 — izolacja NODE_* w macierzy offline (2026-10-28)

Podprocesy `node --test` i walidacji schematów nie dziedziczą
`NODE_OPTIONS`, `NODE_PATH`, `NODE_ENV`, `NODE_TEST_CONTEXT`
ani innych `NODE_*`. Cel: zachować deterministyczność uruchamiania i nie
wykonywać niezamierzonych hooków w potomku. Sam runner nadrzędny może
już być zmodyfikowany przez jego własne środowisko; nie jest to
izolacja sieci ani sandbox. Na lokalnej rekonstrukcji uruchomiono
2/2 testy Node 22.16.0 i 2/2 kontrole składni. Pełnej macierzy,
instalacji, Firebase Emulator ani ręcznych bramek nie uruchomiono.
GitHub Actions pominięte (limit). WP-07 PARTIAL.

---

## WP-07 — malformed interior numeric answer preflight (2026-10-28)

Helper odrzuca np. `5*/2`, `5//2`, `5==2`, `5+owoc`.
W izolowanym, odtworzonym podzbiorze Node.js 22.16.0
przeszło **12/12** testów i **4/4** kontrole składni.
Regresje powiązania z writerem i blind verifier dodano do repo,
lecz nie uruchomiono na pełnym checkoutcie.
Przed odbiorem WP-07 wymagane są nadal: zatwierdzony
`backend/package-lock.json`, pełna macierz, root/backend `npm ci`,
Firebase Admin/Rules Emulator oraz manualne IAM, billing, TTL,
monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy.
GitHub Actions pominięte świadomie (limit). **WP-07 PARTIAL.**

---

## WP-07 — weryfikacja wartości liczbowej (2026-10-28)

Regresje `numeric` są w `backend/test/numeric-answer-content.test.mjs`,
`backend/test/answer-equivalence.test.mjs` oraz
`backend/test/single-choice-answer-guard.test.mjs`.
Nowy helper: 3/3 Node PASS i 2/2 node --check PASS;
pełna macierz oraz `npm ci`, oba emulatory i manualne bramki
nie zostały wykonane. WP-07 PARTIAL.
Szczegóły: `backend/NUMERIC_CONTENT_WP07.md`.

---

## WP-07 — dodatkowy preflight obecności jednostek (2026-10-28)

Blind verifier nowych pytań i writer single_choice nie uznają już
`5 cm` za zgodne z `5` przy braku jednostki.
Na pełnym checkoutcie uruchom trzy testy backendowe wskazane w
`backend/UNIT_PRESENCE_WP07.md` oraz `node tools/run-offline-tests.mjs`.
Wykonane: Node helper 3/3 PASS, składnia 2/2 PASS, 34/34 izolowane
callbacki V8; nie jest to pełny test Node/SDK/Emulator.
Zaufany `backend/package-lock.json`, instalacje i manualne bramki
pozostają obowiązkowe. WP-07 PARTIAL.

---

## WP-07 — preflight jawnego formatu odpowiedzi (2026-10-28)

Blind verifier odrzuca już brakujące/nieznane `formatId`, nawet gdy
model i generator zwrócą identyczny tekst. Zapisano test regresyjny.
Wykonano 15/15 ukierunkowanych prób V8 z testowanym kodem, bez
uruchomienia pełnej suity Node ani emulatora. Odbiór wymaga
`node --test backend/test/answer-equivalence.test.mjs`,
`node tools/run-offline-tests.mjs`, zweryfikowanego backend lockfile,
`npm ci`, emulatorów i manualnych bramek. Zobacz
`backend/UNSUPPORTED_VERIFIER_FORMAT_WP07.md`. WP-07 PARTIAL.

---

## WP-07 — poprawiony test regresji tymczasowych HOME (2026-10-28)

Po wprowadzeniu `withIsolatedEmulatorHome` wcześniejsza regresja
`emulator child environment excludes inherited cloud targets and credentials`
wymagała nieaktualnego `HOME=/home/example` i błędnie traktowała
`CLOUDSDK_CONFIG` jako niedozwoloną odziedziczoną zmienną.
To sprzeczne z faktycznym działaniem dwóch demonstracyjnych procesów.
Teraz test wymaga różnych tymczasowych HOME/USERPROFILE, przypiętych
do nich APPDATA/LOCALAPPDATA/XDG i `CLOUDSDK_CONFIG`, braku
odziedziczonych ustawień Firebase/Google, oraz sprzątania obu
katalogów. Pozostałe kroki nadal zachowują standardowe HOME.

W natywnym Node.js 22.16.0 odtworzono regresję na czterech
dokładnych plikach GitHub: **10/11 PASS przed poprawką**, **11/11
PASS po poprawce**, `node --check` **4/4 PASS**. Pliki produkcyjne
pozostały niezmienione. To nie jest uruchomienie pełnej macierzy
`node tools/run-offline-tests.mjs` ani dowód działania
Firebase Emulator, `npm ci`, live SDK czy akceptacji chmury.
Nadal nie istnieje zatwierdzony `backend/package-lock.json`.
Nie przeprowadzono manualnych bramek ani GitHub Actions.

---

## WP-07 — tymczasowy HOME dla Firebase Emulator (2026-10-28)

Po odfiltrowaniu zmiennych chmurowych runner izoluje teraz także **pliki**
uwierzytelniające z profilu operatora. Każdy proces Firebase CLI w dwóch
krokach demo ma osobny tymczasowy HOME, USERPROFILE, APPDATA, LOCALAPPDATA,
XDG_CONFIG_HOME, XDG_DATA_HOME, XDG_CACHE_HOME, XDG_STATE_HOME i
CLOUDSDK_CONFIG. Katalog jest usuwany po spawnSync, również przy wyjątku.
Konfiguracja projektu nadal jest wymuszona jako demo-*.
Zwykłe testy offline i npm ci korzystają z niezmienionego HOME operatora.

**Uwaga:** Firebase CLI może potrzebować ponownego pobrania lub ręcznego
przygotowania binariów emulatora w izolowanym cache. Nie jest to
izolacja sieciowa; zależności, proxy, porty, IAM i dostępność emulatorów
wymagają osobnego odbioru. Nie traktować testu jako autoryzacji
produkcyjnego projektu.

**Rzeczywista weryfikacja:** nowy samodzielny helper i test uruchomiono
na Node.js 22.16.0: 3/3 PASS, 2/2 node --check PASS; wykonano proces
potomny Node i użyto fikcyjnego ADC. Test integracyjny runnera dodano,
ale bez pełnego checkoutu nie wykonano go natywnie. Nie wykonano npm ci,
emulatorów, Android/WWW, usług live ani Actions. WP-07 nadal PARTIAL.

---

# WP-07 — lokalne bramki odbioru backendu (PARTIAL)

## WP-07 — izolacja środowiska uruchamianych emulatorów (2026-10-28)

Dwie końcowe bramki `tools/verify-wp07-local.mjs --full --reviewed-lockfiles`
uruchamiają Firebase CLI wyłącznie z identyfikatorami projektów
`demo-matkonkurs-backend` i `demo-matkonkurs-rules`.
Przed uruchomieniem procesów potomnych runner usuwa odziedziczone
zmienne z prefiksami `GOOGLE_`, `GCLOUD_`, `GCP_`, `CLOUDSDK_`,
`FIREBASE_`, `FIRESTORE_`, `GEMINI_`, `VERTEX_` i `APP_CHECK_`,
niezależnie od wielkości liter. Następnie ustawia `GCLOUD_PROJECT`,
`GOOGLE_CLOUD_PROJECT` i `GCP_PROJECT` na odpowiedni identyfikator demo.
Odrzuca konfigurację kroku z projektem innym niż `demo-*`.
Nie zmienia zmiennych nadrzędnego procesu; zwykłe PATH, HOME i Java
pozostają dostępne lokalnym narzędziom. Firebase CLI nadaje właściwy
`FIRESTORE_EMULATOR_HOST` wewnątrz `emulators:exec`.

**Granice:** kontrola zmiennych nie usuwa domyślnych poświadczeń ADC
z dysku, konfiguracji proxy, dostępu do Internetu ani przypadkowych
wywołań innych usług; bezpieczne środowisko i test rzeczywistego
emulatora nadal wymagają odbioru. Nie uruchamiaj tej bramki z
produkcyjnymi danymi ani nie traktuj mocków jako testu SDK.
Nie zmieniono zależności, schematów, reguł Firebase ani sekretów.

**Rzeczywiste testy:** na lokalnej rekonstrukcji dwóch plików
źródłowych o SHA identycznych z `main`, Node.js 22.16.0:
przed poprawką nowe regresje wykazały 7/9 PASS, po poprawce
`node --test tools/verify-wp07-local.test.mjs` **9/9 PASS** oraz
`node --check` obu plików **2/2 PASS**. Nowe bloby kodu i testu mają
SHA odpowiadające natywnie testowanym plikom. To nie był pełny checkout.
`npm ci`, Firebase Emulator, rzeczywiste API, Android/WWW i
GitHub Actions nie były uruchamiane. WP-07 pozostaje **PARTIAL**.


To jest instrukcja **lokalnego** powtarzalnego sprawdzenia, a nie automatyczny
deploy ani zezwolenie na uruchomienie płatnych usług. Kanoniczne wymagania
pozostają w `AGENTS.md`, `ROADMAP.md`, `docs/ROADMAP_PLATFORM.md`
i `docs/DEVELOPMENT.md`.

## Dwa jawne tryby

Na **pełnym checkoutcie** `main`, z Node.js >= 22:

```sh
node --check tools/verify-wp07-local.mjs
node --test tools/verify-wp07-local.test.mjs
node tools/verify-wp07-local.mjs --offline
```

Tryb offline uruchamia istniejące sześć grup z
`tools/run-offline-tests.mjs`: walidacja shared, testy shared/backend/
importera, statyczna kontrola reguł oraz testy runnera. Brak pełnego
checkoutu, błędy i pominięte testy oznaczają FAIL. Nie wymaga instalacji
npm, ale **nie uruchamia** Firebase Admin SDK ani emulatora.

## Odbiór rozszerzony — dopiero po ręcznym przeglądzie zależności

Przed uruchomieniem przejrzyj i zatwierdź oba lockfile, w szczególności
`backend/package-lock.json`. W bieżącym `main` brakuje backendowego
lockfile; nie wolno tworzyć zastępczego JSON ani używać flagi potwierdzenia
bez faktycznego przeglądu. W zaufanym środowisku sieciowym można
przygotować kandydata poleceniem:

```sh
npm --prefix backend install --package-lock-only --ignore-scripts
```

Sprawdź wersje, pochodzenie i integralność całego grafu pakietów,
nietypowe selektory oraz zgodność z `backend/package.json`. Wykonaj
przegląd diff i zatwierdź lockfile do repo w osobnej recenzowanej zmianie.
Strukturalny walidator nie dowodzi autentyczności tarballi ani skryptów
instalacyjnych. Bez zatwierdzonych obu lockfile **nie uruchamiaj**
poniższego trybu:

```sh
node tools/verify-wp07-local.mjs --full --reviewed-lockfiles
```

Argument `--reviewed-lockfiles` oznacza **deklarację operatora**,
nie automatyczną recenzję pakietów. Skrypt fail-fast, w tej kolejności:
(1) backend `check-lockfile`, (2) kontrola root npm install surface,
(3) root `npm ci`, (4) backend `npm ci`, (5) sześć offline suites,
(6) składnia backend, (7) backend unit, (8) shared test,
(9) Firestore Admin SDK emulator i (10) Firestore client Security Rules emulator.
Nowa kontrola root blokuje `npm-shrinkwrap.json`, root `.npmrc`,
niezatwierdzone policies, lifecycle i dryf bezpośrednich zależności
przed instalacją. Szczegóły: `ROOT_INSTALL_PREFLIGHT_WP07.md`.
Zatrzymuje się przy pierwszym błędzie i zwraca niezerowy exit code.

Emulatory używają **wyłącznie demo projektów**
`demo-matkonkurs-backend` i `demo-matkonkurs-rules` oraz lokalnej
konfiguracji `firebase.json`. Komenda `npx --no-install firebase`
nie pobiera Firebase CLI przy uruchomieniu (musi już być w root
`node_modules`); sam emulator może wymagać pobrania binariów przy
pierwszym uruchomieniu. Skrypt nie uruchamia `firebase deploy`,
`firebase use`, GitHub Actions ani produkcyjnych API.
Dla przebiegów emulatorowych nadpisuje identyfikator projektu i usuwa
odziedziczone konfiguracje ADC/tokenów oraz adres Firestore emulatora;
Firebase CLI wyznacza własny loopback endpoint. Porty emulacyjne i
wymagania Java opisano w `backend/EMULATOR_WP07.md`.

## Czego ten wynik nie potwierdza

Nawet komplet PASS nie stanowi odbioru produkcyjnego. Osobnego,
udokumentowanego dowodu wymagają: konfiguracja IAM, billing i koszty
Vertex/Gemini, region/model, rzeczywiste Auth i App Check, polityka
Firestore TTL i backfill, Cloud Monitoring/alerty, poprawność
matematyczna i limity czasu płatnych generacji, migracje i izolacja
danych użytkowników oraz testy Android/WWW/PWA na urządzeniach.
Zachowaj prywatność Sources/PDF i rozdział PublicTest/PrivateAnswerKey.

## Dowody wykonania tego podpakietu

Node.js 22.16.0 na lokalnej kopii **nowych dwóch plików**:
`node --test tools/verify-wp07-local.test.mjs` — **6/6 PASS**;
`node --check` obu plików — **2/2 PASS**.
Testy sprawdzają plan, preflight brakującego lockfile, fail-fast,
demo-only konfigurację i błąd spawn na syntetycznych danych.
**Nie wykonano** pełnego `node tools/verify-wp07-local.mjs --offline`
ani `--full` na checkoutcie repo, `npm ci`, Firebase Emulator,
SDK live, Android/WWW czy wdrożenia. GitHub Actions pominięto
zgodnie z limitem. Cały WP-07 pozostaje **PARTIAL**.

## Aktualizacja bramki root npm (2026-10-26)

Dodatkowo dostępny jest niezależny `node tools/check-root-install-surface.mjs`
bez instalacji pakietów. Dołączono regresje do ostatniej z sześciu
logicznych suit offline. W lokalnej rekonstrukcji sześciu plików o SHA
zgodnych z gałęzią: Node 22.16.0, **19/19 PASS** testów narzędzi
oraz **6/6 PASS** `node --check`. Uruchomiono testy na syntetycznych
danych, **nie** pełną macierz checkoutu, `npm ci` ani emulator.
Zależności backendu i konfiguracja produkcyjna wymagają odrębnego
potwierdzenia; WP-07 pozostaje PARTIAL. GitHub Actions pominięte.

## Rozszerzenie preflight root npm (2026-10-26)

Kontrola root lockfile sprawdza teraz wszystkie 762 rekordy paczek, zgodnosc
adresu `resolved` z rejestrem npm i wersja oraz metadane `sha512`. Dopuszcza
udokumentowane aliasy npm z zaleznosci Firebase CLI. W izolowanym V8
sprawdzono rzeczywisty root lockfile i siedem sond (7/7 PASS). To nie jest
instalacja ani audyt pobranych tarballi. Natywny test pelnego checkoutu,
backend lockfile, `npm ci`, emulatory i produkcyjny odbior sa nadal otwarte.


**Dodatkowa weryfikacja natywna:** lokalnie odtworzono dokladnie dwa
zmienione pliki o Git blob SHA `c1f6935045ab0e1462817b33db344a2c05247978`
i `dd7308930b2b5c98c7462d0c240ac7ba58eae8d2`.
Node.js 22.16.0: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` **2/2 PASS**. Testy korzystaly z
syntetycznych fixture'ow, nie z pelnego checkoutu projektu, SDK ani
Firebase Emulator.

## Backend lock v3 — źródła link/bundle (2026-10-26)

`backend/scripts/check-lockfile.mjs` odrzuca teraz obecność `link`,
`inBundle` i `bundled` zarówno w głównym rekordzie `packages['']`,
jak i w dowolnym wpisie pakietu. Dotyczy to także wartości `false`:
sama obecność znacznika wymaga osobnego, zaufanego przeglądu źródła
instalacji; kanoniczny tarball i SHA-512 nie zastępują takiej kontroli.
Zachowano dotychczasowe reguły wersji, URL, nazw paczek, selektorów
i niezmieniony kontrakt backendu.

**Faktycznie uruchomiono:** Node.js 22.16.0 na odtworzonym zestawie
rzeczywistych modułów, o Git blob SHA zgodnych z repozytorium:
`node --test backend/test/lockfile-source-markers.test.mjs
backend/test/lockfile-install-surface.test.mjs` — **19/19 PASS**
(13 nowych scenariuszy, 6 dotychczasowych);
`node --check` implementacji, helpera i nowego testu — **3/3 PASS**.
Przed zmianą 12/13 nowych prób nie przechodziło (akceptowane niedozwolone
znaczniki), a poprawny lock przechodził. Przekazany do GitHub blob
implementacji i nowego testu jest identyczny z natywnie testowanym.
To **nie** jest pełny checkout ani zweryfikowany rzeczywisty
`backend/package-lock.json`; całej suity i emulatora nie uruchomiono.

Brak zweryfikowanego backend lockfile, zaufanego npm registry,
`npm ci`, Firebase Admin/Rules Emulator, manualnego IAM/billing/TTL/
monitoringu/Auth/App Check/Vertex/Gemini oraz Android/WWW/PWA.
GitHub Actions świadomie pominięto z powodu limitu. **WP-07 PARTIAL.**


## Backend .npmrc jako dodatkowa powierzchnia instalacji (2026-10-26)

Przed `npm --prefix backend ci` bramka
`node backend/scripts/check-lockfile.mjs` odmawia działania również
przy istnieniu `backend/.npmrc`, nawet pustego. Taki plik może
nadpisać rejestr npm lub politykę instalacji poza zatwierdzonym
`package-lock.json`. Wcześniej backend odrzucał
`npm-shrinkwrap.json`, a root analogicznie sprawdzał root `.npmrc`.
Celowa konfiguracja wymaga odrębnego przeglądu; nie omijaj preflight.
Konfigurację npm przekazaną przez środowisko, użytkownika i system
należy sprawdzić osobno przed faktycznym `npm ci`.

W odtworzonym zestawie 2 plików o blob SHA zgodnych z gałęzią
uruchomiono `node --test backend/test/lockfile-resolution-policy.test.mjs`
(**6/6 PASS**) i dwie kontrole `node --check` (**2/2 PASS**)
na Node.js 22.16.0. Dwie nowe regresje wykazały brak odmowy w starym kodzie.
Brak pełnego checkoutu, zweryfikowanego `backend/package-lock.json`,
`npm ci`, pełnych testów backend/shared i emulatorów; manualny odbiór
chmury i klientów nadal otwarty. GitHub Actions nie uruchamiano.
**WP-07: PARTIAL.**

## Npm execution environment preflight (2026-10-27)

The full runner now contains **11 ordered checks**. Before the first
`npm ci`, after both repository lock/install-surface audits, it runs
`node tools/npm-execution-guard.mjs`. This rejects `npm_config_*`
(overrides of registry, scripts, resolution paths and install settings)
regardless of case; nonempty Node code/TLS overrides; and default
`~/.npmrc` / Node-prefix `etc/npmrc`. No env values or file contents
are logged. Review and clean intentional corporate configuration before
rerunning; never disable TLS checks merely to get a green result.

Node 22.16.0: 24/24 focused native tests PASS, six syntax checks PASS.
In the actual isolated runtime `NODE_EXTRA_CA_CERTS` was inherited, so
an unmodified CLI invocation correctly failed. The same CLI returned PASS
with that environment variable absent as a **synthetic** clean invocation.
Other npm profiles, proxy/trust-store configuration, binary provenance,
actual tarball contents and scripts remain outside this structural gate.
Verified backend lockfile, npm ci, full checkout, Firebase emulator and
manual IAM/billing/App Check/Vertex/Android/WWW checks remain incomplete.
WP-07: PARTIAL.

## WP-07 — review of the exact Firebase Emulator command (2026-10-28)

The demo-only environment and isolated HOME cannot protect against an incorrect
`emulators:exec` argument. The acceptance runner now rejects any emulator
step other than the two reviewed `npx --no-install firebase emulators:exec`
invocations: Firestore Admin tests on `demo-matkonkurs-backend`, and client
Security Rules tests on `demo-matkonkurs-rules`. It verifies the CLI flags,
project/script pairing, emulator scope and exact nested command before spawning.
Extra flags, CLI downloads, deploy, unknown projects and modified subprocess
commands fail closed; the error never includes the original arguments.

Focused native Node.js 22.16.0: `node --test tools/demo-emulator-command-guard.test.mjs`
**6/6 PASS**; `node --check` on the new helper and test **2/2 PASS**.
Runner integration regression is committed but not executed natively on a full
checkout. No npm ci, real emulator, cloud SDK, GitHub Actions, Android/WWW or
manual live acceptance was run. The pinned invocation is not a network sandbox.

Next: full offline matrix on a checkout, vetted backend lockfile, root/backend
npm ci, Firebase Admin/Rules Emulator and manual IAM, billing, TTL, App Check,
Gemini/Vertex, privacy, Android/WWW/PWA and deployment checks. WP-07 PARTIAL.

## Minimalne środowisko procesów demo emulator (2026-10-28)

`tools/demo-emulator-environment.mjs` przekazuje do procesów lokalnego
emulatora tylko PATH, podstawowe zmienne Windows/Unix, locale, JAVA_HOME,
CI i ustawienia terminala. Osobno `tools/demo-emulator-home.mjs`
przypisuje nowe HOME, USERPROFILE, APPDATA, XDG i CLOUDSDK_CONFIG.
Wszystkie cele są przypięte do `demo-matkonkurs-backend` albo
`demo-matkonkurs-rules` i sprawdzone przez guard polecenia.

Nie przechodzą dowolne sekrety i kontekst rodzica, npm_config_*,
NODE_OPTIONS, NODE_PATH, NODE_EXTRA_CA_CERTS, przełączniki TLS ani
ustawienia proxy. W sieci korporacyjnej może być konieczne przygotowanie
binariów emulatora przed testami; brak proxy w procesie potomnym
jest celowy, nie stanowi błędu Firebase. Kontrola nie zastępuje audytu
PATH/Java, npm, ruchu sieciowego i Firestore Rules.

Natywny Node.js 22.16.0:
`node --test tools/demo-emulator-environment.test.mjs` **5/5 PASS**
i dwa `node --check` PASS na plikach o SHA zgodnym z GitHub.
Regresje runnera zostały zmienione i włączone do offline matrix,
ale nie były uruchomione na pełnym checkoutcie. WP-07 PARTIAL.
