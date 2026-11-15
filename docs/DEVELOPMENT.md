# Development

## Wymagania

Projekt składa się z aplikacji Android (`app/`), strony WWW/PWA (`web/`), wspólnych kontraktów i katalogów (`shared/`) oraz backendu (`backend/`, jeszcze niewdrożony).

Rekomendowane środowisko:

- JDK 21 (jak CI; moduł `app` kompiluje się do Java 11),
- Gradle 9.3.1 — repozytorium nie ma wrappera, CI instaluje go przez `gradle/actions/setup-gradle`,
- Android SDK 36 (`platforms;android-36.1`), build-tools 36.0.0,
- Node.js ≥ 22 (WWW, shared, backend, narzędzia),
- Android Studio zgodne z używaną wersją AGP/Kotlin,
- Git.

## Firebase

Dla pełnej funkcjonalności potrzebny jest `app/google-services.json` z właściwego projektu Firebase.

Plik nie jest commitowany.

Bez konfiguracji Firebase aplikacja powinna zachować możliwość korzystania z generatora offline, ale:

- Firebase AI Logic nie będzie działać,
- synchronizacja wspólnej biblioteki Firestore nie będzie działać.

Instrukcja Firestore: [FIREBASE_REFERENCE_LIBRARY.md](FIREBASE_REFERENCE_LIBRARY.md).

## Build

Komendy odpowiadające workflow CI:

```bash
gradle --no-daemon testDebugUnitTest
gradle --no-daemon assembleDebug
```

Na maszynie z małą ilością pamięci: `gradle --no-daemon --max-workers=1 --no-configuration-cache -q :app:testDebugUnitTest`.

WWW i kontrole bez sieci:

```bash
cd web && npm ci && npm run check:local   # lint AST, typecheck, wszystkie testy Node, build Vite
node tools/run-offline-tests.mjs           # shared, backend, importer, model bezpieczeństwa (8 zestawów)
```

Budowanie podpisanego APK i wdrożenie strony: [DEPLOY.md](DEPLOY.md). Gdy GitHub Actions nie przydziela runnera, APK buduje się lokalnie skryptem `tools/deploy/build-android-apk.sh`.

## Katalogi szablonów offline

Źródłem prawdy są pliki `shared/generation/*.v1.json`. Android czyta kopie z `app/src/main/resources/`, które muszą być **identyczne bajt w bajt** (testy WWW sprawdzają to dla Kangura, Alfika, LEON i Olimpusa; pozostałe sprawdzaj `cmp`) — po każdej zmianie skopiuj plik do obu miejsc. Zasady pisania szablonów:

- wyrażenia odpowiedzi są w RPN; liczebniki odmieniaj tokenem `{n|1|2-4|5+}` (lub `{~n|...}`, gdy ma być tylko forma bez liczby); słownik form: `shared/generation/numeral-lexicon.json`, kontrola: `web/src/numeral-agreement-check.js`,
- arytmetykę treści i wyjaśnień sprawdza `web/src/offline-arith-check.js` (test na wszystkich konkursach),
- polecenie ma być zrozumiałe dla ucznia danej klasy; grafikę dołączaj tylko, gdy wiernie przedstawia dane i nie zdradza odpowiedzi (`web/src/source-visual.js`, `alfik-visual.js` i odpowiedniki `*VisualFactory.kt`),
- zmiana liczby rodzin wymaga aktualizacji testów katalogów (`LeonCatalogTest`, `AlfikCatalogTest`, testy `*-grade-fit` na WWW),
- **regex w Kotlinie:** Android (ICU) odrzuca nieescapowany `}` — używaj `Regex("\\{([^{}]+)\\}")`. Testy JVM tego nie wykrywają; pilnuje tego `AndroidRegexCompatibilityTest`.

## Testy

Przy zmianach generatora lub profili konkursowych wymagane są testy dotyczące co najmniej:

- liczby zadań,
- typów pytań,
- punktacji,
- kar za błędy,
- poziomu trudności,
- unikalności pytań,
- trybów treningowych.

Przy zmianach biblioteki referencyjnej wymagane są testy:

- whitelisty parsera,
- braku pełnej treści zadań,
- wieloklasowych profili,
- etapów Puchacza i OMJ,
- prywatności payloadu Firestore,
- konfliktu/zgodności SHA-256.

## Testy Firestore w emulatorze

