## WP-07 — bezstratna granica historii WWW (2026-10-29)

Odczyt indeksowany i fallback nie zwracają już częściowej historii jako pełnej: powyżej 500 rekordów zwracają neutralny błąd, zachowując lokalne wyniki i pending. Indeks ma dodatkowy 501. dokument jako sentinel. To nie jest jeszcze pełna synchronizacja v1/v2 ani migracja. Regresje dodane do `cloud-utils.test.js`; skoncentrowane próby V8 12/12 PASS, pełne testy Node/SDK/Emulator nadal do wykonania. WP-07 PARTIAL.

## WP-07 — diagnostyka Firebase bez surowych kodów SDK (2026-10-29)

Ustawienia WWW pokazują tylko publiczne, rozpoznane kody błędów (lub neutralne `unknown`/`app-check`/`ai`), nie surowy tekst `error.code` mogący zawierać ścieżki lub dane konta. Gdy użytkownik wyloguje się lub zmieni konto podczas sprawdzania App Check, profili lub historii, spóźniony raport jest odrzucany, a nie przypisywany nowej sesji. Weryfikacja: 8/8 zapisanych regresji w dostosowanym V8, nie pełne natywne testy Node i nie rzeczywiste Firebase. Na pełnym checkoutcie uruchom `node --test web/src/cloud-utils-diagnostics.test.js` i pełną macierz offline. Bez zmian schematów, uprawnień, klucza odpowiedzi i zależności; WP-07 nadal PARTIAL.

## WP-07 — prawidłowe liczby w diagramach (2026-10-29)

Diagramy zegara, osi i wykresów nie przyjmują już `null`, booleanów ani pustych tekstów jako zera. Jawnie nieprawidłowa skala wykresu jest błędem, a nie cichą korektą. Prawidłowe wartości liczbowe i tekstowe liczby dziesiętne nadal działają. Testy `node --test src/visual.test.js` dodano, lecz nie uruchomiono jeszcze na pełnym checkoutcie. To kontrola jakości lokalnego WWW, nie zastępstwo serwerowej walidacji generatora.

## WP-07 — spójność lokalnej sesji i wydruku (2026-10-29)

Wersja WWW zachowuje aktywne odpowiedzi, gdy zegar urządzenia
nie pozwala poprawnie zakończyć testu, oraz wymaga kompletnego wyniku
przed udostępnieniem wydruku rozwiązań. Arkusz bez odpowiedzi nadal
można drukować. To nie jest serwerowa izolacja klucza odpowiedzi.
Pełna weryfikacja przeglądarkowa i integracja z backendem są nadal otwarte.

# MatKonkurs WWW - Firebase/AI recovery 2026-10-09

This is a training client, not Android feature parity and not a trusted contest/ranking backend. A full-length paper or two model calls do not guarantee contest-level difficulty or mathematical correctness.

## Implemented

The existing 38-template local bank, 5/10/full length profiles, four answer formats, deterministic scoring, stable IDs, autosave/resume/navigation/timer, submitted/correct answer review, browser A4 Print / Save as PDF, Google/email authentication, student pseudonyms, private summary history and export remain available. LEON 20 questions/45 minutes remains an unverified training profile; Puchacz weights are simplified; OMJ proof grading is not implemented.

The new explicit AI option invokes Firebase AI Logic through firebase/ai. One call creates new questions; an independent call solves public questions without the proposed answer key. Structural, repeated-mechanism, recent-text and answer-agreement checks reject invalid output. A rejected or failed AI call is reported, never silently replaced with offline exercises. These client-generated exams remain rankingEligible=false, and their answers stay on the device, just like local practice. They are NOT the future server exam contract.

Settings now provide database/App Check diagnostics, a real AI connectivity probe, and optional PDF analysis (10 MB maximum). The user explicitly consents before a blank reference PDF is sent to Google AI. Only whitelisted abstract metadata can be confirmed and stored locally; skills from compatible metadata can guide later generation. No source PDF, copied historical questions or private answer key are published to Firestore. URL import and central profile publication are still missing.

History first uses the indexed owner/date query. Only a recognized missing/building-index error enables a paginated owner-filter-only fallback. Permission errors do not broaden reads. Fallback scans at most 2,000 owner records but rejects a result exceeding 500 instead of silently truncating it. Indexed reads use an extra 501st-document sentinel, checked before filtering invalid envelopes. In both paths, over-limit results return `history/too-large` and preserve local history; complete pagination and missing sort fields still require separate acceptance. Failed reads never clear local history; failed uploads remain queued but do not block fetching existing history. Empty, loading and failed student lists are distinct UI states.

