# MatKonkurs WWW

This is a training client (Vite, PWA), not a trusted contest/ranking backend. A full-length paper or two model calls do not guarantee contest-level difficulty or mathematical correctness.

## Implemented (state 2026-12-22)

- Contests: Kangur, Alfik, LEON, Puchacz Piotr, OMJ, Olimpus Mathematics (autumn and winter session), Olimpus Logic and Fenek (grades 1-4). Each has its own offline engine (`src/kangur-core.js`, `alfik-core.js`, `leon-core.js`, `omj-core.js`, `olimpus-core.js`, `logika-core.js`, `fenek-core.js`, Puchacz in `generic-questions.js`) reading the same catalogs as Android (`shared/generation/*.v1.json`).
- Offline papers for every contest and grade with family rotation (`src/offline-rotation.js`), so any number of papers can be generated; grade 3 uses dedicated grade-3 families. Visuals are attached only when they faithfully show the task data (`source-visual.js`, `alfik-visual.js`).
- 5/10/full length profiles, all answer formats (single/multiple choice, numeric, OMJ true/false), deterministic scoring identical to Android (LEON open tasks 2 pts, Olimpus ±1 per decision, Puchacz task points from the archive), stable IDs, autosave/resume/navigation/timer, answer review, browser A4 Print / Save as PDF.
- Bulk print (local generator only, home screen, 2–30 papers): generates that many different, non-repeating papers of the selected contest/grade/mode in one go, and opens them as one multi-page PDF (`src/bulk-papers.js`, `src/print.js:batchPrintableHtml`), with a separate confirm-gated answer-key export. No attempt/history record is created.
- Google/email authentication, student pseudonyms, private summary history and export.
- OMJ proof grading is not implemented; LEON timing is a training setting.

Checks: `npm ci && npm run check:local` (lint, typecheck, all Node tests, Vite build). Deployment to Firebase Hosting: [docs/DEPLOY.md](../docs/DEPLOY.md) (computer or Termux).

The new explicit AI option invokes Firebase AI Logic through firebase/ai. One call creates new questions; an independent call solves public questions without the proposed answer key. Structural, repeated-mechanism, recent-text and answer-agreement checks reject invalid output. A rejected or failed AI call is reported, never silently replaced with offline exercises. These client-generated exams remain rankingEligible=false, and their answers stay on the device, just like local practice. They are NOT the future server exam contract.

Settings now provide database/App Check diagnostics, a real AI connectivity probe, and optional PDF analysis (10 MB maximum). The user explicitly consents before a blank reference PDF is sent to Google AI. Only whitelisted abstract metadata can be confirmed and stored locally; skills from compatible metadata can guide later generation. No source PDF, copied historical questions or private answer key are published to Firestore. URL import and central profile publication are still missing.

History first uses the indexed owner/date query. Only a recognized missing/building-index error enables a paginated owner-filter-only fallback. Permission errors do not broaden reads. Fallback scans at most 2,000 owner records but rejects a result exceeding 500 instead of silently truncating it. Indexed reads use an extra 501st-document sentinel, checked before filtering invalid envelopes. In both paths, over-limit results return `history/too-large` and preserve local history; complete pagination and missing sort fields still require separate acceptance. Failed reads never clear local history; failed uploads remain queued but do not block fetching existing history. Empty, loading and failed student lists are distinct UI states.

## Build and activation

Use the existing package-lock.json: `npm ci`, `npm test`, `npm run build` in web/. No new dependency is required. Public Firebase web configuration goes in .env.local (development) or .env.production.local (deployment; `tools/deploy/firebase-web-config.mjs` can write it). No service-account or private Gemini API key belongs there.

See [AI/Firebase activation](../docs/AI_FIREBASE_ACTIVATION.md). AI defaults off until Firebase AI Logic and a matching production App Check provider are configured. The deploy scripts (`tools/deploy/deploy-web.sh`, Termux wrapper `termux-deploy-web.sh`) deploy Hosting only; it does not change security rules, accounts, billing or student data. A named database must be explicitly configured; the default is (default).

## Still missing

Shared server generator/scorer and private answer-key separation; trusted ranking publication; contest-quality calibration, diagrams and proof assessment; HTTPS import/central confirmation; AI tutor; Android account/history synchronization and Room migration; full account/profile erasure and retention; service-worker shell. The ranking UI is only a reader. See ROADMAP.md and the preserved original acceptance criteria.