Wymagane: Node.js 22, Java 21 oraz npm. Testy nie korzystają z produkcyjnego projektu Firebase ani z `google-services.json`.

Szybka kontrola statyczna modelu bezpieczeństwa, bez emulatora:

```bash
npm run test:security-model
```

Sprawdza ona m.in. obecność deny-by-default, prywatność Storage, backend-only dla answer keys/source metadata oraz wymagane indeksy.

```bash
npm ci
npx firebase emulators:exec --only firestore --project demo-matkonkurs-rules "npm run test:firestore"
```

Plik `tests/firestore.rules.test.cjs` sprawdza legacy bibliotekę oraz izolację właścicieli dla users/students/attempts/skillStats, brak klientowego dostępu do privateAnswerKeys/sourceMetadata, backend-only dla testów i profili, zasady rankingu oraz deny-by-default. Workflow `.github/workflows/firestore-rules.yml` uruchamia się tylko przy zmianach reguł i ich testów. Testy lokalnego cache i przejścia do kanonicznego profilu uruchamia `testDebugUnitTest` w Android CI.

Emulator sprawdza Security Rules, ale nie egzekwowanie App Check. Reguły mogą ograniczyć schemat i długość `analysisJson`, nie mogą wiarygodnie ocenić semantyki tekstu ani wykryć danych osobowych ukrytych w ciągach znaków. Przed otwarciem publikacji szerokiej grupie potrzebny jest moderowany backend.

## Zasady zmian w Room

1. Nie usuwaj danych użytkownika bez wyraźnej potrzeby.
2. Przy zmianie schematu zwiększ wersję Room.
3. Dodaj jawną migrację.
4. Nie używaj destrukcyjnej migracji jako skrótu.
5. Dodaj test lub co najmniej walidację SQL migracji.

## Deploy reguł platformy