## Build and activation

Use the existing package-lock.json: `npm ci`, `npm test`, `npm run build` in web/. No new dependency is required. Public Firebase web configuration goes in .env.local. No service-account or private Gemini API key belongs there.

See [AI/Firebase activation](../docs/AI_FIREBASE_ACTIVATION.md). AI defaults off until Firebase AI Logic and a matching production App Check provider are configured. The phone publisher deploys indexes and Hosting only; it does not change security rules, accounts, billing or student data. A named database must be explicitly configured; the default is (default).

## Still missing

Shared server generator/scorer and private answer-key separation; trusted ranking publication; contest-quality calibration, diagrams and proof assessment; HTTPS import/central confirmation; AI tutor; Android account/history synchronization and Room migration; full account/profile erasure and retention; service-worker shell. The ranking UI is only a reader. See ROADMAP.md and the preserved original acceptance criteria.

## Evidence and limits

This recovery ran 23 new Node tests of cloud coordination/AI validation, 6 Python configuration-restore tests, and Bash/JavaScript syntax checks. The production Vite build, Android Gradle build, Firebase Emulator, real OAuth/Firestore/App Check and actual Gemini requests were NOT run in this environment. The phone publisher runs the full npm test/build before publishing.

19 local Chromium checks passed at 390x844 and 1366x900: empty profiles, final-answer save, indexed fallback, retry after failure, retained history, token-free diagnostics, two-call AI flow, invalid-AI rejection, PDF confirmation, account isolation after logout and layout overflow. Browser plugin not available. Localhost navigation was blocked by browser policy, so code was loaded into an offline in-memory harness, with mocked SDKs and synthetic questions. These checks are not production integration evidence. The earlier 17-test/print evidence is recorded in WEB_PARITY_RECOVERY.md; it was not rerun against the entire original generator in this recovery. No Actions run was started.


## WP-07 — blokada wydruku rozwiązań dla nieukończonej sesji (2026-10-29)

`printableHtml(session, true)` odmawia eksportu klucza, gdy brak poprawnych
znaczników `startedAt`, `finishedAt` lub obiektu wyniku, a także gdy
data zakończenia poprzedza rozpoczęcie. Wydruk bez odpowiedzi nie zmienia
działania; po prawidłowym zakończeniu rozwiązania nadal można drukować.
`openPrint` wywołuje walidację przed otwarciem okna.

Lokalne regresje: `node --test web/src/print.test.js`; testują aktywną
sesję, uszkodzone dane oraz zakończoną próbę. Dotychczasowy klient WWW
nadal przechowuje odpowiedzi w pamięci urządzenia: ta kontrola UI/eksportu
nie zastępuje serwerowego podziału PublicTest/PrivateAnswerKey z WP-07
ani ochrony przed modyfikacją kodu JS przez użytkownika. Bez wdrożenia.


## WP-07 — bezpieczne metadane w wydruku/PDF (2026-10-29)

W `web/src/print.js` zarówno `profile.grade`, jak i `question.points` są teraz kodowane przez `escapeHtml` przed wstawieniem do dokumentu drukowania. Wcześniej te dwa pola były jedynymi tekstowymi wartościami profilu/pytania interpolowanymi bez kodowania; spreparowane wartości mogły utworzyć aktywne elementy HTML w nowym oknie `document.write`. Pozostałe widoczne teksty nadal podlegają dotychczasowemu kodowaniu, a grafika ma własną walidację.

Wykonano `node --test web/src/print.test.js` (**4/4 PASS**) i `node --check` (**2/2 PASS**) w Node.js 22.16.0 na dokładnych blobach GitHub, z atrapą `visual.js` (wszystkie testy używają `visual: null`). W izolowanym V8 nowa regresja nie przechodziła na poprzednim kodzie (pozostałe trzy przechodziły). Pełny checkout, `npm ci`, Vite/Chromium E2E i Firebase nie były wykonywane. Bramka ukończenia sesji pozostaje, ale lokalny klient nadal posiada legacy answer key; nie jest to serwerowa izolacja odpowiedzi.