## Evidence and limits

This recovery ran 23 new Node tests of cloud coordination/AI validation, 6 Python configuration-restore tests, and Bash/JavaScript syntax checks. The production Vite build, Android Gradle build, Firebase Emulator, real OAuth/Firestore/App Check and actual Gemini requests were NOT run in this environment. The phone publisher runs the full npm test/build before publishing.

19 local Chromium checks passed at 390x844 and 1366x900: empty profiles, final-answer save, indexed fallback, retry after failure, retained history, token-free diagnostics, two-call AI flow, invalid-AI rejection, PDF confirmation, account isolation after logout and layout overflow. Browser plugin not available. Localhost navigation was blocked by browser policy, so code was loaded into an offline in-memory harness, with mocked SDKs and synthetic questions. These checks are not production integration evidence. The earlier 17-test/print evidence is recorded in WEB_PARITY_RECOVERY.md; it was not rerun against the entire original generator in this recovery. No Actions run was started.

## WP-12 — typowany shell i rozdzielenie narzędzi (2026-11-04)

Pozostajemy na **Vite**, żeby bez niepotrzebnego przepisywania zachować bieżące trenowanie, historię, logowanie i PDF. Moduł `src/platform-shell.ts` wprowadza typowane ścieżki powłoki i nawigację; dotychczasowy silnik pozostaje w JavaScript. Diagnostyka, lokalna analiza PDF i strony matryc znajdują się teraz pod **Ustawienia → Narzędzia opiekuna** (nie w nawigacji ucznia). Dostęp przez bezpośrednie URL pozostaje możliwy: nie jest to granica autoryzacji.

`manifest.webmanifest` i ikona SVG zapewniają metadane powłoki, ale **nie uruchamiają service workera, cache offline ani instalowalności gwarantowanej na wszystkich urządzeniach** — to WP-18. Vite transpiluje TypeScript w buildzie, lecz sam nie wykonuje pełnego typecheck; dodatkowe typowanie i powiązanie aktywnego flow z `shared/` oraz Firebase bootstrap pozostają w WP-12. Projekt nie dostał nowych zależności. Testy Node 22 korzystają z `--experimental-strip-types`; pełne `npm ci && npm test && npm run build` wymagają checkoutu i zaufanego rejestru. Brak zmian kluczy odpowiedzi, Firestore Rules, Room i produkcyjnego deployu.

## WP-12 — wspólny Attempt v1 i typowany bootstrap (2026-11-04)

Ścieżka zapisu nowego podsumowania WWW do Firestore w `src/firebase.js` używa teraz współdzielonego walidatora `../shared/attempt-contract.mjs` oraz rzeczywistych wersjonowanych schematów Attempt/RankingCompatibility v1. Nie zmienia to dotychczasowego modelu treningu ani nie czyni wyników WWW zaufanym rankingiem. Niekompletne, niezgodne lub zawierające prywatne pola podsumowanie jest odrzucane przed zapisem, bez usuwania lokalnej historii. Odczyt historycznych danych nadal korzysta z dotychczasowej ścieżki kompatybilności.

`src/firebase-bootstrap.ts` normalizuje wyłącznie **publiczną** konfigurację Firebase i App Check z `VITE_*`, zachowując poprzedni wybór bazy i providera. Nie zawiera sekretów serwerowych. Uruchomienie Node: `node --experimental-strip-types --test src/firebase-bootstrap.test.js`; wspólny walidator: `node --test ../shared/attempt-contract.test.mjs`. Testy jednostkowe nie zastępują `npm ci && npm test && npm run build`, testów UI ani Firebase Emulator. Aktywny generator WWW nadal używa starego kontraktu lokalnego — spięcie GeneratorRequest/Response v1 stanowi kolejny zakres.

## WP-12 — przygotowanie protokołu generatora (2026-11-04)

`src/generator-contract.ts` mapuje **tylko** wybrany profil/tryb na `GeneratorRequest v1` z `shared/generator-protocol.mjs`. Aktywna ścieżka AI wykonuje walidację parametrów wstępnych, lecz wciąż korzysta z Firebase AI Logic w przeglądarce; nie przesyła żądania do backendu i nie tworzy zaufanego testu. Nie przesyła profilu dziecka, treści zadań, kluczy, rozwiązań ani prywatnych źródeł. Przygotowany port Callable sprawdza dopasowanie `requestId`, pochodzenie `backend`, kształt `PublicTest` i izolację answer key przez ten sam strażnik co backend oraz unieważnia odpowiedź po zmianie sesji. Port nie jest aktywowany, bo WP-07 nadal wymaga ręcznego wdrożenia i testów Auth/App Check. Nie wolno zamieniać starego lokalnego arkusza zawierającego poprawne odpowiedzi w `GeneratorResponse v1`.