Produkcja jest manualnym gate'em. Po zweryfikowaniu właściwego projektu Firebase wdrażaj jednocześnie reguły Firestore, indeksy i Storage:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage --project <PROJECT_ID>
```

Nie uznawaj tego deployu za wykonany bez rzeczywistego potwierdzenia z Firebase Console/CLI.

## Zasady zmian w Firestore

Przed dodaniem pola do `reference_library_v1` trzeba równocześnie zaktualizować:

- `SharedReferenceLibraryService`,
- `firestore.rules`,
- dokumentację modelu danych,
- testy serializacji/deserializacji.

Zmiana formatu wspólnej kolekcji powinna zwiększyć `schemaVersion` lub użyć nowej kolekcji wersjonowanej, jeśli nie da się zachować kompatybilności.

## Zasady generatora AI

Nie usuwaj pipeline'u wieloetapowego tylko po to, aby uprościć kod.

Docelowy przepływ:

1. planner/blueprint,
2. generation,
3. structural validation + deduplication,
4. independent verification,
5. offline fill/fallback.

Prompt powinien wymagać nowych zadań, a nie przeróbek istniejących przez zmianę liczb.

## Zasady importu URL

Nie osłabiaj zabezpieczeń SSRF.

Każdy redirect musi zostać ponownie zwalidowany.

Nie włączaj bezwarunkowo `followRedirects(true)` w kliencie importującym materiały referencyjne.

## Pull request

PR powinien zawierać:

- opis celu,
- listę najważniejszych zmian,
- wpływ na prywatność/dane, jeśli występuje,
- opis testów,
- informację o migracjach,
- ograniczenia walidacji.

Jeśli GitHub Actions kończy job z `steps=[]`, oznacza to, że nie ma dowodu na wykonanie testów. Nie opisuj takiego runu jako „testy przeszły” ani jako potwierdzony błąd kodu.

## Release signing

Wydania GitHub i lokalne APK są podpisywane trwałym kluczem debug (`~/.android/debug.keystore`, sekret `ANDROID_DEBUG_KEYSTORE_BASE64`); aktualizacja instaluje się tylko przy tym samym certyfikacie — patrz [DEPLOY.md](DEPLOY.md). Odcisk SHA-1/SHA-256 każdego używanego klucza musi być dodany w Firebase (aplikacja Android), inaczej AI Logic odrzuca żądania.

Build `--play-release` dla Google Play używa:

- `KEYSTORE_PATH`
- `STORE_PASSWORD`
- `KEY_PASSWORD`
- aliasu `upload`

Sekrety nie mogą trafiać do repozytorium.

## Checklist przed mergem

- branch jest aktualny względem `main`,
- PR jest bez konfliktów,
- testy zostały faktycznie wykonane albo ograniczenie CI jest jasno opisane,
- brak sekretów,
- brak pełnych historycznych arkuszy w commitach,
- dokumentacja odpowiada zmianom architektury,
- migracje baz danych są zachowane.

## Backend Gemini (WP-07, częściowo)

Node 22, `npm --prefix backend run check` i `npm --prefix backend test` obejmują również nowy port Gemini. Modelowy test mockowanego transportu można uruchomić bez instalowania zewnętrznych SDK: `node --test backend/test/gemini-model-ports.test.mjs`. Testy te nie potwierdzają poprawności matematycznej rzeczywistych arkuszy ani SDK.

`backend/package.json` przypina `@google/genai@2.30.0` dla opcjonalnego serwerowego Vertex AI używającego Application Default Credentials. Nie commituj tokenu, konta serwisowego ani pliku z kluczem. Przed deployem: zaakceptuj osobno koszty i IAM Vertex, sprawdź obsługę nazw modeli i regionu, zainstaluj zależności oraz wygeneruj/zweryfikuj lockfile w zaufanym środowisku sieciowym, uruchom pełne testy, Emulator Suite i ręczne testy Auth/App Check/AI. Brak samoczynnego przełączenia z Firebase AI Logic Gemini Developer API na płatny Vertex. Nadal brak eksportu funkcji do wdrożenia.

## WP-07 — weryfikacja pochodzenia tarballi backendu

Po wygenerowaniu `backend/package-lock.json` w zaufanym środowisku
wykonaj `npm --prefix backend run check:lockfile`, a następnie
`npm --prefix backend ci`. Offline check wymaga nie tylko HTTPS
`registry.npmjs.org`, ale też kanonicznego URL archiwum odpowiadającego
nazwie oraz dokładnej wersji każdego pakietu z `packages`, również
dla zagnieżdżonych i scoped zależności. Zwykłe aliasowanie nazwy przez
`name` bez weryfikacji jest odrzucane; prawidłowy alias npm trzeba
jawnie przejrzeć i osobno udokumentować, nie wyłączać zabezpieczenia
globalnie. Nadal sprawdź ręcznie cały wygenerowany diff i pochodzenie
archiwów — sam format URL i metadane SHA-512 nie są dowodem ich
autentyczności. `npm ci` i pełne testy SDK/Emulator pozostają wymagane.

## WP-07 — telemetryka generatora bez identyfikatorów użytkowników

Nowy pakiet `backend/src/generation-telemetry.mjs` ma test bez zależności zewnętrznych: `node --test backend/test/generation-telemetry.test.mjs`. Dodatkowy `backend/test/firebase-v2-telemetry.test.mjs` weryfikuje granicę Callable na syntetycznych zdarzeniach; należy uruchomić go wraz z pełnym `npm --prefix backend test` po odtworzeniu repozytorium. `npm --prefix backend run check` obejmuje składnię adaptera i modułu telemetrycznego. Pełne instrukcje wyłącznie manualnego ustawienia alertów i ograniczenia widoczności logów: `backend/MONITORING_WP07.md`. Żaden test nie zastępuje instalacji zależności, testów Emulator Suite/SDK ani zatwierdzenia kosztów i wdrożenia.

## WP-07 — testy ponowienia po limicie dostawcy Gemini

Po błędzie dostawcy AI 429 istniejący `requestId` powinien nadawać się do
odzyskania po wygaśnięciu 90-sekundowego lease; nie utrwalamy zwrotnego
`RATE_LIMITED` jako statusu `done`. Nowe regresje obejmują planowanie,
generowanie, weryfikację i ponowne przejęcie lease, bez drugiego naliczania
limitu godzinowego (atomowość nadal wymaga osobnego Firebase Emulator).
Komenda do uruchomienia po pobraniu repozytorium:
`node --test backend/test/generation-core.test.mjs`.
Po naprawie npm uruchom także `npm --prefix backend run check`,
`npm --prefix backend test` oraz testy emulatorowe opisane wyżej. Nie
traktuj odizolowanych testów JavaScript V8 jako natywnych testów Node.

## WP-07 — odnowienie Firestore lease podczas generowania Gemini

Serwerowy `jobs.renew` działa transakcyjnie wyłącznie dla bieżącego,
niewygasłego lease należącego do tego samego użytkownika i żądania.
Wywołania modelu odnawiają lease co 1/3 okresu. Utrata lub awaria odnowienia
zatrzymuje zapis wyniku, bez ujawnienia prywatnych danych. Bez migracji
Room/Firestore i bez dodatkowego naliczenia godzinowego limitu.

Po uzyskaniu dostępu do zależności wykonaj:
```bash
node --test backend/test/generation-core.test.mjs backend/test/firestore-ports.test.mjs
npm --prefix backend run check
npm --prefix backend test
```
Osobno w bezpiecznym, izolowanym projekcie demonstracyjnym wykonaj test
Firestore Admin SDK z `backend/emulator-tests/firestore-admin.test.mjs`
według `backend/EMULATOR_WP07.md`. Test emulatorowy został dodany,
ale nie wykonany. Testy Auth/App Check, rzeczywisty Gemini i ręczna
konfiguracja produkcyjna nadal są wymagane.

## WP-07 — wielopartiowa niezależna weryfikacja Gemini

`node --test backend/test/gemini-model-ports.test.mjs` zawiera regresje dla
arkuszy przekraczających pojedynczy limit wejścia 40 000 znaków. Sprawdzają
porządek identyfikatorów, brak klucza odpowiedzi w wejściu, preflight
późniejszych partii oraz przerwanie po negatywnej weryfikacji. Ten test
wymaga rzeczywistego uruchomienia na pełnym checkout; w kontroli 2026-10-24
wykonano 24/24 callbacków testowych w izolowanym V8 z atrapami Node/GenAI.
Model może wykonać do ośmiu niezależnych weryfikacji na próbę, więc przed
wdrożeniem należy zaakceptować wyższy koszt i sprawdzić limity Vertex.
Brak lockfile i testów Firebase Emulator; Actions nadal pomijamy.

## WP-07 — widoczne duplikaty w opcjach

`backend/src/visible-choice-guard.mjs` zapewnia spójną kontrolę nowych
arkuszy w rdzeniu i adapterze Gemini. Dedykowany test bez zewnętrznych SDK:
`node --test backend/test/visible-choice-guard.test.mjs`.
Regresje integracyjne są w `backend/test/generation-core.test.mjs`
i `backend/test/gemini-model-ports.test.mjs`. Po odzyskaniu dostępu do
pakietów uruchom pełne `npm --prefix backend run check` oraz
`npm --prefix backend test`; nie utożsamiaj krótkiego testu helpera
z weryfikacją Firestore Emulator lub prawdziwego modelu.

## WP-07 — shared PublicTest visible-answer guard

`shared/public-visible-text-guard.mjs` nie ma zależności zewnętrznych.
Szybka natywna regresja (Node.js 22+) to:
```bash
node --check shared/public-visible-text-guard.mjs
node --test shared/public-visible-text-guard.test.mjs
```
`npm --prefix shared test` obejmuje obecnie wszystkie `*.test.mjs`
oraz `validate-contracts.mjs`; uruchom ją na pełnym checkout przed
przyjęciem rozwiązania. W środowisku przygotowania wykonano tylko 4/4
natywnych testów nowego helpera; 25 callbacków całej suity wykonano
w izolowanym V8 z zastępczymi implementacjami Node. Nie traktuj tego jako
pełnego natywnego uruchomienia. Backend SDK, Firebase Emulator, prawdziwy
Auth/App Check i Vertex nadal wymagają osobnego evidence.

## WP-07 — sprawdzenie niejednoznacznych opcji single_choice

Dwie osobne regresje sprawdzają, czy `5` / `5 cm`, równoważne liczby
z różnym zapisem oraz synonimy jednostek nie mogą być alternatywami
jednej nowo wygenerowanej odpowiedzi w Androidzie. Tylko format
`single_choice` ma tę ochronę; `multiple_choice` nadal porównuje ID.
Po pobraniu pełnego repo uruchom `node --test
backend/test/single-choice-answer-guard.test.mjs
backend/test/structured-answer-guard.test.mjs`. Pełne testy backend/shared,
Firestore Emulator i integracja klientów pozostają osobnymi bramkami.
Szczegóły: `backend/SINGLE_CHOICE_SCORER_PARITY_WP07.md`.