Uruchomienie testów kontraktu na pełnym checkoucie: `node --experimental-strip-types --test src/generator-contract.test.js` z katalogu `web/`; pełny `npm ci && npm test && npm run build` i rzeczywisty Callable/Firestore/Rules/urządzenia pozostają niepotwierdzone.

## WP-12 — ścisłe typowanie WWW i kontrola przed buildem (2026-11-04)

`web/tsconfig.json` sprawdza w trybie `strict` istniejące moduły TypeScript powłoki, bootstrapu Firebase i adaptera generatora. Deklaracja `shared/generator-protocol.d.mts` opisuje publiczne typy `GeneratorRequest/Response v1` i `PublicTest v1`, a `src/generator-contract.type-test.ts` wymusza rozróżnienie odpowiedzi sukces/błąd i brak pól prywatnych w typie publicznym. Typowanie **nie zastępuje** runtime `assertGeneratorRequest/Response` ani serwerowych reguł dostępu — szczególnie dla pól zagnieżdżonych w wizualizacjach.

`typescript@5.8.3` jest zależnością deweloperską przypiętą razem z integralnością archiwum w `package-lock.json`. Po wykonaniu `npm ci` uruchom `npm run typecheck`, `npm test` i `npm run build`; polecenie `build` zatrzymuje się na błędzie TypeScript przed Vite. To nie jest pełna migracja legacy JavaScript do TypeScript ani nowe wdrożenie. W odizolowanym podzbiorze o SHA zgodnych z repo: lokalny `tsc -p tsconfig.json` oraz 9 testów Node przeszły; odizolowany Chromium sprawdził 6 warunków nawigacji. **Nie wykonano** pełnego `npm ci`, `npm test`, buildu Vite, lintu całego WWW, rzeczywistego przepływu przeglądarkowego ani Firebase Emulator; brak DNS / pełnego checkoutu. GitHub Actions pominięto.

## WP-12 — statyczny lint i bramka lokalnego buildu

Polecenie `npm run lint` przechodzi przez wszystkie pliki JS/TS w `web/src/` oraz `web/scripts/`, a także `vite.config.js`. Za pomocą parsera już przypiętego `typescript@5.8.3` sprawdza składnię i obecność nierozwiązanych znaczników konfliktów oraz blokuje `debugger`, bezpośrednie `eval(...)` i konstruktor `Function`. Następnie wykonuje ścisły `npm run typecheck` dla modułów TypeScript. Nie jest to ESLint ani pełna analiza semantyczna legacy JS — brak dodatkowych zależności i zmian lockfile.

`npm run build` wymaga przejścia lintu przed uruchomieniem Vite. Nowe testy lintera znajdują się w `scripts/lint.test.mjs` i zostały dopięte do `npm test`. Na **pełnym, zaufanym checkoucie** z Node.js >=22 uruchom z katalogu `web/`: `npm ci`, potem `npm run check:local` (lint + wszystkie testy + build Vite). Każda porażka zatrzymuje weryfikację; `npm run check:local` nie jest poleceniem deployu.

**Odbiór manualny:** uruchomić powyższe polecenia i testy przeglądarkowe na mobile/desktop (trening, timer, historia, logowanie, narzędzia opiekuna, import/druk PDF), osobno Auth/App Check/Firestore Rules na dwóch kontach oraz zgodność backendu po zatwierdzonym wdrożeniu. Statyczny lint nie dowodzi, że te testy lub Firebase Emulator przeszły. Service worker pozostaje w WP-18; nie przełączamy aktywnego generatora na niewdrożony Callable.

## WP-13 — potwierdzanie profili WWW po zapisach

Google/e-mail Auth i dokumenty `students/{studentId}` (Student v1, `ownerUserId`) pozostają współdzielone z Androidem. Po dodaniu lub zmianie pseudonimu klient ponownie pobiera pełną listę profili z serwera (`getDocsFromServer`, filtr właściciela, limit 200), weryfikuje identyfikator i pseudonim zapisanej pozycji i dopiero wtedy uaktualnia listę/wybór profilu. Nie wystarcza lokalny cache ani samo powodzenie wywołania zapisu. Przy braku potwierdzenia zapis nie jest cofany, lecz UI pokazuje stan błędu i umożliwia ponowne odświeżenie; sesja i dane lokalne nie są usuwane. Nie zmieniono schematu Student v1, Rules, Room ani sposobu uwierzytelniania.

To nie jest dowód autoryzacji w produkcji. Na pełnym checkoucie uruchom `cd web && npm ci && npm run check:local`, następnie Firebase Auth/Firestore Rules Emulator z dwiema różnymi sesjami i App Check oraz sprawdź utworzenie/zmianę profilu na WWW i odczyt tej samej pozycji w Androidzie. Osobno sprawdź odebranie własności/usunięcie profilu podczas zapisu, odłączenie sieci i zmiany konta. Rzeczywisty backend/deploy wymagają odrębnej zgody.

## WP-14 — wybór konfiguracji profilu treningowego

WWW odczytuje wersjonowane *lokalne* profile konkursów przez `profileFor` przy każdym rozpoczęciu arkusza. Przed uruchomieniem generatora sprawdza dozwolony konkurs, klasę, etap, tryb (5/10/pełny) i trudność (`mixed` albo 1–5); kategorię, edycję i `profileVersion` wyznacza z profilu, nie z pól formularza. Przy zmianie konkursu nie zachowuje nieobsługiwanego etapu ani trudności. OMJ pozostaje w trybie testowym — część otwarta wymaga jeszcze UI w WP-15. Dla Puchacza Piotra nie oferujemy numerycznej trudności, ponieważ dotychczasowy lokalny silnik jej nie obsługuje.

Wybrana trudność wpływa na parametr lokalnego generatora dla audytowanych profili i na żądany poziom w promptach obecnego generatora AI w przeglądarce. **Nie jest to dowód skutecznej kalibracji ani oficjalnego poziomu konkursu.** Adapter `GeneratorRequest v1` przenosi tę samą wartość i wyłącznie publiczne identyfikatory profilu, bez danych dziecka i kluczy odpowiedzi. Aktywne generowanie nadal działa w starym, lokalnym przepływie; **nie używa** niezatwierdzonego backendu ani `referenceProfiles` jako źródła publicznie zatwierdzonych ustawień. Odczyt serwerowo zatwierdzonych profili, polityk i kalibracja wymagają kolejnego przyrostu WP-14. Przed odbiorem: `cd web && npm ci && npm run check:local`, testy rzeczywistych formularzy i osobno Auth/App Check/Rules Emulator.

## WP-14 — informacyjny odczyt zatwierdzonych profili Firestore

Przy rozpoczęciu treningu WWW wykonuje ograniczony do 2 sekund, wyłącznie serwerowy
odczyt konkretnego `referenceProfiles/{SHA256([contestId, profileVersion])}`.
Identyfikator jest zgodny z `backend/src/firestore-ports.mjs`; Firestore Rules
udostępniają tylko dokumenty `approved:true`. Klient wymaga zgodności
`schemaVersion:1.0`, konkursu, wersji, edycji, kategorii, etapu, klasy,
modelu punktacji i liczby zadań z **lokalnym** profilem. Polityka musi mieć
spójne sumy punktów; do UI trafiają wyłącznie liczba/czas i trzy udziały
trudności (easy/medium/hard). Żadnych hashy źródeł, rubryk, instrukcji,
prywatnych PDF-ów ani answer key w projekcji.

Brak profilu, niezatwierdzony draft, rozbieżność, brak App Check, offline
i timeout dają ten sam jawny status fallback. Trening nie jest blokowany,
pozostaje lokalny i **nie jest** kalibrowany serwerowo. Nawet przy dopasowanym
profilu odczyt jest tylko informacyjny: nie zmienia generatora, oceniania,
rankingu ani nie włącza Callable. Nie jest to dowód aktualnego zatwierdzenia
konkretnych profili w projekcie Firebase. Testy jednostkowe:
`node --test src/approved-practice-profile.test.js`; pełny odbiór:
`npm ci && npm run check:local`, dwa konta Rules Emulator, App Check,
offline/timeout oraz formularze WWW. Brak deployu.
