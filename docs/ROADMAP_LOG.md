# ROADMAP LOG — archiwum dziennika pracy runnera

Ten plik jest **archiwum**, nie kolejką zadań. Do 2026-11-02 dziennik cykli runnera był dopisywany do `ROADMAP.md`; przeniesiono go tutaj bez zmian treści (najnowsze wpisy u góry). Aktualny plan, tabela statusów i kolejka zadań: [`ROADMAP.md`](../ROADMAP.md). Runner NIE czyta tego pliku przy wyborze zadania.

---

## WP-19 — prywatne kolekcje i App Check: regresje (2026-11-05)
- Zakres: test odmowy get/list/create/update/delete pięciu wewnętrznych kolekcji Sources dla anonimowego, właściciela i obcego konta; statyczny audyt v2 Callable, WWW i Storage.
- Firestore Rules i Storage Rules **bez zmian**; brak zmian danych, Room, wersji schematów, źródłowych PDF i backendowych eksportów.
- Sprawdzenie statyczne przed PR: 5/5 kolekcji mają `allow read, write: if false`; 4/4 factory options mają `enforceAppCheck: true`; 5/5 backend granic mają Auth/App Check.
- Nowe testy Rules Emulator **dodane, nieuruchomione**; brak pełnego checkoutu z powodu DNS prywatnego GitHub, brak `npm ci`, Node full suite, Emulator i LIVE.
- GitHub Actions: nie uruchamiano (limit); App Check enforcement w Firebase Console, 2 konta i Storage IAM/retencja wymagają ręcznego odbioru.
- WP-19 nadal PARTIAL; kolejny agentowy zakres: polityka weryfikacji uprawnień/abuse i odbiór nowych Rules na rzeczywistym emulatorze.

## WP-18A — serwerowa analiza PDF i prywatna orkiestracja (2026-11-04)
**PARTIAL.** Moduły `source-metadata-ai.mjs` (Google GenAI transport, ściśle oczyszczony JSON metadanych) i `source-import-service.mjs` (intake → existing draft lookup → AI → Admin-only draft) bez eksportu Callable i bez zmiany schematu.
**OWNER:** `source-import-draft.mjs` odczytuje istniejący szkic wyłącznie po UID+SHA; brak klientowego API; brak automatycznej publikacji.
**OFFLINE ISOLATED:** Node 22.16.0 `node --test backend/test/source-metadata-ai.test.mjs` 8/8 PASS, `node --check` 3/3 PASS; lokalnie odtworzone aktualne zależności review/response oraz stub HTTP intake, **nie** pełny checkout.
**NIE WYKONANO:** pełny `node tools/run-offline-tests.mjs` (8/8), `npm ci`, pełny backend test, Firebase Emulator/Auth/App Check, live Gemini/Vertex, rzeczywiste PDF/HTTPS, Android/WWW, deploy. DNS do GitHub nie działa; Actions pominięte zgodnie z limitem.
**NEXT:** Callable v2 Auth/App Check z transakcyjną quota i account-deletion fence, bezpieczny file upload/Storage, emulator dwóch kont i odbiór operatora.

---

## WP-12 — TypeScript v1 generator + typecheck przed Vite (2026-11-04)
**PARTIAL.** Deklaracje `shared/generator-protocol.d.mts`, typowany adapter generatora, testy typów bez pól prywatnych; `typescript@5.8.3` przypięty w package i lock; `npm run build` poprzedzony ścisłym `tsc -p tsconfig.json`.
**OFFLINE (podzbiór, SHA=GitHub):** `tsc` 5.8.3 PASS (6 plików źródłowych/deklaracji), `node --experimental-strip-types --test` 9/9 PASS (platform-shell + firebase-bootstrap), kontrole składni czterech modułów TS PASS.
**BROWSER ISOLATED:** Chromium bez pełnej aplikacji, transpilowany moduł shell, 6/6 asercji nawigacji PASS. Nie jest to dowód pełnego flow/Callable.
**BRAK:** DNS do github.com i zaufanego npm registry, pełny checkout, `npm ci`, natywne pełne `npm test`, build Vite, lint WWW, Firebase SDK/Rules Emulator, Android/Room, FIX-0 8/8, wdrożenie i test live. Actions nie uruchamiano (limit).
**NEXT:** zamknąć lint + pełną matrycę test/build/przeglądarka w zaufanym środowisku; następnie MANUAL dla Auth/App Check/deploy. WP-12 nie DONE.

---

## WP-10 — pierwsza strona serwerowej historii Androida (2026-11-04)

**PARTIAL.** Dodano `AndroidCloudHistory` i `CloudAttemptSummary`: właściciel Student v1, `Source.SERVER`, 50 ostatnich Attempt v1, ścisła allowlista bez odpowiedzi, unieważnianie callbacków po zmianie konta/profilu, brak zapisu do Room. Historia lokalna pozostaje dostępna.
**STATIC/LOCAL:** kompilacja `CloudAttemptSummary.kt` oraz `AndroidCloudHistory.kt` przez `kotlinc` z atrapami Firebase SDK (nie realnym Android SDK) — PASS; 9/9 lokalnych asercji Kotlin kontraktu — PASS; `git hash-object` obu testowanych plików zgodny z GitHub blob SHA.
**BRAK:** DNS github.com (checkout), pełne 8/8 offline FIX-0, Gradle/JUnit/Robolectric, instalacja zależności, indeks Firebase w środowisku docelowym, Rules Emulator dwóch kont, App Check, test urządzenia/sieci. Actions pominięte; nie wykonano deployu.
**NEXT:** stronicowanie ponad pierwsze 50, konflikty i skillStats/testy; WP-20 migracja legacy. WP-10 nie DONE.


## WP-07 — bezpieczne deskryptory argumentów zbierania historii v1/v2 (2026-11-02)

**PARTIAL.** Nieaktywny koordynator `collectCompleteOwnerAttemptSnapshots` dotąd destrukturyzował opcje przed `try/catch`. Getter `maxPagesPerSource` lub innego argumentu mógł rzucić prywatną ścieżkę Sources i ominąć neutralny błąd, a getter callbacku mógł uruchomić obcy kod przed walidacją sesji. Opcje są teraz czytane wyłącznie z własnych, enumerowalnych deskryptorów zwykłego obiektu (także null-prototype). Brakujące i niepoprawne argumenty odmawiają przed odczytem danych. Domyślny limit 100 stron, jawne `undefined`, zwykłe i zamrożone opcje pozostają kompatybilne. Dodatkowe obce gettery nie są wykonywane. JavaScript Proxy w przeglądarce nadal może wykonywać pułapki refleksji — to **nie** sandbox ani reguła Firestore.

**Faktyczna weryfikacja:** na źródle z main wykryto ujawnienie `private token /Sources/pupil.pdf` przez getter opcji. Po poprawce **26/26 scenariuszy PASS** w izolowanym JavaScript V8, z adaptacją istniejących testów Node (nie jest to natywne `node --test`). Brak kompletnego checkoutu (DNS github.com), `npm ci` (DNS registry.npmjs.org; brak `backend/package-lock.json`), pełnej macierzy, Firebase Admin/Rules Emulator, Gradle, przeglądarki i Actions (limit). Nie zmieniano kontraktów, schemaVersion, Room, Firestore Rules, aktywnego czytnika WWW, zależności, Sources ani danych produkcyjnych. Luka bezpośredniego odczytu historycznych `attempts`/`skillStats` przez byłych właścicieli pozostaje otwarta. Przed aktywacją potrzebne: pełne natywne testy, zaufany lockfile, Emulator, prywatny backup, audyt owner/orphans, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring, rollback i ręczna zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — wejście koordynatora odczytu Attempt bez getterów (2026-11-02)

Na kompletnym checkoutcie (Node >= 22) uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-snapshot-total-budget.test.js web/src/attempt-snapshot-input.test.js` oraz `node tools/run-offline-tests.mjs`. Nowe regresje sprawdzają wstrzyknięcie getterów do argumentów `ownerUid`, `sessionIsCurrent`, callbacków SDK i limitu stron: nie wolno ich wykonać ani ujawnić ich wyjątków. Sprawdzają też własne deskryptory, zamrożone/null-prototype opcje, `undefined` przy opcjonalnym limicie i revoked Proxy. W tym cyklu wykonano 26/26 scenariuszy adaptowanych do V8 na pobranych źródłach; pełnego `node --test`, emulatora ani `npm ci` nie uruchomiono (DNS/lockfile). Browser Proxy nie daje ochrony przed samą refleksją. `attemptsV2` pozostaje nieaktywny.

---

## WP-07 — łączny limit tekstu w przygotowanym dual-read Attempt (2026-11-02)

**PARTIAL.** `web/src/attempt-snapshot-pages.js` wcześniej ograniczał każdy pojedynczy wiersz do 100 000 jednostek UTF-16, ale zerował licznik pomiędzy wierszami, stronami i kolekcjami. Dwie osobno poprawne strony mogły więc łącznie przekazać dziesiątki lub setki MB tekstu do pamięci WWW. Nowy limit **32 Mi (33 554 432) jednostek UTF-16** działa na sumę wszystkich stronic legacy `attempts` i v2 `attemptsV2` w ramach jednego wywołania. Przekroczenie powoduje neutralną odmowę całej historii, bez zwracania częściowego wyniku. Dotychczasowe limity na wiersz, liczbę stron i dokumentów pozostają; zwykłe małe rekordy z obu źródeł są nadal akceptowane. Nie jest to dokładny limit bajtów procesu, izolacja JS Proxy ani zabezpieczenie serwerowe.

**Faktycznie wykonane testy:** Node.js 22.16.0 na izolowanym, bajtowo zgodnym z GitHub podzbiorze `web/src/attempt-snapshot-pages.js` i istniejącej suity: przed poprawką nowe regresje wykryły brak limitu (1/3 PASS, 2/3 FAIL); po poprawce **20/20 natywnych testów PASS** (17 istniejących + 3 nowe), `node --check` dla zmienionego modułu PASS. Oryginalny test i kod przed zmianą miały SHA zgodne z `main`; kod i nowy test po zmianie mają blob SHA zgodne z branchem. **Nie** wykonano pełnego checkoutu, całej macierzy `node tools/run-offline-tests.mjs`, `npm ci` (nadal brak `backend/package-lock.json` i DNS npm), Firebase Admin/Rules Emulator, Gradle, przeglądarki, live Firebase, migracji, wdrożenia ani Actions (wyczerpany limit).

Mechanizm pozostaje **niewłączony do aktywnej WWW**; bez zmian schematów, Firestore Rules, Android/Room, zależności, prywatnych Sources i danych produkcyjnych. Luka bezpośredniego odczytu historycznych `attempts`/`skillStats` przez byłego właściciela pozostaje **otwarta**. Przed przełączeniem konieczne są pełne testy klienta i emulatora, zaufany lockfile backendu/`npm ci`, prywatny backup, audyt aktualnej własności i orphanów, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring/rollback oraz ręczna zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — odłączenie stron dual-read od mutowalnych danych SDK (2026-11-02)

**PARTIAL.** Przygotowany (jeszcze niewłączony) koordynator odczytu Attempt v1/v2 wcześniej przechowywał referencje do wierszy otrzymanych z adaptera. Między końcem odczytu legacy a zakończeniem asynchronicznego odczytu v2 callback mógł zmienić identyfikator ucznia, liczbę punktów lub klucz rankingu już zaakceptowanego wiersza. Teraz każda strona legacy i v2 jest kopiowana synchronicznie przed kolejnym await, wyłącznie z własnych pól danych zwykłych obiektów i gęstych tablic, przy limitach głębokości, liczby elementów i wielkości tekstu. Gettery i dziurawe tablice są odrzucane bez odczytu wartości. Późniejsza zmiana oryginalnego wiersza nie wpływa na snapshot przekazany do walidatora i reconciliacji. Nie obiecuje to ochrony przed JS Proxy (przeglądarka nie ma bezpiecznego testu Proxy), spójności transakcyjnej wielu zapytań ani uprawnienia do zmiany Firestore Rules. Bez zmian aktywnego odczytu WWW, schematów, Android/Room, backendu, źródeł, zależności, danych i deployu.

**Faktyczna weryfikacja:** w JavaScript V8 na rzeczywistym źródle z `main` odtworzono mutację wiersza podczas drugiego await; po poprawce celowane kontrole scenariuszy odłączenia, getterów, niegęstych tablic, cykli i podstawowego odczytu PASS. Nowe natywne regresje zapisano w `web/src/attempt-snapshot-pages.test.js`, ale **nie uruchomiono** ich przez Node: kontener wykonawczy był niedostępny. Nie uruchomiono `node tools/run-offline-tests.mjs`, `npm ci` (brak `backend/package-lock.json`), Firebase Emulator, Gradle, browser E2E, usług live ani Actions (wyczerpany limit). Brak manualnego evidence.

**NEXT:** na zaufanym pełnym checkoutcie wykonać `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-dual-read.test.js` i pełną macierz offline, przygotować i audytować lockfile backendu oraz `npm ci`, uruchomić realny Rules/Admin Emulator. Przed migracją i aktywacją v2: backup, audyt właścicieli i orphanów, starsze klienty, IAM/Auth/App Check, monitoring/rollback i ręczna zgoda operatora. Stare Rules nadal pozwalają byłemu właścicielowi bezpośrednio odczytać `attempts`/`skillStats`. **WP-07 NIE DONE.**

---

## WP-07 — tylko własne pola danych w odpowiedzi claim Firestore (2026-11-02)

**PARTIAL.** Backend odrzuca teraz w odpowiedzi portu `jobs.claim` pola `state`, `leaseId` i `retryAfterSeconds` z getterów, Proxy, nieenumerowalnych deskryptorów i instancji klas. Odczyt własnego deskryptora ze zwykłego obiektu lub obiektu o prototypie null nie wykonuje obcego kodu. Zmienne `state` i `leaseId` nie mogą autoryzować płatnego wywołania przez getter; nieprawidłowe `retryAfterSeconds` wraca do konserwatywnego 3600 s. Realny `createFirestorePorts().jobs.claim` zwraca zwykłe obiekty — kontrakt nie zmienia się. To nie zastępuje autorytatywnego `jobs.isActive` ani Auth/App Check.

Wykonano natywnie Node.js 22.16.0 na izolowanym, bajtowo potwierdzonym podzbiorze: przed zmianą 1/6 nowych testów PASS, po zmianie **29/29 PASS** (11 dotychczasowych lease, 7 claim-state, 5 lease-port, 6 nowych); `node --check` 5 plików PASS. Przed odczytem źródła potwierdzono jego blob SHA względem `main`. Nie wykonano pełnego checkoutu, ośmioetapowego `node tools/run-offline-tests.mjs`, `backend/package-lock.json`/`npm ci`, Firebase Emulator, Gradle, testów przeglądarkowych, usług live ani Actions (limit). Nie wykonywano danych produkcyjnych ani deployu.

**NEXT:** kompletny checkout i backend/shared/offline testy, zaufany lockfile i `npm ci`, prawdziwe testy Firebase Admin/Rules Emulator; osobno ręczne IAM/Auth/App Check, koszty, monitoring, starsi klienci, backup, audyt ownership/orphans, rollback i zgoda operatora przed migracją. Stare reguły nadal mogą udostępniać historyczne `attempts`/`skillStats` dawnym właścicielom. **WP-07 NIE DONE.**

---

## WP-07 — eksport rozwiązań po częściowej ocenie opisowej WWW (2026-11-02)

**PARTIAL.** W zakończonym treningu opisowym odpowiedź częściowo poprawna ma partialCount i nie podnosi wrongCount. Dotychczas bramka printableHtml(session, true) liczyła ją jako błąd, przez co odmawiała pobrania rozwiązań pomimo ukończenia testu. Teraz kontrola rozróżnia partial / wrong, wymaga spójnych liczników i flag szczegółów oraz punktów częściowych ściśle między 0 a maksimum. Niespójna ocena i aktywne podejście nadal nie mogą odblokować rozwiązań. Wariant zwykłego PDF nie zawiera odpowiedzi; stare wyniki deterministyczne bez partialCount zachowują poprzednią semantykę. Brak zmian Androida, Room, Firestore, Rules, schematów, prywatnych Sources, zależności i danych.

**Wykonane kontrole:** na poprzednim main odtworzono błąd dla poprawnej oceny częściowej; po poprawce 12/12 izolowanych scenariuszy JS V8 PASS na kodzie pobranym z GitHub z atrapą renderVisual. Dodano trzy natywne regresje do web/src/print.test.js, lecz NIE uruchomiono ich natywnie bez kompletnego checkoutu (DNS). Nie wykonano ośmioetapowego node tools/run-offline-tests.mjs, backend/package-lock.json / npm ci, Firebase Admin/Rules Emulator, Gradle, przeglądarki, usług live, migracji, deployu ani Actions (limit). Brak ręcznego evidence.

**NEXT:** pełny zaufany checkout, node --test web/src/print.test.js web/src/answer-review.test.js, pełna macierz offline, audyt lockfile i npm ci, realny demo Firebase Emulator, ręczny przegląd WWW/PDF i starych klientów. Przed produkcyjną zmianą zasad dostępu wymagane nadal backup, audyt owner/orphans, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Dawny właściciel wciąż może odczytać historyczne attempts/skillStats według starych reguł. **WP-07 NIE DONE.**

---

## WP-07 — bezpieczny odczyt autorytatywnego portu lease przed płatnym AI (2026-11-02)

**PARTIAL.** Backendowy `probeActiveGenerationLease` wcześniej odczytywał `jobs.isActive` dwukrotnie. Własny getter mógł zwrócić funkcję i wykonać dowolny kod w trakcie sprawdzania dzierżawy; Proxy mogło wykonywać pułapki podczas odczytu. Teraz port Admin SDK musi być zwykłym obiektem (lub null-prototype) z własną, enumerowalną właściwością danych `isActive` typu function. Walidacja nie uruchamia getterów ani pułapek Proxy, zachowuje odbiorcę metody i używa jednej przypiętej funkcji. Fałszywy/niedostępny port i niejednoznaczna odpowiedź nadal wstrzymują kolejne płatne etapy. Prawdziwy port `createFirestorePorts().jobs` używa własnej metody, więc jego kontrakt pozostaje zachowany.

**Wykonane lokalnie:** Node.js 22.16.0, na izolowanych plikach zgodnych z Git blob SHA: przed poprawką 2/5 nowych testów PASS (3 ujawniły problem); po poprawce **23/23 natywne testy PASS** (11 dotychczasowych `lease-probe`, 7 `claim-state`, 5 nowych `lease-port-descriptor`) oraz **2/2 `node --check` PASS**. Nie wykonano pełnego checkoutu, ośmiu etapów `node tools/run-offline-tests.mjs`, `backend/package-lock.json`/ `npm ci`, realnego Firebase Admin/Rules Emulator, Gradle, browser E2E, usług AI live ani GitHub Actions (limit). Bez zmian kontraktów, schematów, reguł Firestore, Room, Android/WWW, prywatnych Sources, zależności, danych i produkcyjnego deployu.

**NEXT:** pełny zaufany checkout + wszystkie testy backend/shared i macierz offline, zatwierdzony lockfile backendu, `npm ci`, prawdziwy demo Admin/Rules Emulator oraz ręczne IAM/Auth/App Check, billing/Vertex, TTL/monitoring, Android/WWW, backup, audyt owner/orphan, zgodność starszych klientów, rollback i zgoda operatora przed produkcyjną migracją. Bezpośredni legacy read `attempts`/`skillStats` przez byłego właściciela nadal pozostaje nierozwiązany. **WP-07 NIE DONE.**

---

## WP-07 — kanoniczne NFC dla nowych pseudonimów uczniów WWW (2026-11-02)

**PARTIAL.** Nowe i edytowane pseudonimy WWW/PWA wcześniej zachowywały różne sekwencje Unicode, choć wyświetlały tę samą nazwę, np. `Zo\u0301sia` vs `Zósia`. `web/src/student-display-name.js` po sprawdzeniu **dotychczasowego limitu 80 jednostek UTF-16 na wejściu po trim** stosuje złożenie NFC. Nadal weryfikuje oryginalne wejście pod kątem niewidocznych znaków, niepełnych surrogate i emoji ZWJ; nie wykonuje NFKC ani nie utożsamia odmiennych alfabetów i symboli matematycznych. Obie aktywne ścieżki (`create` i `rename/updateDoc`) korzystają z tego samego helpera. Nie ma migracji istniejących danych, wymogu unikalności, zmiany Student v1, Firestore Rules, Android/Room, backendu, prywatnych Sources, zależności ani produkcyjnych zapisów. Starsze klienty mogą nadal tworzyć nazwy bez NFC, więc to **nie** globalny kontrakt serwerowy.

**Wykonane kontrole:** Node.js 22.16.0 na odtworzonym, izolowanym podzbiorze plików: **22/22 natywne testy PASS** (`student-display-name.test.js`, `student-display-name-invisible.test.js`, nowy `student-display-name-nfc.test.js`, `student-profile-write.test.js`), **2/2 `node --check` PASS** dla zmienionego helpera i nowej suity. Niezmienione pliki odpowiadały blob SHA z GitHub; przetestowany helper ma SHA `2aaa8b56b24c4f942b142aadd4364f28c9959618`, a nowy test `65f7e7052ec549997522d1cc60fa31c7b669b0f3`. To **nie** test pełnego checkoutu. Nie wykonano `student-profile-wiring.test.js`, ośmiu etapów `node tools/run-offline-tests.mjs`, `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, browser E2E, deployu ani Actions (wyczerpany limit). Brak manualnego evidence.

**NEXT:** na zaufanym pełnym checkoutcie uruchomić wskazane cztery suity wraz z `student-profile-wiring.test.js` oraz `node tools/run-offline-tests.mjs`; przygotować i przeaudytować `backend/package-lock.json`, wykonać `npm ci` i rzeczywiste testy Firebase Emulator. Ręcznie potwierdzić Android/stare WWW, historyczne pseudonimy i UX offline. Nadal nierozwiązany bezpośredni legacy read byłego właściciela `attempts`/`skillStats`; przed produkcyjną zmianą Rules/backfill wymagane backup, audyt ownership/orphans, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — pełna kontrola niewidocznych znaków w pseudonimach WWW (2026-11-02)

**PARTIAL.** Dotychczasowa walidacja `web/src/student-display-name.js` miała krótką listę zabronionych Unicode; przepuszczała m.in. U+00AD (soft hyphen), U+034F (combining grapheme joiner), U+061C, U+200C, U+206A, U+FFF9 i U+E0001, dzięki którym dwa widocznie identyczne pseudonimy mogły być różnymi wartościami. Teraz tworzenie i zmiana pseudonimu korzystają z tej samej kontroli klas `Default_Ignorable_Code_Point`, `Cf`, `Cc`, `Zl`, `Zp`; białe znaki BOM sprawdzane są przed `trim`. Wyjątki dopuszczają ZWJ wyłącznie między elementami emoji (także z modyfikatorem koloru skóry) i selektory prezentacji tylko w rzeczywistych sekwencjach emoji/keycap. Zachowano polskie znaki, emoji i dotychczasowy limit 80 UTF-16. Nie zmieniono Student v1, Rules, backendu, Room, Androida, zależności, prywatnych Sources ani istniejących danych. Starsze klienty i bezpośrednie SDK nadal mogą zapisywać inne znaki — to nie jest reguła serwerowa.

**Faktyczne testy:** Node.js 22.16.0 w izolowanym lokalnym podzbiorze: przed zmianą sześć ukrytych znaczników było akceptowanych; nowe testy ujawniły też lukę U+FFF9 oraz obcięcie U+FEFF przez `trim`; po poprawce **4/4 natywne testy PASS** i **2/2 `node --check` PASS**. To test pomocniczej funkcji, a nie pełna macierz repo. Nie wykonano pełnego `web/src/*.test.js`, ośmiu etapów `node tools/run-offline-tests.mjs`, `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, testów przeglądarkowych, migracji, deployu ani GitHub Actions (limit). Brak manualnego evidence.

**NEXT:** wykonać na pełnym checkoutcie `node --test web/src/student-display-name.test.js web/src/student-display-name-invisible.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js` oraz `node tools/run-offline-tests.mjs`, następnie zweryfikowany lockfile/`npm ci` i emulator Firebase. Ręcznie sprawdzić zgodność starszych WWW/Android, pseudonimy istniejących profili i UX offline. Nadal otwarty bezpośredni odczyt legacy `attempts`/`skillStats` przez byłego właściciela; wymagane backup, audyt ownership/orphans, IAM/Auth/App Check, monitoring, rollback i zgoda operatora przed wdrożeniem reguł lub migracją. **WP-07 NIE DONE.**

---

## WP-07 — czytelne pseudonimy uczniów w aktywnej WWW/PWA (2026-11-02)

**PARTIAL.** `web/src/student-profile-write.js` akceptował podczas tworzenia i zmiany profilu pseudonimy ze znakami sterującymi, niewidocznymi znacznikami i niepoprawnymi parami UTF-16, które mogły wprowadzać w błąd przy wyborze ucznia. Nowy wspólny helper `web/src/student-display-name.js` sprawdza oba zapisy **przed** wywołaniem SDK, zachowując polskie znaki i poprawne emoji (także z ZWJ), ograniczenie do 80 jednostek UTF-16 i rozdzielenie `setDoc` dla nowego ucznia od `updateDoc` dla edycji. Nie modyfikowano już zapisanych pseudonimów, nie zmieniono Student v1, Android/Room, backendu, reguł Firebase, prywatnych Sources, zależności ani danych produkcyjnych. To tylko client-side validation, nie nowa autoryzacja Firestore ani pełne uzgodnienie polityki Android+WWW; nadal pozostaje luka bezpośredniego legacy read byłego właściciela `attempts`/`skillStats`.

**Faktyczne testy:** natywny Node.js 22.16.0 na odtworzonym podzbiorze zgodnym z Git blob SHA — **13/13 PASS** (8 istniejących przypadków `student-profile-write.test.js` + 5 nowych `student-display-name.test.js`), **3/3 `node --check` PASS**. Poprzedni kod w atrapach SDK wykonał zapis pseudonimu ze znakiem U+202E. Nowy test integracji `student-profile-wiring.test.js` pozostaje do wykonania na pełnym checkoutcie. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, `backend/package-lock.json`/ `npm ci`, rzeczywistego Firebase Admin/Rules Emulator, Gradle/Android, WWW/przeglądarki, produkcyjnego wdrożenia/migracji ani Actions (wyczerpany limit). Żaden manualny odbiór nie został zadeklarowany.

**NEXT:** kompletny zaufany checkout i natywne `node --test web/src/student-display-name.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js`; ośmioetapowa macierz offline, generacja/audyt `backend/package-lock.json` i `npm ci`, faktyczne demo Admin/Rules Emulator. Manualnie: porównać walidację Android/stare WWW, pseudonimy dawnych profili, działanie offline/dwóch kont, wykonać backup i audyt ownership/orphanów, IAM/Auth/App Check, monitoring/rollback i uzyskać zgodę operatora przed produkcyjnym Rules/backfill. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — edycja pseudonimu ucznia bez odtwarzania usuniętego dokumentu (2026-11-02)

**PARTIAL.** Aktywne `web/src/firebase.js:saveStudent()` używało `setDoc` także przy zmianie pseudonimu. Po usunięciu ucznia poza bieżącą sesją stary formularz edycji mógł odtworzyć profil z tym samym ID. Teraz nowy uczeń jest nadal tworzony przez `setDoc` z UUID, ale edycja korzysta wyłącznie z `updateDoc` (odmowa dla nieistniejącego dokumentu). Zapisywane są tylko `displayName` i `updatedAt`, bez przepisywania własności, identyfikatora, daty utworzenia, wersji schematu ani niestandardowych pól ze starego stanu UI. Helper kontroluje własne pola ID/właściciela, pseudonim i bieżącą sesję przed oraz po operacji SDK. Weryfikację uprawnienia do aktualizacji nadal wykonują Firestore Rules. Bez migracji, zmian schematów/Room/Rules, prywatnych źródeł, zależności i zapisów do danych produkcyjnych.

**Faktyczne kontrole:** natywny Node.js 22.16.0 na izolowanym podzbiorze `student-profile-write.js` i `student-profile-write.test.js` o Git blob SHA zgodnym z gałęzią: **8/8 testów PASS**, **2/2 `node --check` PASS**. Zmienione podłączenie `firebase.js` skontrolowano statycznie; dodano test okablowania, ale **nie wykonano go na pełnym checkoutcie**. Bez działającego Firebase SDK, Firestore Rules Emulator, przeglądarki, pełnej ośmioetapowej macierzy, Gradle, `backend/package-lock.json`/`npm ci` oraz Actions (limit).

**NEXT:** na pełnym zaufanym checkoutcie uruchomić `node --test web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js` i `node tools/run-offline-tests.mjs`; dalej wygenerować i przeaudytować `backend/package-lock.json`, `npm ci`, rzeczywiste testy Admin/Rules Emulator. Manualnie sprawdzić edycję po usunięciu/przeniesieniu, dwie sesje, offline i stare profile. Przed Rules/backfill nadal potrzebne: prywatny backup, audyt ownership/orphanów, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring/rollback i ręczna zgoda operatora. Historyczne reguły `attempts`/`skillStats` nadal pozwalają byłemu właścicielowi bezpośrednio odczytać dane. **WP-07 NIE DONE.**

---

## WP-07 — aktualna lista uczniów WWW tylko z potwierdzonego serwera (2026-11-02)

**PARTIAL.** Aktywne `listStudents()` w WWW/PWA dotąd wykorzystywało `getDocs()`, które może zwrócić lokalny cache po przeniesieniu/usunięciu profilu. Profil był wybierany na podstawie pól dokumentu bez sprawdzenia zgodności `students/{id}` z `studentId`. Teraz lista wymaga `getDocsFromServer` po `ownerUserId == currentUid`, z limitem 201 i odmową przy >200 wierszach, cache, pending writes, błędnej ścieżce/danych, duplikatach lub zmienionym snapshotcie. Guard utrzymuje przypiętą stronę dokumentów bez porównywania referencji ponownie pobranego `snapshot.docs`, ponieważ SDK może zwracać nową tablicę przy każdym odczycie. Nowy `projectConfirmedStudentList` wykorzystuje dotychczasowy guard własnych pól tożsamości, projektuje tylko podstawowe dane ucznia i nie odczytuje getterów pól prezentacji. Cały wynik pozostaje za istniejącą kontrolą sesji (także ponowne logowanie na to samo UID).

**Testy faktycznie wykonane:** Node.js 22.16.0 na izolowanych plikach WWW: **7/7** natywnych scenariuszy helpera PASS; **2/2** `node --check` PASS. Kod pomocniczy i siedem testowanych scenariuszy zgodne z blob SHA opublikowanymi na gałęzi; `student-roster-identity.js` zgodny z `main`. Statyczna inspekcja bieżącego `firebase.js` na gałęzi potwierdziła siedem warunków integracyjnych, ale **ósmy test `node:test` wymagający kompletnego `firebase.js` nie był uruchomiony w izolowanym checkoutcie**. Nie wykonano pełnej ośmiostopniowej macierzy, `npm ci` (brak `backend/package-lock.json`), rzeczywistego Firestore SDK/Rules Emulator, testu offline UI, Gradle ani przeglądarki. Actions nie uruchamiano (limit). Nie zmieniono schematów, Room, Rules, danych użytkowników ani prywatnych Sources.

**Uwaga kompatybilności:** WWW nie może już wyświetlić listy profili Firestore wyłącznie z cache podczas braku sieci; wymagany jest odbiór offline/online na rzeczywistych klientach i starszych kontach. Jest to tylko kontrola prezentacji, **nie naprawa** starych reguł `attempts`/`skillStats`, które nadal pozwalają dawnemu właścicielowi na bezpośredni odczyt. Przed produkcyjną migracją/Rules: prywatny backup, aktualna inwentaryzacja właścicieli i orphanów, realny Firebase Emulator, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **WP-07 NIE DONE.**

**NEXT:** na pełnym checkoutcie `node --test web/src/owned-student-list.test.js web/src/student-roster-identity.test.js web/src/legacy-history-owner-guard.test.js`, `node tools/run-offline-tests.mjs`; potem audyt/generacja zaufanego `backend/package-lock.json`, `npm ci` i demo Admin/Rules Emulator.

---

## WP-07 — własne pola i brak pułapek Proxy w read-only audycie legacy Attempt (2026-11-02)

**PARTIAL.** `tools/attempt-backfill/admin-legacy-inventory.mjs` wcześniej wykonywał odczyt `count` z niezweryfikowanego `data()` oraz introspekcję prototypu bez wcześniejszego odrzucenia Proxy. W syntetycznym adapterze Admin SDK mogło to uruchamiać niepożądany getter lub pułapkę Proxy, a nieenumerowalne wymagane pola stanowiły pozorne dowody. Teraz count, envelope `attempts`, zagnieżdżony payload i rekord bieżącego ucznia akceptują tylko własne, enumerowalne deskryptory danych zwykłego/null-prototype obiektu. Odrzucenie Proxy następuje przed refleksją. Raport nadal zawiera tylko liczniki, bez danych dzieci i bez surowych wyjątków. Nie zmieniono schematów, Room, reguł Firestore, klientów, zależności, prywatnych Sources ani produkcyjnych danych; audyt nie jest uruchamiany automatycznie.

**Faktyczne testy:** natywny Node.js 22.16.0, izolowany komplet trzech oryginalnych plików o Git blob SHA zgodnym z `main` oraz nowa suita: przed poprawką nowe testy **1/7 PASS** (sześć regresji ujawniło błąd), po poprawce **17/17 PASS** (10 dotychczasowych + 7 nowych), `node --check` zmienionego modułu i nowego testu **2/2 PASS**. Dwa nowe Git blob SHA są identyczne z lokalnie przetestowanymi plikami. To test na atrapach SDK, **nie** rzeczywisty Admin/Rules Emulator; nie wykonano pełnej ośmioetapowej macierzy offline, `backend/package-lock.json`/`npm ci`, Gradle, browser E2E ani Actions (wyczerpany limit).

**NEXT:** na pełnym checkoutcie uruchomić `node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs tools/attempt-backfill/admin-legacy-inventory-proxy.test.mjs`, następnie `node tools/run-offline-tests.mjs`, audyt i generację zaufanego lockfile backendu oraz `npm ci`, rzeczywisty demo Firebase Admin/Rules Emulator. Historyczne reguły `attempts` i `skillStats` nadal umożliwiają byłemu właścicielowi bezpośredni odczyt. Przed zmianą Rules/backfill potrzebne są backup, audyt własności i orphanów, IAM/Auth/App Check, kompatybilność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — bezpieczne odrzucenie Proxy w środowisku testów offline (2026-11-02)

**PARTIAL.** `tools/offline-environment.mjs` filtruje dane środowiska przekazywane procesom testowym. Wcześniejszy odczyt deskryptorów wywoływał pułapki `ownKeys` lub `getOwnPropertyDescriptor` obiektu Proxy, zanim można było odrzucić sekretne nazwy. Teraz wejściowy Proxy (także odwołany) jest odrzucany przed introspekcją; zwykłe własne pola string, null-prototype i prawdziwe `process.env` nadal działają. Nie jest to sandbox systemu plików/sieci ani kontrola środowiska nadrzędnego procesu.

**Faktyczna weryfikacja:** Node.js 22.16.0 na izolowanym, odtworzonym podzbiorze: bazowy helper potwierdzony Git blob SHA `b15cb558708f5adfb7f5a36dafcb496be29b39ae`; nowe cztery regresje **1/4 PASS przed poprawką** (w tym wykonanie pułapki), **4/4 PASS po poprawce**, a łącznie z 10 istniejącymi regresjami `offline-environment.test.mjs` **16/16 PASS** (`offline-environment.test.mjs` o blob SHA `35447b8a470b3bd6a0f11b544645b7987a6af3c8`), `node --check` kodu i testu **2/2 PASS**. Nie wykonano pełnej macierzy ośmiu etapów ani istniejących suit w kompletnym checkoutcie, `backend/package-lock.json`/`npm ci`, Firebase Rules/Admin Emulator, Gradle, browser E2E lub Actions (limit). Nie używano danych live, sekretów ani Sources/PDF.

**NEXT:** na pełnym checkoutcie uruchomić `node --test tools/offline-environment.test.mjs tools/offline-environment-proxy.test.mjs tools/run-offline-tests.test.mjs` oraz `node tools/run-offline-tests.mjs`; następnie audyt/generacja zaufanego backend lockfile, `npm ci`, rzeczywiste emulatory i ręczne bramki. Legacy Rules nadal pozwalają byłemu właścicielowi na bezpośredni odczyt `attempts` i `skillStats`; przed zmianą odczytu/backfill wymagane prywatny backup, aktualny audyt ownership/orphans, testy starych klientów, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — Proxy w danych operatorskiego audytu skillStats (2026-11-02)

**PARTIAL.** Nowy read-only audyt `skillStats` odrzuca teraz Proxy w wynikach agregacji count(), envelope statystyk, zagnieżdżonym payload i dokumencie bieżącego ucznia **przed** sprawdzaniem prototypu oraz deskryptorów. Poprzednia kontrola `Object.getPrototypeOf` mogła uruchomić pułapkę syntetycznego/niezaufanego adaptera. Zwykłe obiekty i obiekty o prototypie null nadal przechodzą; błąd jest neutralny, raport nie ujawnia danych dzieci. Bez zmiany schematów, Firestore Rules, Room, klientów, uprawnień, zależności, danych i bez uruchamiania audytu produkcyjnego.

**Wykonano:** Node.js 22.16.0 na odtworzonym, izolowanym podzbiorze kodu GitHub (oba oryginalne moduły przed zmianą potwierdzone blob SHA): nowe testy **1/5 PASS przed poprawką** (cztery pułapki wykonywane), **5/5 PASS po poprawce**; dodatkowo oba natywne zestawy `admin-skillstats-inventory.test.mjs` i `admin-skillstats-proxy.test.mjs` łącznie **14/14 PASS** (9 dotychczasowych + 5 nowych), `node --check` kodu i obu testów **3/3 PASS**. Git blob SHA wszystkich testowanych plików odpowiada aktualnej gałęzi/main. Nie wykonano pełnej suite na checkoutcie, ośmiu etapów `node tools/run-offline-tests.mjs`, `backend/package-lock.json` / `npm ci`, Firebase Admin/Rules Emulator, Gradle, testów przeglądarkowych ani GitHub Actions (limit).

**NEXT:** na pełnym zaufanym checkoutcie uruchomić `node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs tools/attempt-backfill/admin-skillstats-proxy.test.mjs`, potem całą macierz offline, audyt/generację lockfile backendu i `npm ci`, rzeczywiste testy demo Admin/Rules Emulator. Stare reguły nadal pozwalają byłemu właścicielowi na bezpośredni odczyt legacy `attempts` i `skillStats`. Przed zmianą praw odczytu lub migracją: prywatny backup, aktualny audyt własności i orphanów, zgodność starych klientów, IAM/Auth/App Check, monitoring/rollback i ręczna zgoda operatora. **WP-07 NIE DONE.**

---

## WP-07 — odrzucanie Proxy i ukrytych pól w złożonym audycie Admin (2026-11-02)

**PARTIAL.** Czyste podsumowanie `summarizeAttemptAdminPreflight` przed odczytem deskryptorów odrzuca teraz Proxy zarówno całego zestawu, jak i każdego z czterech raportów: Attempt v1, Attempt v2, mirror, skillStats. Wymagane pola muszą być własnymi, **enumerowalnymi** polami danych. Złośliwe pułapki refleksji nie są wykonywane, a niewiarygodny raport kończy się neutralnym `attempt/admin-preflight-incomplete`. Prawidłowe raporty zwykłe i z prototypem null oraz wymuszony ręczny przegląd osieroconych skillStats pozostają obsługiwane. Bez zmian schematów, Rules, Room, klientów, poświadczeń, danych czy produkcyjnego audytu.

**Wykonano:** lokalny, izolowany podzbiór Node.js 22.16.0 o identycznych Git blob SHA kodu i nowych regresji. Przed zmianą 1/4 bazowych scenariuszy PASS; po zmianie **5/5 PASS**, a `node --check` dla obu plików **2/2 PASS**. Natywnych testów wszystkich istniejących modułów, pełnego `node tools/run-offline-tests.mjs`, audytu i stworzenia `backend/package-lock.json`, `npm ci`, prawdziwego Firebase Rules/Admin Emulator, Android/WWW i Actions (wyczerpany limit) **nie wykonano**. Żaden raport nie stanowi zgody na migrację.

**NEXT:** na pełnym checkoutcie `node --test tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-preflight-proxy.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs`, następnie ośmioetapowa macierz offline, zaufany lockfile/npm ci, rzeczywiste demo Admin/Rules Emulator. Przed zmianą praw odczytu i backfill nadal konieczne: prywatny backup, aktualny audyt właścicieli i orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. Stare Rules nadal pozwalają byłym właścicielom na bezpośredni odczyt legacy `attempts` i `skillStats`. **WP-07 NIE DONE.**

---

## WP-07 — zintegrowany audyt statystyk ucznia przed migracją (2026-11-02)

**PARTIAL.** `inspectAttemptMigrationAdminPreflight({db})` wymaga teraz czwartego, wcześniej odrębnego inwentarza `skillStats/{statId}`. Kolejność odczytu w zaufanym Admin Firestore: legacy Attempt v1, Attempt v2, porównanie kopii i pełny audyt historycznych skillStats. Brak/niekompletność któregokolwiek skanu powoduje neutralną odmowę całego raportu. `summarizeAttemptAdminPreflight` wymaga czwartego raportu i kontroluje jego liczniki oraz `reviewRequired`. Wynik wyprowadza tylko liczniki `scannedSkillStats`, `linkedSkillStats`, `missingStudentsSkillStats`, `ownerMismatchSkillStats` oraz łączną flagę ręcznego przeglądu. Zgodna historia Attempt **nie ukrywa** osieroconych/przeniesionych statystyk. To zmiana wewnętrznego kontraktu audytu, **nie** schematu Firestore/Room ani automatyczna zgoda na backfill. Bez SDK initialization, zapisów, migracji, aktywacji klienta i wdrożenia Rules.

**Wykonano:** Node.js 22.16.0 na izolowanym podzbiorze z plików o identycznym Git blob SHA: `node --test tools/attempt-backfill/admin-preflight-summary.test.mjs` — **14/14 PASS**, `node --check` modułu i testu — **2/2 PASS**. Rzeczywiste źródła ośmiu modułów audytu i 14 testów integracyjnych przeprowadzono w adaptacji JavaScript V8 z zastępczymi `node:util` i walidatorem ścieżki — **14/14 PASS**, **nie natywny Node/Firebase SDK**. Nie wykonano pełnego `node tools/run-offline-tests.mjs`, przeglądu `backend/package-lock.json` (brak pliku), `npm ci`, rzeczywistego Firebase Emulator, Android/WWW ani Actions (limit). Dane live nie były odczytywane.

**NEXT:** pełny checkout i natywne testy obu modułów audytu, ośmioetapowa macierz offline, audyt/generowanie lockfile backendu w zaufanym npm i `npm ci`, oddzielne Admin/Rules Emulator na fikcyjnych danych; potem aktualny prywatny backup, audyt własności i orphanów, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring/rollback i pisemna zgoda operatora. Skany sekwencyjne nie są spójnym snapshotem; `reviewRequired:false` nie stanowi zgody. Stare Firestore Rules nadal pozwalają byłemu właścicielowi na bezpośredni odczyt legacy `attempts` i `skillStats`. **WP-07 nie DONE.**

---

## WP-07 — read-only audyt historycznych skillStats i aktualnego właściciela (2026-11-02)

**PARTIAL.** Dotychczasowy operatorowy audyt Attempt v1/v2 obejmował próby, ale nie historyczne `skillStats/{statId}`. Nowe `inspectLegacySkillStatsAdminInventory({db})` w `tools/attempt-backfill/admin-skillstats-inventory.mjs` czyta **bez filtrów** wszystkie statystyki z zaufanego Firebase Admin Firestore i zestawia historyczny `ownerUserId` z aktualnym `students/{studentId}.ownerUserId`. Zwraca wyłącznie liczniki `scanned`, `linked`, `missingStudent`, `ownerMismatch`, `reviewRequired`, bez ID dzieci, rodziców, statystyk, opisu umiejętności, danych źródłowych ani surowych błędów SDK. Limit 20 000, liczenie przed/po, dwie pełne listy identyfikatorów i wersji dokumentów oraz powtórna kontrola wersji rodziców wykrywają ucięte/zmienione odczyty; wynik nadal **nie jest transakcyjnym snapshotem** i sam nie stanowi zgody na migrację. Nie wykonuje zapisów ani nie inicjalizuje poświadczeń. Nowe testy są automatycznie wykrywane przez istniejącą macierz offline. Bez zmian schematów, Rules, klientów, Room i produkcyjnych danych.

**Faktyczne kontrole:** Node.js 22.16.0 na lokalnym podzbiorze nowego modułu, nowych testów i odtworzonego pomocniczego parsera opcji: `node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs` — **9/9 PASS**; `node --check` modułu i testu — **2/2 PASS**. Git blob SHA obu nowych plików odpowiada przetestowanej lokalnej kopii. **Nie wykonano** pełnego `node tools/run-offline-tests.mjs`, `npm ci`, rzeczywistego Firebase Admin/Rules Emulator, odczytu danych live, Android/WWW/Gradle ani GitHub Actions (limit). Nie deklarowano manualnego evidence.

**NEXT:** po audycie `backend/package-lock.json`, w zaufanym środowisku uruchomić pełny offline runner oraz rzeczywiste demo Admin/Rules Emulator. Dopiero po prywatnym backupie, aktualnym audycie całej historii i orphanów, ocenie skutków dla starszych klientów, IAM/Auth/App Check, planie monitoringu/rollback i ręcznej zgodzie operatora rozważać zmianę Rules lub migrację. **Bezpośredni legacy odczyt `attempts` i `skillStats` przez byłego właściciela nadal jest dozwolony przez stare Rules — WP-07 nie DONE.**

---
## WP-07 — własne pola tożsamości ucznia w obu czytnikach historii (2026-11-02)

**PARTIAL.** Aktywny WWW/PWA w `legacy-history-owner-guard.js` dopuszczał potwierdzenie listy uczniów przez zwykły odczyt `row.studentId` i `row.ownerUserId`. Getter w syntetycznym lub zmienionym payloadzie SDK mógł wykonać kod i zwrócić poprawną tożsamość; odziedziczone dane również przechodziły. Przygotowany, jeszcze niewłączony adapter v1/v2 odrzucał gettery, ale przyjmował obiekt z niestandardowym prototypem. Wspólny, niezależny od SDK `student-roster-identity.js` wymaga teraz obu **własnych, enumerowalnych pól danych** i zwykłego lub null-prototype obiektu; zachowuje dodatkowe prawidłowe pola Student v1, nie czyta ich wartości. Oba czytniki korzystają z tego samego sprawdzenia, a wyjątki nadal są zamieniane na dotychczasowe neutralne błędy. Bez zmiany Firestore Rules, schematów, profilów, Room, importów Sources, danych ani wdrożenia.

**Faktyczne kontrole:** Node.js 22.16.0 na izolowanym podzbiorze: `node --test web/src/student-roster-identity.test.js` **7/7 PASS** oraz dwie kontrole `node --check` **2/2 PASS**. Na rzeczywistych modułach pobranych z GitHub przeprowadzono dwa celowane scenariusze integracyjne JavaScript V8: aktywny czytnik przed zmianą akceptował getter właściciela (2 wykonania), po zmianie odmawia bez jego wykonania; adapter przygotowany przed zmianą przyjmował obcy prototyp, po zmianie odmawia. Dopisano **5** integracyjnych testów do istniejących suit, **nie uruchomiono ich natywnie** na pełnym repozytorium. Bez pełnego checkoutu (DNS github.com), ośmiu etapów offline, zaufanego `backend/package-lock.json`/`npm ci`, Firebase SDK/Admin/Rules Emulator, Gradle, browser E2E i GitHub Actions (wyczerpany limit). Nie twierdzić, że testy SDK lub wdrożenie przeszły.

**NEXT:** na zaufanym pełnym checkoutcie `node --test web/src/student-roster-identity.test.js web/src/legacy-history-owner-guard.test.js web/src/attempt-firestore-pages.test.js` i `node tools/run-offline-tests.mjs`, potem audyt/utworzenie lockfile backendu, `npm ci` oraz rzeczywiste Rules/Admin Emulator na danych fikcyjnych. Bezpośredni odczyt dawnych wyników przez byłego właściciela w starych Firestore Rules pozostaje otwartą luką. Wdrożenie/migracja nadal wymaga backupu, audytu własności i orphanów, kontroli IAM/Auth/App Check, starszych klientów, monitoringu/rollback i ręcznej zgody operatora. **WP-07 nie DONE.**

---

## WP-07 — ponowne potwierdzenie stron SDK po odczycie payloadów (2026-11-02)

**PARTIAL.** Nieuaktywniony adapter WWW/PWA `web/src/attempt-firestore-pages.js` sprawdzał metadane serwerowej strony tylko **przed** `DocumentSnapshot.data()`. Callback w testowym SDK mógł później podmienić dokument, oznaczyć inny wiersz jako pending lub unieważnić metadane `QuerySnapshot`, a adapter nadal zwracał wynik. Adapter zapamiętuje tożsamość dokumentów, ich ścieżki i funkcje odczytu oraz po zakończeniu odczytu każdego rosteru, strony legacy/v2 i końcowego rosteru ponownie sprawdza metadane. Nie wymaga identyczności tablic zwracanych przez wielokrotny odczyt `QuerySnapshot.docs`, co zachowuje zgodność z SDK.

**Weryfikacja faktyczna:** 21 istniejących + 6 nowych scenariuszy z rzeczywistego `attempt-firestore-pages.test.js` — **27/27 PASS** w izolowanym JavaScript V8, z adaptacją `node:test`/`assert` i zastępczym walidatorem segmentów ścieżki; przed poprawką 5 nowych negatywnych scenariuszy FAIL (22/27 PASS). Przeprowadzono kontrolę parsowania zmodyfikowanego modułu i testów w V8. **Nie** był to natywny `node --test`, prawdziwy Firestore SDK ani Emulator, pełny checkout czy ośmioetapowa macierz offline (DNS). Bez `backend/package-lock.json`/`npm ci`, Gradle, browser E2E i Actions (limit). Nie zmieniono aktywnego `firebase.js`, Firestore Rules, schematów, Room, danych ani prywatnych Sources.

**NEXT:** na zaufanym checkoutcie natywne `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js`, pełne `node tools/run-offline-tests.mjs`, audyt/utworzenie `backend/package-lock.json` i `npm ci`, rzeczywisty Rules/Admin Emulator z fikcyjnymi kontami. Bezpośredni odczyt legacy attempts/skillStats przez byłego opiekuna pozostaje otwartą luką starych Rules; przed przełączeniem wymagane backup, audyt własności/orphanów, IAM/Auth/App Check, kompatybilność starych klientów, monitoring, rollback i jawna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — jednolita chronologia historii także w trybie awaryjnym (2026-11-02)

**PARTIAL.** WWW/PWA w podstawowym odczycie Firestore sortował wyniki według chwili UTC, ale zastępcze stronicowanie po błędzie indeksu sortowało po tekstowej reprezentacji `completedAt`. Prawidłowe daty z różnymi offsetami i precyzją ułamków sekund mogły mieć odwrotną kolejność. Obie ścieżki korzystają teraz z `sortLegacyHistoryNewestFirst` i walidowanego porównania RFC3339. Dawne wpisy bez daty nie giną i pozostają na końcu, a równe chwile zachowują kolejność. Dodatkowo dodano 5 regresji nowego helpera i 2 integracyjne testy fallback, urealniono daty dwóch istniejących fikstur.

**Wykonano:** Node.js 22.16.0, **5/5 natywnych testów** nowego helpera PASS, **2/2 `node --check`** PASS na izolowanym podzbiorze; źródłowy parser/komparator dat miał Git blob SHA `733adbf61aca96a51de25bb0da5cabd2e3b0f905`. Odtworzono błędny porządek `earlier,later` starego tekstowego sortowania dla 08:00Z i 09:00Z. Integracyjnych testów `cloud-utils.test.js`, pełnej 8-etapowej macierzy offline, `npm ci`, rzeczywistych Firebase Rules/Admin Emulator, Android/Gradle, przeglądarki ani GitHub Actions (limit) **nie wykonano** — pełny checkout nadal blokuje DNS.

**NEXT:** natywne `node --test web/src/legacy-history-chronology.test.js web/src/cloud-utils.test.js web/src/cloud-utils-account-switch.test.js web/src/legacy-history-complete-query.test.js` i `node tools/run-offline-tests.mjs` na pełnym checkoutcie, audyt `backend/package-lock.json` oraz `npm ci`, demo Rules/Admin Emulator. Bez produkcyjnych zmian reguł, schematów, Room, prywatnych Sources, danych ani wdrożeń. Luka bezpośredniego odczytu starych wyników i statystyk przez byłego właściciela nadal istnieje. Produkcja wymaga backupu, audytu własności/orphanów, IAM/Auth/App Check, testów starych klientów, monitoringu/rollback i ręcznej zgody operatora. **WP-07 nie DONE.**

---

## WP-07 — aktywny odczyt pełnej historii legacy bez wykluczania brakujących dat (2026-11-02)

**PARTIAL.** Bieżący WWW/PWA wykonywał zapytanie `attempts` z `orderBy('payload.completedAt')`. Firestore nie zwraca dokumentów bez sortowanego pola; starsze, niezweryfikowane rekordy WWW mogą prawidłowo nie posiadać `completedAt`. Zapytanie mogło więc po cichu pominąć ich wyniki bez błędu, mimo limitu 501. Aktywny czytnik pobiera teraz tylko po właścicielu z limitem sentinelowym 501, waliduje wszystkie dokumenty serwerowe przed udostępnieniem i sortuje lokalnie według rzeczywistej chwili UTC; rekordy bez daty są na końcu. Nadal obowiązują pełna kontrola bieżącej listy uczniów przed i po odczycie, odrzucanie nieprawidłowych pól/tożsamości oraz limit 500, bez skracania historii. Awaryjne stronicowanie pozostaje, ale indeks na opcjonalnym polu nie jest wymagany dla zwykłego odczytu.

**Kontrole faktyczne:** Node.js 22.16.0, `node --check` nowego modułu i testów 2/2 PASS, `node --test` 5/5 PASS na izolowanym podzbiorze z uproszczonymi zastępnikami walidatora snapshotu i parsera dat. Rzeczywiste moduły projektu oraz Firebase SDK/Rules nie zostały uruchomione razem; pełny checkout i 8-etapowa macierz nadal niewykonane (DNS). Brak `npm ci` i zaufanego `backend/package-lock.json`, Android/Gradle, browser oraz GitHub Actions (wyczerpany limit). Nie zmieniono reguł, schematów, Room, danych, zależności, prywatnych Sources ani produkcji.

**NEXT:** pełne natywne `node --test web/src/legacy-history-complete-query.test.js web/src/legacy-history-owner-guard.test.js` i `node tools/run-offline-tests.mjs` na zaufanym checkoutcie; audyt lockfile + `npm ci`, rzeczywisty Firebase Admin/Rules Emulator na fikcyjnych kontach, a przed wdrożeniem backup, audyt aktualnej własności i orphanów, starsi klienci, IAM/Auth/App Check, monitoring/rollback i jawna zgoda operatora. Stare Firestore Rules nadal umożliwiają bezpośredni odczyt historii przez byłego właściciela; ta poprawka nie jest autoryzacją ani migracją. **WP-07 nie DONE.**

---

## WP-07 — brak odczytu getterów sekretów w środowisku testów offline (2026-11-02)

**PARTIAL.** `offlineChildEnvironment` wcześniej używał `Object.entries(inherited)`, co odczytywało gettery *wszystkich* enumerowalnych zmiennych jeszcze przed sprawdzeniem białej listy. Nawet pominięty `NPM_TOKEN` mógł wykonać getter, a dozwolony `PATH` mógł zostać pobrany z accessora. Teraz przeglądane są wyłącznie deskryptory własnych pól: klucze spoza białej listy i pola nieenumerowalne są ignorowane bez odczytu wartości, a accessor pod nazwą dozwolonego pola powoduje odmowę (bez wykonania getterów). Pozostały reguły filtrowania LC_*, odrzucania kolizji wielkości liter i nie-tekstowych wartości. To tylko izolacja testów Node, nie sandbox i nie zmiana produkcyjnego backendu.

**Faktyczne kontrole:** odtworzono problem na bajtowo zgodnym pliku GitHub (blob SHA `bd2962fd220330f0264e59a0346ade57b6cd1fe6`): 1/3 nowe regresje PASS przed poprawką. Po poprawce natywny Node.js 22.16.0 na odtworzonym podzbiorze: **10/10 testów PASS** (6 istniejących + 4 nowe), **2/2 kontrole `node --check` PASS**. Wcześniejszy plik testowy zgodny z GitHub blob SHA `dcd0e52ff90239b4b861c606254a3704248d945b`. Nie uruchomiono pełnego checkoutu, ośmiu etapów offline, `npm ci`, SDK/Emulator, Gradle, przeglądarki ani Actions (limit): DNS blokuje `github.com`. Nie zmieniono reguł Firestore, schematów, zależności, danych dzieci, Room, prywatnych Sources ani produkcji.

**NEXT:** pełne `node tools/run-offline-tests.mjs` na zaufanym checkoutcie, audyt/utworzenie `backend/package-lock.json` i `npm ci`, lokalny Firebase Admin/Rules Emulator z fikcyjnymi kontami. Stare Rules nadal umożliwiają bezpośredni odczyt historii przez byłego właściciela. Przed migracją lub przełączeniem: backup, audyt aktualnej własności/osieroconych danych, zgodność starych klientów, IAM/Auth/App Check, monitoring/rollback i jawna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — kompletne stronicowanie historii wielu uczniów (2026-11-02)

**PARTIAL.** Przygotowana, nieaktywna kompozycja historii v1/v2 miała stały limit 100 stron na źródło. Dla 101 bieżących uczniów z jednym wynikiem na osobę kończyła się odmową `attempt/snapshot-incomplete`, mimo zaledwie 101 wyników i dozwolonych 200 uczniów. Adapter wylicza teraz granicę stron na podstawie serwerowo potwierdzonej listy uczniów i wybranego rozmiaru strony: `ceil(10000 / pageSize) + liczbaUczniów + 1`. Koordynator waliduje budżet (maksymalnie 10201), zachowując dotychczasowy limit 100 dla ogólnych wywołań bez zatwierdzonego budżetu. Niezależny limit **10 000 dokumentów na źródło**, wymaganie postępu paginacji, ochrona przed powtórzonym kursorem i odmowa na częściowym błędzie pozostają bez zmian.

**Faktycznie wykonano:** błąd odtworzono na oryginalnym kodzie w izolowanym JavaScript V8: 101 uczniów, po jednej legacy i v2 próbie, odmowa po 100 stronach. Po poprawce w izolowanym V8 obie ścieżki oddały komplet 101/101 wierszy, odrzucono niepoprawne budżety przed SDK, a limit 100 dla samodzielnego koordynatora pozostał aktywny. Dwa rzeczywiste pliki testów z gałęzi GitHub uruchomiono w adaptacji V8 z zamiennikami `node:test`/`assert`: **26/26 PASS**. Nie wykonano natywnego `node --test` na pełnym checkoutcie. Nie wykonano pełnej ośmioetapowej macierzy, `npm ci`, Firebase SDK/Rules/Admin Emulator, Gradle, przeglądarki ani Actions (limit); `git ls-remote` nadal blokuje DNS. Nie zmieniono aktywnego `firebase.js`, schematów, indeksów, reguł, zależności, Room, danych, prywatnych Sources ani nie uruchomiono deployu.

**NEXT:** na zaufanym checkoutcie `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-validated-read.test.js`, `node tools/run-offline-tests.mjs`, audyt `backend/package-lock.json` i `npm ci` oraz rzeczywisty Rules/Admin Emulator z fikcyjnymi kontami. Nadal otwarta jest luka bezpośredniego odczytu dawnych wyników przez byłego właściciela na starych Firestore Rules. Przed przełączeniem: backup, audyt własności/orphanów, starsi klienci, IAM/Auth/App Check, monitoring, rollback i **jawna zgoda operatora**. **WP-07 nie DONE.**

---

## WP-07 — opcjonalny bezpieczny zakres historii w kompletnym odczycie WWW/PWA (2026-11-01)

**PARTIAL.** Wcześniej przygotowany filtr `legacyReadScope:'current-students'` istniał tylko w niskopoziomowym adapterze, ale `collectValidatedOwnerAttemptHistory` ignorował tę opcję. Cała, nieaktywna kompozycja zawsze wykonywała owner-wide legacy read, także gdy wywołujący jawnie prosił o filtrowanie po obecnych uczniach. Teraz opcja jest przekazywana bezpośrednio do zweryfikowanego adaptera; domyślny `all-owner` pozostaje bez zmian, a niedozwolony zakres jest odrzucany przed zapytaniem. Testy regresyjne obejmują brak dostępu do starych rekordów przeniesionych/usuniętych uczniów w trybie opt-in, obsługę stron kilku uczniów, deduplikację v2, zgodność poprzedniego trybu i końcowe potwierdzenie listy uczniów.

**Faktyczne kontrole:** najpierw punktowa reprodukcja w JavaScript V8: stary wrapper ignorował opt-in, poprawiony przekazuje `current-students`, zachowuje `all-owner`, wykonuje kontrolę rosteru i neutralizuje błędną wartość. Następnie **22/22 testy PASS** z rzeczywistego `web/src/attempt-validated-read.test.js` oraz rzeczywistych modułów załadowanych z gałęzi GitHub, w izolowanym V8 z własnym adapterem importów, `node:test` i uproszczonym `assert`; to **nie jest** natywne `node --test`, test pełnego checkoutu ani Firebase SDK. Nie wykonano natywnych pięciu nowych scenariuszy integracyjnych na pełnym checkoutcie, rzeczywistego Firebase SDK/Rules Emulator, pełnej ośmiostopniowej macierzy, `npm ci`, Androida, przeglądarki ani Actions (wyczerpany limit). Zmiana nie uruchamia aktywnego `firebase.js`, nie zmienia reguł, indeksów, schematów, Room, danych ani prywatnych Sources.

**NEXT:** na zaufanym checkoutcie `node --test web/src/attempt-validated-read.test.js web/src/attempt-current-student-scope.test.js` i `node tools/run-offline-tests.mjs`; następnie zatwierdzony `backend/package-lock.json`, `npm ci` i lokalny Firebase Rules/Admin Emulator (oba tryby zapytania i starsi klienci). Dotychczasowe legacy Rules nadal umożliwiają byłemu właścicielowi **bezpośredni** odczyt historii i statystyk. Przed jakimkolwiek przełączeniem konieczne są backup, audyt właścicieli/orphanów, IAM/Auth/App Check, kompatybilność Android/WWW, monitoring, rollback i jawna zgoda operatora. Bez migracji/deployu; **WP-07 nie DONE.**

---

## WP-07 — wiązanie stron SDK z bieżącym uczniem i identyfikatorem próby (2026-11-01)

**PARTIAL.** Przygotowany, nieaktywny adapter WWW `web/src/attempt-firestore-pages.js` sprawdza teraz własne, enumerowalne pola `studentId`, `ownerUserId` dokumentów ucznia oraz `ownerUserId`, `payload.studentId`, `payload.attemptId` dokumentów v2 i przyszłego per-student legacy read. Strona `students/{studentId}/attemptsV2/{attemptId}` albo scoped `attempts/{attemptId}` z inną tożsamością jest odrzucana **przed** oddaniem surowych wierszy koordynatorowi. Weryfikacja nie wykonuje getterów pól tożsamości. Stary domyślny odczyt legacy `all-owner` nadal nie filtruje po obecnym uczniu; obowiązują jego dotychczasowe reguły i późniejsza walidacja. Nie zmieniono aktywnego `web/src/firebase.js`, Android/Room, Firestore Rules, indeksów, kontraktów, schematów ani danych; bez migracji i deployu.

**Weryfikacja:** błąd potwierdzony na aktualnym kodzie: podrobiony wiersz v2 pod ścieżką ucznia A z `payload.studentId=B` przechodził surowy odczyt. Po poprawce **33/33 testy PASS** w izolowanej adaptacji JavaScript V8 z kodu i testów pobranych z gałęzi GitHub (własny test runner i uproszczone `node:test`/`assert`; zgodność pobranych blob SHA). Obejmuje dotychczasowe 28 i 5 nowych regresji obu typów stron. Dodatkowe 6/6 scenariuszy izolowanego adaptera V8 PASS. **Nie** jest to natywny `node --test`, pełny checkout, ośmiostopniowy runner offline, Firebase Rules/Admin Emulator ani potwierdzenie SDK. Próba `git ls-remote` nadal kończy się DNS `Could not resolve host: github.com`; nie uruchomiono `npm ci`, Gradle, WWW/browser ani Actions (limit).

**NEXT:** na zaufanym checkoutcie wykonać `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js`, `node tools/run-offline-tests.mjs`, zatwierdzony `backend/package-lock.json` / `npm ci`, realny lokalny Rules/Admin Emulator (nowy per-student filtr i starszy owner-wide klient). Bezpośredni odczyt historycznych `attempts`/`skillStats` przez byłego opiekuna pozostaje nierozwiązany w Rules. Przed produkcją: prywatny backup, audyt własności i orphanów, IAM/Auth/App Check, kompatybilność klientów, monitoring, rollback i zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — przygotowanie legacy read ograniczonego do obecnych uczniów (2026-11-01)

**PARTIAL.** Nieaktywna biblioteka `web/src/attempt-firestore-pages.js` otrzymała opcjonalny tryb `legacyReadScope:'current-students'`: osobne, stronicowane zapytania legacy na podstawie serwerowej listy aktualnie należących do użytkownika uczniów, z jawnym `ownerUserId == uid` oraz `payload.studentId == studentId`. Kursory nie mogą być podrobione ani wykorzystane ponownie, a wynik o obcym `studentId` jest odrzucany, nawet gdy sztuczny SDK nie respektuje filtra. Dodano niewdrożony indeks `attempts(ownerUserId, payload.studentId)`. Dotychczasowy tryb domyślny, aktywne `web/src/firebase.js`, Android/Room, backend, Firestore Rules i dane pozostają bez zmian. Przeniesione/usunięte dzieci celowo nie są odczytywane w nowym wariancie; oddzielna pełna inwentaryzacja Admin jest konieczna przed jakąkolwiek migracją lub ograniczeniem read.

Faktyczne kontrole: Node.js 22.16.0, **28/28 PASS** w istniejącym i nowym zestawie testów native `node --test`, 2/2 `node --check` PASS. Izolowany podzbiór odtworzono z GitHub, zgodność blob SHA wszystkich użytych plików zweryfikowana. **Nie** wykonano pełnego checkoutu, ośmiu etapów offline, realnego Firebase SDK ani Admin/Rules Emulator, `npm ci` (brak audytowanego `backend/package-lock.json`), Android Gradle, WWW/przeglądarki ani GitHub Actions (wyczerpany limit).

**NEXT:** rzeczywisty Rules Emulator z nowym indeksem, nowym filtrem i starym owner-wide klientem, transferem/usunięciem profilu i bezpośrednim odczytem byłego właściciela; pełna macierz offline, zaufany lockfile/npm ci oraz kompletne testy transakcji Admin. Bezpośredni odczyt legacy `attempts` i `skillStats` przez byłego właściciela pozostaje **nierozwiązany** w aktualnych regułach. Do aktywacji jakiejkolwiek migracji/wdrożenia wymagane prywatny backup, audyt aktualnej własności i orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring, rollback i ręczna zgoda operatora. Nie oznaczać WP-07 DONE, nie usuwać starej historii.

---

## WP-07 — niezmienna przynależność legacy skillStats do ucznia (2026-11-01)

**WP-07 PARTIAL.** Reguła aktualizacji `skillStats/{statId}` pozwalała właścicielowi dwóch profili uczniów przepisać `payload.studentId` istniejących statystyk na drugiego ucznia, mimo zachowania tego samego `statId`. Przyjęta wcześniej zasada niezmienności identyfikatora dotyczyła tylko legacy `attempts`. Teraz `allow update` wymaga, aby poprzedni i nowy `payload.studentId` były identyczne; zwykła korekta liczników bieżącego ucznia pozostaje dopuszczona. Dodano statyczną regresję obu kolekcji oraz scenariusz Rules Emulator: dwóch uczniów tego samego właściciela, odmowa `update` i `set` zmieniających przynależność, zachowanie zwykłej aktualizacji licznika. Bez zmiany schematów, dziecięcych danych, Room, Android/WWW, uprawnień do Sources/PDF lub zależności.

**Faktyczna weryfikacja:** 11/11 testów `tests/security-model.static.test.cjs` zaliczonych w izolowanej adaptacji JavaScript V8 z rzeczywistymi plikami aktualnej gałęzi GitHub; przed korektą Rules nowa regresja była nieudana (10/11). Składnia obu zmienionych plików testowych została sparsowana w V8. **Nie uruchomiono** natywnej suite Node na pełnym checkoutcie ani rzeczywistego Rules Emulator; nowy scenariusz emulatorowy jest przygotowany, niezweryfikowany. Nie wykonano `npm ci` (brak audytowanego backend lockfile), pełnych ośmiu etapów offline, Admin Emulator, Gradle ani WWW E2E. GitHub Actions pominięte (limit).

**NEXT:** na zaufanym checkoutcie wykonać `node --test tests/security-model.static.test.cjs`, pełne `node tools/run-offline-tests.mjs` i Rules Emulator projektu demo, następnie zweryfikować starszych klientów i ręcznie zatwierdzić ewentualny deploy Rules. Osobno nadal nierozwiązany **bezpośredni odczyt legacy attempts/skillStats przez dawnego właściciela**, bo stare Rules stosują zapisany `ownerUserId`; nie zacieśniać odczytu bez audytu zapytań i bezstratnej migracji. Wymagane manualne backup/ownership/orphans, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Nie wdrażano reguł ani danych. **WP-07 nie DONE.**

---

## WP-07 — zamknięta lista zmiennych locale w testach offline (2026-11-01)

**WP-07 PARTIAL.** Node offline runner przekazywał do procesów testowych każdą zmienną o nazwie LC_*, więc np. LC_API_TOKEN lub LC_FIREBASE_KEY mogły przenieść sekret operatora mimo filtrowania innych zmiennych. Zastąpiono ogólny wzorzec zamkniętą listą rzeczywistych kategorii locale POSIX/glibc (m.in. LC_ALL, LC_CTYPE, LC_TIME); pozostała polityka hosta bez zmian. To nie jest sandbox procesu ani FS.

**Wykonano:** Node.js 22.16.0, izolowany podzbiór dwóch plików zgodnych z Git blob SHA. Dwa nowe testy przed poprawką FAIL (w tym rzeczywisty subprocess otrzymywał fikcyjne LC_*), a po poprawce 6/6 PASS. Dwa sprawdzenia składni Node PASS. Nie wykonano pełnej 8-etapowej macierzy na repo, zatwierdzonego backend/package-lock.json, npm ci, Firebase Admin/Rules Emulator, Gradle, WWW/browser ani testów live. Actions pominięto (limit).

**NEXT:** pełny checkout i 8-etapowy runner, audyt i utworzenie lockfile z zaufanego npm, npm ci, Admin/Rules Emulator na fikcyjnych kontach, następnie manualne backup/ownership/orphan, IAM/Auth/App Check, zgodność starszych klientów, monitoring i rollback. Legacy próby pozostają bezpośrednio dostępne dla dawnych właścicieli przez stare Rules. Nie wykonywano migracji/deployu i nie zmieniano schematów, uprawnień ani prywatnych Sources/PDF. **WP-07 nie DONE.**

---

## WP-07 — zamknięta bramka bezpieczeństwa testów Rules Emulator (2026-11-01)

**WP-07 PARTIAL.** Suite `tests/firestore.rules.test.cjs` używa `clearFirestore()` między przypadkami. Wcześniej wymagała tylko niepustego `FIRESTORE_EMULATOR_HOST`, więc mogła trafić do zdalnego serwera emulatora lub niespójnie skonfigurowanego projektu. Teraz niezależna od SDK kontrola sprawdza wyłącznie lokalny host (`localhost`, `127.0.0.1`, `[::1]`), port 1–65535, jawny projekt `demo-matkonkurs-rules` i zgodność wszystkich ustawionych zmiennych identyfikatora projektu. Działa **przed** importem `@firebase/rules-unit-testing` i przed `clearFirestore()`. Nowe regresje są dołączone do offline runnera; nie zmieniono samych Firestore Rules, kontraktów, danych ani uprawnień produkcyjnych.

**Faktycznie wykonano:** Node.js 22.16.0, **2/2 PASS** testów preflight w odtworzonym lokalnym podzbiorze, w tym procesowe odmowy dla 13 złych konfiguracji z **odtworzonym nagłówkiem** entrypointu (nie pełnym plikiem suite); `node --check` helpera, nowego testu i zastępczego entrypointu **3/3 PASS**. Nie wykonano pełnej ośmioetapowej macierzy, działającego Firestore Rules/Admin Emulator, zweryfikowanego `backend/package-lock.json`, `npm ci`, Android/WWW, usług live ani GitHub Actions (limit). Jest to ochrona uruchamiania testów, **nie** dowód egzekwowania Rules przez Firestore.

**NEXT:** kompletny checkout i `node tools/run-offline-tests.mjs`, zweryfikowany lockfile/`npm ci`, dwie rzeczywiste demo suite Admin i Rules, a następnie manualna weryfikacja IAM/Auth/App Check, backupu/ownership i orphanów, zgodności starszych klientów, monitoringu i rollbacku. Bezpośredni odczyt legacy `attempts` przez dawnego właściciela pozostaje nierozwiązany; nie wdrażać migracji ani nie oznaczać WP-07 DONE bez zgody operatora.

---

## WP-07 — wspólna bramka bezpieczeństwa testów Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Druga, ogólna suite Admin SDK Firestore sprawdzała tylko pierwszą zmienną projektu i format loopback hosta, ale akceptowała port 0/65536 oraz sprzeczne `GCLOUD_PROJECT` i `GOOGLE_CLOUD_PROJECT`. Obie suite — ogólna i testy nieaktywnej migracji v1 → v2 — korzystają teraz z jednego walidatora projektu `demo-matkonkurs-backend`, loopback i portu 1–65535. Ogólny entrypoint uruchamia bramkę **przed dynamicznym importem modułów projektowych i Firebase Admin SDK**; błędne środowisko kończy się odmową bez inicjowania SDK. Istniejący tekst odmowy backfill i zachowanie poprawnej konfiguracji pozostają zgodne. Nie zmieniono schematów, Rules, zależności, Androida/WWW, danych, ani nie wykonano migracji.

**Faktycznie wykonano:** Node.js 22.16.0 na izolowanym podzbiorze, test współdzielonej bramki i procesu z zastępczym entrypointem ogólnej suite **2/2 PASS**, `node --check` helpera, testu i zastępczego entrypointu **3/3 PASS**. Testowany helper i nowy test mają zgodne Git blob SHA; pełna ogólna suite nie została uruchomiona. Nie wykonano pełnego checkoutu/8 etapów offline, `backend/package-lock.json` i `npm ci`, Firebase Admin/Rules Emulator, Android/Gradle, WWW/browser, usług live ani Actions (limit).

**NEXT:** zaufany pełny checkout, pełna macierz `node tools/run-offline-tests.mjs`, przegląd i utworzenie `backend/package-lock.json` przez npm w zaufanej sieci, `npm ci`, dwa rzeczywiste przebiegi demo Emulator Suite. Dawny właściciel nadal może bezpośrednio odczytać legacy `attempts` przez stare Rules. Przed produkcyjną migracją obowiązują prywatny backup, audyt ownership/orphan, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — enumerowalne pola prywatnych eksportów historii (2026-11-01)

**WP-07 PARTIAL.** Operatorski, nieaktywny `copyLegacyAttemptsCreateOnly` uznawał za poprawne wymagane pola `enumerable:false`, chociaż `structuredClone` pomija je w prywatnym eksporcie. Mogło to powodować mylący dry-run oraz dopuszczać niepełny snapshot do późniejszego preflight. Wspólny, niezależny od SDK `hasExactEnumerableOwnDataFields` wymaga dokładnie wskazanych własnych, enumerowalnych pól danych w wierszu legacy, envelope, Attempt i kluczu rankingu; zgodna kontrola dotyczy też kluczowych pól wiersza i tożsamości istniejącego v2. Gettery/Proxy i nieznane pola nie są wykonywane ani kopiowane. Poprawne zwykłe i null-prototype rekordy pozostają wspierane. Bez zmian schematów, reguł, klientów, danych, zależności ani produkcyjnego uruchomienia migracji.

**Faktycznie wykonano:** Node.js 22.16.0 — `node --test tools/attempt-backfill/exact-enumerable-record.test.mjs` **6/6 PASS** i `node --check` helpera/testu **2/2 PASS** na izolowanej lokalnej kopii. Zmiana implementacji i dodatkowy test integracyjny `create-only.test.mjs` wymagają wykonania na pełnym checkoutcie; nie są dowodem, że pełny operator lub Firebase Emulator przeszedł. Nie wykonano 8 etapów offline, `npm ci` (brak zweryfikowanego `backend/package-lock.json`), Admin/Rules Emulator, Gradle i WWW/browser. Actions pominięto (limit).

**NEXT:** pełny checkout, `node --test tools/attempt-backfill/*.test.mjs`, `node tools/run-offline-tests.mjs`, zweryfikowany lockfile/`npm ci`, Admin/Rules Emulator na fikcyjnych kontach i ręczna weryfikacja backupu, bieżącej własności/orphanów, IAM/Auth/App Check, starszych klientów, monitoringu oraz rollbacku. Dawny właściciel nadal może bezpośrednio czytać legacy `attempts` przez stare Rules; nie wdrażać backfill bez decyzji operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — bezpieczne porównanie źródłowego snapshotu Admin (2026-11-01)

**WP-07 PARTIAL.** Nieaktywny transakcyjny writer migracji Attempt v1 → v2 porównywał surowy obiekt zwrócony przez adapter `transaction.get(...).data()` z walidowaną kopią za pomocą `isDeepStrictEqual`. W Node.js takie porównanie **wywołuje gettery**, a getter zwracający prawidłową wartość może przejść porównanie. Przy podmienionym / syntetycznym adapterze możliwy był niepożądany efekt uboczny lub akceptacja źródła z akcesorem. Teraz snapshot jest porównywany z zaufanym szablonem wyłącznie poprzez własne, enumerowalne deskryptory danych; zagnieżdżone Proxy, gettery, pola dodatkowe i brakujące są odrzucane bez wykonywania pułapek. Zgodne zwykłe obiekty i null-prototype pozostają akceptowane. Nie zmieniono Firestore Rules, schematów, Room, klientów, uprawnień ani zależności; nie wykonywano migracji.

**Faktycznie wykonano:** Node.js 22.16.0 — 7/7 natywnych regresji nowego helpera PASS oraz 2/2 kontrole `node --check` PASS na izolowanym podzbiorze. Reprodukcja w Node potwierdza, że stary `isDeepStrictEqual` wywoływał getter i uznawał taki obiekt za równy. Dwa nowe testy integracyjne writera dopisano, **ale nie uruchomiono** bez pełnego checkoutu. Brak `node tools/run-offline-tests.mjs`, zweryfikowanego `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator, Gradle i testów WWW/przeglądarkowych. Actions pominięto (limit).

**NEXT:** na pełnym checkoutcie wykonać `node --test tools/attempt-backfill/*.test.mjs`, całą ośmioetapową macierz offline i rzeczywiste testy Admin/Rules Emulator na fikcyjnych kontach po audycie lockfile/npm. Nadal otwarty bezpośredni odczyt legacy przez dawnego właściciela. Przed migracją produkcyjną konieczne są backup, audyt własności i orphanów, IAM/Auth/App Check, starsze klienty, monitoring, rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — serializacja konfliktów w testach Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Poprawiono przygotowane, ale jeszcze niewykonane testy konkurencyjnej zmiany właściciela ucznia i edycji legacy. Poprzedni test wykonywał i oczekiwał na zewnętrzny zapis **wewnątrz** transakcji po `tx.get()`, co przy pesymistycznej blokadzie odczytu Firestore mogło zakleszczyć suite. Nowe scenariusze rozpoczynają pisanie równolegle **poza** transakcją i sprawdzają dwa legalne porządki serializacji: odmowę stworzenia kopii po zmianie źródła/właściciela albo utworzenie niezmiennej kopii **przed** zmianą. Używają precyzji nanosekund `createTime/updateTime`, wymagają neutralnej odmowy przy braku kopii, zachowują fikcyjne dane, ograniczone sprzątanie i bramkę demo projektu. Nie deklarują deterministycznej liczby retry; to nie jest dowód testu emulatorowego.

**Wykonane:** Node.js 22.16.0, 9/9 natywnych testów nowego helpera serializacji PASS, 2/2 kontrole składni helpera i testów PASS na odtworzonym lokalnie podzbiorze. Pełne testy `backend/emulator-tests/*.test.mjs` **nieuruchomione**: brak kompletnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i Firebase Emulator. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, Rules Emulator, Android/WWW, usług live, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** pełny checkout, audyt lockfile i `npm ci`, lokalna macierz offline oraz rzeczywiste testy Admin/Rules Emulator, w tym obserwacja obu możliwych kolejności zapisu. Bezpośredni odczyt legacy przez dawnego właściciela nadal nie jest rozwiązany. Przed wdrożeniem wymagane: backup, audyt bieżącej własności/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — bezpieczne środowisko emulatora i regresje wyścigu transakcji (2026-11-01)

**WP-07 PARTIAL.** Bramka nieaktywnej migracji Admin Firestore odrzuca teraz port TCP poza zakresem 1–65535 oraz rozbieżne wartości `GCLOUD_PROJECT` i `GOOGLE_CLOUD_PROJECT`. Działa bez zależności i przed importem SDK. Zachowano wymóg `demo-matkonkurs-backend` i loopback. Rozszerzono rzeczywistą suite emulatorową o trzy scenariusze: zmiana właściciela po pierwszym odczycie transakcyjnym, zmiana legacy po pierwszym odczycie oraz niespójny `studentId` w dokumencie ucznia. Pierwsze dwa jawnie wymagają ponowienia transakcji i odmowy zapisu. Testy używają wyłącznie fikcyjnych identyfikatorów, nie aktywują backfill i nie zmieniają Rules, schematów, Room, Androida, WWW ani zależności.

**Wykonano:** Node 22.16.0, natywne 6/6 PASS w lokalnym, izolowanym zestawie kontroli bezpiecznego środowiska (w tym uruchomienie procesu bez zależności Firebase) oraz składnia lokalnych plików testowych/helpera. Nie uruchomiono nowych trzech ani wcześniejszych pięciu testów z rzeczywistym Admin SDK: brak pełnego checkoutu, `backend/package-lock.json`, `npm ci` i Firestore Emulator. Brak ośmiu etapów offline, Rules Emulator, Gradle, Vite/browser, usług live, migracji i wdrożenia. GitHub Actions pominięte z uwagi na limit.

**NEXT:** zweryfikować zależności i wygenerować/audytować lockfile w zaufanym środowisku npm; na pełnym checkoutcie wykonać `node tools/run-offline-tests.mjs`, prawdziwy Admin/Rules Emulator oraz nowe scenariusze retry. Przed produkcyjnym backfill nadal: prywatny backup, audyt właścicieli i orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring, rollback, ręczna zgoda operatora. Historyczny bezpośredni odczyt `attempts` przez byłego właściciela pozostaje nierozwiązany. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — scenariusze rzeczywistego Firebase Admin Emulator dla nieaktywnej migracji historii (2026-11-01)

**WP-07 PARTIAL.** Dodano `backend/emulator-tests/attempt-backfill-admin.test.mjs` z pięcioma scenariuszami wymagającymi prawdziwego Firebase Admin SDK i lokalnego Firestore Emulator: jednokrotny create-only, przeniesienie ucznia, zmiana/usunięcie legacy, równoczesne transakcje i odczyt z adaptera Admin. Testy tworzą tylko fikcyjne dokumenty o unikalnych ID, sprzątają własne rekordy; sprawdzenie `demo-matkonkurs-backend` i lokalnego hosta wyprzedza import SDK/adaptera. Nie dotykają danych produkcyjnych i nie uruchamiają operatorowego backfill. Dodano też test offline blokady środowiska, automatycznie wykrywany przez dotychczasowe `backend/test/*.test.mjs`.

**Faktycznie wykonano:** Node.js 22.16.0, `node --test backend/test/attempt-backfill-emulator-gate.test.mjs` **2/2 PASS** na lokalnej kopii nowych plików oraz `node --check` obu plików **2/2 PASS**. Pięć testów z rzeczywistym Admin SDK zostało **dodanych, ale nieuruchomionych**: brak zaufanego `backend/package-lock.json` i `npm ci`, pakietów/emulatora i kompletnego lokalnego checkoutu. Nie wykonano całego `node tools/run-offline-tests.mjs`, Firebase Rules Emulator, Gradle, WWW/Vite/browser, live Firebase, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** na pełnym zweryfikowanym checkoutcie przygotować/audytować lockfile i `npm ci`, uruchomić `node tools/run-offline-tests.mjs`, a następnie `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-backend 'npm --prefix backend run test:firestore-emulator'` oraz osobny Rules Emulator na fikcyjnych kontach. Zweryfikować realny retry transakcji i zmianę właściciela podczas zapisu. Wciąż otwarty jest bezpośredni odczyt legacy `attempts` przez dawnego właściciela. Przed produkcyjną migracją obowiązują backup, audyt ownership/orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — pola niewidoczne dla klonowania w atomowym backfill (2026-11-01)

**WP-07 PARTIAL.** Przygotowany, nieaktywny `createAtomicOwnerFencedV2Writer` sprawdzał obecność własnych pól danych, ale dopuszczał ich `enumerable:false`. `structuredClone` pomija takie pola: bezpośredni operator mógł przejść walidację, a następnie utworzyć niekompletny dokument `attemptsV2` (np. bez `ownerUserId`, `attemptId`, `testId` albo `rankingKey.profileVersion`). Teraz każde wymagane pole envelope, Attempt v1 i RankingCompatibilityKey v1 musi być własnym **enumerowalnym polem danych**. Odmowa następuje przed odczytami SDK i transakcją; brak migracji, zmiany schematów, Rules, Room, klientów, zależności i danych.

**Faktyczne kontrole:** kod i testy z GitHub przetestowano w izolowanej adaptacji JavaScript V8 z odtworzonymi modułami zależnymi oraz atrapami `node:test`, `structuredClone` i `isDeepStrictEqual`: nowy test na bazowym `main` **FAIL (10/11 PASS)**, po poprawce **11/11 PASS**, parsowanie kodu i testu PASS. **To nie są natywne testy Node ani Firebase SDK.** Nie wykonano pełnego checkoutu (DNS GitHub), 8-etapowego `node tools/run-offline-tests.mjs`, `npm ci` ani weryfikacji brakującego `backend/package-lock.json`, prawdziwych Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki lub wdrożenia. GitHub Actions celowo pominięto (limit).

**NEXT:** na zaufanym checkoutcie `node --test tools/attempt-backfill/*.test.mjs`, cały runner offline, zaufany lockfile/`npm ci`, rzeczywisty Rules/Admin Emulator na fikcyjnych kontach (w tym transakcje i zmiany właściciela). Dostęp byłego właściciela do starych `attempts` przez dotychczasowe Rules nadal otwarty; przed wdrożeniem wymaga osobnej migracji/kompatybilności oraz backupu, audytu własności, IAM/Auth/App Check, monitoringu, rollbacku i ręcznej zgody operatora. **WP-07 nie DONE.**

---

## WP-07 — walidacja skalarnych pol Attempt przed atomowym zapisem v2 (2026-11-01)

**WP-07 PARTIAL.** Eksportowany, nieaktywny `createAtomicOwnerFencedV2Writer` sprawdzal wlasne nazwy pol, ale wywolany bezposrednio mogl przekazac do `structuredClone` obiekt w miejscu skalarnego `testId` (uruchamiajac jego getter), a nawet skopiowac niezgodny z Attempt v1 wynik przy pasujacym zrodle. Teraz waliduje przed klonowaniem typy wszystkich skalarnych pol, kompletnosc i arytmetyke punktacji, liczniki, wersje rankingu, zrodlo, rzeczywista date RFC3339 i `rankingEligible === false`. Kontrola wykorzystuje lokalne kopie wlasnych deskryptorow danych; nie czyta nieufnych getterow. Bez zmian klientow, kontraktow, Rules, Room, Firebase, sekretow, Sources/PDF lub danych. Nie wlaczono backfill.

**Faktyczne kontrole:** Node 22.16.0, odtworzony izolowany podzbior zawierajacy writer, istniejace testy i kod odpowiednich modulow WWW: przed zmiana 7/9 testow PASS, po poprawce 10/10 PASS, skladnia zmienionego kodu i testu 2/2 PASS. Nie byl to pelny checkout ani realny Firebase Admin SDK/Rules Emulator; brak `backend/package-lock.json` / `npm ci`, osem etapow `node tools/run-offline-tests.mjs`, Android/Gradle, Vite/browser i testow live. GitHub Actions celowo pominieto (limit).

**NEXT:** na pelnym zaufanym checkoutcie `node --test tools/attempt-backfill/*.test.mjs`, pelny runner offline, zweryfikowany lockfile i `npm ci`, rzeczywisty Admin/Rules Emulator na kontach testowych z retry i zmiana wlasciciela. Przed jakakolwiek migracja: backup, audyt wlascicieli/orphanow, IAM/Auth/App Check, starsi klienci, monitoring, rollback, zgoda operatora. Bezposredni odczyt legacy przez dawnego wlasciciela nadal otwarty. **WP-07 nie DONE.**

---

## WP-07 — atomowa kontrola tozsamosci rodzica Student v1 (2026-11-01)

**WP-07 PARTIAL.** Przygotowany, nieaktywny `createAtomicOwnerFencedV2Writer` w tej samej transakcji wymaga teraz, aby `students/{studentId}` mial wlasne pola danych `studentId` zgodne z sciezka i niepusty `ownerUserId` zgodny z wlascicielem wyniku. Wczesniejszy test sprawdzal jedynie owner UID, przez co niekompletny lub niespojny dokument rodzica z tym samym UID przechodzil do `transaction.create`. Nie sa odczytywane gettery obu pol; Proxy jest odrzucany. Pozostale pola Student v1, w tym displayName, sa dozwolone. Bez zmian Attempt v1, Room, Rules, schematu, zaleznosci i danych uzytkownikow; bez produkcyjnego backfill.

**Faktycznie wykonano:** Node.js 22.16.0, lokalny odtworzony podzbior transakcyjnego writer/testow: przed zmiana 1/4 nowych regresji PASS, po poprawce **13/13 testow PASS** (7 dotychczasowych po dostosowaniu fikstury Student v1 i 6 nowych), skladnia 3/3 PASS. W lokalnym podzbiorze `versionedAttemptDocumentSegments` zastapiono uproszczonym helperem tozsamosci, wiec nie jest to test calego checkoutu ani rzeczywistego Admin SDK/Emulator. Nie wykonano `node tools/run-offline-tests.mjs`, `npm ci` i weryfikacji brakujacego `backend/package-lock.json`, Firebase Rules/Admin Emulator, Gradle, WWW/przegladarki, migracji ani GitHub Actions (wyczerpany limit).

**NEXT:** pelny zaufany checkout, `node --test tools/attempt-backfill/*.test.mjs`, cala osmiostopniowa macierz offline, zweryfikowane zaleznosci backendu i Admin/Rules Emulator na fikcyjnych kontach (w tym retry, zmiana wlasciciela, niespojny dokument ucznia). Legacy `attempts` nadal moze byc bezposrednio czytane przez dawnego wlasciciela; przed jakimkolwiek zapisem: backup, audyt aktualnych wlascicieli/orphanow, IAM/Auth/App Check, stare klienty, monitoring/rollback i reczna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — operatorowy adapter odczytow Firestore + transakcyjny zapis v2 (2026-11-01)

**WP-07 PARTIAL.** Dodano nieaktywny createOwnerFencedAdminBackfillAdapter({db}) w tools/attempt-backfill/admin-backfill-adapter.mjs. Spina operatorowy copyLegacyAttemptsCreateOnly z rzeczywistym kontraktem odczytow Admin SDK (legacy attempts, biezacy students, istnienie attemptsV2) i z istniejacym createAtomicOwnerFencedV2Writer dla atomowego, create-only zapisu. Wszystkie ref/snapshot ID i sciezki sa sprawdzane, a odczyt celu zwraca jedynie informacje o istnieniu, bez prywatnej tresci. Fabryka niczego nie pobiera i nie zapisuje; wyjatki sa neutralizowane. Stare adaptery testowe nadal nie nadaja sie do produkcji. Zmiana nie wlacza migracji, nie zmienia Rules, Attempt v1, Room, schematu, klientow, sekretow ani Sources/PDF.

**Kontrole:** Node.js 22.16.0, node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs: 10/10 PASS w odtworzonym lokalnie podzbiorze; node --check nowych 2 plikow: 2/2 PASS. Git blob SHA obu nowych plikow zgodny z lokalnie testowanym kodem. Istniejace moduly zalezne zostaly odtworzone jako podzbior, nie jest to dowod testu na pelnym checkoutcie ani test rzeczywistego SDK/emulatora. Testy symuluja m.in. transfer ucznia, zmiane zrodla i zajecie celu po wstepnych odczytach. Nie wykonano pelnej osmiostopniowej macierzy, backend/package-lock.json ani npm ci (brak zaufanego npm), Firebase Admin/Rules Emulator, Gradle, Vite/browser, uslug produkcyjnych i GitHub Actions (limit). **NEXT:** wykonac cala suite tools/attempt-backfill oraz node tools/run-offline-tests.mjs na pelnym checkoutcie, zweryfikowac SDK/lockfile, przeprowadzic Admin/Rules Emulator na fikcyjnych kontach z rzeczywistym retry i konfliktem transakcji. Pozostaja backup i audyt obecnych wlascicieli/orphanow, IAM/Auth/App Check, zgodnosc starych klientow, monitoring, rollback i reczna zgoda operatora. Dawny wlasciciel nadal moze odczytac legacy przez stare reguly; nie uruchamiac produkcyjnego backfill i nie oznaczac DONE.

---

## WP-07 — transakcyjny create-only z ochroną bieżącego właściciela (2026-11-01)

**WP-07 PARTIAL.** Przygotowano nieaktywny adapter `createAtomicOwnerFencedV2Writer(db)` dla operatorskiego `copyLegacyAttemptsCreateOnly`. W jednej transakcji Firestore Admin sprawdza bieżącego właściciela dokumentu `students/{studentId}`, dokładną zgodność niezmienionego `attempts/{attemptId}` z uprzednio zweryfikowanym eksportem i brak `students/{studentId}/attemptsV2/{attemptId}`. Dopiero potem używa `transaction.create`; odmawia, gdy uczeń został przeniesiony, dokument źródłowy się zmienił albo cel istnieje. Starsze proste adaptery `createV2` pozostają tylko atrapami/testową zgodnością i **nie są bezpiecznym adapterem produkcyjnym**. Transakcyjna kontrola nie usuwa dostępu dawnych właścicieli do legacy `allow read` i nie aktywuje migracji.

**Rzeczywiste kontrole:** Node.js 22.16.0 na izolowanym podzbiorze, dwa istniejące moduły WWW o porównywanych Git blob SHA: `node --test tools/attempt-backfill/atomic-owner-fenced-create.test.mjs` **7/7 PASS**, `node --check` nowego kodu/testu **2/2 PASS**. Testy korzystają z fake Admin SDK, **nie** z Firebase Emulator ani pełnego checkoutu. Nie wykonano ośmioetapowego runnera, `npm ci` (brak zweryfikowanego `backend/package-lock.json`), Gradle, Vite/przeglądarki, usług live ani GitHub Actions (limit). Brak zmian Firestore Rules, Room, schematów, profili, prywatnych kluczy i Sources/PDF. **NEXT:** na pełnym zaufanym checkoutcie uruchomić test transakcji, cały runner offline, zweryfikować backend lockfile/npm ci i Firebase Admin/Rules Emulator z symulowaną zmianą własności w trakcie transakcji. Przed realną migracją obowiązkowo backup, audyt bieżących właścicieli/orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i zgoda operatora; historyczny odczyt legacy przez byłego właściciela nadal nierozwiązany. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — operatorowe wejścia Proxy bez wykonywania pułapek (2026-11-01)

**WP-07 PARTIAL.** Przygotowany backfill create-only i współdzielony helper audytu Admin odrzucają obiekty `Proxy` (również unieważnione) przed odczytaniem prototypów lub deskryptorów: opcje operatora, tablice eksportu, wiersze, zagnieżdżone Attempt/rankingKey i flagi zatwierdzeń. Użyto wbudowanego `node:util/types.isProxy` (Node >=22), bez nowych pakietów. Zwykłe obiekty i null-prototype pozostają dostępne. To nie sandbox dla kodu operatora/Admin SDK; nie zmieniono schematów, Firestore Rules, Room, prywatnych Sources/PDF ani danych.

**Wykonano:** Node 22.16.0 na lokalnie odtworzonych helperach — **6/6 nowych natywnych regresji PASS**, **2/2 składnia PASS**. Regresje integracyjne w `create-only.test.mjs` dodano, lecz pełnego pliku i całej macierzy nie uruchomiono (DNS github.com). Bez `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator, Gradle, przeglądarki, danych live i GitHub Actions (limit). **NEXT:** pełny checkout; `node --test tools/attempt-backfill/*.test.mjs`; `node tools/run-offline-tests.mjs`; zweryfikowany lockfile/npm ci; emulator na fikcyjnych kontach. Przed migracją: backup, audyt aktualnych właścicieli i orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring, rollback, ręczna zgoda. Bezpośredni odczyt legacy przez byłego właściciela nadal nierozwiązany. **WP-07 nie DONE.**

---

## WP-07 — szczelna granica tablic prywatnego eksportu historii (2026-11-01)

**WP-07 PARTIAL.** Operatorski, nieaktywny `copyLegacyAttemptsCreateOnly` sprawdza teraz przed planowaniem i wywołaniami SDK obie tablice eksportu: `legacyDocuments` i `existingV2Documents`. Dozwolone są tylko zwykłe, gęste tablice z maksymalnie 10 000 elementów, których indeksy są własnymi polami danych. Dziury, akcesory na indeksach, tablice o obcym prototypie, własny iterator, symbole lub dodatkowe właściwości są odrzucane. Nie dochodzi do wykonania getterów zwykłych tablic; pułapki Proxy nie są izolowane. Wywołujący otrzymuje neutralne `attempt/backfill-review-required` bez zapisu danych. Bez zmian Attempt v1, Firestore Rules, Room, schematów, zależności, Androida, prywatnych Sources/PDF i bez uruchomienia migracji.

**Wykonane kontrole:** Node.js 22.16.0, izolowany podzbiór plików o porównanych Git blob SHA: nowe regresje przed zmianą **2/8 PASS**, po zmianie wraz z zastaną suitą **16/16 PASS**; `node --check` helpera i obu testów **3/3 PASS**. Do `create-only.test.mjs` dopisano dwa testy integracyjne granicy eksportu, ale nie uruchomiono ich natywnie. Nie uruchomiono pełnego checkoutu (DNS GitHub), `node tools/run-offline-tests.mjs`, `npm ci` (brak `backend/package-lock.json`), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani testów live. GitHub Actions pominięto ze względu na wyczerpany limit.

**NEXT:** pełny zaufany checkout, `node --test tools/attempt-backfill/*.test.mjs` i osiem etapów offline, potem zweryfikowany backend lockfile/`npm ci` i Rules/Admin Emulator na fikcyjnych kontach. Przed produkcyjną migracją: backup, audyt bieżących właścicieli i osieroconych dokumentów, IAM/Auth/App Check, zgodność dawnych klientów, monitoring, rollback i ręczna zgoda operatora. Serwerowy odczyt legacy przez dawnego właściciela pozostaje nierozwiązany. **WP-07 nie oznaczać DONE.**

---

## WP-07 — nieufne opcje operatorskiego backfill create-only (2026-11-01)

**WP-07 PARTIAL.** W operatorskim, nieaktywnym `copyLegacyAttemptsCreateOnly` destrukturyzacja `ownerUid/legacyDocuments/existingV2Documents/adapter/write/approvals` działała przed blokiem neutralnej odmowy. Nieufny getter mógł wtedy uruchomić kod i ujawnić diagnostykę spoza `attempt/backfill-review-required`. Wejście jest teraz czytane wyłącznie z własnych deskryptorów danych, wewnątrz `try/catch`, przy wymaganych trzech polach i opcjonalnych trzech parametrach; symbole, nieznane pola, akcesory i obce prototypy są odrzucane. Flagi zatwierdzeń także przechodzą istniejącą kontrolę własnych pól danych. Nie zmieniono semantyki create-only, Firestore Rules, wersji schematu ani danych.

**Wykonane:** Node.js 22.16.0 — natywne testy nowego helpera **8/8 PASS**, `node --check` helpera i testów **2/2 PASS** na lokalnym podzbiorze. Dopisano 3 regresje integracyjne do istniejącego `create-only.test.mjs`; nie zostały uruchomione w pełnym repo. Brak checkoutu (DNS github.com), ośmiu etapów offline, `npm ci` (brak `backend/package-lock.json`), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki, migracji produkcyjnej. GitHub Actions celowo pominięto (limit).

**NEXT:** na pełnym zaufanym checkoutcie uruchomić `node --test tools/attempt-backfill/*.test.mjs`, `node tools/run-offline-tests.mjs`, potem zaufany backend lockfile/npm ci oraz Rules/Admin Emulator na fikcyjnych kontach. Przed produkcyjnym przeniesieniem wyników: backup, audyt obecnych właścicieli i orphanów, IAM/Auth/App Check, kompatybilność dawnych klientów, monitoring/rollback i zgoda operatora. Samo podanie flag `true` nie zastępuje manualnego evidence; serwerowy odczyt historyczny dla dawnego właściciela w legacy Rules nadal otwarty. **WP-07 nie DONE.**

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

**WP-07 PARTIAL.** Przygotowany operatorski `copyLegacyAttemptsCreateOnly` odrzuca teraz także wyniki, w których `startPoints + earnedPoints` nie zgadza się z `totalPoints`, nawet gdy `totalPoints/maxPoints/percentage` są spójne. Wspólny walidator `isCoherentAttemptPointBreakdown` działa na wejściu dry-run oraz przy każdej ponownej walidacji przed atomowym `doc.create`. Zachowano poprawne ujemne kary i tolerancję IEEE-754; poprawiono wcześniej niezgodną arytmetycznie fiksturę testową. Nie zmieniono schematów, uprawnień, zależności ani danych.

**Weryfikacja faktyczna:** 32/32 przypadki w izolowanej adaptacji JavaScript V8 na rzeczywistym kodzie modułów odczytanym z GitHub; na wersji bazowej z nowymi regresjami 31/32 (nowa regresja FAIL). Adaptacja używa zastępników Node `node:test`, `node:assert`, `structuredClone` i `isDeepStrictEqual` — **nie jest natywnym `node --test` ani testem Firebase SDK**. Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit.

**NEXT:** na pełnym zaufanym checkoutcie `node --test tools/attempt-backfill/create-only.test.mjs`, potem `node tools/run-offline-tests.mjs`, audyt zależności backendu i emulatory. Przed migracją wymagane: backup, audyt aktualnej własności uczniów i osieroconych dokumentów, IAM/Auth/App Check, Rules/Admin Emulator na fikcyjnych kontach, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. Bez zatwierdzenia nie włączać zapisu v2 ani nie usuwać legacy. **WP-07 nie DONE.**

---

## WP-07 — odczyt własnych pól przy scalaniu historii WWW/PWA (2026-11-01)

**WP-07 PARTIAL.** Przy lokalnym scalaniu odtworzona historia mogła zawierać accessors JS w polach attemptId, studentId, completedAt, rankingKey lub punktacji. Dotychczas wykonywały się podczas identyfikacji i sortowania, mimo że nieufne dane nie powinny wykonywać kodu. Teraz sprawdzane są własne deskryptory danych, zanim wykonywany jest zwykły odczyt. Accessor powoduje pominięcie wiersza bez wywołania gettera. Wymagane pola są własnymi danymi; niezgodność deskryptora z wartościami Proxy także odrzuca wiersz (pułapki Proxy nadal mogą się wykonać — to nie sandbox). Poprawne rekordy, null-prototype, częściowe legacy i odzysk po niespójnej punktacji zdalnej nadal działają. Bez kasowania i migracji zapisanej historii.

**Weryfikacja:** Node 22.16.0, izolowany podzbiór zgodny z Git blob SHA: nowy zestaw przed poprawką **3/13 PASS**, po poprawce **15/15 PASS**; łącznie z dwoma dotychczasowymi zestawami **30/30 PASS**, sześć kontroli node --check PASS. To nie pełny checkout ani ośmioetapowa macierz. Nie wykonano npm ci, potwierdzenia backend/package-lock.json (brak), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnego wdrożenia. GitHub Actions pominięte (limit).

**Granice/NEXT:** bez zmian Attempt v1, Firestore/Room, Androida, backendu, kontraktów, Sources/PDF, sekretów i zależności. Ochrona klientowa nie odbiera dawnemu właścicielowi bezpośredniego odczytu legacy przez Firestore allow read. Na pełnym zaufanym checkoutcie uruchomić nową regresję i cały runner offline; następnie zweryfikowany backend lockfile/npm ci oraz Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed migracją v2: backup, audyt właścicieli i orphanów, IAM/Auth/App Check, starsi klienci, monitoring, rollback i ręczna zgoda operatora. **WP-07 nie DONE.**

---
## WP-07 — niezmienny czas zakończenia przy scalaniu historii WWW/PWA (2026-11-01)

**WP-07 PARTIAL.** Przy kolizji `(studentId, attemptId)` lokalne archiwum mogło zastąpić spójny rekord serwera z innym `completedAt`, mimo że punkty, proweniencja testu i liczniki były zgodne. Ponieważ czas zakończenia wpływa na chronologię historii, `mergeArchivedHistory` wymaga teraz także zgodnej **własnej wartości danych** `completedAt` przed przyznaniem pierwszeństwa lokalnej kopii. Rozbieżny, błędny lub getterowy czas nie zastępuje poprawnego wyniku serwerowego; dla dokładnie zgodnych kopii zachowano dotychczasowe pierwszeństwo lokalne. Poprawne archiwum nadal odzyskuje historię, gdy zdalna punktacja jest niespójna. Przy tym samym momencie zapisanym innym tekstem RFC3339 zachowawczo wygrywa serwer (bez przepisywania dat). Dostosowano trzy wcześniejsze testy do faktycznie identycznych kopii i dopisano osiem regresji.

**Rzeczywista weryfikacja:** Node.js 22.16.0 na izolowanym podzbiorze odtworzonym z plików aktualnego `main`, z porównanymi Git blob SHA: przed poprawką nowe testy **3/8 PASS**, po poprawce wraz z sześcioma historycznymi zestawami **59/59 PASS**; **11/11 `node --check` PASS**. Zmieniony moduł, trzy skorygowane testy i nowy test zweryfikowano co do Git blob SHA z wersjami testowanymi lokalnie. To **nie** jest pełny checkout ani ośmiostopniowa macierz repozytorium: nie wykonano `node tools/run-offline-tests.mjs`, `npm ci`, przeglądu `backend/package-lock.json` (pliku brak), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani testów produkcyjnych. GitHub Actions celowo pominięto z powodu limitu.

**Granice/NEXT:** zmiana wyłącznie widoku i scalania WWW/PWA, bez modyfikacji danych dzieci, schematów Attempt, Room, reguł Firebase, kontraktów, Sources/PDF, sekretów i zależności. Nie jest dowodem autentyczności czasu ani serwerowym odebraniem dawnemu właścicielowi dostępu do legacy `attempts`. Na pełnym zaufanym checkoutcie: natywne testy historii i ośmioetapowy runner offline, następnie zweryfikowany backend lockfile/`npm ci` oraz Firebase Admin/Rules Emulator na fikcyjnych danych. Przed migracją v2 obowiązkowe: backup, audyt obecnej własności i orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — neutralna granica argumentów przygotowanego dual-read (2026-10-31)

**WP-07 PARTIAL.** Przygotowany, nieaktywny `reconcileAttemptHistoryDualRead` wykonywał destrukturyzację `ownerUid/legacyDocuments/versionedDocuments` **przed** wejściem do `try/catch`. Nieufny getter lub odwołany Proxy argumentu mógł zwrócić surowy wyjątek (w tym prywatny tekst) zamiast neutralnego `attempt/dual-read-review-required`. Teraz wejście jest kopiowane przez istniejący `copyExactRecord` wewnątrz granicy odmowy: trzy wymagane własne deskryptory danych, bez nieoczekiwanych/symbolicznych pól, getterów lub obcego prototypu; zwykły obiekt i obiekt z prototypem null pozostają obsługiwane. Nie zmieniono samego scalania, Firebase, Room, publicznych kontraktów, schematów, zależności ani danych.

**Weryfikacja:** na rzeczywistych modułach i wszystkich istniejących 20 testach z GitHub oraz 4 nowo dopisanych testach wykonano izolowaną adaptację JavaScript V8: przed poprawką **21/24 PASS**, po poprawce **24/24 PASS**. To **nie jest** natywne `node --test`, pełny checkout ani test Firebase SDK; DNS kontenera nie rozwiązuje `github.com`. Nie uruchomiono ośmiu etapów `node tools/run-offline-tests.mjs`, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani testów live. GitHub Actions nie uruchamiano (wyczerpany limit).

**NEXT:** na pełnym zaufanym checkoutcie `node --test web/src/attempt-dual-read.test.js`, potem `node tools/run-offline-tests.mjs`, zweryfikowany backend lockfile/`npm ci` i Firebase Admin/Rules Emulator na fikcyjnych kontach. Walidacja wejścia jest kontrolą aplikacyjną, **nie** serwerowym odcięciem dawnego właściciela od legacy `attempts`. Przed migracją v2: backup, audyt własności i orphanów, IAM/Auth/App Check, starsze klienty, monitoring, rollback, zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — zgodność składowych punktów przed przygotowanym odczytem historii v1/v2 (2026-10-31)

**WP-07 PARTIAL.** Nieuaktywniony adapter `reconcileAttemptHistoryDualRead` sprawdzał prawidłowy stosunek `totalPoints/maxPoints/percentage`, lecz nie kontrolował jednoczesnego `startPoints + earnedPoints ≈ totalPoints`. Przygotowany dual-read mógł więc przyjąć historyczny wynik o wewnętrznie sprzecznych składowych — inaczej niż aktywny czytnik legacy i lokalna historia WWW/PWA. Przed wydaniem wyników zarówno ze starego `attempts`, jak i z `attemptsV2`, stosuje teraz wspólny `isCoherentAttemptPointBreakdown`. Zmieniono również regresje dla obu magazynów; zachowano prawidłowe kary ujemne i tolerancję IEEE-754. Nie włączano adaptera w `firebase.js`, nie modyfikowano Firestore, Rules, kontraktów, Room, danych ani prywatnych źródeł.

**Faktycznie sprawdzone:** na rzeczywistych modułach oraz 20 testach odczytanych z GitHub przeprowadzono izolowaną adaptację testów w JavaScript V8: przed poprawką **19/20 PASS (1 FAIL)**, po poprawce **20/20 PASS**. Adaptacja używała atrap `node:test` i `assert`; **nie jest to natywne wykonanie `node --test`** ani pełnego repo. Niewykonane: pełne osiem etapów `node tools/run-offline-tests.mjs` (DNS blokuje checkout), `npm ci`, zweryfikowany `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarka, rzeczywisty SDK i produkcja. GitHub Actions celowo nie uruchamiano z powodu wyczerpanego limitu.

**NEXT:** na pełnym zaufanym checkoutcie uruchomić `node --test web/src/attempt-dual-read.test.js`, cały runner offline, następnie zatwierdzony lockfile, `npm ci` i Firebase Admin/Rules Emulator na fikcyjnych kontach. Serwerowy odczyt legacy przez byłego właściciela nadal nie jest odcięty. Przed jakąkolwiek migracją v2 wymagane pozostają backup, audyt właścicieli i osieroconych dokumentów, IAM/Auth/App Check, zgodność starszych klientów, monitoring, rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — spójne fakty punktacji przy scalaniu lokalnej i serwerowej historii (2026-10-31)

**WP-07 PARTIAL.** Sama poprawna arytmetyka obu kopii i ten sam identyfikator/proweniencja testu nie potwierdzały identycznego wyniku: lokalne archiwum mogło zawierać inną (nadal matematycznie spójną) punktację lub liczniki i zastąpić poprawny rekord serwerowy. Przy kolizji `(studentId,attemptId)` spójny rekord zdalny pozostaje teraz wybrany, jeśli obie kopie są poprawne, ale różni się choć jedno obecne pole punktacji (`startPoints`, `earnedPoints`, `totalPoints`, `maxPoints`, `percentage`), liczniki odpowiedzi, `totalQuestions` lub `durationSeconds`, albo ich obecność. Odczyt własnych deskryptorów nie uruchamia getterów. Jeśli komplet punktów i metadanych jest zgodny, zachowano dotychczasowe pierwszeństwo lokalne; prawidłowe lokalne dane nadal odzyskują historię przy uszkodzonej zdalnej punktacji. Brak zapisu, kasowania, migracji, zmiany kontraktu Attempt v1, Firestore Rules, Room, źródeł, zależności lub sekretów.

**Weryfikacja:** przed zmianą nowy natywny zestaw Node.js 22.16.0 wykazał **2/7 PASS, 5 FAIL**. Po zmianie razem z trzema poprzednimi zestawami historii: **38/38 PASS**, `node --check` zmienionego modułu i nowego testu **2/2 PASS**. Bazowe pliki kodu i trzy wcześniej istniejące zestawy testowe odtworzono bajtowo z aktualnego `main` (porównane Git blob SHA); oba nowe pliki zapisane w gałęzi również mają identyczne SHA z testowanymi lokalnymi wersjami. To izolowany podzbiór, **nie** pełny checkout. Nie wykonano całej ośmioetapowej macierzy, `npm ci`, zweryfikowanego `backend/package-lock.json` (brak), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani wdrożenia. GitHub Actions świadomie nie uruchamiano (limit).

**Granice i NEXT:** synchronizacja WWW/PWA nadal pracuje z legacy `attempts`; ochrona przy scalaniu to nie serwerowe odebranie historycznemu właścicielowi dostępu przez obecne `allow read`. Na pełnym zaufanym checkoutcie wykonać cztery testy historii i `node tools/run-offline-tests.mjs`, następnie zweryfikowany lockfile/backend `npm ci` i Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed migracją v2: backup, audyt własności i orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — zgodna proweniencja przy scalaniu lokalnej i serwerowej historii (2026-10-31)

**WP-07 PARTIAL.** Poprawna arytmetyka punktów nie wystarczała do rozstrzygnięcia kolizji `(studentId, attemptId)`: lokalna kopia z innym `rankingKey` (konkurs, klasa, model punktowania, wersja profilu), `testId`, pochodzeniem lub flagą demo/rankingu mogła zastąpić poprawny wynik serwerowy. `mergeArchivedHistory` preferuje teraz spójny wynik serwerowy, jeśli metadane identyfikujące próbę są różne, niepełne albo zawierają akcesory. Porównuje własne wartości skalarne bez zależności od kolejności pól JSON, nie wywołuje getterów podczas porównywania. Zgodne kopie zachowują historyczne pierwszeństwo lokalne; gdy zdalna punktacja jest uszkodzona, prawidłowy lokalny wynik nadal pozwala na odzyskanie historii. Nie ma zapisu naprawczego, kasowania danych, zmiany kontraktu Attempt v1, rankingu produkcyjnego, Firestore Rules, Room, Androida, backendu, prywatnych źródeł ani kluczy.

**Wykonane testy:** Node.js 22.16.0 na odtworzonym podzbiorze ze sprawdzonymi SHA czterech plików bazowych GitHub. Nowe `web/src/history-provenance-merge.test.js` przed zmianą **3/8 PASS**, po zmianie **8/8 PASS**. Łącznie z dwoma istniejącymi zestawami `history-merge-regression.test.js` i `history-score-text.test.js`: **31/31 PASS**, dwie kontrole składni `node --check` PASS. Zmieniony moduł i nowy test zapisane w GitHub są bajtowo zgodne z lokalnie testowanymi blobami SHA. Nie wykonano pełnego checkoutu ani ośmiu etapów `node tools/run-offline-tests.mjs` (kontener nie rozwiązuje DNS GitHub), `npm ci`, zaufanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki czy produkcji; Actions celowo pominięto (limit).

**Granice i NEXT:** to ochrona wyboru kopii **po** odczycie, nie serwerowy dowód autorstwa ani autoryzacja. Historyczny właściciel nadal może bezpośrednio czytać legacy `attempts` przy obecnych regułach. Na pełnym checkoutcie: uruchomić nowe i istniejące testy WWW oraz cały runner offline, zweryfikować lockfile/backend `npm ci` i Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed migracją v2 wymagane backup, audyt aktualnych właścicieli, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — zgodność liczników odpowiedzi w odtworzonej historii WWW/PWA (2026-10-31)

**WP-07 PARTIAL.** Lokalny czytnik przywróconej historii sprawdzał wynik/procent i sumę punktów, ale nie sprawdzał znanych liczników `correctCount`, `wrongCount`, `skippedCount`, `totalQuestions`. Sprzeczny lokalny zapis mógł pokazać wiarygodną punktację i przy scalaniu zastąpić poprawny zapis serwerowy. Wspólny `isCoherentAttemptAnswerCounts` egzekwuje teraz w obu ścieżkach zgodne zasady: obecne liczniki to nieujemne bezpieczne liczby całkowite; częściowe archiwum pozostaje czytelne; podana suma odpowiedzi nie przekracza liczby pytań, a przy trzech licznikach musi być dokładna. Wadliwe wpisy nie są usuwane, lecz nie wpływają na wyniki, statystyki ani wybór kopii podczas scalenia.

**Weryfikacja:** bazowe moduły i dwa dotychczasowe testy odtworzono bajtowo z GitHub (zgodne SHA Git blob). Node.js 22.16.0: nowe regresje przed poprawką **2/7 PASS, 5 FAIL**, po zmianie razem z istniejącymi `archived-point-breakdown.test.js` i `history-merge-regression.test.js` **20/20 PASS**, `node --check` trzech modułów PASS. To natywny test izolowanego podzbioru, nie kompletny checkout; nie wykonano pełnej ośmioetapowej macierzy, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle ani testów Vite/przeglądarki. GitHub Actions pominięto (wyczerpany limit).

**Granice i NEXT:** bez zmian schematu Attempt, reguł Firestore, Room, danych produkcyjnych, prywatnych Sources/PDF, uprawnień czy sekretów. Kontrola klientowa nie odbiera byłemu właścicielowi bezpośredniego odczytu legacy. Na pełnym zaufanym checkoutcie: uruchomić natywny zestaw WWW i `node tools/run-offline-tests.mjs`, następnie zweryfikować backend lockfile/`npm ci` oraz Admin/Rules Emulator na fikcyjnych kontach. Przed migracją produkcyjną wymagane backup, audyt aktualnej własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — spójność punktów także w lokalnej historii WWW/PWA (2026-10-31)

**WP-07 PARTIAL.** Po zatwierdzeniu walidacji zdalnej historii wcześniejszy lokalny/odtworzony wpis nadal mógł mieć prawidłowe `totalPoints/maxPoints/percentage`, lecz sprzeczne `startPoints + earnedPoints != totalPoints`. `history-score-text.js` stosuje teraz istniejący `isCoherentAttemptPointBreakdown` we wszystkich trzech ścieżkach: tekst punktów, agregaty historii i wybór wersji wpisu podczas scalania lokalne/zdalne. Jeśli wszystkie trzy składniki są podane, sprzeczność unieważnia punktację (nie usuwa wpisu); brakujące składniki w starszych archiwach nie blokują poprawnego wyniku. Zachowano tolerancję IEEE-754, ujemne kary, kolejność UTC i niezależność historii różnych uczniów.

**Sprawdzenia:** lokalnie odtworzony podzbiór Node.js 22.16.0, nowy natywny test `node --test src/history-point-breakdown-parity.test.js`: przed poprawką **2/6 PASS**, po **6/6 PASS**; `node --check` modułu i testu **2/2 PASS**. Dodatkowo rzeczywisty kod trzech modułów odczytanych z GitHub sprawdzono w izolowanym JavaScript V8: przed zmianą **2/5**, po zmianie **5/5**. Nie jest to pełny checkout/SDK; `node tools/run-offline-tests.mjs`, pełny Vite/Android, `npm ci`, `backend/package-lock.json` i Firebase Admin/Rules Emulator nie zostały zweryfikowane (DNS GitHub w kontenerze). GitHub Actions pominięte (limit).

**NEXT:** pełny natywny zestaw WWW i ośmiostopniowa macierz offline na zaufanym checkoutcie, lockfile/npm oraz Admin/Rules Emulator na fikcyjnych kontach. Przed produkcyjną migracją historii Firestore v2 nadal wymagane są backup, audyt aktualnej własności, IAM/Auth/App Check, kompatybilność starszych klientów, monitoring/rollback i ręczna zgoda operatora. Serwerowy odczyt legacy przez dawnego właściciela pozostaje nierozwiązany. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — spójność punktów początkowych, zdobytych i sumy w historii (2026-10-31)

**WP-07 PARTIAL.** Dotychczas czytnik archiwalnej historii WWW/PWA odrzucał niezgodność `totalPoints/maxPoints/percentage`, ale przyjmował np. `startPoints=2, earnedPoints=3, totalPoints=4`. Nieoznaczone wersją archiwum oraz pełny Attempt v1 przechodzą teraz dodatkową, wspólną walidację sumy, jeżeli wszystkie trzy składowe są obecne. Tolerancja obejmuje jedynie normalny błąd dodawania IEEE-754; poprawne ujemne kary i częściowe archiwum pozostają czytelne. Nie przepisano ani nie usunięto wyników. Bez zmiany schematów, Room, Firestore Rules, kontraktów, zależności, Androida, prywatnych Sources/PDF lub sekretów.

**Faktyczna weryfikacja:** Node.js 22.16.0 na lokalnie odtworzonym podzbiorze repo o potwierdzonych bazowych Git blob SHA. Przed zmianą **2/4 PASS** (dwa błędnie przyjmowane rekordy), po zmianie `node --test web/src/archived-point-breakdown.test.js web/src/legacy-unversioned-consistency.test.js` — **11/11 PASS** (6 nowych i 5 istniejących). `node --check` dwóch zmienionych modułów i nowego testu **3/3 PASS**. Nie wykonano pełnego checkoutu i całego `node tools/run-offline-tests.mjs` (DNS `github.com`), `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani live. GitHub Actions świadomie pominięte (limit).

**Brakujące bramki i NEXT:** kontrola dotyczy aktywnego odczytu po stronie aktualnego WWW/PWA, nie planowanego dual-read v2 ani serwerowych uprawnień. Na pełnym checkoutcie uruchomić cały runner offline, potem w zaufanym środowisku weryfikację backend lockfile/npm i Firebase Emulator na fikcyjnych kontach; ocenić zgodność przyszłego dual-read. Przed produkcyjną migracją v2: backup, audyt bieżących właścicieli/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. Serwerowy legacy odczyt historii przez byłego właściciela pozostaje nierozwiązany. **WP-07 nie DONE.**

---

## WP-07 — spójność częściowych wyników legacy WWW/PWA (2026-10-31)

**WP-07 PARTIAL.** Aktywny czytnik historii odrzuca teraz nieoznaczone wersją rekordy, w których istniejące pola są wewnętrznie sprzeczne: wynik przekracza maksimum, pełna trójka `totalPoints/maxPoints/percentage` narusza dotychczasowy wzór punktacji albo znane liczniki odpowiedzi przekraczają `totalQuestions` (przy trzech licznikach ich suma musi być dokładna). Dotychczas pełny Attempt v1 miał te kontrole, ale częściowe legacy mogło przejść z np. `2/10` i `99%` lub `4 odpowiedzi / 2 pytania`. Poprawne niepełne archiwum pozostaje czytelne; brakujących pól nie dopisujemy, a wyników nie przepisujemy i nie kasujemy. Odrzucona zdalna strona nie zastępuje lokalnego cache. Bez zmian Attempt v1, Firestore Rules, Room, Androida, danych dzieci, zależności ani Sources/PDF.

**Rzeczywiście wykonano:** Node.js 22.16.0, na lokalnym podzbiorze z bajtowo zgodnymi Git blob SHA wszystkich dotychczasowych zależności i istniejącego testu: `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-unversioned-consistency.test.js` — **11/11 PASS** (6 istniejących + 5 nowych). Przed poprawką nowe regresje wykazały **2 PASS / 3 FAIL**. `node --check` trzech plików produkcyjnego modułu i testów **3/3 PASS**. **Nie uruchomiono** pełnego checkoutu, ośmiu etapów `node tools/run-offline-tests.mjs`, `npm ci`, zaufanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani usług live (DNS blokuje GitHub/npm). GitHub Actions świadomie pominięte (limit).

**Brakująca bramka:** to klientowa walidacja po odczycie, nie serwerowe odebranie uprawnień historycznemu właścicielowi ucznia. `allow read` legacy nadal wymaga strategii v2 i testów kompatybilności zapytań starych klientów. **NEXT:** pełna natywna macierz offline i testy aktywnej strony historii, zweryfikowany lockfile i `npm ci`, Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed migracją produkcyjną: backup, audyt właścicieli/orphanów, IAM/Auth/App Check, stare klienty, monitoring, rollback i ręczna zgoda operatora. **WP-07 nie DONE.**

---

## WP-07 — historyczne wyniki WWW v0 bez uprawnienia do rankingu (2026-10-31)

**WP-07 PARTIAL.** Aktywny walidator historii WWW/PWA odrzuca teraz `source:'web-history-v0'` razem z `rankingEligible:true` niezależnie od `isDemoOffline`. Poprzednia ochrona wykluczała tylko demo, więc nawet pełny Attempt v1 deklarujący brak demo mógł fałszywie wskazywać możliwość rankingu. Historyczne WWW v0 nie ma wystarczającej proweniencji punktacji i profilu — zgodnie z `shared/fixtures/v1/web-history-v0-attempt-migration.json` jego wyniki mają `rankingEligible:false`. Filtr obejmuje pełne i częściowe wpisy; poprawne archiwum nadal można odczytać, a inne źródła zachowują dotychczasową walidację. Niezgodna strona Firestore jest odrzucana w całości, bez kasowania historii lub cache.

**Wykonane:** na faktycznych modułach odpowiadających kodowi GitHub, w izolowanym podzbiorze Node.js 22.16.0: **5/5 nowych natywnych testów PASS** (pełny v1, częściowe legacy, zgodna historia, inne źródła, aktywny odczyt strony). Przed poprawką oba przypadki WWW v0 z fałszywą flagą były reprodukowalnie akceptowane. `node --check` zmienionego modułu i nowego testu PASS. Dotychczasową repozytoryjną suitę rozszerzono o asercje, ale **nie wykonano całego testu ani pełnej ośmioetapowej macierzy** bez kompletnego checkoutu (DNS GitHub). Bez `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Rules/Admin Emulator, Gradle, Vite/przeglądarki, live i GitHub Actions (wyczerpany limit).

**Ograniczenia:** filtr działa po stronie aktualnego klienta; nie cofa uprawnienia bezpośredniego odczytu legacy przez byłego właściciela ucznia w starych Firestore Rules ani nie weryfikuje autentyczności dawnych wyników. Bez zmian kontraktów, Rules, Room, Androida, Sources/PDF, sekretów lub produkcyjnych danych. **NEXT:** pełny checkout, `node --test web/src/source-ranking-regression.test.js web/src/legacy-public-attempt-shape.test.js` i `node tools/run-offline-tests.mjs`; potem sprawdzony lockfile/backend `npm ci`, Firebase Admin/Rules Emulator na fikcyjnych kontach; przed migracją v2 backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring, rollback i ręczna zgoda operatora. **WP-07 nie jest DONE.**

---

## WP-07 — spójność demo/offline z uprawnieniem do rankingu w aktywnej historii WWW (2026-10-31)

**WP-07 PARTIAL.** Publiczny czytnik starych wyników dopuszczał `isDemoOffline: true` razem z `rankingEligible: true`, zarówno w pełnym Attempt v1, jak i nieoznaczonym wersją legacy. Jest to sprzeczne z istniejącym zakazem dla nowych zapisów w Firestore Rules i mogło przedstawiać próbę demonstracyjną jako uprawnioną do rankingu. `isValidPublicLegacyAttemptShape` odmawia teraz takiej parze flag przed przekazaniem strony historii. Prawidłowy wynik demo z `rankingEligible:false` oraz niezależnie potwierdzony wynik nie-demo pozostają akceptowane; stare częściowe rekordy bez informacji o uprawnieniu nie są automatycznie odrzucane. Regresje sprawdzają także aktywną projekcję strony Firestore. **Bez zmiany** schematu Attempt v1, reguł Firestore, Room, Androida, migracji, danych produkcyjnych i sekretów. Wadliwy rekord zostaje w magazynie do audytu; cała zdalna strona jest odrzucana bez naruszenia cache.

**Faktyczna weryfikacja:** na identycznych blobach z gałęzi GitHub wykonano **20/20 adaptowanych testów JavaScript V8 PASS** z istniejących dwóch suite'ów i nowymi regresjami, w tym projekcją `confirmedLegacyAttemptPage`. Przed zmianą dwie przeciwstawne kombinacje flag były akceptowane (reprodukcja na aktualnym starym kodzie). **Nie wykonano** natywnego `node --test` obu suite'ów, pełnej ośmioetapowej macierzy na checkoutcie (DNS github.com), `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite, przeglądarki ani live. GitHub Actions pominięte z powodu limitu. Testy klienta nie naprawiają uprawnień odczytu legacy dla byłego właściciela ucznia.

**NEXT:** pełny checkout, `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-history-server-snapshot.test.js`, `node tools/run-offline-tests.mjs`, zweryfikowany backend lockfile / `npm ci` i Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed migracją v2: backup, audyt aktualnych właścicieli, IAM/Auth/App Check, kompatybilność starszych klientów, monitoring, rollback i ręczna zgoda operatora. **WP-07 nie oznaczać DONE.**

---

## WP-07 — kontrola składni także dla regresji backendu i importera (2026-10-31)

**WP-07 PARTIAL.** W ośmioetapowym runnerze etap `backend/shared SDK-independent syntax` obejmował kod produkcyjny, lecz nie parsował bezpośrednio `backend/test/` ani `tools/source-importer/test/` (52 istniejące pliki `.test.mjs`). Dodałem te dwa katalogi do skanera, a obecność `generation-core.test.mjs` i `indexer.test.mjs` jest obowiązkowa. Błędna składnia także w nieimportowanym teście jest teraz wykrywana samym `node --check`, bez pobierania zależności. Skan katalogów jest nie-rekurencyjny jak dotychczas; testy SDK/Rules Emulator nadal wymagają odrębnej bramki.

**Faktyczne kontrole:** Node.js 22.16.0 na lokalnie odtworzonych, identycznych blobach wyjściowych `check-offline-syntax.mjs`, `check-offline-syntax.test.mjs` i `offline-environment.mjs`: najpierw nowe regresje **6/10 PASS, 4 FAIL**, po zmianie **10/10 PASS**. `node --check` obu zmienionych plików **2/2 PASS**. Inwentaryzacja aktualnego drzewa GitHub wykazała 232 pliki `.mjs/.js/.cjs`: poprzedni zakres składni obejmował 180, po zmianie deklarowane 232 (wszystkie bezpośrednie pliki obecnych katalogów). **Nie uruchomiono** całego `node tools/run-offline-tests.mjs` na pełnym checkoutcie (DNS github.com), `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite ani przeglądarki. GitHub Actions pominięte z uwagi na limit. Inwentaryzacja nie zastępuje przeprowadzenia pełnego testu.

**NEXT:** na pełnym zaufanym checkoutcie wykonać `node --test tools/check-offline-syntax.test.mjs`, następnie `node tools/run-offline-tests.mjs`, zweryfikować lockfile backendu i `npm ci`, uruchomić Firebase Admin/Rules Emulator na fikcyjnych danych. Przed operacjami produkcyjnymi wymagane backup, audyt własności, IAM/Auth/App Check, testy starszych klientów, monitoring, rollback i ręczna zgoda. Serwerowy legacy odczyt historii przez byłego właściciela pozostaje nierozwiązany. **WP-07 nie oznaczać DONE.**

---

## WP-07 — regresje odcisku certyfikatu APK w macierzy offline (2026-10-31)

**WP-07 PARTIAL.** Ośmioetapowy runner wywoływał statyczny test reguł Firestore, ale **pomijał istniejące** `tests/certificate-parser.test.cjs` (14 scenariuszy walidacji certyfikatu podpisującego APK, rotacji i wykluczenia Source Stamp/public key). Test parsowania certyfikatu jest teraz wymaganym plikiem szóstego etapu. Brak testu zatrzymuje precheck, a jego niepowodzenie powoduje FAIL etapu i całej macierzy. Nie włączono `tests/firestore.rules.test.cjs`, który wymaga Firebase SDK/Rules Emulator; nie zmieniono certyfikatu, procesu podpisywania, danych, kontraktów ani reguł Firebase.

**Faktyczne testy:** lokalnie odtworzone z GitHub pliki parsera i jego testu (zgodne Git blob SHA) w Node.js 22.16.0: **14/14 PASS**. Zgodny SHA z nową gałęzią moduł `run-offline-tests.mjs` oraz niezmienione helpery w izolowanym fixture: **4/4 natywne regresje PASS** (przed zmianą **1/4 PASS**, trzy testy wykazywały brak wymaganej bramki). Łączny niezależny przebieg obu zbiorów: **18/18 PASS**; `node --check` modułu runnera PASS. Dodane także regresje do repozytoryjnego `run-offline-tests.test.mjs`, ale **cały ten plik i pełne osiem etapów nie były uruchomione** bez kompletnego checkoutu (DNS `github.com` w kontenerze). Nie wykonano `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Android/Gradle, WWW/Vite/browser, live ani migracji produkcyjnej. GitHub Actions nie uruchamiano z powodu limitu.

**NEXT:** na pełnym zaufanym checkoutcie `node --test tools/run-offline-tests.test.mjs tests/certificate-parser.test.cjs` i `node tools/run-offline-tests.mjs`; potem instalacja według zweryfikowanego lockfile, SDK/Emulator na fikcyjnych kontach, manualne backup/audyt właścicieli/IAM/Auth/App Check/starsi klienci/monitoring/rollback i zgoda operatora. Serwerowy legacy odczyt historii przez byłego właściciela pozostaje otwarty. **WP-07 nie oznaczać DONE.**

---

## WP-07 — naprawa integracyjnego testu odkrywania i rozszerzenie Node CommonJS (2026-10-31)

**WP-07 PARTIAL.** Przegląd poprzedniego podpakietu ujawnił rzeczywistą blokadę macierzy offline: helper `put()` w `tools/run-offline-tests.test.mjs` zwracał `undefined`, przez co test świeżo dodanej automatycznej rejestracji sprawdzał `args.includes(undefined)` zamiast sprawdzić ścieżkę i kończył się FAIL. Naprawiono wartość zwracaną. Odkrywanie uwzględnia obecnie również bezpośrednie `*.test.cjs` i `*.test.js` z `tools/` oraz `tools/attempt-backfill/` obok `*.test.mjs`; nowy negatywny test integracyjny wymaga, aby awaria CommonJS zatrzymywała zielony status siódmej suity. Nie zmieniono ośmiu etapów, historycznie wymaganych plików, ani granic Emulator/SDK.

**Rzeczywista weryfikacja lokalna:** Node 22.16.0 — `offline-tool-tests.test.mjs` **4/4 PASS** (przed zmianą 3/4 z nowym przypadkiem FAIL), dwie kontrole składni **2/2 PASS**; izolowana reprodukcja błędnego `put` i poprawionej ścieżki **2/2 PASS**. Weryfikacja odkrywania oraz natywnego wykonania trzech fikcyjnych plików MJS/CJS/JS: negatywny CJS **2 PASS/1 FAIL, exit 1**, po zastąpieniu poprawnym testem **3/3 PASS, exit 0**. **Nie wykonano** natywnie nowego testu integracji `run-offline-tests.test.mjs` ani pełnej macierzy `node tools/run-offline-tests.mjs`: pełny checkout blokuje DNS. Nie było `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/browser, live ani produkcyjnej migracji. GitHub Actions pominięto z uwagi na limit.

**NEXT:** pełny checkout i `node --test tools/offline-tool-tests.test.mjs tools/run-offline-tests.test.mjs`, potem osiem etapów offline; kontrolowany lockfile backendu/`npm ci`, Firebase Admin/Rules Emulator na fikcyjnych kontach; przed jakimkolwiek produkcyjnym rolloutem backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, billing/TTL/monitoring, rollback i ręczna zgoda operatora. Serwerowy legacy odczyt dawnego właściciela nadal nierozwiązany. **WP-07 nie oznaczać DONE.**

---

## WP-07 — automatyczne wykrywanie nowych regresji narzędzi operatorskich (2026-10-31)

**WP-07 PARTIAL.** Siódmy etap ośmioetapowej macierzy offline miał ręczną listę testów i nie obejmował nowych plików `.test.mjs` w `tools/` i `tools/attempt-backfill/`, dopóki ktoś nie dopisał ich do manifestu. Obecnie zachowuje obowiązkową listę dotychczasowych plików (usunięcie któregokolwiek przerywa precheck), a dodatkowo dołącza wszystkie nowo znalezione testy Node w obu katalogach bez duplikatów. Nie obejmuje `backend/emulator-tests/` ani testów `tests/firestore.rules.test.cjs` wymagających rzeczywistego SDK; osobne bramki pozostają bez zmian.

**Wykonane kontrole:** Node.js 22.16.0: `node --test tools/offline-tool-tests.test.mjs` **3/3 PASS** i `node --check` obu nowych plików **2/2 PASS** na lokalnie odtworzonym podzbiorze. Dopisano testy integracji z planem runnera, wykrywania nowego testu FAIL i zachowania obowiązkowych plików, ale **nie uruchomiono ich** na pełnym repozytorium (DNS github.com blokuje checkout). Pełna macierz `node tools/run-offline-tests.mjs`, `npm ci`, zweryfikowany `backend/package-lock.json`, Firebase Admin/Rules Emulator, Android/Gradle, przeglądarka i testy produkcyjne **nie były wykonane**; GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout i ośmioetapowy runner; zaufany lockfile backendu i instalacja, Rules/Admin Emulator na fikcyjnych kontach; przed migracją v2 ręczne backup, audyt właścicieli, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i zgoda operatora. Serwerowy odczyt historii przez dawnego właściciela pozostaje nierozwiązany. **WP-07 nie oznaczać DONE.**

---

## WP-07 — kompletna lokalna kontrola składni narzędzi historii (2026-10-31)

**WP-07 PARTIAL.** W lokalnej ośmioetapowej macierzy `node tools/run-offline-tests.mjs` etap składni nie skanował folderu `tools/attempt-backfill/`, mimo że zawiera on operatorskie narzędzia audytu i przygotowania migracji historii Firestore v1/v2. Obecnie kontrola obejmuje wszystkie pliki `.mjs/.js/.cjs` bezpośrednio w tym folderze oraz wymaga obecności `create-only.mjs`; brak folderu lub nieużywany moduł ze złą składnią nie może zostać niezauważony. Nie zmieniono logiki migracji, danych, schematów, Rules, Android/Room, zależności ani uprawnień.

**Faktyczne kontrole:** przed poprawką odtworzono FAIL 1/1 w teście wykrywającym pominięty moduł. Po poprawce na dokładnie odtworzonych z GitHub plikach modułu i jego dotychczasowego testu: natywny Node.js 22.16.0 **8/8 PASS**; osobny test reprodukcyjny **1/1 PASS**, oraz **3/3 `node --check` PASS** (moduł, test, `offline-environment.mjs`). Dwa zmieniane pliki źródłowe miały przed zmianą zgodne Git blob SHA. To jest test podzbioru, nie pełny checkout: `git ls-remote` nadal zgłasza DNS dla github.com, więc **nie uruchomiono** całego `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Admin/Rules Emulator, Gradle, testów przeglądarkowych ani live. Brak zaufanego `backend/package-lock.json` i ręcznych evidence IAM/Auth/App Check, audytu właścicieli, backupu, zgodności starych klientów, monitoringu i rollback. GitHub Actions świadomie pominięte (limit).

**NEXT:** pełna macierz na zaufanym checkoutcie, kontrola kompletności lockfile backendu, `npm ci` po przeglądzie, Rules/Admin Emulator na fikcyjnych danych i manualne bramki przed migracją lub wdrożeniem. Serwerowy dostęp dawnych właścicieli do legacy historii nadal nie jest zamknięty. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — chronologiczne scalanie prywatnej historii WWW/PWA (2026-10-31)

**WP-07 PARTIAL.** Aktywny lokalny `mergeArchivedHistory` w WWW/PWA sortował wiersze leksykograficznie po `completedAt`, więc czas `10:30+02:00` trafiał przed późniejszym `09:15Z`. Poprawka używa istniejącego współdzielonego `compareAttemptCompletedAt` (RFC3339 i precyzyjne ułamki sekund). Prawidłowe chwile UTC idą malejąco; uszkodzone historyczne daty pozostają do odzyskiwania, ale na końcu listy. Reguły pierwszeństwa poprawnej punktacji, lokalnych danych i klucz `(studentId,attemptId)` nie zmieniły się. Bez zmian w Android/Room, Firestore Rules, wersjach kontraktów, liczbie i zawartości zapisanych rekordów, źródłach Sources/PDF, kluczach odpowiedzi, migracji i deployu.

**Faktyczna weryfikacja:** na starym module wystąpiły trzy błędy sortowania (**13/16 PASS** w odtworzonej suite). Po poprawce natywny Node.js 22.16.0 na odtworzonym podzbiorze: **27/27 PASS** (`history-score-text.test.js` 16, `history-merge-regression.test.js` 7, `attempt-completed-at.test.js` 4) oraz **2/2 `node --check` PASS**. Kod produkcyjny obu modułów JS ma zweryfikowane Git blob SHA; rozszerzona suite testowa została odtworzona lokalnie. Pełnego `node tools/run-offline-tests.mjs` nie uruchomiono, ponieważ z tego środowiska DNS GitHub nie pozwala na pełny checkout. Nie było `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, przeglądarki, live ani manualnego evidence. GitHub Actions celowo pominięto (limit).

**NEXT:** pełna natywna macierz offline po uzyskaniu pełnego checkoutu, zaufany lockfile backendu, Firebase Admin/Rules Emulator na fikcyjnych kontach i test kompatybilności starszych klientów. **Nie** zamyka to serwerowego odczytu historii dawnego właściciela przez legacy Firestore Rules. Przed zmianą reguł/migracją v2 wymagane są backup, audyt właścicieli, IAM/Auth/App Check, plan monitoringu/rollback i zatwierdzenie operatora. **WP-07 nie oznaczać DONE.**

---

## WP-07 — walidacja typów publicznej historii legacy i kompletności deklarowanego Attempt v1 (2026-10-31)

**WP-07 PARTIAL.** Aktywny WWW/PWA odrzuca obecnie nieprawidłowe typy i zakresy pól już w odłączonej publicznej kopii historii. Gdy rekord deklaruje `schemaVersion: '1.0'`, wymagany jest pełny Attempt v1/RankingCompatibilityKey v1, zgodna liczba odpowiedzi, poprawna chronologia i spójna arytmetyka punktów. Niezweryfikowane częściowe rekordy sprzed wersjonowania są nadal dopuszczane tylko po walidacji **obecnych** pól: to zachowanie zgodności, nie certyfikacja kompletności. Błędny wiersz blokuje całą stronę zdalną, bez nadpisania lokalnej historii. Nie dodano pól, schematów, zewnętrznych pakietów, zapisów, reguł Firestore ani migracji.

**Weryfikacja:** natywny Node.js 22.16.0 — `node --test web/src/legacy-public-attempt-shape.test.js` **5/5 PASS** oraz `node --check` dwóch plików **2/2 PASS** w odtworzonym lokalnie podzbiorze. SHA plików helpera i testu porównano z GitHub. Natywnie uruchomiono także całą suitę `web/src/legacy-history-server-snapshot.test.js` wraz z nowym helperem: **18/18 PASS** w odtworzonym lokalnie podzbiorze, z sześcioma plikami o dokładnych Git blob SHA zgodnych z GitHub; `node --check` tych sześciu plików: **6/6 PASS**. DNS nadal blokuje pełny checkout, więc całej macierzy repo nie uruchomiono. Bez `node tools/run-offline-tests.mjs`, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Android, przeglądarki, live oraz ręcznego odbioru. GitHub Actions nie uruchamiano (limit).

**Ograniczenia / NEXT:** klientowa walidacja nie odbiera dawnemu właścicielowi bezpośredniego dostępu przez legacy Firestore Rules i nie zastępuje serwerowej izolacji. Następnie natywnie uruchomić pełne testy WWW i offline runner, zweryfikować npm lockfile, sprawdzić Rules/Admin Emulator na fikcyjnych kontach; przed produkcyjną zmianą Rules/backfillem: backup, audyt własności, IAM/Auth/App Check, kompatybilność klientów, monitoring, rollback i zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — niezmienność listy uczniów podczas aktywnego odczytu historii (2026-10-31)

**WP-07 PARTIAL.** Aktywny koordynator WWW/PWA `readCurrentOwnerLegacyHistory` weryfikuje teraz pełną stronę serwerowej listy `students` **przed** pierwszym `data()`. Zapamiętuje identyfikatory, referencje dokumentów i metody odczytu, a po callbackach ponownie sprawdza rozmiar, ścieżki, tożsamość i flagi `fromCache/hasPendingWrites`. Zmiana wcześniejszego dokumentu, podmiana późniejszego wiersza lub wycofanie potwierdzenia strony odrzuca całe pobranie. Normalne dwukrotne zapytanie owner-scoped i dostęp lokalny pozostają bez zmian.

**Weryfikacja:** bazowy helper zaakceptował 3 niespójności na fikcyjnych, mutowalnych snapshotach V8. Po zmianie 5/5 skupionych sond V8 PASS; izolowany natywny Node.js 22.16.0: 6/6 testów helpera PASS i 2/2 kontrole `node --check` PASS. Testy integracyjne dodane do `web/src/legacy-history-owner-guard.test.js`, ale nie zostały wykonane natywnie z całym modułem: DNS `github.com` uniemożliwia pełny checkout. Brak `node tools/run-offline-tests.mjs`, Firebase SDK/Rules Emulator, `npm ci`, sprawdzonego `backend/package-lock.json`, Gradle i przeglądarki. GitHub Actions pominięto z powodu limitu.

To tylko zabezpieczenie spójności klienta, **nie** transakcyjny snapshot ani uprawnienie serwerowe. Legacy `allow read` nadal pozwala dawnemu właścicielowi odczytać wynik bezpośrednio przez SDK. Bez migracji, deployu, zmian w Rules/Room/schematach, zależnościach, kluczach, Sources/PDF. **NEXT:** pełny natywny `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js`, macierz offline, zaufany lockfile, Firebase Admin/Rules Emulator z fikcyjnymi kontami. Przed zmianą Rules lub migracją: backup, audyt właścicieli, zgodność starszych klientów, IAM/Auth/App Check, monitoring, rollback i zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — stałość zatwierdzonej strony historii legacy podczas odczytu (2026-10-31)

**WP-07 PARTIAL.** W aktywnym WWW/PWA `confirmedLegacyAttemptPage` najpierw sprawdzał metadane wszystkich dokumentów Firestore, ale potem ponownie iterował po `snapshot.docs`. Mutowalna implementacja callbacku `data()` mogła podmienić kolejny dokument lub zmienić `hasPendingWrites` już po preflight; stary kod zwracał w symulacji nowy wiersz innego ucznia albo wiersz oznaczony jako niezapisany. Obecnie odczyt jest oparty o raz pobraną tablicę, zapamiętane referencje dokumentów, ich identyfikatory i metody `data`. Przed odczytem i po całej stronie sprawdzane są ponownie metadane serwera, ścieżki i tożsamość dokumentów; w razie zmiany odrzucana jest **cała** strona bez aktualizacji lokalnych wyników. Nadal kopiowane są wyłącznie dozwolone pola Public Attempt v1.

**Kontrole wykonane:** dwie izolowane reprodukcje V8 na poprzedniej wersji wykazały akceptację mutacji metadanych i podmiany wiersza. Po zmianie **5/5** skoncentrowanych scenariuszy V8 PASS oraz **12/12** adaptowanych przypadków z faktycznego `web/src/legacy-history-server-snapshot.test.js` PASS, z zastępczymi asercjami i rejestracją testów. **Nie** były to natywne `node --test`, rzeczywisty Firestore SDK ani Rules Emulator. Pełny checkout nadal blokuje DNS GitHub; nie uruchomiono `npm ci`, pełnej macierzy offline, Firebase Admin/Rules Emulator, Gradle ani Vite/przeglądarki. GitHub Actions celowo pominięto (limit).

**Bez zmian:** API zapytań, Firestore Rules, wersje schematów, Android/Room, backend, zależności, prywatne Sources/PDF, migracja i deployment. Uwaga: to zabezpieczenie integralności klienta, nie serwerowe uprawnienie. Legacy `allow read` nadal może udostępnić historię dawnemu właścicielowi przez bezpośredni SDK. **NEXT:** natywne `node --test web/src/legacy-history-server-snapshot.test.js web/src/legacy-history-owner-guard.test.js`, `node tools/run-offline-tests.mjs`, zaufany `backend/package-lock.json`, Firebase Admin/Rules Emulator na fikcyjnych kontach. Przed zmianą reguł/migracją: backup, audyt właścicieli, kompatybilność klientów, IAM/Auth/App Check, monitoring/rollback oraz ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — niezmienna publiczna historia przez drugi odczyt listy uczniów (2026-10-31)

**WP-07 PARTIAL.** W aktywnym WWW/PWA koordynator historii weryfikował `studentId` przed asynchronicznym ponownym odczytem `students`, ale zwracał oryginalną tablicę z callbacku. Drugi odczyt mógł w międzyczasie zmienić elementy, dołączyć dane spoza Public Attempt v1 (np. `solution`) lub podmienić `rankingKey`; po końcowej kontroli rosteru nie było ponownej walidacji tych wierszy. Teraz koordynator kopiuje wyłącznie dozwolone własne pola Attempt v1 oraz RankingCompatibilityKey v1 **przed drugim await**, używając tej samej projekcji co zatwierdzanie stron Firestore. Odrzuca prywatne/dodatkowe pola, gettery i niepełne/sparse wiersze; nie zmienia istniejących danych. Zwracana tablica i zagnieżdżony ranking są odłączone od wejścia. Istniejące zapytania, schematy, Rules, Room, zależności i backend pozostają bez zmian.

**Kontrole:** w V8 odtworzono na poprzednim module przeciek po zmianie wiersza podczas drugiego callbacku; po poprawce **3/3 izolowane sondy V8 PASS** (wyścig i nested ranking, obce pola/sparse/accessory, poprawny odłączony wynik). Dodatkowo **25/25 adaptowanych przypadków z dwóch rzeczywistych suit PASS** z oryginalnych modułów gałęzi, z prostą zastępczą asercją i rejestracją testów; nie jest to natywny Node. Dopisano regresje do `web/src/legacy-history-owner-guard.test.js`; **pełnego natywnego Node i testu integracyjnego z Firebase.js nie uruchomiono** — niedostępny checkout z powodu DNS. GitHub Actions celowo pominięte. To zabezpieczenie klienta, nie autoryzacja odczytu w Firestore.

**NEXT:** `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js` i `node tools/run-offline-tests.mjs` na pełnym checkoutcie, zaufany `backend/package-lock.json`, Admin/Rules Emulator na fikcyjnych kontach. Legacy Rules nadal dopuszczają odczyt dawnemu właścicielowi przez SDK. Przed zmianą Rules/backfillem: backup, prywatny audyt własności, zgodność starszych klientów, IAM/Auth/App Check, monitoring, rollback i ręczna akceptacja operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — neutralna walidacja wejścia aktywnego odczytu historii WWW/PWA (2026-10-31)

**WP-07 PARTIAL.** Eksportowany koordynator `readCurrentOwnerLegacyHistory` dotąd destrukturyzował opcje argumentu przed własnym `try/catch`. Getter `ownerUid`, `isCurrent` lub callbacku mógł wykonać się poza granicą neutralizacji i oddać do UI surowy wyjątek zawierający prywatne dane. Teraz pobiera tylko cztery wymagane własne, enumerowalne deskryptory danych ze zwykłego obiektu (lub z prototypem null) już wewnątrz `try`. Odrzuca akcesory, odziedziczone/dodatkowe/ukryte klucze oraz symbole **przed pierwszym callbackiem Firestore**, bez zmiany prawidłowej ścieżki odczytu. Nie zastępuje Firestore Rules ani nie zabezpiecza przed efektami pułapek Proxy.

**Faktyczne kontrole:** na oryginalnym produkcyjnym module z GitHub (blob SHA `669b0e34a133a9ea6375b490bb6f59b2a7671b8a`) odtworzono dwie niepoprawne regresje: 1/3 skoncentrowanych testów PASS przed poprawką. Po zmianie natywny Node.js 22.16.0 na lokalnie odtworzonym podzbiorze: **11/11 wybranych testów PASS** (8 dotychczasowych logiki + 3 nowe); `node --check` modułu i testu **2/2 PASS**. Test statycznego połączenia z pełnym `firebase.js` pozostaje nieuruchomiony na lokalnym checkoutcie (brak pliku w podzbiorze), podobnie jak pełna ośmiogrupowa macierz; GitHub Actions celowo pominięto.

**Bez zmian**: Attempt v1/v2, Android/Room, schematy, Rules, serwerowe ACL, indeksy, zależności, prywatne klucze i Sources; bez migracji, produkcyjnego skanu/deployu. **NEXT:** pełny checkout i `node --test web/src/legacy-history-owner-guard.test.js`, `node tools/run-offline-tests.mjs`, zaufany `backend/package-lock.json`/`npm ci` oraz Firebase Admin/Rules Emulator na fikcyjnych kontach. Rzeczywiste serwerowe legacy `read` nadal dopuszcza dawnego właściciela; przed zmianą Rules wymagane są backup, audyt własności, zgodność starszych klientów, IAM/Auth/App Check, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — aktywna historia WWW odrzuca pola spoza publicznego Attempt v1 (2026-10-31)

**WP-07 PARTIAL.** W działającym `web/src/legacy-history-server-snapshot.js` odebrany z serwera historyczny `payload` był przekazywany do UI w całości, mimo że starszy lub administracyjny dokument Firestore mógł zawierać pola spoza publicznego schematu, np. `correctAnswer`, `fullSolution`, `rubric` lub prywatne pola wewnątrz `rankingKey`. Teraz każda strona jest sprawdzana względem allowlisty pól Attempt v1 i RankingCompatibilityKey v1. Obce pola (również niewidoczne i symboliczne), gettery, niestandardowe prototypy oraz zagnieżdżone obiekty w polach skalarnych powodują neutralną odmowę **całej** zdalnej strony/historii przed zwróceniem danych aplikacji; poprawny payload jest kopiowany do nowych obiektów, bez podawania obiektów SDK dalej. Wymagania istniejącego protokołu, schematy, Room, API, Firestore Rules, indeksy, biblioteka Sources, dane i wdrożenie pozostają bez zmian. To dodatkowy *guard po odebraniu dokumentu przez SDK*, nie sposób ochrony transportu przed już autoryzowanym odczytem.

**Rzeczywiście wykonano:** Node.js 22.16.0 — 2/2 nowe izolowane przypadki wykazały błąd **przed** zmianą, po zmianie natywny `node --test` na odtworzonych z GitHub plikach `web/src/legacy-history-server-snapshot.js` i `.test.js` **11/11 PASS**; `node --check` obu plików **2/2 PASS**. SHA blob po zapisaniu na GitHub są identyczne z lokalnymi testowanymi plikami. To **nie jest** pełny checkout/test w Vite, integracja Firebase ani Emulator; nadal brak DNS checkoutu, `npm ci`, `backend/package-lock.json`, Android/WWW E2E i audytu/deployu produkcji. GitHub Actions celowo pominięte.

**Znane ograniczenia / NEXT:** legacy `allow read` nadal udostępnia dokumenty historycznemu właścicielowi przez bezpośrednie SDK; filtr WWW nie zmienia uprawnień Firestore i nie gwarantuje, że prywatne pola nie trafiły już z serwera do klienta. Należy uruchomić pełne testy offline, Rules/Admin Emulator na fikcyjnych kontach, potwierdzić zaufany lockfile backendu i przygotować zgodną ze starszymi klientami serwerową migrację v2. Przed operacjami produkcyjnymi: backup, audyt własności, IAM/Auth/App Check, monitoring, rollback, zgodność klientów i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — usuwanie historii tylko przy bieżącej własności ucznia (2026-10-31)

**WP-07 PARTIAL.** Reguły klientowego `delete` dla legacy `attempts/{attemptId}` i `skillStats/{statId}` wymagają teraz jednocześnie zgodnego historycznego `ownerUserId` oraz **bieżącej** własności `students/{studentId}` z koperty. Usunięcie lub przeniesienie ucznia blokuje kasowanie jego starych dokumentów przez poprzedniego właściciela; aktualny właściciel zgodnego dokumentu może nadal usunąć wynik. Nie dodano nowych pól, nie przeniesiono danych i nie zmieniono odczytu ani zapisu (Android, WWW/PWA i dotychczasowe zapytania nie przełączają się na v2). Prywatne answer keys/Sources pozostają niedostępne klientowi.

**Sprawdzenia:** statyczna kontrola nowych reguł i składni testów — PASS w izolowanej weryfikacji; do repo dodano scenariusze Firebase Rules Emulator na fikcyjnych rodzicach (były właściciel, brak ucznia, zgodny aktualny właściciel). **Emulator NIE był uruchomiony**, brak pełnego checkoutu przez DNS, `npm ci` i zweryfikowanego `backend/package-lock.json`; GitHub Actions celowo pominięto (limit). Zmiana jest **wyłącznie w pliku reguł repozytorium**, bez `firebase deploy` i bez dowodu na działanie w produkcji.

**Nadal nierozwiązane:** legacy `allow read` nadal ufa historycznemu właścicielowi — poprzedni właściciel może czytać stare wyniki bezpośrednim SDK mimo osłony aktywnego WWW. Nie wolno deklarować pełnej izolacji historii. **NEXT:** wykonać Rules Emulator oraz pełne natywne testy offline, zweryfikować blokadę zależności backendu, przygotować zgodną ze starszymi klientami strategię serwerowego odczytu v2; przed deployem backup/audyt właścicieli, IAM/Auth/App Check, monitoring, rollback i ręczna akceptacja operatora. WP-07 nie jest DONE.

---

## WP-07 — exact single-field Admin preflight operator options (2026-10-31)

**WP-07 PARTIAL.** Combined operator-only `inspectAttemptMigrationAdminPreflight` now uses the same descriptor-only `readAdminEntryOptions` guard as its three inventory adapters. The previous entry accepted a syntactically valid `db` plus arbitrary other own keys, including symbols, and proceeded to query Firestore. Extra/symbol keys and getters now fail with the existing neutral `attempt/admin-preflight-incomplete` error **before any inventory scan**. Valid `{db}` calls are unchanged. Added a regression to the real three-adapter test suite. No schema, Firestore Rules, Room, credentials, data, migration, or deployment changes.

**Checks actually run:** Prior implementation (isolated JS V8 evaluation with substitute scan functions) accepted two malformed option cases and invoked all three scans. After patch, the **exact updated production module and entry helper** were checked by Git blob SHA (`b1b56d8e3bac12798340916f554ec055562b7f35`, `49fca4448e168c95827dbc1147877ec242b9fb37`); Node.js 22.16.0 `node --check` **2/2 PASS** and native focused test **5/5 PASS** with three stub scanners/summarizer. This was **not** the full repository test, and the newly expanded real adapter test suite was **not** executed natively. Full checkout remains blocked by DNS. No `npm ci`, trusted `backend/package-lock.json`, Firebase Admin/Rules Emulator, Android/WWW E2E, production inventory or deployment. GitHub Actions deliberately not run (quota).

**NEXT:** Full checkout and native three-adapter preflight plus eight-stage offline suite; verified backend lockfile, Admin/Rules Emulator on synthetic accounts and all operator approvals (backup, owner/IAM/Auth/App Check audit, older-client compatibility, monitoring/rollback). Preflight remains read-only and nontransactional; never use it alone as migration approval. WP-07 is not DONE.

---

## WP-07 — neutralne argumenty czterech bezpośrednich audytów Admin (2026-10-31)

**WP-07 PARTIAL.** Bezpośrednie wywołania `inspectLegacyAttemptAdminInventory`, `inspectAttemptV2AdminInventory`, `inspectAttemptMirrorCoverage` i `auditVersionedAttemptParents` miały destrukturyzację argumentów w sygnaturze, przed własnym `try/catch`. Własny getter `db` albo `scanAllV2` mógł uruchomić się i przekazać surowy wyjątek z danymi prywatnymi. Wspólny `readAdminEntryOptions` czyta wyłącznie własne deskryptory danych wewnątrz granicy neutralizacji błędów; odrzuca accessory, prototypy niestandardowe, symbole i nieoczekiwane klucze. Dopisano regresje dla czterech eksportów. Zwykłe wywołania ze stałymi, zaufanymi parametrami pozostają zgodne. Nie zmieniono skanowania, agregatów, kontraktów, baz, reguł, Room, uprawnień ani migracji.

**Wykonane kontrole:** Node.js 22.16.0 — natywny izolowany test nowego helpera **6/6 PASS**, `node --check` helpera PASS; sprawdzenie statyczne podłączenia wszystkich czterech eksportów do helpera. **Nie wykonano** natywnie rozszerzonych testów czterech skanerów ani pełnego `node tools/run-offline-tests.mjs` (DNS nie pozwala sklonować repozytorium); brak `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite i produkcyjnego audytu. Actions pominięte (limit). Test helpera nie jest dowodem działania rzeczywistego SDK.

**NEXT:** pełny checkout i natywne testy czterech adapterów oraz ośmiostopniowy offline runner; zaufany backend lockfile, Firebase Admin/Rules Emulator na syntetycznych danych, a przed migracją: backup, audyt właścicieli, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. Nie aktywowano v2 i nie oznaczać WP-07 DONE.

---

## WP-07 — neutralne wejście argumentów operatorskiego audytu (2026-10-30)

**WP-07 PARTIAL.** Usunięto destrukturyzację `{legacy,versioned,mirror}` oraz `{db}` z parametrów dwóch wyłącznie operatorskich funkcji preflight: gettery argumentów mogły wykonywać się *przed* `try` i ujawniać surowy wyjątek. Teraz sprawdzane są własne deskryptory danych wewnątrz neutralnego `catch`; własne/odziedziczone gettery są odrzucane bez wykonania. Dodano cztery natywne regresje do istniejących testów modułów, bez zmiany formatu wyników, licznika, uprawnień, historii ani Firebase Rules.

**Kontrole wykonane:** Node.js 22.16.0 na ręcznie odtworzonych dwóch dokładnych modułach produkcyjnych (oryginalne blob SHA `810a25d9a0c57f4f65dd7be984214d503844ce82` i `2b0fa5a914c3c3431b10a2971a35d3359fa1b2d0`), trzy pozostałe importy zastąpiono niewywoływanymi atrapami. Skoncentrowany `node --test`: **1/5 PASS przed**, **5/5 PASS po**; `node --check` **2/2 PASS**. Nie wykonano pełnych nowych testów repo na checkoutcie, 8-etapowego offline runnera, `npm ci`, Firebase Admin/Rules Emulator, Gradle/Vite ani live (DNS). GitHub Actions celowo pominięto. **NEXT:** pełny Node/offline runner, zweryfikowany `backend/package-lock.json`, Firebase Admin/Rules Emulator na fikcyjnych danych, kontrola IAM/Auth/App Check, audyt rzeczywistych właścicieli i backup, zgodność starych klientów, monitoring/rollback i zgoda operatora. Migracja v1/v2 pozostaje nieaktywna; nie oznaczać WP-07 DONE.

---

## WP-07 — test integracji trzech audytów na fikcyjnych dokumentach (2026-10-30)

**WP-07 PARTIAL.** Dodano `tools/attempt-backfill/admin-migration-preflight.test.mjs` z ośmioma scenariuszami wykonywanymi na tych samych trzech rzeczywistych adapterach `inspectLegacyAttemptAdminInventory`, `inspectAttemptV2AdminInventory` oraz `inspectAttemptMirrorCoverage`. Test używa wyłącznie syntetycznego, read-only dubla Admin Firestore: puste magazyny, zgodne kopie, osieroconych/przeniesionych uczniów, konflikty kopii, podkolekcję tego samego attemptId innego ucznia, zmianę rewizji/rodzica oraz błędy SDK. Potwierdza jedynie zagregowany raport, niezmienne `manualApprovalRequired: true` i neutralne odmowy. Test dodano do istniejącego 8-etapowego runnera offline wraz z aktualizacją fikcyjnego checkoutu i liczby wymaganych testów.

**Faktyczne kontrole:** `node --check tools/attempt-backfill/admin-migration-preflight.test.mjs` w Node.js 22.16.0 — PASS na lokalnym pliku o blob SHA zgodnym z gałęzią; **8/8 PASS** w izolowanym harnessie JavaScript V8, który wykonał pobrane z GitHub rzeczywiste moduły produkcyjne i nowy test ze sztucznym `node:test`/`assert` oraz zgodnościowym porównaniem obiektów. **Nie jest to natywny test Node ani Firebase SDK/Emulator.** Bez pełnego checkoutu (DNS github.com) nie wykonano natywnego `node --test` całej integracji, `node tools/run-offline-tests.mjs`, `npm ci`, zatwierdzonego `backend/package-lock.json`, Gradle/Vite ani testów live. GitHub Actions pominięte zgodnie z limitem.

**Granice:** read-only fake nie dowodzi spójnego transakcyjnie snapshotu, rzeczywistych uprawnień Rules ani zachowania Admin SDK na usługach; nie zmieniono migracji, danych, reguł, kontraktów, Room, sekretów i nie aktywowano v2. **NEXT:** pełny Node/offline runner na zaufanym checkoutcie, prawdziwy Firebase Admin/Rules Emulator na fikcyjnych kontach, lockfile po `npm ci`, backup/audyt rzeczywistych właścicieli, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — łączny audyt operatorski przed migracją historii (2026-10-30)

**WP-07 PARTIAL.** Dodano nieaktywny, wyłącznie odczytowy `inspectAttemptMigrationAdminPreflight({db})` oraz niezależny sumator raportów. Operator uruchamia kolejno istniejące trzy audyty: legacy vs aktualny właściciel, v2 vs aktualny właściciel i kompletność kopii v1/v2. Wynik zawiera tylko zbiorcze liczniki i stałe `manualApprovalRequired: true`. Sumator wymusza zgodne liczebności między niezależnymi skanami, poprawną arytmetykę kategorii i spójne flagi przeglądu; rozbieżność lub błąd SDK kończą się neutralną odmową bez zwrotu danych dzieci.

**Weryfikacja rzeczywista:** Node.js 22.16.0, test nowego czystego sumatora `node --test tools/attempt-backfill/admin-preflight-summary.test.mjs` — **9/9 PASS** w lokalnie odtworzonym podzbiorze; `node --check` obu nowych modułów i testu — **3/3 PASS**. Nie wykonano kompletnego offline runnera ani testu integracji trzech rzeczywistych skanerów z SDK (DNS blokuje checkout); żadnego Firebase Emulator, `npm ci`, zatwierdzonego `backend/package-lock.json`, Gradle/Vite czy produkcyjnego odczytu. Actions celowo pominięte (limit).

**Ograniczenia i NEXT:** trzy kolejne audyty **nie tworzą transakcyjnego snapshotu**; zgodne liczniki nie wykluczają zmian o identycznej liczebności między skanami. Wynik `reviewRequired: false` nie pozwala automatycznie kasować starych dokumentów ani aktywować migracji. Wymagane pełne testy offline, Admin/Rules Emulator na fikcyjnych kontach, niezależny backup i audyt aktualnych właścicieli, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback, zaufany lockfile backendu i ręczna zgoda operatora. Nie zmieniono Firestore Rules, Room, kontraktów, schematów, sekretów ani rzeczywistych danych. **WP-07 pozostaje PARTIAL.**

---

## WP-07 — operatorskie porównanie kompletności kopii historii v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Dodano nieaktywną, read-only bibliotekę `inspectAttemptMirrorCoverage({db})` dla zaufanego Admin SDK. Porównuje niefiltrowane `attempts` z `collectionGroup('attemptsV2')` po parze `studentId,attemptId` i pełnej kopercie, rozróżnia zgodne kopie, konflikty, rekordy tylko legacy i tylko v2 (także osierocone podkolekcje). Zwraca wyłącznie liczniki, bez UID, nazw, ścieżek, danych dzieci i prywatnych odpowiedzi. Dwa skany na magazyn i porównanie ścieżek/`updateTime` oraz `count()` przed/po odrzucają część niekompletnych lub zmieniających się odczytów; limit 20 tys. na magazyn. Żadnego zapisu, migracji, rozłączenia kont ani deployu.

**Kontrole rzeczywiste:** Node.js 22.16.0 — `node --test tools/attempt-backfill/admin-mirror-coverage.test.mjs` **9/9 PASS** i oba `node --check` **2/2 PASS** na dwóch identycznych bajtowo plikach z gałęzi. Testy jednostkowe obejmują fikcyjne dwa magazyny, identyczne i sprzeczne kopie, próbę o tym samym ID dla innego ucznia, podmiany i awarie SDK, błędne ścieżki oraz zakaz ujawniania prywatnych pól. Offline runner otrzymał nowy test i naprawiony fixture wcześniej pomijający `admin-legacy-inventory.test.mjs`; **całego runnera nie wykonano**, ponieważ pełny checkout nadal blokuje DNS. Brak prawdziwego Admin/Rules Emulator, zatwierdzonego `backend/package-lock.json`, `npm ci`, Gradle/Vite/przeglądarki, live i manualnego evidence. GitHub Actions celowo pominięte (limit).

**NEXT:** pełny checkout i ośmiostopniowa macierz offline, zaufana blokada zależności backendu, Admin/Rules Emulator na fikcyjnych kontach, niezależny audyt aktualnych właścicieli oraz plan migracji bez utraty danych. Porównanie nie jest transakcyjne, nie potwierdza uprawnień rodzica ani spójności punktacji; wymagane backup, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna akceptacja operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — operatorska inwentaryzacja osieroconych historii legacy (2026-10-30)

**WP-07 PARTIAL.** Dodano zależnościowo niezależne, wyłącznie odczytowe `inspectLegacyAttemptAdminInventory({db})` dla zaufanego Firebase Admin SDK. Niefiltrowane `attempts/{attemptId}` są porównywane z aktualnym `students/{studentId}`; raport zwraca **tylko** `scanned/linked/missingStudent/ownerMismatch/reviewRequired`, bez UID, nazw, kluczy, pełnych wyników i źródeł. Limit 20 tys., `count()` przed/po, dwie kompletne enumeracje z porównaniem ścieżek oraz serwerowych `updateTime` i powtórna kontrola rewizji rodziców pozwalają odrzucać część niekompletnych/zbieżnych odczytów. Nie ma transakcyjnego snapshotu ani automatycznej naprawy, usuwania czy migracji; import modułu nie tworzy połączenia z Firebase.

**Wykonane lokalnie:** Node.js 22.16.0 — `node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs` **9/9 PASS** i dwa `node --check` (moduł/test) **2/2 PASS** na nowych plikach w izolowanym katalogu. Pełny checkout i `node tools/run-offline-tests.mjs` są nadal niedostępne przez DNS; bez rzeczywistego Admin/Rules Emulator, `npm ci`, zatwierdzonego `backend/package-lock.json`, Android/WWW/Gradle, live, wdrożenia i manualnego evidence. Actions celowo pominięte (limit).

**NEXT:** uruchomić pełne offline testy i Admin/Rules Emulator na fikcyjnych rodzinach, udokumentować backup i niezależny audyt z rzeczywistych danych w trybie tylko do odczytu dopiero po zgodzie operatora; zweryfikować starszych klientów i serwerowe uprawnienia legacy oraz plan bezstratnej migracji. IAM/Auth/App Check, monitoring, rollback, wdrożenie reguł i ręczna autoryzacja pozostają wymagane. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — aktywna historia WWW tylko z zatwierdzonych stron Firestore (2026-10-30)

**WP-07 PARTIAL.** Poprzedni aktywny odczyt WWW/PWA potwierdzał aktualną przynależność ucznia przez serwerowe listy `students`, ale pobierał same strony historii legacy `attempts` przez `getDocs`, co mogło uwzględnić lokalny cache/oczekujące zapisy. Oba warianty (indeksowany i stronicowany fallback) korzystają teraz z `getDocsFromServer`; nowy `confirmedLegacyAttemptPage` przed `doc.data()` sprawdza cały QuerySnapshot i wszystkie DocumentSnapshot: `fromCache === false`, `hasPendingWrites === false`, pełny rozmiar, spójną ścieżkę/ID/właściciela i identyfikator ucznia. Błąd odmawia udostępnienia **całej** historii, nie nadpisuje lokalnych/pending wyników i nie ujawnia szczegółów SDK. Zabezpieczenie działa w aktualnym kliencie, bez zmiany kontraktu Attempt v1, Room, reguł, indeksów, zależności, migracji v2 lub danych produkcyjnych.

**Faktyczne kontrole:** Node.js 22.16.0, odtworzony lokalnie podzbiór modułu/testu identyczny bajtowo z GitHub: `node --test web/src/legacy-history-server-snapshot.test.js` **7/7 PASS**, dwa `node --check` **2/2 PASS**. Statycznie sprawdzono na gałęzi wszystkie powiązania `firebase.js`: oba query używają `getDocsFromServer`, oba przechodzą przez nowy guard, granica 501 i osobne serwerowe listy uczniów pozostają. **Nie uruchomiono** kompletnego checkoutu/`node tools/run-offline-tests.mjs`, istniejących testów integracji, prawdziwego Firebase SDK/Rules/Admin Emulator, `backend/package-lock.json`/`npm ci`, Gradle, Vite/przeglądarki, live i deployu (DNS github.com). GitHub Actions celowo pominięto (limit).

**Nierozwiązana luka:** Firestore Rules dla legacy nadal ufają historycznemu `ownerUserId`; starsze klienty i bezpośrednie SDK mogą obejść zabezpieczenie WWW. Podwójne listy uczniów i serwerowe strony nie są transakcyjnym snapshotem. **NEXT:** pełne natywne osiem zestawów offline, zaufany backend lockfile, Firebase Admin/Rules Emulator na fikcyjnych uczniach i pending writes oraz plan zapytań i serwerowego egzekwowania aktualnej przynależności przy zachowaniu kompatybilności starszych klientów. Przed produkcją: backup, audyt osieroconych wyników, IAM/Auth/App Check, monitoring, rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — aktywny odczyt WWW: aktualna przynależność ucznia dla historii legacy (2026-10-30)

**WP-07 PARTIAL.** Wcześniejsza poprawka nieaktywnego dual-read nie chroniła bieżącego `loadHistory` w WWW/PWA: wynik ze starego `attempts/{attemptId}` mógł wskazywać byłego właściciela po usunięciu/przeniesieniu ucznia. Teraz aktywny odczyt korzysta z `readCurrentOwnerLegacyHistory`: przed i po odczycie pobiera z serwera ograniczoną do 200 listę aktualnych uczniów właściciela, weryfikuje brak cache/pending writes, niezmienność składu, sesję Auth i przynależność każdego historycznego wyniku. Błąd odrzuca całą zdalną historię bez zmiany cache/pending, ujawniania danych dzieci lub nadpisywania prób. Nie podłączono dual-read v2, nie zmieniono Room, kontraktów, reguł Firebase ani danych produkcyjnych. Dwa odczyty nie stanowią transakcyjnego snapshotu.

**Kontrole rzeczywiste:** Node.js 22.16.0 — **8/8 PASS** izolowanych testów helpera i **2/2 PASS** kontroli składni; statyczne wiązanie integracji jest zapisane jako dziewiąty test wymagający pełnego checkoutu, a plik z GitHub przejrzano osobno. Pełnego checkoutu nadal nie ma (DNS), więc nie wykonano natywnej integracyjnej suity, `node tools/run-offline-tests.mjs`, zaufanego `backend/package-lock.json`/`npm ci`, Firebase SDK/Rules/Admin Emulator, Gradle, Vite/przeglądarki ani live. GitHub Actions celowo pominięto z powodu limitu.

**Istotna pozostała luka:** legacy Firestore Rules nadal autoryzują odczyt po starym `ownerUserId`, więc starszy klient lub bezpośrednie SDK może ominąć kontrolę UI. Zaostrzenie reguł wymaga zmiany lub dowodu zgodności zapytań, bo Rules nie filtrują owner-wide query. Wymagane: ręczny audyt osieroconych wyników, plan bezstratnej migracji v2, testy Rules/SDK Emulator, backup, IAM/Auth/App Check, kompatybilność klientów, monitoring/rollback i autoryzacja operatora. **NEXT:** pełny natywny checkout i osiem zestawów offline, recenzja lockfile, emulatory na fikcyjnych danych, następnie zatwierdzenie strategii serwerowej. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — wyniki legacy tylko dla aktualnie przypisanych uczniów (2026-10-30)

**WP-07 PARTIAL.** Nieaktywny odczyt historii Attempt v1/v2 nie ufa już samemu `ownerUserId` w historycznym wyniku: po ścisłej walidacji rekordów, lecz przed zwróceniem czegokolwiek do klienta, porównuje `studentId` **każdego** wyniku z serwerowo pobraną listą uczniów aktualnego właściciela. Dotychczasowa końcowa kontrola niezmienności tej listy pozostaje; dla osieroconego lub przeniesionego ucznia cała historia jest odrzucana neutralnym błędem, bez usuwania źródła, zmiany cache ani ujawnienia danych dziecka. Osobne profile z identycznym `attemptId` nadal są rozdzielone. Nie ma zmian schematów, Firestore Rules, Room, zależności, aktywacji dual-read, publikacji Sources/PDF ani produkcyjnych danych.

**Kontrole:** 35/35 callbacków PASS w izolowanym JS V8 z dwoma suitami `node:test` i dokładnymi modułami repozytorium, po zamianie importów i asercji na lokalny harness. Nowe regresje na poprzednim kodzie: 33/35 PASS (2 FAIL). To **nie jest** natywny Node, pełny checkout ani Emulator. `git ls-remote` blokuje DNS; `backend/package-lock.json` wciąż nieobecny i niezweryfikowany; bez `npm ci`, Firebase Admin/Rules Emulator, Gradle/Vite, live i manualnych odbiorów. Actions celowo nie uruchamiano (limit).

**NEXT:** pełny checkout i `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js`, potem `node tools/run-offline-tests.mjs` oraz Firebase Rules/Admin Emulator z fikcyjnymi profilami usuniętymi/przeniesionymi i historycznym `ownerUserId`. Przed aktywacją: backup, audyt osieroconych wyników, IAM/Auth/App Check, wdrożenie Rules, zgodność starych klientów, monitoring, rollback, ręczna autoryzacja operatora. Podwójne odczyty nadal **nie tworzą transakcyjnego snapshotu** i nie wykrywają usunięcia/odtworzenia identycznego profilu między zapytaniami. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — ponowna kontrola listy uczniów po odczycie historii v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Przygotowany (niepodłączony do aplikacji) czytnik `collectValidatedOwnerAttemptHistory` po pobraniu wszystkich stron legacy i v2 wykonuje dodatkowy serwerowy odczyt `students` tego samego właściciela. Wymaga dokładnie tego samego zbioru identyfikatorów uczniów jak na początku, prawidłowego powiązania właściciela, metadanych `fromCache:false` i `hasPendingWrites:false` oraz niezmienionej sesji Auth. Usunięcie, przeniesienie, dodanie lub zamiana ucznia przy zachowaniu liczby dokumentów oznacza neutralną odmowę całej historii, bez nadpisania lokalnych danych i bez ujawnienia danych dzieci.

To **jeden dodatkowy odczyt** maksymalnie 201 dokumentów właściciela, bez zmian Firestore/Room, reguł, schematów, zależności ani aktywacji dual-read. Kontrola nie tworzy transakcyjnego snapshotu i nie wykrywa każdej zmiany między zapytaniami (np. usunięcia oraz odtworzenia identycznego ID). W V8 na rzeczywistym kodzie 8 modułów i 4 suite'ach testowych z uproszczonym harness `node:test`/:assert: **64/64 przypadki PASS**; niezależne 4 sondy regresji starego/nowego algorytmu potwierdziły, że stary kod przepuszczał usunięcie, zmianę właściciela i dodanie dziecka. **Nie były to natywne testy Node.js ani pełny checkout.** Natywna ośmioetapowa macierz offline, prawdziwy Firebase SDK/Rules/Admin Emulator, `npm ci`, Android/WWW i live nie zostały wykonane (DNS GitHub). Brak zweryfikowanego `backend/package-lock.json`; Actions pominięte zgodnie z limitem. Przed aktywacją wymagane są backup, niezależny audyt danych i osieroconych rekordów, IAM, Auth/App Check, wdrożone Rules, zgodność starszych klientów, monitoring, rollback oraz manualna autoryzacja operatora.

**NEXT:** pełny checkout i natywne `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js`, `node tools/run-offline-tests.mjs`, następnie Rules/Admin Emulator z fikcyjnymi kontami i zmianami w trakcie paginacji oraz bezpieczna weryfikacja backend lockfile. Nie oznaczać WP-07 DONE.

---

## WP-07 — przywrócenie testów kompozycji historii po guardzie pending writes (2026-10-30)

**WP-07 PARTIAL.** Po PR #222 przygotowany `web/src/attempt-validated-read.test.js` używał atrap bez `hasPendingWrites` na QuerySnapshot i bez `metadata` na DocumentSnapshot. Nowy, prawidłowy guard SDK odrzucał te sztuczne odpowiedzi także w pozytywnych scenariuszach: odtworzono **5/9 PASS** na wcześniejszej wersji testu. Zsynchronizowano fikcyjne metadane z wymogiem `fromCache:false` i `hasPendingWrites:false`, dodano trzy przypadki odmowy dla niezatwierdzonego legacy, dokumentu v2 i brakującego pola. Odpowiedź z historią jest zwracana tylko przy jawnie zatwierdzonych metadanych obu źródeł. Nie zmieniono kodu produkcyjnego, reguł, kontraktów, schematów, zależności, Room, aktywnej aplikacji ani danych.

**Faktyczne testy:** na dokładnych modułach GitHub w dostosowanym JavaScript V8 — **12/12 PASS** nowej suity, wcześniejsza suita **5/9 PASS**. Importy ESM i `node:test` były zastąpione pamięciowym harness, więc **nie** jest to natywny Node ani pełna macierz repo. Kontrole na lokalnym pełnym checkoutcie, `npm ci`, zweryfikowany `backend/package-lock.json` (nadal brak), Rules/Admin Emulator, realny Firebase SDK, Vite, Gradle i usługi live pozostają niewykonane (DNS github.com niedostępny w kontenerze). GitHub Actions nie uruchamiano (limit).

**NEXT:** pełny checkout i `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js`, następnie `node tools/run-offline-tests.mjs` i Rules/Admin Emulator z fikcyjnymi kontami i konkurencyjnymi zapisami. Przed jakimkolwiek włączeniem v2: backup, audyt właścicielski i osieroconych podkolekcji, IAM, Auth/App Check, deploy Rules, billing/TTL/monitoring, zgodność starszych klientów Android/WWW/PWA, plan rollback i ręczny odbiór. **WP-07 nie jest DONE.**

---

## WP-07 — odrzucenie niezapisanych lokalnie zmian przy odczycie Attempt v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Nieaktywny adapter `web/src/attempt-firestore-pages.js` nie uznaje już samego `getDocsFromServer` i `metadata.fromCache === false` za wystarczający dowód zakończonego odczytu. Wymaga również `metadata.hasPendingWrites === false` w całej odpowiedzi i w każdym dokumencie. Niepotwierdzony zapis lokalny, brak metadanych albo dokument cache powoduje odmowę przekazania *całej* historii, bez ujawnienia surowych danych i bez zmiany lokalnego cache. Nie uruchomiono dual-read w WWW/PWA; nie zmieniono Firestore Rules, App Check, kontraktu Attempt v1/v2, Room, backendu ani prywatnych odpowiedzi.

**Rzeczywiście wykonano:** 17/17 testów przygotowanego adaptera PASS w dostosowanym JavaScript V8 na dokładnych plikach gałęzi; 4 nowe regresje na kodzie poprzedniego `main` dały 13/17 PASS. Moduły skompilowano w V8 po adaptacji importów, a `node:test` i asercje zastąpiono prostym harness. **Nie są to natywne testy Node na pełnym checkoutcie.** DNS w kontenerze nadal blokuje GitHub. Nie wykonano `node tools/run-offline-tests.mjs`, `npm ci`, zweryfikowanego `backend/package-lock.json` (brak pliku), Firebase Rules/Admin Emulator, Vite/przeglądarki, Gradle ani live. Actions pominięto zgodnie z limitem.

**NEXT:** na pełnym checkoutcie uruchomić `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-validated-read.test.js` i `node tools/run-offline-tests.mjs`; po zatwierdzeniu zależności sprawdzić w Rules Emulator na fikcyjnych kontach jednoczesne lokalne zapisy, cache, zmianę sesji i query po stronie serwera. Przed aktywacją v2 pozostają backup, audyt właścicieli, IAM, Rules deploy, Auth/App Check, kompatybilność starych klientów, monitoring/billing/TTL, rollback oraz ręczny odbiór. **WP-07 nie jest DONE.**

---

## WP-07 — zgodna walidacja daty i chronologii Attempt v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Przygotowany, jeszcze nieaktywny dual-read oraz operatorski create-only backfill używają wspólnej walidacji completedAt jako rzeczywistego punktu w czasie (RFC3339: obowiązkowy offset, poprawna data i czas, maks. 64 znaki). Niewłaściwy dzień miesiąca, data bez strefy lub przypadkowy tekst nie przechodzą już do historii v2; rekord wymaga manualnego przeglądu, ale nie jest kasowany. Dual-read sortuje po chwili UTC, a nie leksykograficznie po różnych offsetach; zachowuje dowolną dozwoloną precyzję części sekundy. Nie zmieniono Attempt v1, Room, Firestore Rules, backendowego schematu, SDK, zależności, sekretów ani aktywnego WWW.

**Rzeczywiście uruchomiono:** Node.js 22.16.0 — 4/4 testy nowego niezależnego parsera PASS, node --check parsera PASS, na lokalnym podzbiorze. Dalsze testy integracyjne dual-read/backfill zapisano w repozytorium, ale pełna natywna macierz z zależnościami nie została jeszcze uruchomiona; git ls-remote GitHub blokuje DNS. Nie wykonano npm ci, zweryfikowanego backend/package-lock.json, Firebase Rules/Admin Emulator, Gradle/Vite, klientów ani live. GitHub Actions pominięto celowo z powodu limitu. Manualne evidence nie zostało wykonane.

**NEXT:** na pełnym checkoutcie uruchomić node --test web/src/attempt-completed-at.test.js web/src/attempt-dual-read.test.js tools/attempt-backfill/create-only.test.mjs i node tools/run-offline-tests.mjs; potem kontrolowany Firebase Rules/Admin Emulator z fikcyjnymi danymi. Przed migracją wymagane backup, IAM, Rules, Auth/App Check, zgodność starych klientów, billing/TTL/monitoring, rollback i ręczna zgoda operatora. **WP-07 nie jest DONE.**

---

## WP-07 — bezpieczne deskryptory wierszy dual-read v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Nieaktywny w produkcyjnym WWW reconciler `web/src/attempt-dual-read.js` sprawdza teraz własne deskryptory zewnętrznego wiersza `{id,data}` lub `{path,data}` przed odczytem `data`, `id` i `path`. Wcześniej getter opakowania mógł uruchomić kod dostawcy i zostać zaakceptowany, nawet gdy właściwy payload był poprawny. Wiersze z accessorami, polami nadmiarowymi, symbolami lub niestandardowym prototypem są odrzucane bez przekazywania historii do klienta; plain objects z prototypem `null` pozostają zgodne. Nie zmieniono `Attempt v1`, Room, Firestore Rules, zależności, eksportu, danych ani granicy prywatnych odpowiedzi. Nie aktywowano dual-read.

**Faktyczne kontrole:** 17/17 przypadków PASS na dokładnych źródłach GitHub w izolowanym JavaScript V8 (14 dotychczasowych testów i trzy nowe); bez poprawki 15/17 PASS, dwie regresje FAIL. Przeniesiono `node:test` na lekki lokalny harness i użyto uproszczonych asercji JSON dla fixture'ów, więc **to nie jest natywny Node ani kompletna macierz offline**. Pełny checkout nadal blokuje DNS `github.com`; bez `node tools/run-offline-tests.mjs`, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle/Vite/browser i live. Actions nie uruchamiano (limit).

**NEXT:** pełny checkout i natywne `node --test web/src/attempt-dual-read.test.js` oraz cały runner offline, następnie Firebase Rules/Admin Emulator i ręczny backup, audyt właścicieli, IAM, Auth/App Check, zgodność starych klientów, billing/TTL/monitoring, rollback i zatwierdzenie operatora przed aktywacją v2. Inspekcja deskryptorów nie zabezpiecza przed pułapkami złośliwego JS Proxy; adapter nadal musi być zaufany. **WP-07 nie jest DONE.**

---

## WP-07 — blokada getterów w prywatnym eksporcie backfill (2026-10-30)

**WP-07 PARTIAL.** Operatorska biblioteka `tools/attempt-backfill/create-only.mjs` weryfikuje teraz własne deskryptory pól *przed* odczytaniem `id`, `data`, `payload`, `studentId`, `attemptId` i `rankingKey`. Dotyczy to eksportu legacy, inwentaryzacji istniejących celów v2 i świeżych danych zwróconych przez adapter przy preflight oraz bezpośrednio przed `doc.create`. Zwykłe JS gettery nie są uruchamiane podczas tych kontroli; nieprzezroczyste rekordy są odrzucane neutralnym błędem. Dotąd getter pola `source.data` mógł zostać wywołany i mimo to przejść dry-run. Nie rozszerzono uprawnień, nie zmieniono schematów, Room, Firestore Rules, zależności, UI ani procedury czterech zgód operatora.

**Rzeczywista kontrola:** 28/28 przypadków PASS w adaptowanym V8 na dokładnych blobach GitHub (zależności identity, score, storage, biblioteka i jej testy). Testy `node:test` uruchomiono przez lekką rejestrację callbacków i własne asercje, a `structuredClone`/deep equality zastąpiono odpowiednikami JSON dla tych fixture'ów. Na poprzednim `main` te same przypadki dały 25/28 PASS: trzy nowe regresje FAIL (gettery eksportu, istniejącego v2 i świeżego snapshotu). **Nie są to natywne testy Node ani pełna macierz offline.** Checkout nadal blokuje DNS GitHub; nie uruchomiono `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/browser ani live. Actions celowo pominięto (limit).

**Ograniczenia / NEXT:** deskryptory nie gwarantują braku skutków ubocznych złośliwego JS `Proxy` (jego pułapki mogą działać przy inspekcji), więc adapter i źródło eksportu wymagają zaufanego kodu. Nie zapewnia to transakcyjnego snapshotu, atomowości wsadu, rollbacku ani realnego IAM/Rules. Następnie natywnie wykonać `node --test tools/attempt-backfill/create-only.test.mjs` i całą macierz offline na pełnym checkoutcie, zweryfikować `backend/package-lock.json`, uruchomić Firebase Admin/Rules Emulator na fikcyjnych rekordach, a przed prawdziwą migracją wypełnić manualne bramki backupu, Auth/App Check, IAM, zgodności starych klientów, billing/TTL/monitoringu i autoryzacji operatora. **WP-07 nie jest DONE.**

---

## WP-07 — odłączony snapshot wejścia dla create-only backfill (2026-10-30)

**WP-07 PARTIAL.** W bibliotece operatorskiej `tools/attempt-backfill/create-only.mjs` punktem odniesienia jest teraz synchronizowana przed pierwszym `await` odłączona kopia całego zweryfikowanego wejścia legacy, a nie ten sam modyfikowalny obiekt przekazany przez operatora/adapter. Każdy świeży dokument jest ponownie walidowany i porównywany do tej kopii. Do atomowego `doc.create` przekazywana jest osobna kopia zweryfikowanego payloadu, więc mutacja obiektu odczytu po sprawdzeniu nie zatruwa zapisu. Zmiana błędnych danych wejściowych podczas odczytów blokuje wsad; nie wymazuje ani nie poprawia historii.

**Faktyczne kontrole:** 24/24 PASS w adaptowanym JavaScript V8 na aktualnym kodzie i 21 istniejących + 3 nowych przypadkach; przed poprawką dwa nowe scenariusze dały oczekiwany FAIL, po zmianie PASS. Kod był kompilowany jako funkcja po adaptacji import/export; `structuredClone` i deep equality były w teście zastąpione zgodnymi dla użytych fixture'ów odpowiednikami JSON — **to nie jest natywny Node ani pełna suita repo**. `git ls-remote` nadal blokuje DNS, więc brak pełnego checkoutu, `node tools/run-offline-tests.mjs`, zatwierdzonego `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki i live; Actions pominięto z powodu limitu.

**Ograniczenie:** odłączenie obiektów nie daje transakcyjnego snapshotu Firestore, atomowości wsadu ani automatycznego rollbacku. Pozostają cztery ręczne zgody, backup, IAM, Auth/App Check, kompatybilność starych klientów, TTL/billing/monitoring oraz autoryzowany test i deploy. **NEXT:** natywna macierz offline i oba emulatory na fikcyjnych rekordach, w tym mutacja źródła podczas odczytu i częściowa awaria fazy zapisu. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — pełny preflight wsadu przed pierwszym create-only backfill (2026-10-30)

**WP-07 PARTIAL.** Operatorska, nieaktywna biblioteka `tools/attempt-backfill/create-only.mjs` sprawdza teraz **wszystkich** kandydatów do migracji legacy → `students/{studentId}/attemptsV2/{attemptId}` przed pierwszym zapisem. Weryfikuje ponownie tożsamość, pełny payload, punktację, brak zmian względem eksportu, właściciela dokumentu ucznia i brak docelowego rekordu. Jeśli późniejszy element wsadu jest uszkodzony, zmienił właściciela lub ma już cel, wcześniej poprawne wpisy **nie są** w takim przebiegu zapisywane tylko ze względu na kolejność. Po przejściu pełnego preflight każda pozycja jest ponownie odczytywana i sprawdzana bezpośrednio przed atomowym `doc.create`, więc zmiana po preflight również powoduje odmowę. Nie dodano nowych zależności ani zmian schematów, reguł, Room lub klienta.

**Ograniczenie:** to dwa cykle odczytów w trybie `write:true`, nie transakcja wielodokumentowa. Konkurencyjna zmiana lub błąd **w czasie** drugiego cyklu może pozostawić utworzone wcześniej dokumenty; brak automatycznego rollbacku. Operator musi zinwentaryzować częściowe wyniki i używać create-if-absent, nigdy upsert. Wymagane pozostają cztery jawne zgody oraz wcześniejszy backup, Firestore Rules/Admin Emulator, właścicielski audyt, IAM, Auth/App Check, zgodność starszych klientów, monitoring, billing, TTL i plan powrotu.

**Faktycznie wykonano:** Node.js 22.16.0 w ręcznie odtworzonym podzbiorze kodu produkcyjnego ze stubami trzech modułów zależnych: 7/7 scenariuszy PASS, 2/2 `node --check` PASS. Reprodukcja poprzedniej jednoprzebiegowej implementacji: regresja późniejszego uszkodzonego rekordu dała oczekiwany FAIL (częściowy zapis), nowa implementacja PASS. Dodano pięć regresji do repozytoryjnej suity `create-only.test.mjs`, ale **nie uruchomiono** całej natywnej suity na pełnym checkoutcie z prawdziwymi zależnościami. `git clone` zablokowany DNS, brak ośmiu suit `node tools/run-offline-tests.mjs`, zweryfikowanego `backend/package-lock.json`/`npm ci`, Firebase Emulator, Gradle, Vite, live, migracji i wdrożenia. GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout i natywne 21 testów backfill oraz cała macierz offline, zaufany backend lockfile, Admin/Rules Emulator na danych fikcyjnych, również awaria podczas drugiej fazy; przed pilotażem spełnić manualne bramki. **WP-07 pozostaje PARTIAL.**

---

## WP-07 — powtórne potwierdzenie rodziców Attempt v2 (2026-10-30)

**WP-07 PARTIAL.** Operator-only `inspectAttemptV2AdminInventory` nie opiera się już na jednym odczycie `students/{studentId}` podczas dwukrotnego skanu `attemptsV2`. Zapamiętuje dla każdego unikalnego ucznia istnienie rodzica, serwerowe `updateTime` oraz właściciela, a po drugim skanie wyników pobiera rodzica ponownie i odrzuca zmianę rewizji/właściciela, usunięcie lub utworzenie profilu w trakcie audytu. Brak `updateTime` istniejącego rodzica także oznacza odmowę. Odczyty są niefiltrowane, wyłącznie operatorskie i bez zapisów; tylko anonimowe liczniki mogą opuścić moduł. Na ucznia przypadają teraz dwa odczyty dokumentu rodzica zamiast jednego.

**Rzeczywista weryfikacja:** Node.js 22.16.0 na lokalnie odtworzonym podzbiorze modułów: `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs` **15/15 PASS**, `node --check` pięciu użytych plików **5/5 PASS**. Zależne moduły zostały odtworzone ręcznie według kodu z GitHub, a nie pobrane przez pełny checkout; testy korzystają z atrap SDK. Nie wykonano pełnej macierzy offline, zaufanego `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani usługi live. GitHub Actions pominięto zgodnie z limitem.

**Ograniczenie:** nawet zgodne dwie próby odczytu dokumentów i ich rodziców **nie są transakcyjnym snapshotem**, nie wykluczają zmian po ostatniej weryfikacji ani zmian, które całkowicie wystąpiły między odczytami. Audyt produkcyjny, migracja, aktywacja klienta i wdrożenie Rules nie zostały wykonane. Przed nimi potrzebne są backup, IAM, indeksy, emulatory, zgodność Android/WWW/PWA i starych klientów, App Check, billing/TTL/monitoring, rollback oraz ręczna akceptacja operatora.

**NEXT:** pełny checkout i natywna macierz offline, zatwierdzony lockfile, testy Firebase Admin/Rules Emulator z modyfikacją rodzica i dziecka między odczytami; dopiero potem pilot na fikcyjnych danych. **WP-07 nadal PARTIAL.**

---

## WP-07 — drugi skan dokumentow Attempt v2 wykrywa podmiane przy stalym count (2026-10-30)

**WP-07 PARTIAL.** Operatorski, nieaktywny adapter `tools/attempt-backfill/admin-v2-inventory.mjs` wymaga teraz dwoch pelnych odczytow `collectionGroup('attemptsV2').stream()`: pierwszy wykonuje audyt rodzicow, a drugi potwierdza identyczny zestaw sciezek i serwerowe `DocumentSnapshot.updateTime` (sekundy/nanosekundy). Oprocz tego wymagany jest zgodny `count().get()` przed/po skanach. Zmiana zawartosci lub zamiana dokumentu przy tej samej liczbie, brak updateTime, uciecie, duplikat i blad SDK sa odrzucane neutralnym komunikatem; wynik zawiera tylko liczniki. Bez zapisow, produkcyjnego audytu, migracji, aktywacji klientow i zmian schematu. Dwa skany kosztuja dodatkowe odczyty i NIE stanowia atomowego snapshotu.

**Rzeczywista weryfikacja:** 12/12 przypadkow z `admin-v2-inventory.test.mjs` PASS po adaptacji `node:test` do izolowanego JS V8, z uzyciem oryginalnych pieciu blobow GitHub; dodatkowo 10/10 prob scenariuszy PASS. To NIE jest natywny Node na pelnym repo, Firebase Admin SDK ani emulator. Pelny checkout blokuje DNS, wiec nie wykonano ośmiu suit `node tools/run-offline-tests.mjs`, backend lockfile/`npm ci`, Rules/Admin Emulator, Gradle, Vite/browser, live i wdrozenia. GitHub Actions celowo pominieto (limit).

**NEXT:** pelny checkout i natywne testy audytorow, kompletna macierz offline, zaufany backend lockfile, dwa Firebase Emulatory ze zmianami miedzy skanami; przed produkcja reczny backup, IAM, indeksy, Auth/App Check, billing/TTL/monitoring, zgodnosc Android/WWW/PWA i starych klientow, rollback oraz akceptacja operatora. **WP-07 pozostaje PARTIAL.**

---

## WP-07 — przygotowany odczytowy adapter Admin SDK do audytu Attempt v2 (2026-10-30)

**WP-07 PARTIAL.** Nowy, **nieaktywny** modul operator-only `tools/attempt-backfill/admin-v2-inventory.mjs` laczy istniejacy `auditVersionedAttemptParents` z przekazanym z zewnatrz Firestore Admin SDK, bez inicjowania poswiadczen. Skanuje **niefiltrowany** `collectionGroup('attemptsV2').stream()` (takze osierocone podkolekcje), sprawdza rodzicow przez `db.doc('students/{id}').get()` i porownuje liczbe rekordow z agregacja `count().get()` **przed i po** audycie. Ciche uciecie strumienia i zmiana liczby dokumentow daja odmowe bez raportu czesciowego. Limit: 20 000. Zwraca wyłącznie liczniki, bez ID dzieci, sciezek i prywatnej tresci; zadnych zapisow, usuwania, backfillu, aktywacji klientow ani deployu.

**Istotne ograniczenie:** dwa rowne liczniki nie gwarantuja spojnego snapshotu w czasie, wykrycia rownoczesnej zamiany rekordow ani nie dowodza poprawnej konfiguracji IAM/indeksow. Do migracji nadal potrzebny jest zewnetrzny, zaufany audyt i manualne bramki. Zadnej migracji live nie uruchomiono.

**Faktycznie wykonano:** Node.js 22.16.0 w lokalnym odtworzonym podzbiorze: `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs` **9/9 PASS**, `node --check` dwoch nowych plikow **2/2 PASS**. SHA obu nowych plikow potwierdzono na GitHub. Testy uzywaly atrap Admin SDK, bez Firebase Emulator; nie bylo pelnego checkoutu (DNS GitHub), `node tools/run-offline-tests.mjs`, `npm ci`, backend lockfile, Gradle/Vite, uslug live ani Actions (limit). Dodano nowy test do siodmej suity offline runnera; caly runner nie byl uruchamiany.

**NEXT:** na pelnym checkoutcie uruchomic osiem suit offline i zweryfikowac backend lockfile; potem Admin/Rules Emulator z autentycznym SDK i fikcyjnymi danymi, w tym zmiany miedzy count/stream/count oraz usuniety profil rodzica. Przed jakimkolwiek audytem live i migracja: reczny backup, IAM, indeksy, sprawdzenie snapshotu/spojnosci, Auth/App Check, Rules deploy, billing/TTL/monitoring, zgodnosc starych klientow, rollback i akceptacja operatora. **WP-07 pozostaje PARTIAL.**

---

## WP-07 — przygotowany audyt osieroconych wyników Attempt v2 (2026-10-30)

**WP-07 PARTIAL.** Dodano niezależny od SDK, **niepodłączony** do runtime moduł operator-only `tools/attempt-backfill/audit-v2-parents.mjs`. Wymaga kompletnej enumeracji Admin SDK `collectionGroup('attemptsV2')` (również pod usuniętymi dokumentami `students`) oraz odczytu dokumentu rodzica każdego ucznia. Weryfikuje kanoniczne ścieżki i identyfikatory, zduplikowane dokumenty i właściciela. Zwraca wyłącznie liczniki `linked/missingStudent/ownerMismatch/scanned` i `reviewRequired`, bez ID, ścieżek lub prywatnych danych. Zgłoszony błąd enumeracji, wadliwy rekord albo przekroczenie 20 000 rekordów kończy audyt bez raportu; ciche ucięcie enumeracji wymaga osobnego sprawdzenia przez operatora. Nie wykonuje zapisu, kasowania, migracji, poprawiania profili ani automatycznego wdrożenia.

**Faktyczne kontrole:** Node.js 22.16.0, lokalnie odtworzone istniejące dwa helpery `attempt-identity` i `attempt-storage-v2` oraz nowe pliki: `node --test tools/attempt-backfill/audit-v2-parents.test.mjs` **8/8 PASS**, `node --check` modułu i testu **2/2 PASS**. Testy syntetyczne; to nie jest pełny checkout ani rzeczywista enumeracja z Admin SDK. Nową suitę dodano do etapu offline runnera, ale całego runnera nie uruchomiono (DNS github.com). `npm ci`, Firebase Rules/Admin Emulator, Gradle/Vite/browser i live nie zostały wykonane; Actions celowo pominięto z powodu limitu. Bez nowych pakietów i bez zmian schematów, Room/Rules, kluczy odpowiedzi i prywatnych Sources/PDF.

**NEXT:** pełny checkout, pełna macierz offline, zweryfikowany `backend/package-lock.json`, emulatory na fikcyjnych kontach, następnie ręcznie zatwierdzona kompletna inwentaryzacja Admin SDK (bez zapisu) i sprawdzenie spójności przy zmianach równoległych. Samo zakończenie strumienia **nie dowodzi** kompletności skanu ani spójności wielu odczytów; obowiązuje ręczny backup, owner audit, Rules deploy, Auth/App Check, IAM/billing/TTL/monitoring, rollback i kompatybilność starych klientów. Nie aktywować v2; **WP-07 pozostaje PARTIAL**.

---

## WP-07 — spójna punktacja przed bezstratnym backfill Attempt v1 → v2 (2026-10-30)

**WP-07 PARTIAL.** Operator-only `tools/attempt-backfill/create-only.mjs` odrzuca teraz archiwalne rekordy ze sprzecznym `totalPoints/maxPoints/percentage`, zerowym maksimum albo przekroczeniem maksimum **przed zwróceniem wyniku** dry-run oraz ponownie po odczycie źródła przed potencjalnym `doc.create`. Wykorzystuje istniejący `web/src/attempt-score-integrity.js`, wspólny z nieaktywnym odczytem v1/v2. Zaokrąglenia historycznych procentów (±0.500001 p.p.) i ujemne wyniki po karach przy 0% pozostają obsługiwane. Błąd zatrzymuje cały preflight bez modyfikacji danych i bez ujawniania identyfikatorów dzieci. Nie zmieniono kontraktów, Room, Firestore Rules, danych, pakietów npm, uprawnień ani kluczy odpowiedzi; nie aktywowano v2.

**Faktyczne kontrole:** Node.js 22.16.0 w izolowanym odtworzeniu czterech zależnych modułów o blob SHA zgodnych z GitHub: `node --test tools/attempt-backfill/create-only.test.mjs` **16/16 PASS** (13 istniejących, 3 nowe), `node --check` modułu i testu PASS. Dwie nowe negatywne regresje FAIL na poprzednim kodzie i PASS po zmianie. Nie był to pełny checkout; `node tools/run-offline-tests.mjs`, `npm ci`, `backend/package-lock.json`, Firebase Admin/Rules Emulator, Vite/browser, Gradle i usługi live nie zostały uruchomione. GitHub Actions świadomie pominięto (limit).

**NEXT:** pełny checkout i ośmioetapowa macierz offline, zaufany lockfile backendu, kontrolowane testy Firebase Emulator z fikcyjnymi wynikami oraz audyt osieroconych v2 i współbieżności. Przed faktyczną migracją: ręczny backup, przegląd właścicieli, deploy Rules, autoryzacja operatora, zgodność starych klientów i rollback. Pozostają też IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex i odbiór Android/WWW/PWA. Szczegóły: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — kontrola punktacji przed połączeniem historii v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Rozszerzono **nieaktywny w runtime** reconciler `web/src/attempt-dual-read.js` o czystą walidację zgodności `totalPoints/maxPoints/percentage` (`web/src/attempt-score-integrity.js`), zgodną z tolerancją procentu całkowitego historii WWW. Wynik 2/10 opisany jako 99%, wynik ponad maksimum, nieokreślone maksimum 0 i nieprawidłowe liczby nie mogą wejść do wspólnej historii, nawet jeśli obydwa magazyny zawierają identycznie wadliwą kopię. Ujemne punkty po karach nadal mogą oznaczać 0%; oryginalny rekord jest zachowany w Firestore i lokalnym cache, a pełny odczyt jest odrzucany. Nie naprawiamy ani nie kasujemy danych, nie nadajemy ranking eligibility.

**Kontrole:** natywny Node.js 22.16.0: `node --test web/src/attempt-score-integrity.test.js` **4/4 PASS**, `node --check` modułu i testu **2/2 PASS** (lokalne odtworzenie nowych plików). Dodatkowe 6/6 prób integracji reconciler w izolowanym V8 na treści `main` z nałożoną zmianą — PASS. Dopisano regresje do `attempt-dual-read.test.js` i `attempt-validated-read.test.js`, ale **nie uruchomiono tych pełnych suit natywnie**. Pełny checkout nadal blokuje DNS github.com; bez `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, Vite/browser, Gradle i live. GitHub Actions celowo pominięto (limit); brak `backend/package-lock.json` pozostaje otwarty.

**NEXT:** pełny checkout, natywne suity dual-read/composed read i cała macierz offline; zaufany backend lockfile, Firebase Rules/Admin Emulator, pilotaż na fikcyjnych uczniach oraz ręczny backup, audyt właścicieli, deploy Rules, App Check/IAM/billing/TTL/monitoring, kompatybilność starych klientów i rollback. Bez ich evidence nie aktywować v2-read/write ani nie oznaczać WP-07 DONE.

---

## WP-07 — bezpieczne złożenie odczytu Attempt v1/v2 przed aktywacją (2026-10-30)

**WP-07 PARTIAL.** Dodano **nieaktywny w działającym WWW/PWA** moduł `web/src/attempt-validated-read.js`. Łączy istniejące: owner-scoped, server-only stronicowanie Firestore SDK (`prepareOwnerAttemptSdkPageReaders`), kontrolę kompletności obu źródeł (`collectCompleteOwnerAttemptSnapshots`) i ścisłą walidację `Attempt v1` (`reconcileAttemptHistoryDualRead`). Jedynie zweryfikowane, skopiowane pola historii przechodzą do wyniku; nie ma surowych dokumentów w odpowiedzi. Niezgodna kopia legacy/v2, cudze dane, prywatne pola odpowiedzi, self-ranking, brak strony, cache lub zmiana obiektu sesji kończą operację neutralnym błędem. Nie dodano zapisu, migracji, nowych zależności ani importu do produkcyjnego `web/src/firebase.js`. Brak zmian Room, schematów, Firestore Rules, danych dzieci, Sources/PDF i kluczy aktywnego testu.

**Wykonane kontrole:** w izolowanym V8 na **rzeczywistych blobach gałęzi GitHub** wykonano 8/8 scenariuszy z nowego `web/src/attempt-validated-read.test.js` przez adaptację `node:test` do lokalnego harnessu; 8/8 PASS, transformacja modułów i kompilacja JS w V8 PASS. To **nie** jest natywny Node test ani Firebase Emulator. Nadal brak pełnego checkoutu (DNS `github.com`), ośmioetapowej macierzy `node tools/run-offline-tests.mjs`, zaufanego `backend/package-lock.json`, `npm ci`, rzeczywistego Firebase SDK, Rules/Admin Emulator, przeglądarki/Vite, Gradle i usług live. Actions pominięto (limit).

**NEXT:** na pełnym checkoutcie: `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js`, `node tools/run-offline-tests.mjs`, kontrolowany backend lockfile/`npm ci`, Rules/Admin Emulator (kolizja ID dwóch uczniów, równoległy zapis/usunięcie między stronami, osierocona podkolekcja i wymagany indeks). Przed runtime activation: ręczny backup, audyt właścicielski, deploy Rules, Auth/App Check, IAM/billing/TTL/monitoring, Gemini/Vertex, Android/WWW/PWA, kompatybilność starych klientów i rollback. Odczyty wielozapytaniowe **nie** są transakcyjnym snapshotem; sam helper nie uprawnia do włączenia synchronizacji ani v2-write. Dokument: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — przygotowane owner-scoped strony Firestore SDK dla Attempt v1/v2 (2026-10-30)

**WP-07 PARTIAL.** Dodano **nieaktywny w WWW/PWA** adapter `web/src/attempt-firestore-pages.js` dla istniejącego `collectCompleteOwnerAttemptSnapshots`. Używa wyłącznie `getDocsFromServer` i odrzuca cache; czyta listę uczniów filtrowaną `ownerUserId == uid` (limit 200 + sentinel), następnie legacy `attempts` i oddzielnie `students/{studentId}/attemptsV2` **tylko** dla zweryfikowanych profili właściciela. Każda strona wyników ma filtr właściciela, stabilne `orderBy(documentId())`, sentinel `limit(pageSize+1)`, kursor jednorazowy związany z odczytem i kontrolę zmiany sesji. Dwa profile z tym samym `attemptId` pozostają oddzielnymi ścieżkami. Przekroczenie limitów, brak kompletnego odczytu, błąd SDK, cache, zmiana konta lub cudzy dokument powodują odmowę bez publikacji częściowej historii. Raw snapshoty muszą **dopiero** przejść `reconcileAttemptHistoryDualRead`; samo przygotowanie czytników nie zatwierdza danych ani produkcyjnego snapshotu transakcyjnego. **Brak** importu adaptera przez `firebase.js`, v2-read/write w działającej aplikacji, backfillu, migracji Room, deployu Rules i zmian danych.

**Kontrole faktyczne:** Node.js 22.16.0 w izolowanym podzbiorze repozytorium: 13/13 nowych testów SDK-stub oraz 11/11 istniejących testów koordynatora stronicowania, razem **24/24 PASS**; `node --check` obu nowych plików **2/2 PASS**. SHA nowych plików jest zgodne z gałęzią GitHub, a skopiowane zależne helpery z `main` także mają zgodne Git blob SHA. **Nie uruchomiono:** pełnego checkoutu (DNS github.com), `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Rules/Admin Emulator, rzeczywistego Firestore SDK, przeglądarki/Vite, Gradle i usług live. `backend/package-lock.json` nadal nie istnieje. GitHub Actions celowo pominięte (limit). Bez nowych zależności; istniejący `web/package-lock.json` bez zmian.

**NEXT:** pełny checkout, ośmioetapowa macierz, backend lockfile i zaufane instalacje; SDK/Rules Emulator z dwoma fikcyjnymi uczniami, regułami owner-only, brakującym indeksem oraz równoległymi zmianami między stronami. Przed aktywacją: ręczny backup, audyt właścicieli, Rules deploy, Auth/App Check, IAM/billing/TTL/monitoring, Gemini/Vertex, Android/WWW/PWA, kompatybilność starych klientów i rollback; dopiero potem kontrolowane podłączenie oraz serwerowa strategia spójnego odczytu. Instrukcja: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — historia WWW bez cichego ucięcia do 500 wyników (2026-10-29)

**WP-07 PARTIAL.** Istniejący klient legacy `web/src/firebase.js` pobierał przez indeksowane zapytanie tylko `limit(500)`, a właścicielski fallback po przeczytaniu stron kończył `.slice(0, 500)`. W obu przypadkach wynik mógł być niekompletny, lecz traktowany jak pełna historia. Teraz indeksowany odczyt pobiera **501. dokument jako sentinel**, sprawdza liczbę surowych dokumentów przed filtracją, a koordynator odrzuca >500 wyników także w fallbacku. Przy limitach, wadliwej stronie lub niekompletnym odczycie dostaje neutralne `history/too-large` zamiast nadpisania widoku częściową historią; lokalny cache/pending pozostają nienaruszone. Historia do 500 zweryfikowanych rekordów zachowuje działanie. Jest to ograniczone zabezpieczenie **legacy read**; indeksowane `orderBy` nadal może wykluczać dokumenty bez pola sortowania, a wielostronicowy odczyt nie ma transakcyjnego snapshotu. Pełne rozwiązanie wymaga oddzielnego przetestowanego, owner-scoped dual-read v1/v2 oraz strategii ponad 500 rekordów.

**Weryfikacja:** przed poprawką lokalna próba V8 na oryginalnym `cloud-utils.js` potwierdziła 501 rekordów z indeksu zwróconych bez kontroli i 501 rekordów fallbacku uciętych do 500. Po zmianach na dokładnym kodzie z gałęzi wykonano **12/12 skoncentrowanych kontroli V8 PASS** (w tym kontrola składni przekształconego modułu Firebase). Dopisano cztery natywne testy Node do `web/src/cloud-utils.test.js`, lecz **nie uruchomiono ich na kompletnym checkoutcie**: DNS do GitHub i npm jest niedostępny. Nie wykonano ośmioetapowej macierzy offline, `npm ci`, Firebase Rules/Admin Emulator, Vite/browser, Android/Gradle, usług live i wdrożenia. GitHub Actions świadomie pominięto (limit).

**NEXT:** pełny checkout, `node --test web/src/cloud-utils.test.js`, `node tools/run-offline-tests.mjs`, zweryfikowany `backend/package-lock.json`, zależności, obydwa emulatory i kontrolowana migracja historii zgodna z `docs/ATTEMPT_STORAGE_V2_WP07.md`. Przed wdrożeniem v2 ręczny backup, audyt właścicieli, Rules deploy, Auth/App Check, IAM/billing/TTL/monitoring, Gemini/Vertex oraz Android/WWW/PWA. Brak zmiany schematów, Room, Firestore Rules, kluczy API, prywatnych Sources/PDF i aktywnych odpowiedzi. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — przygotowanie pełnego, stronicowanego odczytu Attempt v1/v2 (2026-10-29)

**WP-07 PARTIAL.** Dodano SDK-niezależny, **nieaktywny w runtime** moduł `web/src/attempt-snapshot-pages.js`, przygotowujący kompletne snapshoty legacy `attempts/{attemptId}` i wersjonowane `students/{studentId}/attemptsV2/{attemptId}` do walidacji przez istniejący `reconcileAttemptHistoryDualRead`. Adaptery odczytu otrzymują wyłącznie `ownerUid` i kursor, a wywołujący musi zagwarantować rzeczywiste ograniczenie zapytań do uwierzytelnionego właściciela (tego nie weryfikuje czysty helper). Kontrola zmiany **obiektu sesji**, także przy ponownym logowaniu na ten sam UID, następuje przed i po każdym asynchronicznym odczycie. Błąd uprawnień, brak strony, niepoprawny kursor, przekroczenie 100 stron / 500 rekordów na stronę / 10 000 rekordów na zbiór kończy całą operację neutralnym błędem, bez zwrócenia niepełnej historii; lokalny cache pozostaje odpowiedzialnością callera. Nie jest to transakcyjny snapshot Firestore — współbieżne zmiany wymagają osobnej strategii. Brak połączenia z `firebase.js`, migracji, v2-read/write, deploymentu i zmian schematu/Rules/Room.

**Faktycznie wykonano:** Node.js 22.16.0 w lokalnym podzbiorze zawierającym dokładne dwa nowe pliki o blob SHA identycznych z branchem: `node --test web/src/attempt-snapshot-pages.test.js` **11/11 PASS**, `node --check` modułu i testu **2/2 PASS**. Testy obejmują kompletność dwóch źródeł, kończenie stronicowania, wylogowanie/ponowne logowanie, limity oraz maskowanie błędów SDK z niebezpiecznymi getterami. Nie uruchomiono pełnego `node tools/run-offline-tests.mjs` (DNS GitHub), `npm ci`, Firebase Rules/Admin Emulator, Vite/przeglądarki, Gradle, live Firebase ani wdrożenia. GitHub Actions świadomie pominięto (limit).

**NEXT:** odzyskać pełny checkout i uruchomić ośmioetapową macierz oraz emulatory; przegląd `backend/package-lock.json` i zaufana instalacja; manualny backup, audyt właścicieli, Rules deployment i autoryzowany pilotaż create-only backfill. Dopiero po tych bramkach przygotować adaptery Firestore SDK dla **kompletnych owner-scoped snapshotów**, kolejno skontrolować sesję i podać wynik do istniejącego rygorystycznego reconciler (bez publikacji prywatnych danych). Zgodność starych klientów i osobny v2-write gate nadal wymagane. Dokumentacja: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — przygotowanie bezpiecznego dual-read Attempt v1 (2026-10-29)

**WP-07 PARTIAL.** Dodano niezależny od Firebase SDK moduł `web/src/attempt-dual-read.js`, który waliduje pełne snapshoty właścicielskie legacy `attempts/{attemptId}` oraz `students/{studentId}/attemptsV2/{attemptId}`. Zachowuje dwie próby o tym samym attemptId dla różnych uczniów, rozpoznaje po `(studentId,attemptId)` identyczne kopie z backfillu, odrzuca sprzeczne rekordy neutralnym błędem zamiast wybierać wersję i nie dopuszcza prywatnych odpowiedzi ani klientowego `rankingEligible:true`. Nie uruchamia zapytań, zapisów ani migracji i nie został podłączony do WWW/Android. `Attempt v1` i Room pozostają bez zmian. Dane z konfliktem nie są usuwane; aplikacja zachowuje poprzedni cache.

**Faktycznie wykonano:** Node.js 22.16.0 na odtworzonym izolowanym podzbiorze istniejących helperów i dwóch nowych plików (zgodne blob SHA GitHub): `node --test web/src/attempt-dual-read.test.js` **13/13 PASS**, `node --check` modułu/testu **2/2 PASS**. Nowy test zostanie automatycznie ujęty w ósmej suicie istniejącego `web/src/*.test.js`; całego `node tools/run-offline-tests.mjs` nie uruchomiono. Brak pełnego checkoutu (DNS GitHub), `npm ci`, Rules/Admin Emulator, Vite/browser, Gradle, usług live i deployu. Actions świadomie pominięte ze względu na limit.

**NEXT:** kompletne testy offline i Rules/Admin Emulator; przegląd `backend/package-lock.json`; osobny manualny backup, Rules deployment, autoryzacja pilotażu create-only backfill i recenzja konfliktów. Dopiero potem podłączyć owner-only dual-read z kontrolą zmiany sesji i bezstratnym local fallback; v2-write wymaga jeszcze osobnego rollout gate'u i zgodności starszych klientów. Instrukcja: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — przygotowany, blokowany ręcznym odbiorem backfill create-only (2026-10-29)

**WP-07 PARTIAL.** Po przygotowaniu ścieżki `students/{studentId}/attemptsV2/{attemptId}` dodano wyłącznie biblioteczny executor `tools/attempt-backfill/create-only.mjs` do przyszłej, bezstratnej kopii `Attempt v1` ze starego `attempts/{attemptId}`. Domyślnie działa jako **dry-run** z samymi licznikami. Zapis jest niemożliwy bez deklaracji operatora dotyczącej prywatnego backupu, przejścia Rules Emulator, wdrożenia reguł oraz autoryzacji. Te deklaracje NIE są dowodem ich wykonania. Biblioteka ponownie pobiera źródło, sprawdza spójność z preflightem, ścieżkę, zgodność ownerUserId i rzeczywistego właściciela dokumentu ucznia, dokładny zestaw pól bez prywatnych odpowiedzi i `rankingEligible:false`; dopuszcza tylko atomowe `doc.create` i odmowę przy istniejącym target/wyścigu. Nie ma produkcyjnego adaptera, poleceń live ani przełączania klientów. Nie dotknięto Room, źródeł Sources/PDF ani schematów.

**Faktycznie wykonano:** natywny Node.js 22.16.0 w izolowanym odtworzeniu dwóch istniejących helperów (SHA zgodne z aktualnym GitHub) i nowej biblioteki/testu (SHA zgodne z branchem): `node --test tools/attempt-backfill/create-only.test.mjs` **13/13 PASS** na danych syntetycznych. Dwie kontrole `node --check` nowego modułu/testu PASS. Test włączono do siódmego etapu istniejącego offline runnera; **całego** `node tools/run-offline-tests.mjs` i zaktualizowanych testów runnera nie uruchomiono (brak checkoutu, DNS GitHub). Firebase Admin/Rules Emulator, `npm ci`, Vite/Android/Gradle, live Auth/App Check/Gemini/Vertex, IAM/billing/TTL/monitoring oraz produkcyjny deploy **nieuruchomione**. GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout, kompletna ośmioetapowa macierz, testy Rules/Admin Emulator i recenzja zaufanego `backend/package-lock.json`; osobne manualne zatwierdzenie backupu, Rules deployment, autoryzacji i pilotażu backfillu na nieprodukcyjnych kontach. Następnie zaplanować dual-read i zgodność starszych klientów, przed jakimkolwiek v2-write. Szczegóły i rollback: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **Nie oznaczać WP-07 DONE.**

---
## WP-07 — przygotowanie wersjonowanego magazynu historii bez kolizji (2026-10-29)

**WP-07 PARTIAL.** Przygotowano nową, rozłączną ścieżkę `students/{studentId}/attemptsV2/{attemptId}` przy niezmienionym `Attempt v1` oraz uzupełniono Firestore Rules o kontrolę właściciela, rodzica i identyfikatorów, z zakazem klientowego `rankingEligible:true`. Dotychczasowe `attempts/{attemptId}` pozostają bez zmian. Dodano niezależny od SDK helper budowania ścieżki i **wyłącznie odczytowy** preflight prywatnych legacy snapshotów; istniejący target nigdy nie jest nadpisywany automatycznie. Zapisane testy obejmują kolizje dwóch uczniów, brak dostępu innego konta, zmiany identyfikatorów i ranking w Firebase Rules Emulator. Zmiany są infrastrukturą do kolejnego WP — **WWW nadal zapisuje wyłącznie legacy**, Android zachowuje Room i nie wykonano backfillu ani wdrożenia reguł.

**Wykonane:** natywny Node.js 22.16.0 w odtworzonym izolowanym module nowego helpera: **8/8 PASS** oraz sprawdzenie składni modułu/testu **2/2 PASS**. Emulator Firebase, pełna macierz offline na checkoutcie, `npm ci`, Gradle, Vite i live Firebase **nieuruchomione** (DNS GitHub/npm). GitHub Actions celowo pominięte (limit). Procedura, rollback i ograniczenia: `docs/ATTEMPT_STORAGE_V2_WP07.md`. Następnie: pełny checkout, testy Rules/Node i pozostałe bramki WP-07; dopiero potem osobny create-only backfill i dual-read/write z kompatybilnością starych klientów. `backend/package-lock.json` oraz IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy nadal do odbioru. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — blokada kolizji identyfikatorów historii WWW/Firestore (2026-10-29)

**WP-07 PARTIAL.** Po PR #202 lokalna historia rozróżnia (studentId, attemptId), lecz obecne Firestore używa ścieżki `attempts/{attemptId}`. Dwa profile uczniów z identycznym attemptId mogły nadpisać jeden dokument tego samego rodzica; usunięcie wpisu przez samo ID mogło skasować wynik drugiego ucznia. Firestore Rules wymagają teraz niezmiennego `payload.studentId` przy update, obok dotychczasowej izolacji owner i zakazu klientowego `rankingEligible:true`. Klient WWW/PWA usuwa historię i potwierdza synchronizację według pary studentId/attemptId, sprawdza tożsamość odczytanego dokumentu przed usunięciem w transakcji oraz nie nadpisuje celowo cudzej próby. Nieudana próba zapisu zachowuje lokalny rekord w kolejce do ponownej obsługi; diagnostyka nie ujawnia prywatnych danych. Bez migracji schematów, bez usuwania starych rekordów, zmian Room, Sources/PDF i answer key.

**Ograniczenie:** dwa różne wpisy o tym samym attemptId nadal NIE mogą współistnieć w legacy kolekcji Firestore — drugi pozostaje lokalny/pending. Pełne rozwiązanie wymaga odrębnej, wersjonowanej migracji kluczy dokumentów, strategii starych klientów oraz zachowania całej historii. Nie deklarować naprawionej dwukierunkowej synchronizacji Android–WWW ani kompletnego WP-07.

**Faktyczne testy:** Node.js 22.16.0 na odtworzonych plikach helpera i testów `node --test` **7/7 PASS**, `node --check` **2/2 PASS**. Dopisane regresje synchronizacji i reguł Firestore wymagają uruchomienia na pełnym checkoutcie. Brak natywnego kompletnego WWW, ośmioetapowej macierzy offline, Firebase Rules/Admin Emulator, `npm ci`, Gradle oraz live Auth/App Check/Gemini/Vertex z powodu DNS `github.com`. GitHub Actions pominięte (limit).

**NEXT:** pełny checkout, `node --test web/src/attempt-identity.test.js web/src/cloud-utils.test.js`, `node tools/run-offline-tests.mjs`, audyt `backend/package-lock.json`, kontrolowane instalacje, Firebase Rules Emulator (kolizja w ramach jednego konta i transakcja usuwania), Admin Emulator; następnie ręczna walidacja IAM/billing/TTL/monitoringu, Auth/App Check/Vertex/Gemini, Android/WWW/PWA i deploy nowych reguł. **WP-07 nie jest DONE.**

---

## WP-07 — spójne łączenie historii przy odtwarzaniu i synchronizacji WWW/PWA (2026-10-29)

**WP-07 PARTIAL.** Deduplikacja po samym `attemptId` potrafiła usunąć z lokalnego widoku wpis drugiego ucznia o tym samym identyfikatorze. W dodatku odtworzona lokalnie historia z fałszywym procentem mogła nadpisać spójny zdalny wpis tego samego ucznia. `web/src/history-score-text.js` udostępnia wspólny `mergeArchivedHistory`, stosujący klucz (studentId, attemptId) i walidację arytmetyczną punktacji istniejącą już w helperze. W razie konfliktu spójna punktacja wygrywa z niespójną; przy remisie pozostaje pierwszeństwo kopii lokalnej. Unikatowe wadliwe wpisy nie są usuwane. `session.mergeHistory` zachowuje dotychczasowe API. Nie zmieniono schematów, Firestore Rules, Room, backendu, pakietów, Sources/PDF ani prywatnych odpowiedzi. Ta zmiana nie zapewnia globalnej unikalności identyfikatorów dokumentów Firestore.

**Faktycznie wykonano:** Node.js 22.16.0 w wydzielonym podzbiorze modułu WWW: `node --test web/src/history-merge-regression.test.js` **7/7 PASS**; `node --check` modułu i testu **2/2 PASS**. Nie wykonano pełnego checkoutu, wcześniejszych regresji WWW, ośmioetapowego `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, Gradle, testów przeglądarkowych ani usług live (DNS GitHub/npm nadal niedostępny). GitHub Actions świadomie pominięte z powodu limitu.

**NEXT:** zweryfikowany `backend/package-lock.json`, pełne testy offline/WWW na checkoutcie, kontrolowane instalacje i Firestore Admin/Rules Emulator; manualne IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy. **WP-07 nie jest DONE.**

---

## WP-07 — spójność średniej i najlepszego wyniku w historii WWW/PWA (2026-10-29)

**WP-07 PARTIAL.** Lokalnie przywrócona lub pobrana historia mogła zawierać liczbowe, lecz sprzeczne pola: np. `totalPoints: 2`, `maxPoints: 10`, `percentage: 99`. Poprzedni widok sprawdzał zakres procentu, ale nie jego zgodność z punktami, a `summary` bezwarunkowo wliczało zapisany procent do średniej i najlepszego wyniku. Wydzielony helper `checkedHistoryScore` porównuje procent z regułą używaną przez legacy `evaluateExam` (0–100, z zachowaniem ujemnych kar), dopuszcza odchylenie do 0,5 p.p. dla starszych danych zaokrąglonych do całego procentu i odrzuca zerowe maksimum, wartości nieliczbowe, niemożliwe wyniki oraz rzucające gettery. Widok używa wyłącznie obliczonego procentu. `session.summary` pomija uszkodzone rekordy przy liczeniu średniej i najlepszego wyniku, ale zachowuje ich liczbę w „Arkusze” oraz pokazuje ostrzeżenie. Gdy brak prawidłowych wyników, wyświetla kreskę zamiast fikcyjnego 0%. Nie usuwamy ani nie migrujemy historii, zachowujemy eksport JSON. Brak zmian schematów, Firestore Rules, Room, uprawnień, zależności, danych dzieci, prywatnych Sources/PDF i `PrivateAnswerKey`.

**Wykonane kontrole:** Node.js 22.16.0 na odtworzonych lokalnie modułach helpera/testów: **12/12 PASS**, `node --check` **2/2 PASS**; blob helpera zgodny z GitHub (`7a0aa3bb15152bad50c89ec912fa41e0ae2fc762`). Składnia czterech faktycznych plików gałęzi została sprawdzona parserem V8 (**4/4 PASS**) po usunięciu samych deklaracji import/export na potrzeby parsowania; to nie jest pełne wykonanie WWW. Natywnych testów wszystkich plików z aktualnego checkoutu, ośmioetapowej macierzy `node tools/run-offline-tests.mjs`, `npm ci`, Vite/przeglądarki, Gradle, emulatorów Firebase i usług live **nie wykonano**, bo DNS GitHub/npm nadal jest niedostępny. GitHub Actions celowo pominięto z powodu limitu.

**NEXT:** pełny checkout oraz macierz offline i WWW, audyt zatwierdzonego `backend/package-lock.json`, kontrolowane `npm ci`, oba Firebase Emulatory i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie. **WP-07 nie jest DONE.**

---

## WP-07 — bezpieczna prezentacja punktacji archiwalnej w WWW/PWA (2026-10-29)

**WP-07 PARTIAL.** W widoku historii pola `totalPoints` i `maxPoints` pochodziły z przechowywanych rekordów, a `mergeHistory` sprawdzał przede wszystkim identyfikator, datę i procent. Wartość tekstowa, np. znacznik HTML w lokalnym zapisie, mogła przejść do interpolacji `innerHTML` bez kodowania. Wprowadzono osobny, niezależny od SDK `presentHistoryScore`: sprawdza liczbowy typ, skończoność, nieujemne maksimum, procent 0–100 i `totalPoints <= maxPoints`, bez uruchamiania konwersji obiektów. Błędny rekord pozostaje w lokalnej historii do wyjaśnienia, ale UI wyświetla neutralną informację zamiast surowej punktacji. Widok wyniku aktywnej sesji koduje również wartości liczbowe. Zapis prawidłowych wyników, ujemne kary, wyniki ułamkowe i schematy pozostają bez zmian.

**Faktyczne kontrole:** Node.js 22.16.0: wyizolowane `node --test web/src/history-score-text.test.js` **7/7 PASS** i `node --check` obu nowych plików **2/2 PASS**; ręczna kontrola miejsca integracji w `web/src/main.js`. Testy obejmują payload z HTML, błędne liczby, obiekt z rzucającym `toString`, getter rzucający, brak wyniku i legalną karę ujemną. Nie uruchomiono całego `main.js` w przeglądarce, pełnego checkoutu / ośmioetapowego `node tools/run-offline-tests.mjs`, `npm ci`, Gradle, obu emulatorów Firebase ani usług live. GitHub Actions celowo pominięto (limit). Bez zmian zależności, Firestore Rules, Room, kontraktów, danych dzieci, prywatnych Sources/PDF i klucza odpowiedzi.

**NEXT:** pełny checkout i natywna macierz WWW/offline, audyt `backend/package-lock.json`, kontrolowane `npm ci`, Firebase Emulator oraz manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy. **WP-07 nie jest DONE.**

---

## WP-07 — granica konta podczas operacji Firestore WWW (2026-10-29)

**WP-07 PARTIAL.** Odczyt listy uczniów i rankingów, zapis profilu, zapis próby i usuwanie historii WWW sprawdzają tożsamość bieżącego obiektu Firebase Auth przed oraz po asynchronicznej operacji. Po odczycie rekordu przed kolejnym zapisem/usunięciem sprawdzany jest ponownie właściciel sesji. Odczyt historii również rozróżnia ponowne logowanie na to samo UID (nowy obiekt Auth), zamiast porównywać tylko UID. Spóźnione wyniki są odrzucane przez `session/changed`; nie mogą zostać użyte przez widok nowego konta. `runInAccountSession` nie anuluje już wysłanego żądania ani nie zastępuje Firestore Security Rules i App Check. Nie zmieniono schematów, Room, reguł, kontraktów, zależności, danych dzieci ani prywatnych Sources/PDF.

**Wykonano lokalnie:** natywny Node.js 22.16.0, `node --test web/src/account-session-guard.test.js` na wydzielonym, samodzielnym helperze i jego teście: **6/6 PASS**; `node --check` obu plików: **2/2 PASS**. Kontrole obejmują wylogowanie, zmianę właściciela, ponowne logowanie na to samo UID, odpowiedź spóźnioną i blokadę zapisu po zmianie. Test `firebase.js` z prawdziwym SDK, test przeglądarkowy, pełna macierz offline, root/backend `npm ci`, emulatory i Android/Gradle **nie zostały wykonane** (brak pełnego checkoutu, DNS). GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout, testy WWW i `node tools/run-offline-tests.mjs`, zweryfikowany `backend/package-lock.json`, kontrolowane `npm ci`, Firebase Admin/Rules Emulator i ręczne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA oraz deploy. **WP-07 nie jest DONE.**

---

## WP-07 — prywatne dane w diagnostyce WWW i zmiana konta w trakcie odczytu (2026-10-29)

**WP-07 PARTIAL.** Widok diagnostyczny Ustawień nie pokazuje już surowego `error.code` zwróconego przez Firebase/SDK: rozpoznane kody są jawnie dopuszczone, a pozostałe otrzymują stałą kategorię `unknown`, `app-check` lub `ai`. Także wadliwy getter lub odwołany Proxy nie mogą ujawnić prywatnych ścieżek Sources/PDF, identyfikatorów ani tokenów. Wyodrębniony z SDK koordynator diagnostyki sprawdza niezmienność obiektu bieżącego konta po odczytach App Check, listy uczniów i historii; przy wylogowaniu/przełączeniu konta odrzuca spóźnione dane przez `session/changed`. Sama kontrola nie zmienia uprawnień Firestore ani nie dowodzi działania Firebase Auth/App Check w produkcji.

**Rzeczywiście wykonano:** 16/16 skoncentrowanych prób w izolowanym JavaScript V8 na kandydacie oraz **8/8 adaptowanych przypadków z zapisanego pliku testowego** na bajtach modułów gałęzi GitHub; sprawdzono także obecność bezpiecznego połączenia w `firebase.js`. Regresje `web/src/cloud-utils-diagnostics.test.js` zatwierdzono, ale **nie uruchomiono ich natywnie przez `node --test` na pełnym checkoutcie**: lokalny DNS `github.com` pozostaje niedostępny. Pełna ośmioetapowa macierz offline, root/backend `npm ci`, Firebase Emulator, Vite/browser, Gradle i usługi live nie zostały wykonane; GitHub Actions celowo pominięte (limit). Bez zmian zależności, schematów, Room/Firestore/Rules, kluczy odpowiedzi i prywatnych materiałów źródłowych.

**NEXT:** kompletny checkout i natywne `node --test web/src/cloud-utils*.test.js`, `node tools/run-offline-tests.mjs`, przegląd/zatwierdzenie `backend/package-lock.json`, kontrolowane `npm ci`, oba Firebase Emulatory oraz odbiór na realnych kontach z Auth/App Check, IAM/billing/TTL/monitoring, Gemini/Vertex i klientami Android/WWW/PWA. **WP-07 nie jest DONE.**

---

## WP-07 — historia WWW izolowana także przy zmianie konta podczas odczytu (2026-10-29)

**WP-07 PARTIAL.** `readHistoryWithFallback` weryfikuje teraz, czy sesja nadal należy do tego samego użytkownika **przed** zapytaniem indeksowanym, **po** zakończeniu indeksowanego zapytania oraz przed przełączeniem na fallback tylko po właścicielu. Dotychczas ukończone zapytanie indeksowane mogło zwrócić historię poprzedniego konta, a spóźniony błąd indeksu mógł przełączyć stan widoku po wylogowaniu. Przy zmianie konta wynik jest odrzucany z `session/changed`; nie są uruchamiane dodatkowe strony ani callback fallbacku. Poprawne indeksowane i stronicowane odczyty nadal działają. To ochrona stanu klienta, nie zamiennik reguł Firestore i autoryzacji serwera.

**Faktycznie wykonano:** odtworzenie 3 nieprawidłowych zachowań poprzedniego kodu; 6/6 prób funkcjonalnych i 24/24 callbacków z trzech plików testów w **adaptowanym JavaScript V8**, na dokładnych plikach gałęzi GitHub. Dodano 5 natywnych testów Node `web/src/cloud-utils-account-switch.test.js`, ale pełnego `node --test` nie uruchomiono. Próba `git ls-remote` nadal kończy się `Could not resolve host: github.com`, więc bez pełnego checkoutu nie wykonano ośmiu etapów offline, `npm ci`, Vite, Gradle, emulatorów Firebase ani live SDK. GitHub Actions celowo pominięto (limit). Bez zmian schematów, Room/Firestore/Rules, pakietów, klucza odpowiedzi, danych dzieci i prywatnych Sources/PDF.

**NEXT:** pełny checkout, natywne `node --test web/src/cloud-utils*.test.js`, `node tools/run-offline-tests.mjs`, przegląd `backend/package-lock.json`, kontrolowane instalacje i emulatory, a następnie manualny odbiór IAM/billing/TTL/monitoringu, Auth/App Check, Gemini/Vertex, Android/WWW/PWA oraz wdrożenia. **WP-07 nie jest DONE.**

---

## WP-07 — odporność diagnostyki WWW na wadliwe obiekty błędów (2026-10-29)

**WP-07 PARTIAL.** `web/src/cloud-utils.js` odczytuje `error.code` i `error.message` przez niezależne, ograniczone helpery. Wyjątek z gettera, odwołany `Proxy`, nieprymitywny `code` z własnym `toString` lub zmienny getter nie mogą już wysłać prywatnego komunikatu SDK do interfejsu ani niejawnie odblokować stronicowania historii po błędzie innym niż brak indeksu. Błąd indeksu wymaga wiarygodnego kodu i rozpoznanego sygnału; znane komunikaty Auth/Firestore i App Check zachowują statyczne polskie wskazówki. To **nie** jest audyt wszystkich kanałów logowania ani serwerowa autoryzacja danych.

**Weryfikacja:** reprodukcja wyjątku przed zmianą; na oryginalnym module po poprawce **15/15** ukierunkowanych prób JavaScript V8 PASS. Na bajtach odpowiadających blobom GitHub wykonano adaptowane callbacki obu plików `web/src/cloud-utils.test.js` i `web/src/cloud-utils-accessors.test.js`: **19/19 PASS**. Adaptowany V8 nie zastępuje natywnego `node --test`. `git clone` nadal nie działa w kontenerze (DNS github.com); nie wykonano pełnej macierzy offline, `npm ci`, Vite/browser, Gradle ani Firebase Emulator. GitHub Actions pominięte z uwagi na wyczerpany limit. Bez zmian kontraktów, schematów, Firestore Rules, Room, zależności, danych dzieci, odpowiedzi i prywatnych Sources/PDF.

**NEXT:** pełny checkout i `node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js`, `node tools/run-offline-tests.mjs`; audyt `backend/package-lock.json`, kontrolowane root/backend `npm ci`, Firebase Admin/Rules Emulator oraz manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie. **WP-07 nie jest DONE.**

---

## WP-07 — bezstratne teksty diagramów Android/WWW (2026-10-29)

**WP-07 PARTIAL.** Parsery Android i WWW wcześniej obcinały napisy po maksymalnej długości. Zbyt długi wymiar, etykieta osi, wartość tabeli albo równanie z patyczków mogły zostać pokazane uczniowi jako niepełne matematycznie dane; tytuł diagramu dodatkowo niejawnie zamieniał null/boolean/obiekt na tekst. Oba klienty odrzucają teraz podane nieprawidłowe tytuły i przekroczenia limitu długości zamiast poprawiać je po cichu. Brak opcjonalnego tytułu, pusta dozwolona etykieta oraz tekst dokładnie mieszczący się w limicie nadal działają.

**Wykonane kontrole:** na źródle WWW zgodnym z blobem GitHub stary parser przyjął 10/10 wadliwych payloadów, nowy odrzucił 10/10, a 8/8 payloadów granicznych przeszło wraz z renderem w izolowanym JavaScript V8. Pomocniczy fragment nowego guarda Kotlin skompilowano przez kotlinc i sprawdzono na zastępczych wartościach (5 odrzuconych, 4 poprawne kontrole), **nie był to build Android/Gradle/JUnit**. Rozszerzono zapisane testy obu klientów; pełne natywne Node/Gradle, osiem etapów offline, root/backend npm ci i Firebase Emulator **nie zostały wykonane** (brak pełnego checkoutu/DNS). GitHub Actions pominięto (limit). Nie zmieniono publicznych/prywatnych kontraktów, bazy Room/Firestore, reguł, zależności, danych dzieci ani prywatnych Sources/PDF.

**NEXT:** pełny checkout, `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs`, Android JUnit/Gradle, zweryfikowany `backend/package-lock.json`, kontrolowane `npm ci`, emulator Firebase i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex oraz odbiór Android/WWW/PWA i wdrożenia. **WP-07 nie jest DONE.**

---

## WP-07 — integralność opisów tekstowych grafik Android/WWW (2026-10-29)

**WP-07 PARTIAL.** Poprzednie parsowanie mogło wyświetlić `null` lub `[object Object]` jako etykietę słupka/tabeli/ściany sześcianu, zgubić nieobsługiwany klucz etykiety wielokąta i pominąć punkt osi nazwany `__proto__`. Android i WWW odrzucają teraz niepoprawne typy opisów, nieznane klucze `labels`, puste wymagane nagłówki/kategorie i niepoprawne nazwy punktów osi. Zachowano poprawne opisy, puste opcjonalne etykiety ścian i skończone liczby w komórkach tabeli.

**Faktyczne kontrole:** na poprzednim `main` sześć przypadków błędnych było akceptowanych (odtworzony błąd). Zmodyfikowany kod WWW i komplet `web/src/visual.test.js` pobrane z gałęzi: **9/9 testów PASS w adaptowanym V8**, dodatkowo 9/9 wadliwych payloadów odrzucono i 6/6 prawidłowych renderów zaakceptowano. Fragment helpera Kotlin skompilowano i uruchomiono przez `kotlinc` na zastępczych klasach, **nie był to Gradle ani JUnit**. Dodano testy Android/WWW; natywnego `node --test`, pełnej macierzy offline, Gradle, `npm ci`, Firebase Emulator oraz usług live **nie wykonano** (brak pełnego checkoutu i DNS). GitHub Actions świadomie pominięto (limit).

Bez zmian kontraktów, schematów, Room/Firestore/Rules, zależności, prywatnych Sources/PDF, danych dzieci i dostępu do klucza odpowiedzi. **NEXT:** pełny checkout i natywne testy obydwu klientów, `node tools/run-offline-tests.mjs`, sprawdzony `backend/package-lock.json`, kontrolowane `npm ci`, Admin/Rules Emulator oraz ręczne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie. **WP-07 nie jest DONE.**

---

## WP-07 — nieprawidłowe opcjonalne pola grafik Android/WWW (2026-10-29)

**WP-07 PARTIAL.** Wygenerowany model mógł przesłać np. `filledCells: {}`, `points: []`, `labels: "tekst"` albo `faceLabels: null`. Android i WWW cicho zastępowały takie *obecne, lecz niepoprawne* struktury pustymi listami/mapami; uczeń mógł otrzymać niekompletny rysunek. Oba parsery odrzucają teraz niepoprawny typ obecnego pola. Całkowite pominięcie pola nadal daje dotychczasowy pusty domyślny zbiór; poprawne dane zachowują wynik. Renderer WWW odrzuca też niepoprawny, nienullowy payload `false` / `0` / pusty tekst zamiast po cichu ukrywać rysunek. Poprawne `null` / brak grafiki nadal są dozwolone. Bez migracji, zmian kontraktów, Room/Firestore/Rules, zależności, danych dzieci i prywatnych Sources/PDF.

**Faktyczne kontrole:** na bajtach `web/src/visual.js` z GitHub, po modyfikacji w V8: 11/11 wadliwych payloadów odrzuconych, 10/10 poprawnych/nieobecnych zachowań i 8/8 renderów; poprzednio 8/8 wadliwych kolekcji akceptowano oraz 3/3 błędne falsy payloady pomijano. Fragment składni czterech Kotlinowych bramek `?: if (...) throw ... else ...` skompilowano `kotlinc` na atrapach klas JSONObject, **nie** jest to kompilacja modułu Android. Testy Node i JUnit zostały zapisane, ale pełnego checkoutu nie udało się pobrać (DNS), więc natywnych testów Node, Gradle i emulatora **nie wykonano**. GitHub Actions celowo pominięte (limit).

**NEXT:** pełny checkout, `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs`, `gradle --no-daemon testDebugUnitTest`, zweryfikowany `backend/package-lock.json`, `npm ci`, Firebase Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA oraz wdrożenie. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — liczbowe dane grafik WWW bez cichego zera (2026-10-29)

**WP-07 PARTIAL.** W `web/src/visual.js` brakująca liczba, `null`, boolean, pusty tekst, tablica lub obiekt nie mogą już zostać zinterpretowane jako prawdziwa współrzędna 0 w zegarze, osi liczbowej czy wykresie. Jawnie podane, nieprawidłowe `yMax` kończy się odmową zamiast domyślnego zakresu. Prawidłowe liczby i tekstowe zapisy liczb dziesiętnych pozostają obsługiwane. Regresje `web/src/visual.test.js` zostały dodane.

**Weryfikacja:** 31/31 bezpośrednich prób V8 na zmodyfikowanym module (13 błędnych diagramów odrzuconych, 9 poprawnych semantycznie zgodnych ze starym kodem, 9 renderów); wcześniejszy moduł przyjmował brakujące/boolean współrzędne. Natywnych testów Node na pełnym checkoutcie, ośmioetapowej macierzy, npm ci, emulatorów i przeglądarki **nie uruchomiono** (DNS GitHub/npm). GitHub Actions pominięto (limit). Bez zmian schematów, baz, Firebase Rules, zależności, Androida, materiałów Sources/PDF i prywatnych kluczy odpowiedzi.

**NEXT:** pełny checkout, `node --test web/src/visual.test.js`, `node tools/run-offline-tests.mjs`, zaufany `backend/package-lock.json`, instalacje/emulatory i ręczne bramki WP-07. Nie oznaczać DONE.

---

## WP-07 — bezpieczne komunikaty błędów klienta WWW (2026-10-29)

**WP-07 pozostaje PARTIAL.** `web/src/cloud-utils.js` nie ujawnia już dowolnej treści `error.message`, `history/index-required.message` ani niezaufanego `error.code` w komunikatach WWW. Pola błędu mogą zawierać prywatne ścieżki Sources/PDF, identyfikatory uczniów i tokeny. Rozpoznane błędy Firebase Auth, Firestore, App Check i AI zachowują użyteczne, statyczne komunikaty; błędy nierozpoznane są opisywane neutralnie. Mapa komunikatów korzysta z własnych kluczy, więc `constructor`, `toString` i `__proto__` nie są interpretowane jako gotowy komunikat.

**Weryfikacja:** na kodzie modułu odczytanym z GitHub wykonano 12/12 ukierunkowanych prób JavaScript V8, w tym błędy z prywatną ścieżką, tokenem, prefiksem AI i kluczem odziedziczonym. Przed zmianą surowe komunikaty ujawniały dostarczony tekst; po zmianie brak wycieku. Rozszerzono `web/src/cloud-utils.test.js`, ale **nie uruchomiono natywnie** całej suity na pełnym checkoutcie z powodu DNS. GitHub Actions pominięte (limit). Bez zmian kontraktów, zależności, Firestore Rules, Room, profili, danych dzieci i materiałów Sources/PDF.

**NEXT:** pełny checkout, `node --test web/src/cloud-utils.test.js`, ośmioetapowa macierz `node tools/run-offline-tests.mjs`, zaufany `backend/package-lock.json`, kontrolowane `npm ci`, Firebase Admin/Rules Emulator oraz manualny odbiór IAM/billing/TTL/monitoringu, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenia. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — integralność lokalnego eksportu historii WWW (2026-10-29)

**WP-07 pozostaje PARTIAL.** Eksport `toAttempt` nie ufa już samemu
`finishedAt !== null` ani zapisanej punktacji. Nowy, niezależny od SDK
walidator sprawdza ograniczony czas rozpoczęcia/zakończenia, unikalność ID
zadań, sumę maksimum punktowego i zgodność zapisanego wyniku z ponowną
deterministyczną oceną aktualnych odpowiedzi. Niepełne, nieaktualne lub
sprzeczne rekordy nie mogą wejść do historii Firestore jako zwykłe próby.
`finishSession` sprawdza wynik przed zmianą stanu, a `restoreSession`
odrzuca brakującą lub wadliwą datę ukończenia i przelicza cache wyniku.
Błędny czas rozpoczęcia zatrzymuje `newSession` przed rezerwacją
offline. Oryginalne odpowiedzi i próby nie są automatycznie kasowane.
Nie jest to autorytatywne serwerowe potwierdzenie ukończenia ani
separacja prywatnego answer key w starym WWW.

**Faktycznie wykonano:** Node.js 22.16.0 — **6/6 PASS** natywnych
testów nowego guarda na bajtach zgodnych z blobami GitHub, **2/2 PASS**
syntetycznych testów integracji `session.js` w odtworzonym podzbiorze
(z atrapami `questions.js` i konkursowych core), **3/3 PASS**
`node --check`. Dodano regresję do `web/src/regression.test.js`,
ale pełnego pliku nie uruchomiono. GitHub Actions celowo pominięto
z powodu limitu.

**Brakuje:** pełnego checkoutu i ośmioetapowej macierzy
`node tools/run-offline-tests.mjs`, recenzowanego
`backend/package-lock.json`, root/backend `npm ci`, Firebase Admin
i Rules Emulator, Vite/przeglądarki, Gradle, IAM/billing/TTL/monitoringu,
Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenia.
Bez zmian kontraktów, Firebase Rules/Room, wersji schematów,
zależności, danych dzieci i prywatnych Sources/PDF.

**NEXT:** natywne `node --test web/src/completed-attempt-guard.test.js
web/src/regression.test.js web/src/print.test.js` na pełnym checkoutcie,
następnie ośmioetapowa macierz offline, zaufany backend lockfile,
kontrolowane instalacje, emulatory i manualne bramki. Nie oznaczać
WP-07 jako DONE.

---

## WP-07 — zgodne świadectwo punktacji przed wydrukiem rozwiązań WWW (2026-10-29)

**WP-07 PARTIAL.** Dla lokalnego eksportu HTML/PDF z rozwiązaniami
`completedResultMatchesExam` wymaga teraz nie tylko czasu, liczby pytań
i obecności szczegółów, lecz także unikalnych ID, poprawnego maksimum
arkusza, zgodnych `startPoints`, `earnedPoints`, `totalPoints`,
`percentage` i liczników wynikających z `details`. Odrzuca
sprzeczne flagi poprawne/pominięte, niepoprawne zakresy punktów oraz
pozorne wyniki z błędnymi sumami. Legalne ujemne ćwiartkowe kary
i częściowe punkty za decyzje pozostają obsługiwane. Druk bez
rozwiązań pozostaje dostępny; uszkodzone `points` w zadaniu
nie może odblokować rozwiązań nawet po dodaniu daty zakończenia.
To nie jest zaufana, serwerowa weryfikacja próby ani izolacja
`PrivateAnswerKey`: klient legacy nadal przechowuje odpowiedzi lokalnie.

**Wykonano:** Node.js 22.16.0, `node --test web/src/print.test.js`
**7/7 PASS** i `node --check` pliku modułu i testu **2/2 PASS**,
na testowanych bajtach identycznych z blobami GitHub; w izolowanym
podzbiorze `renderVisual` był zastąpiony atrapą dla `visual:null`.
Nie wykonano natywnie pełnego checkoutu, ośmioetapowej macierzy,
przeglądarki/Vite, `npm ci`, emulatorów Firebase, Gradle ani usług live.
GitHub Actions celowo pominięto (limit). Bez zmian schematów, migracji
Room/Firestore, Rules, danych dzieci, zależności i prywatnych Sources/PDF.

**NEXT:** pełny checkout i `node --test web/src/print.test.js
web/src/regression.test.js`, następnie `node tools/run-offline-tests.mjs`,
audyt zaufanego `backend/package-lock.json`, kontrolowane instalacje,
oba Firebase Emulatory oraz manualny odbiór IAM/billing/TTL/monitoringu,
Auth/App Check, Gemini/Vertex, urządzeń Android/WWW/PWA i wdrożenia.
**WP-07 nie jest DONE.**

---

## WP-07 — spójne świadectwo zakończenia sesji WWW (2026-10-29)

**WP-07 nadal PARTIAL.** Zapis lokalnego zakończenia wymaga skończonego
znacznika czasu nie wcześniejszego niż początek próby. Niepoprawny zegar
nie zapisuje częściowego wyniku ani nie usuwa odpowiedzi.
`printableHtml(session,true)` nie uznaje już pustego obiektu `result`
za dowód ukończenia; sprawdza strukturę wyniku deterministycznego
scorera, liczniki, limity i ID szczegółów względem bieżącego arkusza.
Wydruk bez rozwiązań pozostaje dostępny przy uszkodzonych metadanych.
Brak zmian kontraktu v1, Room, Firestore, reguł i zależności.
Nie jest to autorytatywne potwierdzenie zakończenia ani serwerowa
granica PrivateAnswerKey; klient legacy wciąż posiada odpowiedzi lokalnie.

**Faktyczne kontrole:** 8/8 przypadków bezpośrednich na zmodyfikowanym
`print.js` i 9/9 na zmodyfikowanym `session.js` w izolowanym V8,
18/18 natywnych regresji Node.js 22.16.0 oraz 2/2 kontrole składni
na samodzielnie wyizolowanych bramkach. Przed zmianą pusty `result={}`
odblokowywał rozwiązania przy poprawnym `finishedAt`.
Testy `web/src/print.test.js` i `web/src/regression.test.js`
rozszerzono, ale **nie uruchomiono natywnie na pełnym checkoutcie**
(DNS GitHub). GitHub Actions pominięto (limit).

**Nadal brakuje:** zweryfikowanego `backend/package-lock.json`,
pełnej ośmioetapowej macierzy `node tools/run-offline-tests.mjs`,
root/backend `npm ci`, Firebase Admin/Rules Emulator, IAM/billing/
TTL/monitoring, Auth/App Check, live Gemini/Vertex, Android/WWW/PWA
oraz deploymentu. **NEXT:** pełny checkout, obie regresje WWW
i macierz offline, następnie zweryfikowany backend lockfile, instalacja,
emulatory i manualny odbiór. Nie oznaczać WP-07 DONE.

---

## WP-07 — kodowanie metadanych wydruku WWW/PDF (2026-10-29)

**WP-07 nadal PARTIAL.** W `web/src/print.js` `profile.grade` i `question.points` są kodowane przez `escapeHtml`, tak samo jak teksty poleceń, opcji i opisów. Poprzednio spreparowany `grade` mógł utworzyć znacznik `<img onerror>`, a spreparowane `points` znacznik `<script>` w oknie `document.write`. Zabezpieczenie dotyczy wydruku zwykłego i wariantu z rozwiązaniami; istniejąca bramka ukończenia sesji pozostaje bez zmian. Bez zmian schematów, punktacji, Firebase/Room/Rules, Androida, zależności i prywatnych Sources/PDF.

**Faktycznie wykonano:** w Node.js 22.16.0 na dwóch plikach o SHA identycznym z branch GitHub `node --test web/src/print.test.js` **4/4 PASS** oraz `node --check` obu plików **2/2 PASS** (izolowana atrapa `visual.js` dla `visual: null`). Przed poprawką nowa regresja FAIL w izolowanym V8, trzy istniejące PASS. **Nie wykonano:** pełnego checkoutu (DNS github.com), 8-etapowej macierzy offline, `npm ci`, Vite, browser E2E, Gradle, obu Firebase Emulatorów, usług live i wdrożenia. GitHub Actions pominięto (limit). Nie jest to dowód ochrony przed modyfikacją lokalnego klienta ani serwerowej izolacji answer key.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`, zweryfikowany `backend/package-lock.json`, kontrolowane `npm ci`, Firebase Admin/Rules Emulator i testy prawdziwego wydruku w przeglądarce. Manualne IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy nadal otwarte. **WP-07 nie jest DONE.**

---

## WP-07 — wydruk rozwiązań WWW dopiero po zakończeniu sesji (2026-10-29)

**WP-07 PARTIAL.** W `web/src/print.js` poprawiono bramkę eksportu:
stare sprawdzenie `finishedAt === null` nie obejmowało brakującej
wartości, niepoprawnego typu ani niespójnego czasu ukończenia. Wariant
PDF/druk **z odpowiedziami** wymaga teraz skończonych `startedAt` i
`finishedAt`, dodatniego czasu rozpoczęcia, `finishedAt >= startedAt`
oraz obiektu `result`. Zwykły druk pozostaje bez odpowiedzi. Odbiorca
klienta WWW nadal może lokalnie odczytać istniejący legacy answer key:
to kontrola eksportu, **nie** serwerowa izolacja klucza.

**Testy:** Node.js 22.16.0 na dokładnych dwóch plikach GitHub
(potwierdzone blob SHA), z atrapą samego `renderVisual` dla
`visual:null`: `node --test web/src/print.test.js` **3/3 PASS**,
`node --check` **2/2 PASS**. Nie wykonano pełnej ośmioetapowej macierzy
na checkoutcie, builda WWW/Vite, browser E2E, root/backend `npm ci`,
Firebase Admin/Rules Emulator, Gradle ani usług live. GitHub Actions
celowo pominięte (limit). Bez nowych zależności, zmian baz, kontraktów,
sekretów lub publicznych materiałów Sources.

**NEXT:** pobrać pełne repo i uruchomić `node tools/run-offline-tests.mjs`,
uzyskać i przejrzeć `backend/package-lock.json`, przeprowadzić
kontrolowane instalacje npm i oba emulatory; nadal wymagane manualne
IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex,
Android/WWW/PWA, E2E wydruku i deploy. **WP-07 nie jest DONE.**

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

## WP-07 — offline syntax sweep dla WWW i CommonJS (2026-10-28)

**WP-07 pozostaje PARTIAL.** Siódma grupa `node tools/run-offline-tests.mjs`
wykrywa teraz błędy składni nie tylko w `.mjs`, ale także w `.js` i
`.cjs`. Obejmuje `web/src`, `web/vite.config.js`,
`tools/firebase/certificate-parser.cjs` i lokalne `tests/*.cjs`,
obok istniejącego backendu, shared i importera Sources. Kluczowe pliki
są obowiązkowymi targetami; sprawdzanie przez `node --check`
**nie importuje** Firebase/Vite/GenAI, nie wykonuje przeglądanych skryptów
ani nie przekazuje potomkom tokenów operatora.

Faktyczne kontrole: Node.js 22.16.0 na lokalnie odtworzonych,
identycznych z blobami GitHub modułach/testach: **6/6 PASS**,
`node --check` **2/2 PASS**. Syntetyczne błędy w JS WWW i CJS
narzędzia zostały wykryte. **Nie wykonano** pełnej siedmioetapowej
macierzy na checkoutcie, `npm ci`, Firebase Admin/Rules Emulator,
Gradle ani usług live. Brakuje zatwierdzonego `backend/package-lock.json`.
IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex,
Android/WWW/PWA oraz wdrożenie wymagają ręcznego evidence.
GitHub Actions celowo pominięto (wyczerpany limit).
**NEXT:** pełny checkout, `node tools/run-offline-tests.mjs`,
zweryfikowany lockfile, root/backend `npm ci`, emulatory i manualne bramki.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — kontrola składni całego backendu bez instalowania SDK (2026-10-28)

**WP-07: PARTIAL.** Macierz offline ma teraz **7 etapów**. Nowe
`tools/check-offline-syntax.mjs` parsuje przez Node `--check` wszystkie
moduły `.mjs` w `backend/src`, `backend/scripts`,
`backend/emulator-tests`, `shared`, `tools` i
`tools/source-importer/src`. Wymaga obecności kluczowych plików,
nie importuje Firebase/GenAI i nie dziedziczy niezatwierdzonych zmiennych
środowiskowych w podprocesach. Umożliwia wychwycenie błędu składni
nawet wtedy, gdy instalacja zależności jest niedostępna.

Weryfikacja: natywne Node.js 22.16.0 na dokładnych czterech blobach
GitHub (**SHA zgodne**) — **15/15 PASS**, `node --check`
**4/4 PASS**. Na syntetycznym repo wszystkie siedem etapów:
**7/7 PASS**; przy celowym błędzie składni: **6/7** z raportem FAIL.
Były to lokalne fikstury, nie test całego checkoutu. Testy pełnego runnera dodano/zmieniono, ale nie
uruchomiono na pełnym repo; root/backend `npm ci`, Firebase Admin
i Rules Emulator, Gradle oraz live cloud również nie uruchomiono.
Nie zmieniono kontraktów v1, wersji npm, danych uczniów, Firestore/Room,
reguł, prywatnych źródeł PDF ani kluczy. GitHub Actions pominięto.

**NEXT:** pełny checkout, `node tools/run-offline-tests.mjs` (7 grup),
zatwierdzony `backend/package-lock.json`, root/backend `npm ci`,
oba emulatory, następnie ręczne IAM/billing/TTL/monitoring,
Auth/App Check/Gemini/Vertex, Android/WWW/PWA i wdrożenie.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — klucze uzasadnień dystraktorów (2026-10-28)

**PARTIAL.** Walidatory private answer key i pisarza Gemini odrzucają
nazwy pól prototypowych i prywatnych (`__proto__`, `sourceText`),
niewidoczne znaki oraz duplikaty `A/a` lub `A/Ａ` po NFKC.
Przed poprawką 5 błędnych map przechodziło, po poprawce 18/18
izolowanych prób V8 PASS. Regresje Node dodane, ale pełnego
checkoutu i macierzy nie uruchomiono (DNS GitHub). Bez zmian
kontraktu v1, scoringu, zależności, Firestore/Room/Rules
i prywatnych Sources/PDF. GitHub Actions pominięto (limit).
Wymagane: zatwierdzony `backend/package-lock.json`, root/backend
`npm ci`, oba Firebase Emulatory, manualne IAM/billing/TTL/monitoring,
Auth/App Check/Vertex/Gemini, Android/WWW/PWA i deploy.
**NEXT:** pełny checkout, macierz offline, przegląd lockfile, instalacje
i emulatory, następnie manualny odbiór. **WP-07 nadal PARTIAL.**
Dokument: `backend/PRIVATE_REASON_KEYS_WP07.md`.

---

## WP-07 — spójny werdykt niezależnej weryfikacji w partiach (2026-10-28)

**PARTIAL.** Adapter Gemini odrzuca od razu `qualityPassed: true`,
jeżeli choć jedna odpowiedź ma `mathChecked` albo `visualGrounded`
inne niż `true`. Wcześniej taki sprzeczny wynik przechodził do
kolejnej, płatnej partii weryfikatora; dopiero rdzeń odrzucał arkusz.
Werdykt negatywny nadal zatrzymuje dalsze partie. Nie zmieniono
kontraktów, modeli, Firebase, klientów ani prywatnego answer key.
Odtworzono błąd na oryginalnym adapterze (2 wywołania mimo fałszywej
kontroli), przetestowano helper natywnie (Node 22, 4/4 PASS,
2/2 składnia), a zmieniony adapter w V8 z mockiem modelu
odrzucił dwa przypadki po pierwszej partii; poprawny nadal działa.
Pełne testy integracyjne (dodane do repo) pozostają niewykonane
na kompletnym checkoutcie, podobnie jak npm ci i oba emulatory.
Brakuje zatwierdzonego backend/package-lock.json. Manualne bramki
IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex/Android/WWW
i wdrożenie bez zmian. GitHub Actions pominięto (limit).
Dokument: `backend/VERIFIER_CHECK_CONSISTENCY_WP07.md`.
**NEXT:** pełny odbiór WP-07, nie oznaczać DONE.

---

## WP-07 — zgodność matematycznych opcji na granicy PublicTest (2026-10-28)

**WP-07: PARTIAL.** Wspólny walidator `shared/public-visible-text-guard.mjs`
traktował `x²` i `x2` albo `H₂O` i `H2O` jako zduplikowane warianty
z powodu NFKC, choć backend poprawnie uznawał je za inne. Korekta
NFC + folding wyłącznie pełnoszerokich znaków ASCII zachowuje matematykę
i nadal odrzuca aliasy `5/５`, duplikaty po spacjach/case/znakach
niewidocznych oraz niekanoniczne ID (dla ID nadal NFKC). Bez zmian
PublicTest/PrivateAnswerKey v1, punktacji klienta, Firestore/Room/Rules,
zależności, uprawnień, danych dzieci i prywatnych Sources/PDF.

**Faktyczne kontrole:** Node.js 22.16.0, lokalnie odtworzone identyczne
bloby modułu i testów: `node --test` **7/7 PASS**,
`node --check` **3/3 PASS**; przed zmianą pięć
poprawnych par błędnie uznawano za duplikaty (sondy V8). Nowy test
integracyjny w `shared/generator-protocol.test.mjs` zapisano,
**nie uruchomiono** na pełnym checkoutcie. Brak pełnej macierzy offline,
zaufanego `backend/package-lock.json`, `npm ci`,
Firebase Admin/Rules Emulator, Gradle, live Auth/App Check/Vertex/Gemini,
IAM/billing/TTL/monitoringu, odbioru Android/WWW/PWA i wdrożenia.
Actions celowo pominięto (limit). **NEXT:** pełny checkout,
`node tools/run-offline-tests.mjs`,
audyt lockfile, instalacje, oba emulatory i ręczne bramki.
**Nie oznaczać całego WP-07 DONE.**

---

## WP-07 — zgodna suma wag formatów odpowiedzi w zatwierdzonym ReferenceProfile (2026-10-28)

**WP-07: PARTIAL.** Agregator WP-05 przypisuje dokładnie jeden answerFormat do każdego pytania źródłowego. Serwer sprawdzał nazwy i zakres wag 0..1, ale akceptował sumy wag answerFormats równe 0, 0.5 lub 1.8. Teraz, jeśli profil zawiera opcjonalne featureDistributions, jego mapa answerFormats musi być niepusta i sumować się do 1 z tolerancją zaokrąglenia sześciomiejscowego zależną od liczby etykiet. Rodziny wieloetykietowe skills, mechanisms, visualElements **nie mają** wymogu sumy 1. Bez featureDistributions starsze profile zachowują dotychczasowy tryb.

**Faktycznie wykonano:** Node.js 22.16.0: regresje z nowego pliku testu przed poprawką 1/3 PASS (dwa ujawnione problemy), po poprawce **3/3 PASS**, kontrole składni **2/2 PASS**, odtworzony oryginalny moduł był identyczny z GitHub blob SHA. Nie uruchomiono pełnego checkoutu, całej macierzy offline, npm ci, Firebase Admin/Rules Emulator, Gradle ani rzeczywistych usług; GitHub Actions celowo pominięto (limit).

Bez zmian JSON Schema/PublicTest/PrivateAnswerKey v1, zależności, Android/WWW, Room/Firestore Rules, danych dzieci i prywatnych Sources/PDF. Nieprzystające, zatwierdzone profile wymagają przeglądu i ponownego zatwierdzenia przez administratora; nie migruj ich automatycznie. Nadal brakuje zatwierdzonego backend/package-lock.json i manualnych dowodów IAM/billing/TTL/monitoring/Auth/App Check/Vertex/Gemini/klientów oraz wdrożenia. NEXT: pełny checkout, node tools/run-offline-tests.mjs, audyt backend lockfile, kontrolowane npm ci, emulatory i manualne bramki. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — odrzucanie znaczników i piktogramów w nowych odpowiedziach numeric (2026-10-28)

**WP-07 pozostaje PARTIAL.** Wspólny preflight nowego klucza liczbowego i niezależnej weryfikacji nie uznaje już odpowiedzi zaczynających się od liczby, ale zawierających znaczniki HTML, delimitery kodu, atrybutowe `@`/`#` lub piktogramy; wcześniej np. `5<iframe>`, `5@admin`, `5#1`, `5😀` oraz `5\\frac{1}{2}` przechodziły kontrolę zawartości. Poprawne zapisy `5 cm`, `5 jabłek`, `1/2`, `(2,3)`, `√(π)` i `π+e` pozostają dopuszczalne. To leksykalna bramka jakości, **nie** parser matematyki ani mechanizm neutralizacji HTML; samo wykrycie nie gwarantuje poprawności odpowiedzi.

**Faktyczne kontrole:** Node.js 22.16.0, natywne `node --test backend/test/numeric-markup-boundary.test.mjs` na zgodnej kopii modułu i testu: **2/2 PASS**; `node --check` obu plików: **2/2 PASS**; izolowane próby V8: 11 niepoprawnych odrzuconych, 18 poprawnych zachowanych. Nie wykonywano kompletnej macierzy na pełnym checkoutcie (DNS GitHub), `npm ci`, Firebase Admin/Rules Emulator, Gradle, usług live ani GitHub Actions (wyczerpany limit). Nadal brak zatwierdzonego `backend/package-lock.json` i ręcznych odbiorów IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex oraz Android/WWW/PWA i deploy.

Bez zmian istniejącej punktacji, kontraktów PublicTest/PrivateAnswerKey v1, Firestore/Room/Rules, danych dzieci, zależności i prywatnych Sources/PDF. **NEXT:** pełny checkout, `node tools/run-offline-tests.mjs`, zaufany backend lockfile i kontrolowane `npm ci`, oba emulatory oraz manualne bramki. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — preflight NODE_ENV/NODE_PATH dla instalacji npm (2026-10-28)

**WP-07: PARTIAL.** `tools/npm-execution-guard.mjs` odrzuca teraz
niepuste `NODE_ENV` i `NODE_PATH` (również inne warianty wielkości
liter). Zapobiega niejawnej zmianie trybu zależności npm ci
(`NODE_ENV=production` pomija root devDependencies / Firebase CLI)
oraz odziedziczeniu alternatywnej ścieżki modułów przez skrypty Node.
Puste wartości są dozwolone; wcześniejsze kontrole npm config,
Node loader/TLS i lokalnych `.npmrc` pozostają aktywne.
Bez zmian w produkcyjnych pakietach, zależnościach, schematach,
Firestore/Room/Rules, klientach, sekretach i prywatnych Sources/PDF.

**Rzeczywiste testy:** Node.js 22.16.0 na dokładnych kopiach
zmienionego modułu i testu: przed poprawką **9/11 PASS** (odtworzono
oba błędy); po poprawce **11/11 PASS**, składnia **2/2 PASS**.
`NODE_ENV=production npm config get omit` zwrócił `dev`.
Nie wykonano kompletnej macierzy offline, root/backend `npm ci`,
Firebase Admin/Rules Emulator, Gradle ani live Gemini/Vertex.
Actions celowo pominięto (limit). Brak zatwierdzonego
`backend/package-lock.json`; manualne IAM/billing/TTL/monitoring,
Auth/App Check, Android/WWW/PWA i deploy nadal wymagane.

**NEXT:** odzyskać pełny checkout, wykonać `node
tools/run-offline-tests.mjs`, przygotować i zatwierdzić backendowy
lockfile, przeprowadzić kontrolowane npm ci i Firebase Emulator,
następnie manualne bramki. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — minimalne środowisko dla testów offline (2026-10-28)

**WP-07 nadal PARTIAL.** Sześć procesów uruchamianych przez `tools/run-offline-tests.mjs`
otrzymuje teraz tylko jawnie dopuszczone ustawienia systemu/locale/Java/terminala.
Dotychczas usuwano jedynie `NODE_*`, pozostawiając np. `NPM_TOKEN`,
`GH_TOKEN`, `OPENAI_API_KEY`, `npm_config_*` i ustawienia cloud/proxy.
Nowa bramka nie przekazuje tych danych ani HOME/USERPROFILE; wykrywa kolizje
wielkości liter w kluczach hosta. Jest to ograniczenie kontekstu
podprocesów, a NIE sandbox sieciowy/plikowy ani gwarancja bezpieczeństwa
kodu testów. Nie zmieniono produkcyjnego backendu, zależności, kontraktów,
Firestore/Room, reguł, danych dzieci ani prywatnych Sources/PDF.

**Rzeczywiste testy:** Node.js 22.16.0, samodzielny moduł i test
`tools/offline-environment.*.mjs`: **4/4 PASS**, składnia **2/2 PASS**,
w tym rzeczywisty proces potomny bez syntetycznych sekretów.
Integracja z macierzą i regresjami runnera została zapisana, ale
**nie została uruchomiona na pełnym checkoutcie** (DNS GitHub).
Nie wykonano `npm ci`, Firebase Admin/Rules Emulator, Gradle,
usług live ani Actions (limit). Brakuje zatwierdzonego
`backend/package-lock.json`; manualne IAM/billing/TTL/monitoring,
Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie są otwarte.

**NEXT:** pełny checkout, `node tools/run-offline-tests.mjs`,
przegląd i zatwierdzenie backendowego lockfile, root/backend `npm ci`,
oba emulatory i manualne bramki. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — izolacja ustawień NODE_* w procesach testów offline (2026-10-28)

**WP-07 PARTIAL.** `tools/run-offline-tests.mjs` przekazywał wcześniej do
podprocesów wszystkie zmienne procesu nadrzędnego poza `NODE_TEST_CONTEXT`.
Odziedziczone `NODE_OPTIONS` (np. `--require`) mogło uruchomić dodatkowy kod
przed każdym testem, zaś `NODE_ENV` lub `NODE_PATH` zmieniały zachowanie.
Teraz każde z sześciu poleceń macierzy otrzymuje kopię środowiska pozbawioną
wszystkich zmiennych zaczynających się od `NODE_` (bez względu na wielkość
liter). Nie zmienia to procesu nadrzędnego, PATH ani zależności pakietów.
Nie jest to sandbox i nie cofa kodu uruchomionego już przy starcie nadrzędnego
Node. Nie zastępuje przeglądu skryptów testowych.

**Faktycznie wykonano:** na lokalnie odtworzonym module runnera i
wydzielonych dwóch nowych testach Node.js 22.16.0: **2/2 PASS**, w tym
rzeczywisty proces potomny ze sztucznym `NODE_OPTIONS=--require`, który
nie wykonał testowego hooka; `node --check` obu plików **2/2 PASS**.
Pełna macierz `node tools/run-offline-tests.mjs` i istniejąca kompletna
suita runnera na checkoutcie pozostają **nieuruchomione**: lokalny DNS
GitHub nie działał. Brak zatwierdzonego `backend/package-lock.json`,
root/backend `npm ci`, Firestore Admin/Rules Emulator i ręcznych odbiorów
IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex,
Android/WWW/PWA oraz deploy. Actions celowo nie uruchomiono (limit).

**NEXT:** pełny checkout, pełna offline matrix i test runnera,
zweryfikowany backend lockfile, kontrolowane instalacje i oba emulatory,
a następnie ręczne bramki. Nie oznaczać WP-07 DONE.

---

## WP-07 — niewidoczne znaki w nowym kluczu numeric (2026-10-28)

**WP-07 PARTIAL.** Klucz odpowiedzi nowego pytania numerycznego i blind
verifier odrzucają niedrukowalne C0/C1/DEL oraz Unicode
Default_Ignorable_Code_Point, np. U+200B, U+2060, U+FE0F i znaczniki bidi.
Wcześniej para identycznych niewidocznych ciągów mogła przejść
weryfikację mimo braku zgodności z deterministycznym skorerem Android/WWW.
TAB/LF/CR, zwykłe jednostki, symbole i matematyczne indeksy pozostają
dopuszczalne. Brak zmian historycznej punktacji, PublicTest/PrivateAnswerKey
v1, Room/Firestore/Rules, zależności, danych dzieci, prywatnych Sources/PDF.

**Faktyczne testy:** Node.js 22.16.0 na odtworzonym podzbiorze helpera
i jego testów: **9/9 PASS** (przed poprawką 8/9), **2/2** kontrole
`node --check` PASS. Dodatkowo na dokładnym kodzie odczytanym z GitHub
sondy JavaScript V8: 10/10 ukrytych wejść odrzuconych, 10/10 zwykłych
zaakceptowanych. Regresje integracyjne writer/blind verifier
**zapisane, nieuruchomione** na pełnym checkoutcie.
Nie uruchomiono `node tools/run-offline-tests.mjs`, `npm ci`,
Firebase Admin/Rules Emulator, Gradle, usług live ani Actions (limit).
Brak zatwierdzonego `backend/package-lock.json` i manualnych odbiorów.

**NEXT:** pełny checkout i macierz offline, zweryfikowany backend lockfile,
instalacje npm, oba emulatory, manualne IAM/billing/TTL/monitoring,
Auth/App Check, Gemini/Vertex oraz Android/WWW/PWA i deploy.
**Nie oznaczać całego WP-07 DONE.** Szczegóły:
`backend/NUMERIC_CONTENT_WP07.md`.

---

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

## WP-07 — błędne operatory wewnątrz odpowiedzi numeric (2026-10-28)

**WP-07 PARTIAL.** Dla NOWYCH pytań liczbowych backend odrzuca
niedozwolone połączenia operatorów (np. `5*/2`, `5//2`,
`5==2`) oraz zwykłe słowa po operatorze (`5+owoc`).
Kontrola obowiązuje w walidacji prywatnego klucza writera
i w niezależnym blind verifier, który nie otrzymuje klucza.
Dopuszczalne są m.in. znaki jednoargumentowe (`5+-2`, `5/-2`),
symbole (`5+π`, `5+x`), funkcje (`2+sin(1)`), jednostki
i współrzędne. To ostrożna analiza leksykalna, NIE parser ani
dowód poprawności matematycznej. Historyczny scoring Android/WWW,
kontrakty, schematy, Firestore/Room, zależności, prywatne Sources/PDF
i uprawnienia nie zostały zmienione.

**Faktyczne kontrole:** odtworzono 2 regresje na starym helperze
(1/3 PASS), a na poprawionym module i odtworzonych testach
uruchomiono natywny Node.js 22.16.0: **12/12 PASS** oraz
**4/4 node --check PASS**. Integracyjne testy writer/verifier
dodano, lecz nie uruchomiono ich na pełnym checkoutcie.
Repozytorium pozostaje nieosiągalne z lokalnego środowiska (DNS).
Nie uruchomiono pełnej macierzy, `npm ci`, Firebase Emulator,
Gradle, live Gemini/Vertex ani GitHub Actions (limit).
Nie zatwierdzono backend/package-lock.json; ręczne bramki nadal otwarte.
Dokument: `backend/NUMERIC_CONTENT_WP07.md`.

**NEXT:** pełny checkout, `node tools/run-offline-tests.mjs`,
zaufany backend lockfile i root/backend `npm ci`, oba emulatory,
manualne IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex
oraz Android/WWW/PWA. **WP-07 nie jest DONE.**

---

## WP-07 — minimalne środowisko procesów Firebase Emulator (2026-10-28)

**WP-07 PARTIAL.** Dotychczasowe lokalne emulatory działały na projektach demo
i w osobnym HOME, ale przejmowały dowolne pozostałe zmienne operatora
(np. NPM_TOKEN, NODE_OPTIONS, npm_config_*, nieznane sekrety lub proxy).
Oba procesy emulatorowe otrzymują teraz wyłącznie jawną listę ustawień
systemu/Java/locale/terminala, trzy identyfikatory projektu demo i
izolowane HOME/XDG/CloudSDK. Nie dziedziczą tokenów ani przełączników
wpływających na wykonanie kodu Node. Kolizje host-key różniące się
wielkością liter są odrzucane. Etapy offline/npm nadal wykorzystują
własne, niezależnie kontrolowane środowisko. Bez zmian w chmurze,
klientach, schematach, zależnościach i prywatnych Sources/PDF.

**Wykonano:** natywne Node.js 22.16.0 na dwóch nowych plikach o
blob SHA zgodnych z GitHub: **5/5 PASS** oraz **2/2 node --check PASS**.
Testy runnera i jego macierz offline są zaktualizowane, lecz nie
uruchomione natywnie na pełnym checkoutcie. GitHub Actions pominięto
(limit). Brak zatwierdzonego backend/package-lock.json, pełnej
macierzy, root/backend npm ci, rzeczywistych emulatorów i ręcznych
odbiorów IAM, billing, TTL, monitoringu, Auth/App Check, Gemini/Vertex
i Android/WWW/PWA. Proxy i niestandardowe ustawienia środowiska nie
przechodzą automatycznie — mogą wymagać przygotowania emulatora z
wyprzedzeniem. PATH/Java i ruch sieciowy nie są sandboxowane.
Dokument: backend/LOCAL_ACCEPTANCE_WP07.md.

**NEXT:** pełny checkout i node tools/run-offline-tests.mjs,
audyt backend/package-lock.json, kontrolowane npm ci, oba Firebase
Emulatory i manualne bramki. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — niedokończony operator na końcu odpowiedzi numeric (2026-10-28)

**WP-07 PARTIAL.** Dla NOWO generowanych pytań typu `numeric`
klucz odpowiedzi i niezależny blind verifier nie uznają już zgodnych
tekstowo, ale niedokończonych wyrażeń, np. `5+`, `5/`, `2^`,
`x=5=` lub `(2,3)+`. Kontrola odrzuca końcowe operatory
arytmetyczne i znaki dzielenia/mnożenia; nie interpretuje całej
matematyki. Zachowano kompletne działania, ułamki, stosunki,
przypisania, współrzędne, jednostki i zapis `10.`.
Nie zmieniono klientowego legacy scorera, schematów, profili,
Firestore Rules, Room, zależności ani prywatnych Sources/PDF.

**Rzeczywiście wykonano:** odtworzenie błędu w poprzednim helperze
(1/2 nowe testy PASS), następnie natywny Node.js 22.16.0
**9/9 PASS** dla poprzednich i nowych testów helpera, składnia
**2/2 PASS**. Dwa testy integracyjne writer/verifier zostały
zapisane, lecz nie wykonano ich na pełnym checkoutcie.
Pełna macierz offline, backend lockfile, `npm ci`,
Firebase Admin/Rules Emulator, Gradle, Gemini/Vertex live
i manualne bramki pozostają niewykonane; Actions pominięto (limit).

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`;
zaufany `backend/package-lock.json`, root/backend `npm ci`
i oba emulatory; później IAM, billing, TTL, monitoring, Auth/App Check,
Gemini/Vertex, Android/WWW/PWA i wdrożenie. **Nie oznaczać DONE.**
Dokument: `backend/NUMERIC_CONTENT_WP07.md`.

---

## WP-07 — niedomknięte nawiasy w odpowiedziach numeric (2026-10-28)

**WP-07 PARTIAL.** Dotychczasowy leksykalny filtr odpowiedzi numerycznej
przyjmował niedomknięte (2,3 lub [2,3 i nadmiarowe nawiasy,
ponieważ do zatwierdzenia wystarczał początek z cyfrą. Nowy helper
odrzuca niedomknięte i źle zagnieżdżone pary () / [],
zarówno dla prywatnego klucza nowego arkusza, jak i odpowiedzi
niezależnego weryfikatora. Zachowane są współrzędne (2,3),
przedziały [1,2], proste wyrażenia z poprawnymi nawiasami
oraz dotychczasowy historyczny scoring. To tylko kontrola leksykalna,
nie parser arytmetyczny ani dowód matematycznej poprawności.

**Wykonano:** natywne Node.js 22.16.0 na dokładnych bajtach helpera
i testu (Git blob SHA zweryfikowane): **7/7 PASS** oraz **2/2**
kontrole node --check PASS. Wcześniejszy helper przepuszczał (2,3
bez nawiasu zamykającego. Zapisano dodatkowe regresje writer/blind
verifier, ale **nie uruchomiono** ich na pełnym checkoutcie. Brak
backend/package-lock.json, npm ci, pełnej macierzy offline, emulatorów
Firebase, live Gemini/Vertex, Gradle i odbioru Android/WWW/PWA.
GitHub Actions świadomie pominięte (limit). Bez zmian zależności,
kontraktów, Room, Firestore Rules, prywatnych Sources/PDF i sekretów.
Dokument: backend/NUMERIC_CONTENT_WP07.md.

**NEXT:** pełny checkout i offline matrix; zatwierdzony backend lockfile,
kontrolowane instalacje i Admin/Rules Emulator, następnie ręczne
IAM/billing/TTL/monitoring/Auth/App Check/Vertex oraz E2E klientów.
**WP-07 nie jest DONE.**

---

## WP-07 — cyfry ukryte w tekście nie potwierdzają odpowiedzi numeric (2026-10-28)

**WP-07 PARTIAL.** Nowy generator odrzuca odpowiedzi typu `owoc5`,
`wynik to 2` czy `abc=5` jako prywatny klucz `numeric` oraz jako
zgodną odpowiedź blind verifier, mimo że historyczny skorer porównywał
identyczne teksty. Wymagana jest liczba lub prosty zapis matematyczny na
początku albo przypisanie jednej zmiennej (np. `x=5`). Zachowano
ułamki, współrzędne, pierwiastki, stałe i jednostki. Jest to tylko
konserwatywny filtr leksykalny, nie dowód poprawności matematycznej.
Bez zmiany historycznej punktacji, zależności, schematów, Room,
Firestore Rules, uprawnień i prywatnych Sources/PDF.

**Wykonano:** natywny Node.js 22.16.0 na dokładnych kopiach helpera
i testu: 4/5 PASS przed zmianą (nowa regresja FAIL), **5/5 PASS** po,
`node --check` **2/2 PASS**; blob SHA zgodne z GitHub. Dodano testy
integracyjne writera i blind verifier, **nie wykonano** ich na pełnym
checkoutcie. Brak `npm ci`, pełnej macierzy offline, emulatorów,
live Gemini/Vertex oraz ręcznej akceptacji; GitHub Actions pominięto
(limit). Dokument: `backend/NUMERIC_CONTENT_WP07.md`.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
zweryfikowany `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator i ręczne IAM/billing/TTL/monitoring,
Auth/App Check, Android/WWW/PWA oraz wdrożenie.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — odpowiedzi numeric wymagają wartości liczbowej (2026-10-28)

**WP-07 PARTIAL.** Writer nie przyjmuje słownego `owoc` jako
prywatnego klucza pytania `numeric`; blind verifier nie uznaje
`owoc`/`OWOC` za poprawne wyłącznie dlatego, że stary scorer
traktuje je jako ten sam tekst. Wymagana jest cyfra albo samodzielna
stała symboliczna. Bez zmian historycznej punktacji, schematów,
Firebase/Room, zależności oraz prywatnych źródeł.

Wykonano: natywne testy nowego helpera Node.js 22.16.0 **3/3 PASS**,
jego `node --check` **2/2 PASS** i ukierunkowane izolowane próby V8.
Testy integracyjne dodano, **nie uruchomiono** na pełnym checkoutcie.
Nie przeprowadzono pełnej macierzy offline, `npm ci`, emulatorów,
rzeczywistych Gemini/Vertex/Auth/App Check i manualnej akceptacji;
GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
audyt `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator, następnie ręczne IAM/billing/TTL/
monitoring/klienci Android/WWW/PWA/deploy.
Dokument: `backend/NUMERIC_CONTENT_WP07.md`.
**Nie oznaczać WP-07 jako DONE.**

---

## WP-07 — jawna jednostka w nowej weryfikacji odpowiedzi (2026-10-28)

**WP-07 PARTIAL.** Legacy skorer uznaje `5 cm` i `5` za odpowiedzi
równoważne przy brakującej jednostce. Generator nowych arkuszy
nie może używać tego skrótu jako dowodu matematycznej poprawności:
blind verifier (numeric i single_choice) oraz guard nowego
prywatnego klucza single_choice odrzucają zapis, w którym tylko jedna
z dwóch rozpoznanych liczb ma jednostkę. Nadal działają
`5 cm`/`5cm`, `5 PLN`/`5 zł` i opcje po ID. Nie zmieniono
historycznego scoringu, Android/WWW, kontraktów v1, Firestore, Room,
zależności ani prywatnych Sources/PDF.

**Kontrole:** poprzedni main przyjmował trzy błędne przypadki,
kandydat odrzuca je. Node.js 22.16.0: 3/3 natywne testy helpera
i 2/2 jego kontrole składni PASS; 34/34 ukierunkowane callbacki
testowe PASS na źródłach GitHub w izolowanym V8 (nie jest to pełny
node:test na checkoutcie). Pełnej macierzy offline, npm ci,
Firebase Emulator, SDK/live, Android/WWW i manual evidence nie wykonano;
Actions pominięto (limit). Dokument:
`backend/UNIT_PRESENCE_WP07.md`.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
audyt `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator, manualny odbiór IAM/billing/TTL/
monitoring/Auth/App Check/Gemini/Vertex/Android/WWW/PWA/deploy.
**Nie oznaczać WP-07 jako DONE.**

---

## WP-07 — obsługa wyłącznie jawnych formatów przez blind verifier (2026-10-28)

**WP-07 PARTIAL.** Weryfikator poprzednio uznawał identyczne teksty za
zgodne także dla brakującego lub nieznanego `formatId` (domyślna
gałąź `switch`). Teraz `short_text` i `open_reasoning` mają
jawną ścieżkę porównania; pozostałe nieobsługiwane formaty kończą się
`false`. Nie zmieniono kontraktów v1, Firestore/Room, punktacji,
uprawnień, zależności ani prywatnych Sources/PDF.

**Weryfikacja:** przed poprawką 6/15, po poprawce **15/15 PASS**
w izolowanym V8 na kodzie z GitHub; zależności modułu były stubowane.
Nową regresję Node zapisano, lecz nie uruchomiono na pełnym checkoutcie.
Nie wykonano `npm ci`, Firebase Emulator, live Gemini/Vertex, Gradle
ani odbioru Android/WWW/PWA. Actions pominięto (limit).
Szczegóły: `backend/UNSUPPORTED_VERIFIER_FORMAT_WP07.md`.

**NEXT:** pełna macierz offline na checkoutcie, zweryfikowany
`backend/package-lock.json`, root/backend `npm ci`, oba emulatory,
a następnie manualne IAM/billing/TTL/monitoring, Auth/App Check,
Gemini/Vertex, Android/WWW/PWA i wdrożenie. Nie oznaczać WP-07 DONE.

---

## WP-07 — naprawa regresji izolacji HOME w lokalnym runnerze (2026-10-28)

**WP-07 PARTIAL.** Pełny test integracyjny `tools/verify-wp07-local.test.mjs`
nadal oczekiwał dziedziczonego HOME i zakazywał `CLOUDSDK_CONFIG`,
chociaż podpakiet z PR #162 izoluje oba procesy Firebase Emulator
w osobnych tymczasowych katalogach. Przez ten nieaktualny test
lokalna macierz offline nie mogła być zielona. Poprawiono asercje:
HOME i USERPROFILE wskazują izolowany katalog, ścieżki gcloud/XDG
są odseparowane, odziedziczone sekrety i cele chmurowe są odrzucane,
oba katalogi są różne i po zakończeniu usunięte. Bez zmian w kodzie
produkcyjnym, pakietach npm, Firestore, Android, WWW, Sources/PDF
oraz kontraktach danych.

**Faktycznie wykonane:** Node.js 22.16.0 na czterech plikach
odtworzonych bajtowo z GitHub (SHA zweryfikowane): przed poprawką
`node --test tools/verify-wp07-local.test.mjs` **10/11 PASS**
(jedna fałszywa regresja); po poprawce **11/11 PASS**.
`node --check` czterech plików **4/4 PASS**. Wykonano tylko tę
ukierunkowaną suitę na identycznych plikach, **nie** pełną macierz
`node tools/run-offline-tests.mjs` na checkoutcie. Nie uruchomiono
`npm ci`, prawdziwych emulatorów, SDK/Vertex live, Gradle ani
GitHub Actions (limit). Odbiór ręczny nie został potwierdzony.

**NEXT:** pełny checkout i macierz offline, audyt oraz zatwierdzenie
`backend/package-lock.json`, root/backend `npm ci`, oba emulatory;
następnie IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex,
Android/WWW/PWA i wdrożenie. **Nie oznaczać WP-07 DONE.**
Dokument: `backend/LOCAL_ACCEPTANCE_WP07.md`.

---

## WP-07 — przypięcie poleceń Firebase Emulator (2026-10-28)

**WP-07 PARTIAL.** Po izolacji zmiennych i HOME runner lokalnego odbioru
weryfikuje również rzeczywiste argumenty obu poleceń Firebase CLI.
Akceptowane są wyłącznie dwa znane wywołania `npx --no-install firebase
emulators:exec --only firestore` z właściwym projektem `demo-*` i
odpowiednim skryptem testowym. Zmienione `--project`, powtórzone flagi,
inny podproces, deploy i próba instalowania CLI są odrzucane przed spawn.
Komunikat nie wypisuje argumentów potencjalnie zawierających sekrety.

**Faktycznie wykonano:** Node.js 22.16.0, nowe testy helpera **6/6 PASS**,
kontrole składni helpera i testu **2/2 PASS**. Dodano test integracyjny
runnera i włączono helper do macierzy offline; bez pełnego checkoutu nie
uruchomiono tych integracji natywnie. Nie wykonano `npm ci`, rzeczywistych
emulatorów, live SDK, Android/WWW/PWA ani Actions (limit). Bez zmian
zależności, schematów, Rules, Room, sekretów i Sources/PDF.

**NEXT:** kompletny checkout i macierz offline, zweryfikowany
`backend/package-lock.json`, kontrolowane root/backend `npm ci`, Admin/Rules
Emulator, manualne IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex,
integracja klientów i wdrożenie. Szczegóły: `backend/LOCAL_ACCEPTANCE_WP07.md`.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — izolacja plikowych poświadczeń podczas testów emulatorów (2026-10-28)

**WP-07 PARTIAL.** Poprzedni runner izolował zmienne chmurowe, ale pozostawiał HOME i pliki ADC/Firebase CLI/gcloud operatora. Każda z dwóch bramek demonstracyjnych używa teraz osobnego tymczasowego HOME oraz USERPROFILE/APPDATA/LOCALAPPDATA/XDG_CONFIG_HOME/XDG_CACHE_HOME/CLOUDSDK_CONFIG. Folder jest usuwany także po błędzie. Kroki offline i npm zachowują normalny HOME. Projekt emulatora pozostaje przypięty do demo-*; nie jest to sandbox sieciowy ani dowód rzeczywistego Firebase SDK.

**Wykonano:** Node.js 22.16.0 na nowym module i jego teście: **3/3 PASS**, **2/2 PASS** kontrole składni. Test obejmuje os.homedir() w rzeczywistym procesie potomnym, syntetyczny plik ADC, izolację ścieżek i cleanup po wyjątku. Integracyjne regresje runnera dodane, lecz nie wykonano ich natywnie na pełnym checkoutcie. Brak npm registry/DNS i backend/package-lock.json; nie wykonano pełnej macierzy, npm ci, emulatorów, usług live, Android/WWW ani Actions (limit).

**NEXT:** pełny checkout/offline matrix, utworzenie i audyt backend/package-lock.json, kontrolowane root/backend npm ci i Firebase Admin/Rules Emulator; manualne IAM, billing, TTL, monitoring, Auth/App Check, Gemini/Vertex, odbiór klientów i deploy. Izolowany HOME może wymagać ponownego przygotowania cache emulatora. Dokument: backend/LOCAL_ACCEPTANCE_WP07.md. WP-07 nie jest DONE.

---

## WP-07 — izolacja zmiennych środowiska emulatora (2026-10-28)

**WP-07: PARTIAL.** Runner odbioru przed procesami Firebase Emulator
usuwa odziedziczone identyfikatory projektów, konfiguracje Firestore,
poświadczenia Firebase/gcloud, ustawienia App Check i Gemini/Vertex,
również w zapisie małymi literami. Jawnie przypina `GCLOUD_PROJECT`,
`GOOGLE_CLOUD_PROJECT` i `GCP_PROJECT` do oddzielnych projektów
`demo-*` i odmawia kroku emulatorowego z innym projektem.
Wcześniej usuwane były tylko cztery konkretne zmienne. Nie zmieniono
schematów, Firebase Rules, Room, kontraktów, zależności ani Sources/PDF.

**Wykonano:** Node.js 22.16.0 na dokładnie odtworzonych plikach
`tools/verify-wp07-local.mjs` i jego testu: 7/9 przed naprawą
(nowe regresje FAIL), **9/9 PASS** po zmianie i **2/2 PASS**
kontrole składni. Git blob SHA testowanych plików potwierdzony.
**Nie wykonano** pełnego checkoutu, macierzy offline, `npm ci`,
Firestore Admin/Rules Emulator, usług live ani Android/WWW.
Actions celowo pominięto. Izolacja env nie dowodzi braku
lokalnych poświadczeń ADC i innych źródeł konfiguracji.

**NEXT:** kompletny checkout i macierz offline, zaufany
`backend/package-lock.json`, audyt i instalacje root/backend,
oba emulatory, a następnie ręczne IAM/billing/TTL/monitoring,
Auth/App Check, Gemini/Vertex, Android/WWW/PWA i deploy.
Dokument: `backend/LOCAL_ACCEPTANCE_WP07.md`.
**WP-07 nie jest DONE.**

---

## WP-07 — jednoznaczne spacje w odpowiedziach niezależnego weryfikatora OMJ (2026-10-27)

**WP-07 PARTIAL.** Parser decyzji T/N niezależnego weryfikatora pozwala
teraz na trzy jawnie oznaczone `a:T b:N c:T` rozdzielone spacją, oprócz
dotychczasowych przecinków i średników. Jest to zgodne z parserem obecnego
Androida. Odrzuca sklejenie tokenów, duplikaty, brakujące identyfikatory,
dodatkowe odpowiedzi oraz śmieci po trzeciej decyzji. Backend nadal
nie pokazuje verifierowi prywatnego klucza; schemat PrivateAnswerKey,
punktacja, Room, Firestore i kontrakty nie zostały zmienione.

**Weryfikacja:** błąd odtworzony (2/3 testów przed poprawką),
Node.js 22.16.0 na odtworzonym parserze: **5/5 PASS**,
`node --check` PASS. Blob produkcyjny ma identyczny SHA co
natywnie testowany plik. Pełne nowe testy repozytorium oraz
`node tools/run-offline-tests.mjs` **nie wykonane**; Actions pominięte.
Dokument: `backend/OMJ_WHITESPACE_VERIFIER_WP07.md`.

**NEXT:** pełna macierz offline na checkoutcie, zaufany
`backend/package-lock.json`, kontrolowane npm ci, Firebase Admin/Rules
Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check,
Gemini/Vertex, Android/WWW/PWA i wdrożenie. **Nie oznaczać DONE.**

---

## WP-07 — nie utożsamiać 5% i 5 w nowym generatorze (2026-10-27)

**WP-07 PARTIAL.** Historyczny skorer Android i shared traktuje brak
jednostki jako dopuszczalny także przy procencie, przez co `5%` jest
równoważne `5`; matematycznie to różne wartości. Nowa bramka backendu
odrzuca procentowy klucz w `numeric`, natomiast `single_choice`
nadal dopuszcza procentowe opcje z jednoznacznym kluczem ID lub zapisem
procentowym. Weryfikator niezależny nie akceptuje jednostkowego `5`
zamiast `5%`. Zachowana jest odmowa generowania pary `5` / `5%`
w jednym single_choice wobec obecnej punktacji klientów.
Bez zmiany schematów v1, Room, Firestore, zależności, Scores, Sources/PDF
ani sekretów. Wersjonowanie nowej punktacji klientów pozostaje osobne.

**Rzeczywista weryfikacja:** odtworzenie błędu w starym kodzie,
3/3 natywne testy Node nowego helpera i 2/2 składnia na lokalnym podzbiorze;
ukierunkowane próby V8 zmodyfikowanych modułów przeprowadzono izolowanie.
Nowe regresje integracyjne zapisano, lecz nie uruchomiono na pełnym checkoutcie;
Actions celowo pominięto (limit).

**NEXT:** pełna macierz offline na checkoutcie, zaufany
`backend/package-lock.json`, kontrolowane npm ci, Firebase Admin/Rules
Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex
oraz Android/WWW/PWA z wersjonowaną punktacją. Dokumentacja:
`backend/PERCENTAGE_SCALAR_GUARD_WP07.md`. **Nie oznaczać DONE.**

---

## WP-07 — bezpieczna granica odpowiedzi 5! / 5 (2026-10-27)

**WP-07 pozostaje PARTIAL.** Bieżący Android i zgodnościowy helper numeryczny odczytują opcjonalny wykrzyknik jako interpunkcję (`5!` = `5`), mimo że matematycznie `5!` oznacza 120. Dla **nowych** arkuszy backend odrzuca niejednoznaczne numeryczne klucze, etykiety i odpowiedzi `single_choice`, a blind verifier nie akceptuje takiego fałszywego dopasowania. Treść pytania `Oblicz 5!` nadal jest dozwolona. Historyczne odpowiedzi, Android/WWW, punktacja, kontrakty v1, Firestore/Room, zależności, Sources/PDF i sekrety nie zostały zmienione. Pełna poprawa klienckiej punktacji wymaga osobnego wersjonowania i testów parytetu.

**Faktyczne kontrole:** odtworzono błędne `5!` ≡ `5` na poprzednim `main`. Node.js 22.16.0, 3/3 natywne testy nowego helpera i 2/2 `node --check` PASS na dwóch odtworzonych plikach o Git blob SHA zgodnych z gałęzią; 62/62 ukierunkowane asercje V8 PASS na kodzie pobranym z gałęzi. Dodatkowe testy writer guard / blind verifier zapisano, ale **nie uruchomiono ich natywnie na pełnym checkoutcie**. Actions pominięte (limit).

**NEXT:** pełna macierz offline na checkoutcie, zaufany `backend/package-lock.json`, przegląd zależności, root/backend `npm ci`, Firebase Admin/Rules Emulator; manualne IAM/billing/TTL/monitoring, Auth/App Check, realny Gemini/Vertex, Android/WWW/PWA, historyczne dane i wdrożenie. Dokumentacja: `backend/FACTORIAL_SCALAR_GUARD_WP07.md`. **Nie oznaczać WP-07 jako DONE.**

---

## WP-07 — poprawne rozróżnianie matematycznych znaków w wariantach (2026-10-27)

**WP-07 PARTIAL.** Generowanie nowych zadań nie utożsamia już zapisów `x²` / `x2`, `H₂O` / `H2O` ani `½` / `1/2` podczas sprawdzania duplikatów odpowiedzi i promptów. Zamiast Unicode NFKC podpis widocznego tekstu korzysta z NFC i wąskiego mapowania pełnoszerokich znaków ASCII; `５` / `5`, zwykłe duplikaty, warianty diakrytyczne i niewidoczne znaczniki nadal są rozpoznawane jako ta sama widoczna treść. ID opcji pozostają pod ostrzejszą kontrolą NFKC. Jest to filtr duplikatów, nie matematyczny dowód równoważności.

**Wykonano:** Node.js 22.16.0, 17/17 testów w odtworzonym zestawie (15 istniejących + 2 regresje), 2/2 kontrole składni PASS. Produkcyjny moduł odpowiada Git blob SHA; lokalna kopia pliku testów nie ma identycznego SHA co pełny plik GitHub. **Nie wykonano** testów na pełnym checkoutcie, `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, Gradle ani live usług; GitHub Actions świadomie pominięto (limit). Bez zmiany kontraktów, Firestore, Room, punktacji, Sources/PDF, sekretów i zależności.

**NEXT:** pełna offline suite, sprawdzony `backend/package-lock.json` i instalacje, emulatory oraz manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, audyt danych i wdrożenie. Dokumentacja: `backend/MATH_NOTATION_VISIBLE_CHOICES_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — kanoniczne identyfikatory profilu i punktacji (2026-10-27)

**WP-07 nadal PARTIAL.** Zatwierdzone identyfikatory kohorty (`profileVersion`, `scoringModel`, `rubricVersion`) są teraz sprawdzane pod kątem stabilności Unicode NFKC i jednoznacznych odstępów. Preflight backendu odrzuca m.in. rozłożony akcent, pełnoszerokie litery, znak Kelvina, cyfry indeksowe, niełamliwe/cienkie spacje, odstępy początkowe/końcowe i podwójne. Nie normalizuje po cichu wartości zapisanych w Firestore: wadliwy zatwierdzony profil wymaga ręcznego audytu/korekty, z zachowaniem historycznych wersji i przypisanych wyników. Poprawne polskie litery i zwykłe pojedyncze odstępy pozostają dozwolone. Nie dotyczy matematycznej treści pytań ani porównywania odpowiedzi.

**Faktyczne kontrole:** w Node.js 22.16.0 odtworzono błąd na dotychczasowym helperze (3/4 testy, nowa regresja FAIL), po zmianie natywny test na odtworzonej parze plików 4/4 PASS i 2/2 `node --check` PASS; bloby kodu/testu odpowiadają dokładnie przetestowanym Git SHA. **Nie wykonano** pełnego checkoutu, `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Admin/Rules Emulator, Gradle ani testów live. Actions celowo pominięto (limit). Bez zmian schematu v1, Room, Rules, zależności, danych dzieci i prywatnych Sources/PDF.

**NEXT:** macierz offline na pełnym checkoutcie, zaufany `backend/package-lock.json` i jego przegląd, kontrolowane instalacje i emulatory, a następnie manualny audyt istniejących profili, IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA i wdrożenie. Szczegóły: `backend/APPROVED_IDENTIFIERS_WP07.md`. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — odczyt tylko własnego tokenu lease z Firestore (2026-10-27)

**WP-07 PARTIAL.** Backend odmawia generowania, jeżeli adapter `jobs.claim`
udostępnia `leaseId` jedynie przez prototyp, nawet gdy odziedziczony
identyfikator ma poprawną składnię, a wadliwy port `jobs.isActive` zwraca
`true`. Nowy helper sprawdza własność pola i odczytuje je tylko raz;
błędne lub rzucające gettery i revoked Proxy kończą się bezpiecznie przed
odczytem profilu, wywołaniem Gemini i zapisem. Prawidłowy UUID z Admin SDK
działa bez zmian. Dodano testy jednostkowe i integracyjną regresję.

**Kontrole:** izolowane V8 15/15 PASS na kandydacie implementacji;
natywne testy Node całego checkoutu oraz Firebase Emulator niewykonane.
Nie wykonano `npm ci` (brak zweryfikowanego backend lockfile), Gradle,
live Gemini/Vertex ani manualnego odbioru IAM/billing/TTL/monitoring,
Auth/App Check, Android/WWW/PWA/deploy. GitHub Actions pominięto (limit).
Bez zmian schema v1, Firestore Rules, Room, źródeł PDF i zależności.

**NEXT:** pełny checkout i macierz offline, przegląd backend lockfile,
kontrolowane instalacje/emulatory, następnie ręczne bramki.
Nie oznaczać całego WP-07 jako DONE. Szczegóły:
`backend/LEASE_CLAIM_WP07.md`.

---

## WP-07 — bounded retry hint from quota claim (2026-10-27)

**WP-07 PARTIAL.** A trusted jobs.claim adapter with rate_limited state
can expose a throwing, inherited, changing or malformed retryAfterSeconds.
The generator now reads the own hint once and falls back to 3600 seconds;
valid 1..3600 values are unchanged. The rate-limit rejection never starts
Gemini or finalizes a generation job. No schema, Firestore Rules, Room,
contract v1, dependency, child data, secret or Sources/PDF change.

**Executed:** Node.js 22.16.0, 7/7 native isolated claim-state tests,
2/2 syntax checks PASS; generator integration regression added but not
run natively in a complete checkout. GitHub Actions skipped (quota).
**Missing:** full offline matrix on checkout, reviewed backend/package-lock.json,
root/backend npm ci, Firebase Admin/Rules Emulator, IAM/billing/TTL/monitoring,
Auth/App Check, live Gemini/Vertex, Android/WWW/PWA and deploy evidence.
**NEXT:** full checkout offline tests, trusted lockfile review, controlled
npm ci and emulator acceptance, then manual cloud/client gates.
No whole-WP DONE claim. Details: backend/LEASE_CLAIM_WP07.md.

---

## WP-07 — spójny odczyt stanu zlecenia Firestore (2026-10-27)

**WP-07 PARTIAL.** Generator odczytuje `claim.state` dokładnie raz
i odmawia płatnego generowania po błędnym, zmiennym, nieznanym lub
rzucającym wyjątek stanie adaptera. Poprzednia ścieżka odczytywała
ten sam getter pięć razy, przez co specjalnie spreparowany
`unknown -> claimed` mógł zezwolić na model AI. Bez zmian
Firebase Rules, Firestore/Room schema v1, kontraktów, zależności,
danych dzieci, prywatnych Sources/PDF i sekretów.

**Wykonano:** Node.js 22.16.0, 4/4 natywne testy helpera
na odtworzonym module i 2/2 kontrole składni PASS.
Odtworzono poprzedni błąd w starym dispatcherze.
Dodano 3 regresje integracyjne, lecz nie uruchomiono ich natywnie
na pełnym checkoutcie. Actions pominięto z powodu limitu.

**Niewykonane / NEXT:** `node tools/run-offline-tests.mjs`
na pełnym checkoutcie, zaufany `backend/package-lock.json` (brak),
root/backend `npm ci`, Firebase Emulator, IAM/billing/TTL/
monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, deploy.
Szczegóły: `backend/LEASE_CLAIM_WP07.md`. **WP-07 nie jest DONE.**

---

## WP-07 — Firestore claim lease token fail-closed (2026-10-27)

**WP-07 PARTIAL.** The trusted generation core rejects a claimed Firestore job
without a bounded, nonempty ASCII lease identifier (letters/digits/_/-,
maximum 128 characters). A throwing, absent, invisible or malformed lease
token stops before profile reads or paid Gemini stages. The token is read
exactly once then reused for heartbeat renew, authoritative isActive probe
and finish. A separate probe guard refuses to call a faulty isActive port
when no valid token exists. The real Admin adapter still creates random UUIDs
and validates owner/request/fingerprint/lease against Firestore.
No changes to schema v1, Rules, Room, dependencies or private Sources/PDF.

**Executed:** Node.js 22.16.0: 9/9 lease-probe unit tests PASS on
locally reconstructed source, syntax PASS; baseline reproduced incorrect
acceptance of missing token with an always-true test port. Two new
integration regressions are committed to generation-core.test.mjs but
**were not run natively on a full checkout**. No npm ci, full backend/shared
suite, Firebase Admin/Rules Emulator, live Gemini/Vertex or device tests.
GitHub Actions intentionally skipped (quota).

**Manual / NEXT:** obtain and review backend/package-lock.json; run full
node tools/run-offline-tests.mjs on authorized checkout, then reviewed
root/backend npm ci, Firebase emulators and IAM/billing/TTL/monitoring,
Auth/App Check, data audits, Android/WWW/PWA and deployment acceptance.
Documentation: backend/LEASE_CLAIM_WP07.md. **WP-07 is not DONE.**

---

## WP-07 — niewidoczne znaki w zatwierdzonych identyfikatorach wersji (2026-10-27)

**Cały WP-07: PARTIAL.** Zatwierdzone pola `profileVersion`,
`scoringModel` i opcjonalne `rubricVersion` mogą wyznaczać odrębne
kohorty wyników mimo identycznego wyglądu. Wcześniej `pin()` w
`generation-core` dopuszczał np. U+200B w nazwie profilu/modelu
oraz DEL/C1 w wersji rubryki. Nowy `backend/src/approved-identifier-guard.mjs`
odrzuca C0, DEL, C1 i Unicode Default_Ignorable_Code_Point przed
wywołaniem płatnego modelu. Dotyczy też sytuacji, w której wersja żądania
dokładnie odpowiada skażonej wersji w zatwierdzonym profilu. Dozwolone
widoczne polskie znaki i poprawne dotychczasowe wersje zachowano.
Brak migracji dokumentów, schematu v1, Room, Firestore Rules, zależności
lub publikacji prywatnych Sources/PDF.

**Kontrole lokalne:** natywny Node.js 22.16.0 na odtworzonym helperze:
3/3 testy PASS (w tym 18 odrzucanych znaków), `node --check` 2/2 PASS.
Do `generation-core.test.mjs` dodano integracyjne regresje odmowy
przed planowaniem, ale **nie uruchomiono ich** na pełnym checkoutcie.
Nie uruchomiono GitHub Actions (brak limitu). Nie potwierdzono
`backend/package-lock.json`, root/backend `npm ci`, pełnych testów
backend/shared, Firebase Emulator ani wdrożenia/live Gemini/Vertex.

**Manual:** audyt istniejących ReferenceProfile i decyzja administratora
o poprawie wersji bez nadpisywania pochodzenia historycznych wyników;
IAM/billing/TTL/monitoring, Auth/App Check, Android/WWW/PWA, emulatory
i wdrożenie. Dokumentacja: `backend/APPROVED_IDENTIFIERS_WP07.md`.
**NEXT:** pełny checkout + macierz offline, zatwierdzony backend lockfile,
kontrolowane instalacje i Firebase Emulator; potem ręczne bramki.
**WP-07 nie jest DONE.**

---

## WP-07 — kontrola niewidocznych znaków w zatwierdzonym profilu (2026-10-27)

**WP-07 PARTIAL.** Zatwierdzone abstrakcyjne cechy ReferenceProfile
mogły zawierać niedrukowalne DEL/C1 (U+007F–U+009F) w etykietach
i opcjonalnych kluczach rozkładów; wartości `scoringModel` również
nie przechodziły identycznej kontroli widocznego tekstu. Przed płatnym
Gemini backend odrzuca teraz te przypadki, bez modyfikowania profilów,
kontraktów v1, Firestore Rules/Room, Sources/PDF lub zależności.
Wadliwe istniejące profile wymagają ręcznej kontroli i poprawienia przez
administratora, bez automatycznej migracji.

**Faktyczne kontrole:** Node 22.16.0, nowa regresja DEL/C1 na
odtworzonym podzbiorze starego main: 1/2 PASS (oczekiwany FAIL).
Po poprawce: 2/2 natywne testy helpera i 2/2 `node --check` PASS.
Dodano test preflight `generation-core`, ale pełna suite na rzeczywistym
checkoutcie nie była uruchomiona. Actions celowo pominięto (limit).

**Brakuje:** zweryfikowanego `backend/package-lock.json`, root/backend
`npm ci`, pełnej macierzy offline i backend/shared, Firebase Admin/Rules
Emulator, live Auth/App Check i Gemini/Vertex, IAM/billing/TTL/monitoring,
audytu profili, Android/WWW/PWA oraz deploymentu.
Dokumentacja: `backend/REFERENCE_LABEL_GUARD_WP07.md`.
**NEXT:** pełny checkout, zatwierdzone zależności i natywne testy,
emulatory oraz manualne bramki. **WP-07 nie jest DONE.**

---

## WP-07 — zgodność niezależnej weryfikacji OMJ z polskimi decyzjami T/N (2026-10-27)

**WP-07 nadal PARTIAL.** Blind verifier dostaje tylko publiczne zadania i
może zwrócić równoważne odpowiedzi `a:TAK,b:NIE,c:P` zamiast
kanonicznego `a:T,b:N,c:T`. Poprzednio oznaczało to fałszywy brak zgody
i niepotrzebną regenerację. Dodano ograniczony parser
`backend/src/omj-statement-answer.mjs` zgodny z wartościami logicznymi
Androida (T/P/1/TRUE/TAK oraz N/F/0/FALSE/NIE), z kontrolą dokładnie
trzech etykiet a/b/c, duplikatów i niedozwolonych odpowiedzi.
Weryfikator rozpoznaje przecinek/średnik i separatory :/=, ale nie zgaduje
nieoznaczonych ani niekompletnych odpowiedzi. Nowe prywatne klucze nadal
wymagają dotychczasowego kanonicznego formatu T/N. Brak migracji schematów,
Room, Firestore, zmian punktacji Android/WWW, zależności czy Sources/PDF.

**Rzeczywiste kontrole:** Node.js 22.16.0, 4/4 natywne testy nowego parsera,
2/2 `node --check` PASS; blob SHA nowych plików zgodne z GitHub.
Pełny test integracji w izolowanym V8 z aktualnych modułów GitHub:
9/9 scenariuszy, 80/80 asercji PASS; poprzedni main odrzucał odpowiedź
`a:TAK,b:NIE,c:P`. Nie uruchomiono całej macierzy na checkoutcie ani
natywnie wszystkich istniejących testów `answer-equivalence`.
GitHub Actions celowo pominięto (limit).

**Niewykonane / manual:** zatwierdzony `backend/package-lock.json`,
`npm ci` root/backend, pełne testy backend/shared, Firebase Emulator,
realne Vertex/Gemini, IAM/billing/TTL/monitoring/Auth/App Check,
Android/WWW/PWA i deploy. Szczegóły:
`backend/OMJ_BLIND_VERIFIER_ALIASES_WP07.md`.
**NEXT:** pełny checkout + offline suite, kontrolowane lockfile/instalacja,
emulatory i ręczny odbiór. **WP-07 nie jest DONE.**

---

## WP-07 — niezależna weryfikacja: nie scalać wykładników z cyframi (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier dla `short_text` i
`open_reasoning` używał Unicode NFKC, przez co uznawał `x²` za `x2`,
`m²` za `m2`, a `５` za `5`. Takie odpowiedzi matematycznie nie muszą
być równoważne. Usunięto NFKC z tekstowego porównania używanego wyłącznie
do przyjęcia nowych wygenerowanych arkuszy. Zachowano tolerancję wielkości
liter i odstępów. Format `numeric` korzysta nadal z odrębnego,
konserwatywnego porównania liczbowego. Scoring Android/WWW, istniejące
PrivateAnswerKey, schemat v1, Firestore, Room, Sources/PDF i zależności bez zmian.
To bramka zgodności tekstu, **nie** dowód matematyczny ani produkcyjne
potwierdzenie ocen AI.

**Rzeczywiste kontrole:** 18/18 ukierunkowanych asercji w izolowanym
JavaScript V8 na pełnym kodzie modułu z naniesioną zmianą; na poprzednim
`main` 12/12 przypadków rozbieżności z NFKC dawało niebezpieczną
akceptację. Do repo dodano regresję Node, ale pełnej natywnej suity
na checkoutcie nie wykonano. GitHub Actions celowo pominięto (limit).

**Niewykonane / manual:** natywna pełna macierz Node, zweryfikowany
`backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator,
realne Vertex/Gemini, IAM/billing/TTL/monitoring/Auth/App Check,
audyt wcześniejszych danych, Android/WWW/PWA oraz wdrożenie.
**NEXT:** pełny checkout + offline suite, zatwierdzone lockfile i
instalacja, emulatory i ręczny odbiór. WP-07 nadal **PARTIAL**.

---

## WP-07 — aliasy litery odpowiedzi single_choice zgodne z Androidem (2026-10-27)

**Cały WP-07: PARTIAL.** Android `DeterministicScorer.extractOptionLetter` odczytuje
`A`, `odp. A`, `Odpowiedź A`, `opcja A`, `[A]` i `A)`. Serwerowy
writer guard, blind verifier i wspólny walidator PrivateAnswerKey
wcześniej odrzucały wiele takich poprawnych wariantów. Dodano wspólną
funkcję `shared/option-letter-alias.mjs` i regresje wszystkich trzech
granic. Dalej wymagane jest dokładnie jedno dopasowanie do widocznej
opcji; konflikt z tekstem innej opcji, ukryte znaki, pełnoszerokie
litery i listy kilku odpowiedzi nie przechodzą. Nie zmieniono
punktacji klientów, schema v1, Room, Firestore, zależności ani prywatnych Sources/PDF.

**Faktycznie wykonano:** Node.js 22.16.0 — 2/2 natywne testy
nowego helpera i `node --check` PASS; 39/39 izolowanych asercji
V8 na dokładnym kodzie istniejących modułów z nowymi modyfikacjami
PASS (przed zmianą wszystkie trzy odrzucały `Odp. A`).
Pełne testy Node w checkoutcie, `npm ci`, Firebase Emulator,
Gradle, Gemini/Vertex i odbiór Android/WWW nie zostały wykonane.
GitHub Actions celowo pominięte (limit). Manualnie nadal: IAM,
billing, TTL/monitoring, Auth/App Check, kontrola kosztów,
wdrożenie oraz audyt istniejących danych.

**NEXT:** pełny checkout i macierz offline, sprawdzony
`backend/package-lock.json`, kontrolowane `npm ci`,
Firebase Admin/Rules Emulator oraz odbiór klientów i usług live.
WP-07 pozostaje PARTIAL.

---

## WP-07 — zgodność prywatnego klucza single_choice z Android scorer (2026-10-27)

**Cały WP-07: PARTIAL.** Wspólny walidator `PrivateAnswerKey v1`
wcześniej uznawał klucz odpowiedzi single_choice wyłącznie wtedy, gdy
był dosłownym ID albo zapisem tekstu opcji. Backendowy generator i jego
niezależny weryfikator słusznie przyjmowały również zgodne ze scorerem
Androida warianty liczb/jednostek (np. 5 cm / 5cm, 5 PLN / 5 zł).
Taki poprawny arkusz mógł zostać niepotrzebnie odrzucony dopiero
przed zapisem do Firestore. Ponadto bezpośredni walidator shared nie
odrzucał dwóch opcji punktowanych przez klienta tak samo (np. 5 i 5.0).

Przeniesiono jedyną implementację `equivalentClientNumericAnswers` do
`shared/numeric-answer-equivalence.mjs`; dotychczasowy import backendu
jest zachowany przez re-export. Shared waliduje teraz zarówno
równoważność prywatnego klucza, jak i brak numerycznie równoważnych
dystraktorów dla NOWYCH arkuszy single_choice. Nie zmieniono schematu
JSON v1, danych historycznych, punktacji klienta, Room, Firestore,
Rules, zależności, danych dzieci, sekretów ani prywatnych Sources/PDF.

**Faktyczna weryfikacja:** Node.js 22.16.0 na lokalnie odtworzonych
identycznych plikach (Git blob SHA porównane z GitHub): natywny
`node --test shared/private-answer-shape-guard.test.mjs` **6/6 PASS**,
5/5 asercji importu backendowego mostka PASS, 4/4 `node --check` PASS.
Na poprzednim `main` odtworzono odmowę dla prawidłowego
`5 cm` względem opcji `5cm`. Nie wykonano pełnego checkoutu,
pełnej macierzy Node, `npm ci`, Firebase Emulator, Gradle,
realnego Gemini/Vertex ani odbioru Android/WWW; Actions pominięto
z powodu limitu.

**Manual/NEXT:** pełny checkout i macierz offline, zatwierdzony
`backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator,
testy parytetu na rzeczywistych Android/WWW i ręczny IAM/billing/TTL,
monitoring, Auth/App Check, Vertex/Gemini, wdrożenie.
Bez tych bramek WP-07 NIE jest DONE.

---

## WP-07 — Android legacy reference upload whitelist on publish (2026-10-27)

**WP-07 PARTIAL.** Legacy `reference_library_v1` accepts create-only
client publications for backward compatibility. The existing Android upload
path sent stored `analysisJson` and `generationProfile` straight from
Room after only checking length; old or tampered cache rows could contain
extra JSON fields such as source URL, question text or an answer key.
Android now re-parses `analysisJson` through the established
`ReferenceArchiveService.parseAnalysis` whitelist before publication
and sends **only** its normalized analysis and derived generation profile.
Malformed JSON fails closed; Room contents, document SHA, manually confirmed
contest/grade, Firestore schema/rules, private PDF storage and npm package
versions are unchanged. Historical published records are not rewritten.

**Verification:** an offline static regression was added to
`tests/security-model.static.test.cjs`; 3 Kotlin JUnit cases are committed
in `SharedReferencePublicationPrivacyTest.kt` but **not executed** on Gradle.
Executed 6/6 targeted source-level checks in isolated JavaScript V8 against the actual GitHub branch blob (prior main: 0/6); the committed Node static suite itself and full checkout were NOT run.
No GitHub Actions (quota), Android device, Firebase Emulator, deployment,
or live publication performed. Free-text whitelisted fields may still contain
unapproved source excerpts: manual inspection is essential; anonymous
legacy client create is not resolved by this Android-side guard.

**Manual:** run Gradle JUnit and Firebase Emulator tests, audit existing
`reference_library_v1` for inappropriate data and approve a backend-only
publication migration without silently breaking older Android clients.
Also outstanding: trusted `backend/package-lock.json`, root/backend `npm ci`,
full offline backend/shared suite, IAM/billing/TTL/monitoring, Auth/App Check,
Gemini/Vertex and Android/WWW/PWA acceptance.
**NEXT:** complete local checkout/lockfile, run full matrix/emulators,
then real cloud and client gates. **WP-07 is not DONE.**

---

## WP-07 — deny read access to unapproved reference profiles (2026-10-27)

**WP-07 PARTIAL.** The client-readable `referenceProfiles` collection
now exposes documents only when `resource.data.approved == true`.
Unreviewed/draft records are invisible to authenticated and anonymous
client SDKs; Admin SDK may still access them. This is a read boundary,
not evidence that approved payloads are safe, nor a change to backend
approval logic. Clients listing profiles must query
`where('approved', '==', true)` because Rules are not result filters.
`reference_library_v1`, Firestore schema v1, private Sources/PDF,
Room and ranking/answer-key boundaries are unchanged.

**Checks:** targeted static V8 tests against the complete modified
rule/config files; baseline and after-state reported in PR. A Firebase
Rules Emulator regression was added but **not executed**. No `npm ci`,
Firebase deployment, live Auth/App Check or Android/WWW integration
performed; GitHub Actions intentionally skipped (quota).
**Manual:** review current referenceProfiles documents, client queries,
run emulator and deploy rules in an authorized project.
**NEXT:** full checkout offline matrix, reviewed backend lockfile,
root/backend `npm ci`, Admin/Rules emulators and remaining cloud/client
acceptance. WP-07 remains **PARTIAL**, not DONE.

---

## WP-07 — client attempts cannot self-certify ranking eligibility (2026-10-27)

**WP-07: PARTIAL.** Firestore Security Rules now require
`attempts/{attemptId}.payload.rankingEligible == false` on all client
create/update requests. An existing record with `rankingEligible: true`
can be read or deleted by its owner but cannot be updated through client SDKs.
Privileged Admin SDK remains the only route for storing an eligible
attempt, subject to separate backend verification. Previously recorded
`rankingEligible: true` **does not prove** server verification; legacy
records need an explicit provenance audit before inclusion in rankings.
The rankings collection stays backend-write-only, demo/offline scores
remain ineligible, and schema v1, Room, source PDFs and private answer
keys are unchanged.

**Actual verification:** executed the committed static security tests
against the branch's complete rules/config/index contents in isolated
JavaScript V8: **6/6 PASS**. The same two authorization requirements were
absent on the prior `main`. The Firebase Rules emulator suite has a
regression for unauthorized create, escalation and mutation of existing
eligible records but **was not run**; the full root npm dependencies,
backend lockfile/`npm ci`, Admin SDK emulator and manual live gates remain
unverified. No Actions were triggered (quota). Rules deployment and legacy
eligibility audit are **MANUAL**, not evidence delivered by this patch.
Docs: `docs/SECURITY_AND_PRIVACY.md`, `docs/DATA_MODEL.md`.
**NEXT:** trusted checkout + full offline tests, reviewed backend
`package-lock.json`, `npm ci`, Firestore Rules/Admin emulators,
then manual IAM/billing/TTL/App Check/Vertex and client acceptance.
**WP-07 is not DONE.**

---

## WP-07 — prawidłowy zakres Firestore Timestamp dla lease i TTL (2026-10-27)

**WP-07: PARTIAL.** Dotychczasowe zabezpieczenia przyjmowały jako
maksimum daty `8_640_000_000_000_000` ms, czyli górną granicę
JavaScript Date, choć Firestore Timestamp dopuszcza najwyżej koniec
roku 9999 (`253_402_300_799_999` ms). Zmieniono wspólny limit
sprawdzany przy odczycie zegara, istniejących lease i wyliczaniu
nowych terminów; licznik TTL korzysta teraz z tego samego limitu.
Błędnie przesunięty zegar i terminy niewspierane przez Firestore są
odrzucane przed transakcją. Okres retencji 72 h, schemat, Room, Rules,
wersje zależności i prywatne Sources/PDF bez zmian.

**Wykonano:** Node.js 22.16.0 on a locally reconstructed, dependency-free subset: `node --test backend/test/firestore-clock.test.mjs backend/test/quota-retention.test.mjs` **15/15 PASS**; four `node --check` PASS. Restoring the old upper bound in that subset made the new regression suite fail (12/15 PASS). The tested source and test blobs were matched to the committed Git blob SHA. **Not run:** full checkout/offline matrix, installed Firebase Admin SDK/Emulator, `npm ci`, actual TTL, Vertex/App Check, Android/WWW, or GitHub Actions (quota).

**Pozostało:** Unreviewed `backend/package-lock.json`, trusted root/backend dependency installation, Firebase Admin/Rules Emulator, IAM, billing, TTL setup/monitoring, live Auth/App Check and Gemini/Vertex, E2E clients and deployment remain outstanding. WP-07 is **PARTIAL**; this is not SDK or production acceptance.
Dokumentacja: `backend/EMULATOR_WP07.md`,
`backend/QUOTA_WP07.md`, `docs/DATA_MODEL.md`.
**NEXT:** pełna macierz na checkoutcie, zweryfikowany backend lockfile,
kontrolowane `npm ci`, emulatory i ręczny odbiór. **WP-07 nie jest DONE.**

---

## WP-07 — Gemini SDK getter/proxy failures are sanitized (2026-10-27)

**WP-07: PARTIAL.** The model completion gate now checks a snapshot of
candidates exactly once and does not read text without one verified
finishReason === 'STOP'. Throwing SDK getters and revoked proxies no longer
escape the parser as raw diagnostics; they produce the same generic invalid
payload error as JSON/finish failures. No additional paid model call is made.
This closes a defensive error-boundary gap, not a confirmed production
data disclosure. No shared contracts, database schemas, Firebase Rules,
SDK versions, secrets, child data or private Sources/PDF were changed.

**Actually run:** Node.js 22.16.0, locally reconstructed parser and test
matching the two new Git blob SHAs: 7/7 node:test PASS and 2/2
node --check PASS. Before the patch, a synthetic throwing text
getter propagated an unredacted error. No full repository checkout,
npm install, real Google SDK/Vertex, Firebase Emulator, Android/WWW E2E
or live verification was performed. GitHub Actions skipped (quota).

**Outstanding:** reviewed backend/package-lock.json, trusted root/backend
npm ci, complete offline backend/shared suite, Firestore Admin and
Security Rules emulators, real Gemini/Vertex and Auth/App Check, IAM,
billing/cost, TTL/monitoring and client manual acceptance.
See backend/MODEL_COMPLETION_WP07.md.
**NEXT:** full checkout offline tests, trusted lockfile review and install,
emulators, then live/manual gates. **WP-07 is not DONE.**

---

## WP-07 — Gemini wymaga jednoznacznego zakończenia STOP (2026-10-27)

**WP-07: PARTIAL.** Serwerowe etapy planner, writer i niezależny verifier
odrzucają poprawnie wyglądający JSON, jeżeli odpowiedź Google GenAI nie
zawiera **dokładnie jednego** `candidates[0].finishReason === 'STOP'`.
Wcześniejszy parser dopuszczał brak `candidates`. Nowa bramka nie ujawnia
klucza odpowiedzi, nie uruchamia dodatkowych prób i nie zmienia kontraktu
PublicTest/PrivateAnswerKey, Firestore/Room ani prywatnych Sources/PDF.

**Wykonano:** odtworzenie błędu poprzedniego parsera w V8; natywne testy
Node.js 22.16.0 nowego modułu **5/5 PASS**, składnia nowych dwóch plików
**2/2 PASS**, a izolowane wykonanie zmodyfikowanego adaptera w V8 z
atrapami zależności: **5 odmów + 1 akceptacja STOP**. Git blob SHA dwóch
natywnie testowanych plików jest zgodny z zapisanym kodem. Test integracyjny
w pełnej suite dopisano, ale **nie wykonano** go na pełnym checkoutcie.
Actions pominięto (limit).

**Brakuje:** zaufanego `backend/package-lock.json`, `npm ci`, pełnych
testów backend/shared, emulatorów Firebase, live GenAI/Vertex, Auth/App Check,
IAM/billing/TTL/monitoringu, E2E Android/WWW/PWA i manualnego odbioru.
Dokumentacja: `backend/MODEL_COMPLETION_WP07.md`.
**NEXT:** pełny checkout i offline matrix, przegląd backend lockfile oraz
kontrolowane instalacje, emulator i manualne gate'y. WP-07 **nie jest DONE**.

---

## WP-07 — obowiązkowe potwierdzenie Firestore lease przed płatnym AI (2026-10-27)

**WP-07: PARTIAL.** W `generation-core` usunięto ścieżkę, która
traktowała brak `jobs.isActive` jak pozytywny wynik sondy lease, jeśli
wystarczał budżet czasu. Nowy `backend/src/lease-probe.mjs` wymaga
autorytatywnego wyniku `true` dla konkretnego owner/request/fingerprint
i leaseId przed każdym płatnym etapem planner/writer/verifier; brak portu,
odmowa, błąd SDK albo upłynięcie budżetu oznaczają odmowę. W takim
przypadku nie zapisuje się prywatnego answer key i pozostawia zlecenie
do bezpiecznego odzyskania. Jest to poprawka granicy zaufania,
nie zmiana Firestore Rules, kontraktu, Room, danych dzieci ani Sources/PDF.

**Wykonano:** Node.js 22.16.0, 8/8 natywnych testów wyizolowanego
modułu oraz 2/2 `node --check` (test i moduł); blob SHA tych dwóch
plików jest zgodny z testowanym kodem. Parsowanie JS V8 zmodyfikowanego
rdzenia i testu integracyjnego: PASS. Test integracyjny braku portu
zapisano w `backend/test/generation-core.test.mjs`, **nie uruchomiono**
pełnej suity na checkoutcie ani Firebase Emulator. Actions pominięto.
**Brakuje:** zaufanego `backend/package-lock.json`, `npm ci`,
pełnej macierzy backend/shared, emulatorów, IAM/billing/TTL/monitoringu,
live Auth/App Check/Vertex/Gemini i Android/WWW/PWA.
**NEXT:** pełny checkout offline, zatwierdzone lockfile i `npm ci`,
Firestore Admin/Rules Emulator, potem manualny odbiór.
WP-07 nie jest DONE.

---

## WP-07 — npm execution environment preflight (2026-10-27)

**WP-07: PARTIAL.** The local `--full --reviewed-lockfiles` acceptance plan now runs
`tools/npm-execution-guard.mjs` after the reviewed backend/root lock
preflights and **before either** root or backend `npm ci`. This closes a
documented gap: environment `npm_config_*` (any casing), nonempty
`NODE_OPTIONS`, `NODE_EXTRA_CA_CERTS`, `NODE_TLS_REJECT_UNAUTHORIZED`,
and default user/global `.npmrc` can change installs independently of
reviewed repository files. The fail-closed check never logs secret values,
does not modify configuration and does not authorize a bypass. Intentional
local settings require review and a clean execution environment.

**Actual checks:** Node.js 22.16.0 on a SHA-matched local reconstruction of
the three modified tool files and test files plus the two new guard files:
`node --test tools/npm-execution-guard.test.mjs
tools/verify-wp07-local.test.mjs tools/run-offline-tests.test.mjs`
**24/24 PASS**; six `node --check` validations PASS. The guard CLI
correctly failed in the inherited runtime because `NODE_EXTRA_CA_CERTS`
was configured; it passed in a sanitized test invocation. No file or
credential values were disclosed.

**Not verified:** a full repository checkout/offline matrix, trusted
`backend/package-lock.json`, `npm ci`, downloaded tarball integrity,
Firebase Admin/Rules Emulator, live Auth/App Check/Vertex/Gemini and
IAM/billing/TTL/monitoring, Android/WWW/PWA or deployment. User/global
config outside the standard paths, OS trust roots, proxies, executable
provenance and package scripts still require human review. GitHub Actions
were deliberately skipped (quota). No SDK versions, Firestore/Room,
contracts, private Sources/PDF or secrets were changed. **NEXT:**
complete checkout offline suite, audited backend lockfile and dependency
installation, then emulators and manual gates. WP-07 remains PARTIAL.

---

## WP-07 — backend .npmrc wymaga przeglądu przed npm ci (2026-10-26)

**WP-07: PARTIAL.** Preflight backendu odrzuca teraz również obecność
`backend/.npmrc`, która mogłaby przekierować rejestr npm lub zmienić
politykę instalacji mimo zgodnego `backend/package-lock.json`. Dotychczas
blokowany był tylko `npm-shrinkwrap.json`. Weryfikacja nie modyfikuje
kontraktów, zależności, Firestore/Room, danych dzieci ani prywatnych Sources.

**Faktycznie wykonano:** Node.js 22.16.0 na dwóch odtworzonych
plikach odpowiadających Git blob SHA repo: stare zachowanie nie przeszło
2 nowych regresji (4/6 PASS); po poprawce **6/6 PASS** oraz
**2/2 PASS** `node --check`. Nie było pełnego checkoutu,
`backend/package-lock.json`, `npm ci`, pełnej macierzy Node,
Firebase Emulator ani odbioru Android/WWW. GitHub Actions celowo
pominięto. Kontrola lokalnych plików nie sprawdza globalnych ani
środowiskowych ustawień npm; wymagają recenzji przed instalacją.
Dokumentacja: `backend/LOCAL_ACCEPTANCE_WP07.md`.

**NEXT:** pełny checkout i macierz offline, wygenerowanie i zatwierdzenie
prawdziwego backend lockfile w zaufanym registry, kontrola npm config,
`npm ci`, Firebase Emulator i manualne IAM, billing, TTL, monitoring,
Auth/App Check, Vertex/Gemini oraz E2E Android/WWW. **WP-07 nie jest DONE.**

---

## WP-07 — backend lockfile odrzuca link i bundled-source metadata (2026-10-26)

**WP-07: PARTIAL.** W `backend/scripts/check-lockfile.mjs` zamknięto
lukę analogiczną do wcześniej naprawionej kontroli root npm: obecność
`link`, `inBundle` lub `bundled` w rekordzie głównym lub pakiecie
instalowanym zawsze kończy się odmową, nawet gdy ma wartość `false`
i gdy `resolved`/SHA-512 wyglądają poprawnie. Zatwierdzenie innego
źródła wymaga osobnego przeglądu, nie obejścia walidacji.
Bez zmian zależności, kontraktów, Firestore/Room, prywatnych
Sources/PDF, sekretów i klientów.

**Rzeczywista weryfikacja:** bazowa wersja przepuszczała 12/12
niedozwolonych mutacji, a prawidłowy lock nadal był akceptowany.
Node.js 22.16.0 na odtworzonym podzbiorze z SHA równymi GitHub:
**19/19 PASS** (`node --test` nowej i istniejącej suity) oraz
**3/3 PASS** (`node --check` dwóch modułów i nowego testu).
Zweryfikowano zgodność blob SHA wysłanego kodu i testu z lokalnie
wykonanymi plikami. To nie jest pełna macierz na rzeczywistym
checkoutcie. Nie wykonano `npm ci`, backend/shared suite,
Firebase Emulator, SDK live ani Android/WWW. Brak
zweryfikowanego `backend/package-lock.json` i zaufanego registry;
IAM, billing, TTL, monitoring, Auth/App Check/Vertex, koszt/latencja
oraz ręczne testy E2E wciąż wymagają evidence. Actions pominięto.

**NEXT:** pełny checkout i macierz offline, zaufany backend lockfile,
recenzja root/backend i `npm ci`, emulator Firebase i manualne
bramki. **WP-07 nie jest DONE.**

---

## WP-07 — reject root npm lock links and bundled-source markers (2026-10-26)

**WP-07: PARTIAL.** The root npm lock v3 preflight now refuses `link`,
`inBundle` or `bundled` flags anywhere in `packages`, including the root
record, even when `resolved` points to a canonical npm tarball and `integrity`
contains a SHA-512 field. These markers may affect how npm materializes
dependencies; trusted review is required instead of treating their tarball
metadata as proof of registry-only installation.

On the exact main validator, all three markers were incorrectly accepted.
After the change, 12 synthetic true/false mutation cases were rejected in
isolated JavaScript V8; the actual reviewed root lock (762 package entries)
still passed. The new `node:test` regression is committed but has **not**
been run natively on a full checkout. No `npm ci`, Firebase Emulator,
backend package-lock generation, or live/manual checks were performed;
Actions were deliberately skipped. No package versions, Firebase rules,
contracts, private Sources, secrets or Android data were changed.
**NEXT:** full checkout offline matrix, trusted backend lockfile audit,
controlled root/backend `npm ci` and Firebase Emulator plus manual gates.

---

## WP-07 — wczesny preflight prywatnych pól w grafice (2026-10-26)

**WP-07: PARTIAL.** Backendowy strażnik visual odrzuca teraz jeszcze
przed walidacją końcowego PublicTest kanoniczne aliasy pól prywatnych
(answer, correct-answer, full_solution itd.), NaN/Infinity oraz
przekroczenia budżetu zagnieżdżonych danych. Nie jest to dowód
wcześniejszego wycieku: współdzielony kontrakt PublicTest miał już
niezależną kontrolę. Bez zmian kontraktów v1, Firestore, Room,
zależności, sekretów i prywatnych Sources/PDF.

**Kontrola przed PR:** na rzeczywistej poprzedniej funkcji odtworzono
przepuszczenie czterech niepoprawnych klas danych; kandydat przeszedł
14/14 sond w izolowanym V8 z prawdziwą kanonizacją
isForbiddenGeneratorField. Natywny Node.js 22.16.0 na odtworzonym
podzbiorze zgodnym z Git blob SHA: 5/5 node:test i dwie kontrole
node --check PASS (wąski stub shared, nie kompletny moduł).
Nie wykonano pełnej macierzy checkoutu, npm ci, SDK/emulatora ani
odbioru Android/WWW. GitHub Actions pominięto. Szczegóły:
backend/VISUAL_PREFLIGHT_WP07.md.

**NEXT:** testy na pełnym checkoutcie, zaufany backend lockfile,
kontrolowane instalacje root/backend, testy Firebase Emulator i
ręczne IAM/billing/TTL/monitoring/Auth/App Check/Vertex/Gemini oraz
Android/WWW. **WP-07 nie jest DONE.**

---

## WP-07 — sprawdzanie transytywnych selektorów root npm (2026-10-26)

**WP-07: PARTIAL.** Uzupełniono `tools/check-root-install-surface.mjs` o kontrolę
nazw i źródeł zależności pośrednich w `dependencies`, `optionalDependencies`
i `peerDependencies` dla wszystkich rekordów root `package-lock.json`.
Odrzucane są źródła `file:`, `link:`, `workspace:`, Git, URL i ścieżki
lokalne, niepoprawne identyfikatory paczek oraz aliasy `npm:` ze
złośliwym lub zagnieżdżonym selektorem. Prawidłowe zakresy semver,
tagi i jawne aliasy registry pozostają akceptowane.

**Faktyczna kontrola:** analizą rzeczywistego root lockfile objęto
762 paczki / 1396 deklaracji zależności (1392 zwykłe i 4 aliasy):
**PASS** w izolowanym V8. Czternaście celowanych sond porównawczych
odtworzyło akceptowanie błędnych selektorów przez poprzedni kod i ich
odmowę po zmianie; dwa poprawne przypadki nadal przechodzą.
Nowe regresje `node:test` zapisano, ale **nie uruchomiono natywnie na
pełnym checkoutcie**. Nie wykonano `npm ci`, Firebase Emulator,
SDK ani testów Android/WWW. Bez zmian wersji pakietów, lockfile,
Firestore/Room, kontraktów, sekretów i prywatnych Sources/PDF.
GitHub Actions celowo pominięte.

**NEXT:** pełna macierz offline na rzeczywistym checkoutcie, zaufany
`backend/package-lock.json` (nadal brak), przegląd obu lockfile,
root/backend `npm ci`, testy Firebase Emulator; następnie manualny
odbiór IAM, billing, TTL, monitoring, Auth/App Check, Vertex/Gemini
oraz Android/WWW. **WP-07 nie jest DONE.**

---

## WP-07 — weryfikacja pochodzenia paczek root npm (2026-10-26)

**Dodatkowa weryfikacja natywna:** Node.js 22.16.0 na lokalnie
odtworzonych dwoch zmienionych plikach o blob SHA identycznych
z GitHub: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` obu plikow **2/2 PASS**.
Nie jest to pelny checkout ani test zainstalowanych SDK.

**WP-07: PARTIAL.** Rozszerzono `tools/check-root-install-surface.mjs`:
po kontroli wersji i bezposrednich zaleznosci skanuje takze **762**
transytywne wpisy aktualnego root `package-lock.json`. Wymagane sa
zgodne sciezki `node_modules`, kanoniczny tarball `registry.npmjs.org`
i metadata `sha512`. Cztery rzeczywiste aliasy npm narzedzi Firebase sa
akceptowane wylacznie z jawna deklaracja w zaleznosciach lockfile.
Nie zmieniono paczek, root/backend lockfile, Firestore, Room, kontraktow,
sekretow ani prywatnych Sources/PDF.

**Faktycznie sprawdzono:** pelny root lockfile pobrany z aktualnego main
(762/762 wpisy zaakceptowane), 7/7 skoncentrowanych sond w izolowanym
silniku JS V8: podstawienie hosta i URL tarballa, brak SRI, traversal,
niezadeklarowany alias i usuniecie deklaracji prawidlowego aliasu.
Nowe testy Node zapisano, lecz **nie uruchomiono natywnie na pelnym
checkoutcie**. Nie wykonano `npm ci`, emulacji Firestore ani SDK live.
GitHub Actions swiadomie pominiete; to jest statyczny preflight metadanych,
nie dowod pobrania lub autentycznosci paczek.

**NEXT:** pelny checkout i offline matrix, zaufane
`backend/package-lock.json` (nadal brak), osobna recenzja obu lockfile,
root/backend `npm ci`, SDK + Firebase Emulator; nastepnie manualne
IAM, billing, TTL, monitoring, Auth/App Check, Vertex/Gemini, koszty,
latencja, Android/WWW i kontrolowany deploy. **WP-07 nie jest DONE.**

---

## WP-07 — kontrola root npm install surface przed `npm ci` (2026-10-26)

**WP-07: PARTIAL.** Dotychczas root `npm ci` w bramce odbioru nie miał
osobnego preflight dla `package.json`/`package-lock.json`. Dodano
`tools/check-root-install-surface.mjs`, który przed instalacją sprawdza
tożsamość root lock v3, zgodne i sztywno przypięte devDependencies,
brak niezatwierdzonych grup/polityk i skryptów lifecycle oraz odmawia
root `npm-shrinkwrap.json` i `.npmrc`. To nie zastępuje osobnego audytu
lockfile backendu i nie dowodzi pochodzenia ani integralności pakietów.
`tools/verify-wp07-local.mjs --full --reviewed-lockfiles` ma teraz 10
bramek; szósta logiczna suite offline zawiera testy obu runnerów i
nowego preflight. Nie zmieniono pakietów, Firestore/Room, kontraktów,
kluczy odpowiedzi, sekretów ani Sources/PDF.

**Wykonano:** na lokalnej rekonstrukcji dokładnych sześciu plików
o blob SHA równych gałęzi, Node.js 22.16.0:
**19/19 PASS** (`node --test` trzech testów narzędzi),
**6/6 PASS** (`node --check`). Testy obejmują syntetyczne fixture'y
i lokalne procesy Node, nie pełne repozytorium. **Nie wykonano**
pełnej macierzy offline, `npm ci`, Firestore Emulator, rzeczywistych
SDK/Auth/App Check/Gemini/Vertex, testów Android/WWW ani deploy.
Brakuje zatwierdzonego `backend/package-lock.json` i dostępu do
zaufanego npm registry. Manualne IAM/billing/TTL/monitoring,
koszt/latencja i E2E nadal otwarte. GitHub Actions pominięte.
Dokumentacja: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`,
`backend/LOCAL_ACCEPTANCE_WP07.md`.

**NEXT:** pełna macierz offline na checkoutcie, zweryfikowany backend
lockfile, osobne preflight i `npm ci` dla root/backend, oba emulatory,
następnie manualny odbiór produkcyjny. **WP-07 nie jest DONE.**

---

## WP-07 — lokalne bramki weryfikacji offline/SDK (2026-10-26)

**WP-07: PARTIAL.** Nowe `tools/verify-wp07-local.mjs` zbiera
powtarzalny odbiór w dwóch jawnych trybach: `--offline` wykorzystuje
sześć istniejących suite Node bez registry, a `--full --reviewed-lockfiles`
wymaga potwierdzenia ręcznego audytu dwóch plików blokady i obecności
`backend/package-lock.json`. Pełny tryb fail-fast sprawdza
`check:lockfile`, wykonuje oddzielne `npm ci` w root i backendzie,
offline matrix, backend/shared check+test, rzeczywisty Firestore Admin
Emulator i osobny emulator klientowych Security Rules. Emulatory używają
wyłącznie jawnych projektów demo i odizolowanego środowiska. Żadnych
uruchomień Actions, deploy ani płatnego API. Dokumentacja:
`backend/LOCAL_ACCEPTANCE_WP07.md`.

**Faktycznie wykonane:** Node.js 22.16.0, **6/6 PASS** na syntetycznych
testach nowego runnera, **2/2 PASS** `node --check`; blob SHA dwóch
testowanych plików potwierdzono z gałęzią. **Nie wykonano** macierzy
offline na rzeczywistym pełnym checkoutcie ani trybu pełnego,
`npm ci`, Firebase Emulator lub live SDK. Nadal brak zatwierdzonego
`backend/package-lock.json` i połączenia z zaufanym registry npm.
Manualne IAM, billing, TTL, monitoring, Auth/App Check/Vertex,
latencja/koszt, bezpieczny deploy oraz Android/WWW pozostają otwarte.
GitHub Actions celowo pominięte. Nie oznaczać WP-07 jako DONE.

**NEXT:** na pełnym checkoutcie uruchomić
`node tools/verify-wp07-local.mjs --offline`; w zaufanej sieci
wygenerować i zrecenzować backend lockfile, potem uruchomić
`node tools/verify-wp07-local.mjs --full --reviewed-lockfiles`
i zgromadzić oddzielne ręczne evidence produkcyjne.

---

## WP-07 — identyfikatory pakietów w lockfile npm (2026-10-26)

**WP-07: PARTIAL.** Dotychczasowy preflight sprawdzał składnię wersji
zagnieżdżonych selektorów, lecz nie sprawdzał *nazw* zależności
w `dependencies`, `optionalDependencies` i `peerDependencies`.
Dopuszczał np. `../escape`, mimo że pochodzenie pakietu jest ograniczone
do registry. Teraz nazwy w deklaracjach transitive, manifestowych
direct dependencies i ścieżkach `node_modules` muszą mieć ograniczoną,
jednoznaczną postać nazwy paczki npm (także `@scope/name`).
Pozostawiono historyczne nazwy z wielkimi literami i zwykłe zakresy
semver; nietypowy wyjątek wymaga przeglądu zamiast wyłączenia reguły.
Nie zmienia to paczek, `package-lock.json`, kontraktów, schematów
Firebase/Room, reguł, prywatnych Sources/PDF ani sekretów.

**Weryfikacja rzeczywiście wykonana:** izolowana suite JS V8
na aktualnych treściach produkcyjnego pliku i testów z GitHub:
**14/14 PASS**, z podstawionymi funkcjami Buffer/URL oraz root
install-surface. Stara implementacja przepuszczała nazwę
`../escape`. Natywny Node 22.16.0: **3/3 PASS** oraz **2/2
kontrole składni** na lokalnie odtworzonym helperze, nie na pełnym
checkoutcie. Nowe testy regresyjne zapisano do
`backend/test/check-lockfile.test.mjs`, lecz **nie uruchomiono ich
natywnie na pełnym repozytorium**. Nie wykonano `npm ci`, pełnej
macierzy backend/shared, Firebase Admin Emulator, Gemini/Vertex,
Auth/App Check ani testów Android/WWW. GitHub Actions nie uruchamiano
z powodu limitu. Nadal brak zaufanego `backend/package-lock.json`
i DNS GitHub/npm w lokalnym środowisku.

**NEXT:** na pełnym checkoutcie wykonać
`node tools/run-offline-tests.mjs`; w sieci z zaufanym registry
wygenerować/zweryfikować lockfile, `check:lockfile`, `npm ci`,
pełne testy backend/shared i Firebase Admin Emulator. Wymagane
manualne IAM, billing, TTL, monitoring, live Auth/App Check/Vertex,
deploy oraz odbiór Android/WWW. Nie oznaczać WP-07 DONE.

---

## WP-07 — odmowa nierejestrowych specyfikatorów zależności tranzytywnych (2026-10-26)

**WP-07: PARTIAL.** Walidator backend lockfile sprawdzał jedynie
`resolved` i `integrity` wpisów, bez kontroli zagnieżdżonych
`dependencies`, `optionalDependencies`, `peerDependencies`.
Dopisano defensywny filtr deklarowanych źródeł: odrzuca specyfikatory
`file:`, `link:`, `workspace:`, `git+`, URL, npm-aliasy, ścieżki
lokalne oraz nieprawidłowe typy; dopuszcza zwykłe zakresy semver,
alternatywy i tagi. Celem jest wykrywanie rozbieżności pomiędzy
rejestrowym tarballem a deklaracją zależności wewnątrz lockfile.
Nie jest to audyt rzeczywistych paczek ani `npm ci`; nietypowe
uprawnione deklaracje trzeba osobno ocenić zamiast wyłączać kontrolę.
Nie zmieniono zależności, Firestore/Room, kontraktów, danych dzieci,
Auth/App Check ani prywatnych Sources/PDF.

**Weryfikacja:** w izolowanym V8 na oryginalnym źródle check-lockfile
i kandydacie 10/10 scenariuszy PASS. Testy regresji Node dopisano, ale
natywnej suity nie wykonano ze względu na brak pełnego checkoutu.
Nie wykonano `npm ci`, SDK, Firebase Admin Emulator, Gemini/Vertex,
Auth/App Check, Android/WWW ani deploy. Brakuje zweryfikowanego
`backend/package-lock.json`; registry/GitHub przez DNS niedostępne.
Actions celowo pominięto.

**NEXT:** na pełnym checkoutcie `node tools/run-offline-tests.mjs`,
zaufany lockfile i `check:lockfile`, `npm ci`, pełne testy Node
i Firebase Admin Emulator, następnie manualne IAM, billing, TTL,
monitoring, Auth/App Check, Vertex/Gemini, latencja/koszt,
kontrolowany odbiór Android/WWW. Nie oznaczać WP-07 DONE.

---

## WP-07 — zgodność prywatnego klucza single_choice z klientem i blind verifier (2026-10-26)

**Cały WP-07: PARTIAL.** Serwerowy `hasUnambiguousSingleChoiceAnswer`
uznawał klucz autora tylko wtedy, gdy odpowiadał ID albo dosłownemu
tekstowi widocznej opcji. Tymczasem obecny Android i niedawno poprawiony
niezależny weryfikator uznają np. `5 cm`/`5cm`,
`5 zł`/`5 PLN`, `1,50 m`/`1.5m`.
Zaufany guard nowo generowanych arkuszy wykorzystuje teraz
`equivalentClientNumericAnswers` do wybrania opcji przez klucz autora.
Wymaga dokładnie jednego dopasowania, zachowuje odmowę przy
równoważnych opcjach, niebezpiecznych znakach i rozbieżnych jednostkach.
Bez zmian kontraktów v1, Firestore/Room, Security Rules, zależności,
sekretów, prywatnych Sources/PDF czy historycznych rekordów.
Weryfikator nadal otrzymuje wyłącznie PublicTest.

**Kontrole rzeczywiście wykonane:** Node.js 22.16.0 na odtworzonym,
zweryfikowanym SHA podzbiorze: istniejące 9/9 PASS;
nowe regresje na starym guardzie 10/11 PASS (oczekiwany FAIL);
po naprawie **12/12 PASS** i **5/5** kontroli składni PASS.
Git blob SHA zmienionego guardu i testu odpowiada gałęzi.
Nie wykonano pełnego checkoutu ani `node tools/run-offline-tests.mjs`,
`npm ci`, pełnej suity SDK, Firebase Admin Emulator, prawdziwego
Gemini/Vertex, Auth/App Check, testów urządzeń i wdrożenia.
GitHub Actions świadomie pominięte (limit).
Dokumentacja: `backend/SINGLE_CHOICE_VERIFIER_SCORER_PARITY_WP07.md`.

**NEXT:** na rzeczywistym pełnym checkoutcie uruchomić macierz offline;
w zaufanej sieci wygenerować i sprawdzić `backend/package-lock.json`,
wykonać `check:lockfile`, `npm ci`, komplet backend/shared oraz
Firestore Admin Emulator; następnie manualny przegląd IAM, billing, TTL,
monitoringu, live Auth/App Check/Vertex i integracji Android/WWW.
Nie oznaczać WP-07 DONE bez spełnienia wszystkich kryteriów.

---

## WP-07 — zgodność blind-verifier single_choice z punktacją Androida (2026-10-26)

**WP-07: PARTIAL.** Dotąd niezależny weryfikator odrzucał poprawne
odpowiedzi, gdy model zapisał numer i jednostkę inaczej niż widoczna
opcja (`5 cm` / `5cm`, `5 zł` / `5 PLN`), mimo że istniejący
Android ocenia je jako równoważne. W `backend/src/answer-equivalence.mjs`
opcja jest teraz odnajdywana również przez istniejący, konserwatywny
`equivalentClientNumericAnswers`, ale wyłącznie przy **jednym**
dopasowaniu. Niejednoznaczne historyczne alternatywy, błędne jednostki
i Unicode-homoglify nadal są odrzucane. Niezależny model nadal widzi
wyłącznie publiczny test, bez klucza odpowiedzi. Bez zmian
kontraktów v1, Firestore/Room, reguł, zależności lub prywatnych Sources.

**Weryfikacja:** odtworzone dokładne GitHub pliki na Node 22.16.0;
pierwotne 4/4 PASS, nowe regresje na starym kodzie 5/6 (oczekiwany
FAIL dla `5 cm` / `5cm`), po naprawie dwa zestawy
**10/10 PASS** i trzy kontrole składni PASS. SHA zmienionego
modułu i testów odpowiadają commitowanym blobom.
To **nie** jest pełny checkout: `node tools/run-offline-tests.mjs`
nie wykonano. Brak zweryfikowanego `backend/package-lock.json`
i `npm ci` (DNS npm `EAI_AGAIN`), pełnych testów SDK,
Firestore Admin Emulator, live Gemini/Vertex i Auth/App Check,
Android/WWW oraz wdrożenia. GitHub Actions pominięte (limit).
Dokumentacja: `backend/SINGLE_CHOICE_VERIFIER_SCORER_PARITY_WP07.md`.

**NEXT:** pełna macierz offline na rzeczywistym checkoutcie,
zweryfikowany backend lockfile, `check:lockfile`, `npm ci`,
pełne backend/shared i Firestore Admin Emulator; następnie
manualne IAM/billing/TTL/monitoring, live Auth/App Check/Vertex,
latencja/koszty, Android/WWW i odbiór wdrożenia.
Bez bramek nie oznaczać WP-07 DONE.

---

## WP-07 — odrzucanie równoważnych opcji single_choice (2026-10-26)

**WP-07: PARTIAL.** Walidator nowo generowanych pytań `single_choice`
przepuszczał np. `5` / `5 cm` lub `5 PLN` / `5 zł` w różnych
opcjach A/B, chociaż aktualny Android `DeterministicScorer` punktuje je
jako równoważne. Zwiększało to ryzyko niejednoznacznej prawidłowej
odpowiedzi. Teraz serwerowy guard sprawdza parami równoważność
`equivalentClientNumericAnswers` przed przyjęciem nowego arkusza,
zarówno w adapterze Gemini, jak i w zaufanym rdzeniu. Nie dotyczy
historycznych kluczy, wielokrotnego wyboru (tam oceniamy ID), schematów
v1, profili, Firestore/Room, reguł, zależności, sekretów ani Sources.

Faktycznie wykonano **14/14** testów/kallbacków w izolowanym JS V8
na źródłach z GitHub i kandydacie; wcześniej odtworzono błąd.
**Nie wykonano** natywnej pełnej suity Node.js, `npm ci`, Firebase
Admin Emulator, prawdziwego Gemini, Auth/App Check ani klientów.
GitHub Actions pominięto. Dokumentacja i dalsze kroki:
`backend/SINGLE_CHOICE_SCORER_PARITY_WP07.md`.

**NEXT:** na pełnym checkoutcie `node tools/run-offline-tests.mjs`;
w zaufanej sieci utworzyć/zrecenzować `backend/package-lock.json`,
wykonać `check:lockfile`, `npm ci`, pełne backend/shared
i Firestore Admin Emulator; następnie manualne IAM, billing, TTL,
monitoring, Auth/App Check, Vertex/Gemini oraz odbiór Android/WWW.
Bez tych bramek nie oznaczać WP-07 jako DONE.

---

## WP-07 — zgodność numerycznych odpowiedzi z Androidem (2026-10-26)

**Cały WP-07: PARTIAL.** Niezależny weryfikator odpowiedzi w formacie
`numeric` wcześniej przyjmował Unicode NFKC (`５` i `5`) mimo
braku takiej normalizacji w Android `DeterministicScorer`, a zarazem
odrzucał poprawne według Androida warianty jednostek (`5 cm`/`5cm`,
`5 zł`/`5 PLN`, `1,50 m`/`1.5m`). To mogło prowadzić do
zaakceptowania przez backend zestawu z kluczem, którego Android
nie punktowałby jednakowo, albo do niepotrzebnej ponownej płatnej
generacji.

Porównanie niezależnych odpowiedzi `numeric` naśladuje teraz istniejący
`DeterministicScorer.equivalentScalar`: ograniczony odczyt liczby dziesiętnej,
opcjonalna jednostka i jawne synonimy, dokładna równość dziesiętna
bez float oraz brak NFKC w wariancie tekstowym. Wartości z różnymi
jawnymi jednostkami pozostają niezgodne. Zmiana dotyczy wyłącznie
oceny zgodności odpowiedzi przez serwer przy nowym generowaniu; nie
zmienia istniejących rekordów, kluczy, punktacji, wersji profili,
schematów Firestore/Room, reguł, bibliotek, sekretów ani prywatnych Sources.
Nie jest to dowód pełnej zgodności WWW.

**Wykonano lokalnie na odtworzonym podzbiorze repo** (pierwotne Git blob
SHA potwierdzone względem GitHub `main`): dwie nowe regresje najpierw
FAIL na wcześniejszym kodzie; po poprawce `node --test
backend/test/*.test.mjs` — **11/11 PASS** (trzy zestawy),
`node --check` pięciu odpowiednich plików — **5/5 PASS**.
Porównano dodatkowo przykłady z fragmentem implementacji Kotlin
`DeterministicScorer` w `kotlinc -script`; nie uruchamiano
oryginalnych testów ani buildu aplikacji Android. Przetestowane
bloby JS są identyczne z commitowanymi. Szczegóły:
`backend/NUMERIC_ANSWER_PARITY_WP07.md`.

**Nie wykonano** pełnej macierzy `node tools/run-offline-tests.mjs` na
rzeczywistym checkoutcie, pełnej suity backend/shared, `npm ci`,
Firestore Admin Emulator, Auth/App Check, Vertex/Gemini ani
integracji Android/WWW. Brak zweryfikowanego
`backend/package-lock.json`; registry npm zwraca `EAI_AGAIN`.
GitHub Actions nie uruchamiano (wyczerpany limit).
Nie oznaczać WP-07 jako DONE bez manualnych bramek.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
w zaufanym środowisku przygotować/zweryfikować
`backend/package-lock.json`, `check:lockfile`, `npm ci`,
pełne backend/shared i Firestore Admin Emulator; następnie manualne
IAM, billing, TTL, monitoring, Auth/App Check, Vertex/Gemini,
wdrożenie i odbiór Android/WWW.

---

## WP-07 — potwierdzanie wykonywania testów w macierzy offline (2026-10-26)

**Cały WP-07: PARTIAL.** Dotychczas `tools/run-offline-tests.mjs`
traktował `node --test` z kodem wyjścia 0 jako PASS, chociaż Node 22
zwraca kod 0 także dla pliku `.test.mjs`, w którym nie ma żadnego
`node:test` (syntetyczny jeden „zaliczony” subtest), a także dla
zestawów zawierających wyłącznie `skip` / `todo`.
To mogło generować fałszywe zielone potwierdzenie pokrycia.

Macierz teraz uruchamia testy z raporterem TAP, sprawdza pojedyncze,
pełne podsumowanie liczb `tests/pass/fail/cancelled/skipped/todo`,
wymaga wszystkich testów zaliczonych bez pominięć oraz odrzuca
syntetyczne subtesty będące samą nazwą pliku. Zachowuje diagnostykę
z procesów potomnych; osobny skrypt `shared/validate-contracts.mjs`
pozostaje kontrolowany kodem wyjścia. Nie zmieniono listy sześciu
zestawów, granic czasu, schematów danych, zależności ani sekretów.

**Rzeczywista weryfikacja:** Node.js 22.16.0 na lokalnej kopii dokładnie
tych dwóch plików (Git blob SHA `be4b56a2662b886f1b1ea7645e79385e31fd44a7`
i `cb8fdcf253f8b5a2baad7211873e3cf05deb444c`):
`node --test tools/run-offline-tests.test.mjs` — **8/8 PASS**,
dwa `node --check` — **PASS**. Odtworzono w rzeczywistych procesach
Node zarówno pozornie zaliczony pusty plik, jak i przypadki skip/TODO;
po zmianie cała właściwa suita jest oznaczana FAIL. **Nie wykonano**
kompletnej macierzy na pełnym checkoutcie, `npm ci`, pełnej suity
backend/shared ani Firebase Admin Emulator.

**NEXT:** uruchomić `node tools/run-offline-tests.mjs` na pełnym
checkoutcie; w środowisku z zaufanym rejestrem npm przygotować i
zrecenzować `backend/package-lock.json`, wykonać `check:lockfile`,
`npm ci`, pełne backend/shared i Admin Emulator. Nadal manualne:
IAM, billing, TTL, monitoring, Auth/App Check, Vertex/Gemini,
wdrożenie i Android/WWW. Actions pominięto (limit). Nie oznaczać
WP-07 jako DONE bez brakujących bramek.

---

## WP-07 — lokalna macierz regresji bez zależności npm (2026-10-26)

**Cały WP-07: PARTIAL.** Przy niedostępnym registry wcześniejsze
przebiegi testowały tylko pojedyncze helpery, mimo istnienia szerszych
testów Node niezależnych od SDK. Dodano `tools/run-offline-tests.mjs`
i `npm run test:offline` jako jawny, powtarzalny punkt wejścia.
Uruchamia osobno sześć zestawów: walidację shared, shared unit,
backend unit, importer Sources unit, statyczny model Firestore i
regresje runnera. Pusta/missing suite, błąd testu, brak procesu i
timeout są FAIL; nie uruchamia się automatycznie Firebase Emulator
ani GitHub Actions. Narzędzie nie deklaruje zielonego SDK/CI.

**Wykonane lokalnie:** Node.js 22.16.0:
`node --test tools/run-offline-tests.test.mjs` — 5/5 PASS
w izolowanym syntetycznym drzewie; `node --check` obu nowych
plików — 2/2 PASS. Git blob SHA obu plików zgodne z testowanym
kandydatem. **Nie wykonywano na rzeczywistym checkoutcie**
pełnego `node tools/run-offline-tests.mjs` ani `npm ci`;
npm registry i prywatny checkout są niedostępne w lokalnym runtime.
Nie ma zweryfikowanego `backend/package-lock.json`.
Bez zmian bibliotek, backend runtime, kontraktów, Firestore/Room,
reguł, prywatnych Sources/PDF lub sekretów.

**NEXT:** na pełnym checkoutcie uruchomić macierz offline oraz
przywrócić zaufany dostęp do npm, wygenerować/przejrzeć lockfile,
wykonać `check:lockfile`, `npm ci`, pełne backend/shared,
Firebase Admin Emulator, a następnie manualne IAM/billing/TTL,
monitoring, Auth/App Check, Vertex/Gemini i odbiór Android/WWW.
Nie oznaczaj WP-07 jako DONE bez bramek.

---
## WP-07 — ochrona faktycznego drzewa instalacji npm (2026-10-26)

**Cały WP-07: PARTIAL.** Przegląd strukturalny `backend/package-lock.json` mógł
sprawdzać zatwierdzony lockfile, podczas gdy `npm ci` użyłby nadrzędnego
`npm-shrinkwrap.json`. Z kolei niezrecenzowane root `overrides` lub
`workspaces` w manifeście mogłyby zmieniać pochodzenie i rozwiązywanie
zależności pomimo dotychczasowej kontroli root skryptów.

Offline `check:lockfile` odrzuca teraz obecność `backend/npm-shrinkwrap.json`
zanim odczyta lockfile. Wspólna bramka odrzuca root `overrides`,
`workspaces` i `packageExtensions` w manifeście i metadanych lock root.
To doprecyzowanie polityki instalacji; legalne zmiany wymagają osobnego
przeglądu. Nie zmieniono zależności, Firestore/Room, kontraktów, reguł,
sekretów ani Sources/PDF.

Kontrole rzeczywiście wykonane: Node.js 22.16.0 — **4/4 PASS** testów
`backend/test/lockfile-resolution-policy.test.mjs`, 2/2 PASS `node --check`
dla modułu i testu; oba testowane bloby identyczne z zapisanymi na GitHub.
Pełna suita backend/shared, natywne testy istniejącego skryptu CLI,
`npm ci` i Firebase Emulator **nie były wykonane**. Nadal brak zaufanego
`backend/package-lock.json` (npm registry niedostępny, DNS `EAI_AGAIN`).
GitHub Actions celowo pominięto.

**NEXT:** uzyskać dostęp do zaufanego npm, wygenerować i zrecenzować
`backend/package-lock.json`, wykonać `check:lockfile`, `npm ci`,
pełne testy backend/shared i Firestore Admin Emulator, a następnie manualne
IAM/billing/TTL/monitoring, Auth/App Check, Vertex/Gemini, deploy i Android/WWW.
Bez tych bramek WP-07 pozostaje PARTIAL.

---

## WP-07 — walidacja odczytanego terminu Firestore lease (2026-10-26)

**Cały WP-07: PARTIAL.** Dotychczasowe kontrole zabezpieczały zegar i
nowo obliczony deadline, lecz ufały już istniejącemu `leaseUntil`, jeśli
był dodatnią bezpieczną liczbą całkowitą. Rekord z terminem w odległej
przyszłości (np. `now + 300001`) powodował bezterminowe `pending`,
autoryzował `jobs.isActive`, pozwalał `renew` i `finish` zapisać
PublicTest oraz prywatny answer key. Odtworzono to na aktualnym
wcześniejszym kodzie portu Firestore w izolowanym V8.

`isRepresentableFirestoreLease` sprawdza zakres dat zapisanych,
a `isActiveFirestoreLease` wymaga dodatniej pozostałej długości
najwyżej 300 s (maksimum portu, również przy innym starszym workerze).
Wszystkie ścieżki `claim`, `renew`, `isActive`, `finish` odrzucają
uszkodzone aktywne lease. Ważne, lecz wygasłe rekordy nadal można
odzyskać; zniekształconych nie naprawiamy po cichu. Nie zmieniono
domyślnego lease, reguł, schematów, Room, zależności, sekretów ani Sources.

**Faktyczne kontrole:** Node.js 22.16.0, natywne
`node --test backend/test/firestore-clock.test.mjs`: **10/10 PASS**,
`node --check` modułu i testu: **2/2 PASS**, lokalne pliki mają SHA
zgodne z GitHub. W izolowanym V8 uruchomiono prawdziwą treść starego
i nowego portu z atrapami Firestore/transakcji/protokołu: poprzedni
kod zaakceptował sztuczny termin i zapisał privateAnswerKey; nowy
zatrzymał `isActive`, `renew`, `claim` i `finish` bez zapisu
testu/klucza. Nowe regresje integracyjne portu zostały zapisane, ale
**nie były wykonywane natywnie**. Wciąż nie wykonano `npm ci`,
pełnej suity backend/shared ani prawdziwego Admin Emulator.
`registry.npmjs.org` nadal ma błąd DNS `Could not resolve host`;
nie wygenerowano niezweryfikowanego `backend/package-lock.json`.
GitHub Actions celowo pominięto (wyczerpany limit).

**Otwarte manualnie:** IAM, billing, Firestore TTL, monitoring,
rzeczywiste Firebase Auth/App Check, Vertex/Gemini, koszty/latencja
i odbiór integracji Android/WWW. **NEXT:** w zaufanym środowisku npm
wygenerować/audytować lockfile, wykonać `npm ci`, pełne Node
backend/shared i Firestore Admin Emulator; dopiero potem manualne
bramki wdrożenia. WP-07 nie jest DONE.

---

## WP-07 — ograniczenie końcowego terminu lease Firestore (2026-10-26)

**WP-07: PARTIAL.** Poprzednia poprawka sprawdzała, czy zegar `now` jest
skończoną, nieujemną liczbą całkowitą w zakresie `Date`. Mimo tego
`now + leaseMs` mogło przekroczyć górną granicę już po walidacji zegara.
W `jobs.claim` (odzyskiwanie wygasłego lease i starego retry) oraz
`jobs.renew` mogło to pozostawić niereprezentowalny deadline.
Wszystkie cztery miejsca tworzące lease w porcie Firestore używają teraz
`boundedLeaseUntil(now, leaseMs)`; przy przepełnieniu transakcja
odmawia zapisu. Bez zmiany czasu trwania lease, schematów, baz danych,
reguł, SDK, kluczy, danych dzieci lub Sources/PDF.

**Faktyczne sprawdzenie:** Node.js 22.16.0:
`node --test backend/test/firestore-clock.test.mjs` **7/7 PASS**,
`node --check` modułu i testu **2/2 PASS**. Git blob SHA tych
dwóch plików porównano z kodem przetestowanym lokalnie. W izolowanym V8
uruchomiono aktualny kod portu z podstawionym generatorem identyfikatorów,
walidatorem payloadu i transakcją w pamięci: odrzucony odzysk wygasłego
lease, odrzucone przedłużenie aktywnego lease bez zapisu oraz pozytywna
kontrola zwykłego odnowienia — **3/3 scenariusze**. Do istniejącego testu
portu dopisano regresję integracyjną, **nie uruchomiono jej natywnie**.
To nie jest dowód działania Firestore Admin SDK ani emulatora.

**Otwarte:** realny `backend/package-lock.json`, `npm ci`,
pełne testy backend/shared i Firestore Admin Emulator; w tej instancji
DNS `registry.npmjs.org` nadal nie działa. Manualne: IAM/billing/TTL,
monitoring, Auth/App Check, Vertex/Gemini i odbiór Android/WWW.
GitHub Actions celowo nieuruchomione ze względu na limit.

**NEXT:** zweryfikować lockfile z zaufanego npm, uruchomić `npm ci`,
pełną natywną suitę i emulator; dopiero potem manualne bramki wdrożenia.
WP-07 nie jest DONE.

---

## WP-07 — fail-closed zegar w transakcji Firestore finish (2026-10-26)

**WP-07: PARTIAL.** `jobs.finish` nie sprawdzał czy zegar zwraca nieujemne,
całkowite milisekundy UTC. Przy błędnym wskazaniu `-1` można było przejść
warunek ważności lease i zatwierdzić publiczny arkusz razem z prywatnym
kluczem odpowiedzi; odtworzono ten problem w izolowanym V8 z rzeczywistym
kodem portu i atrapą transakcji Firestore. Ujednolicono walidację czasu
w `claim`, `renew`, `isActive` i `finish` przez pomocniczy moduł bez SDK,
z limitem reprezentowalnego czasu `Date`. Bez zmian schematów, migracji,
Firestore/Room/Rules, sekretów i prywatnych Sources/PDF.

**Wykonane:** natywny Node.js 22.16.0, 3/3 testy modułu PASS,
2/2 kontrole składni PASS; izolowany V8 sprawdził 4/4 nieprawidłowe
wskazania czasu bez zapisu privateAnswerKeys po poprawce. Dodano regresję
integracyjną Firestore portu, **niewykonaną natywnie**. Brak pełnej suity
backend/shared, prawdziwego Firestore Emulator i `npm ci`, ponieważ nadal
brakuje zweryfikowanego `backend/package-lock.json`, a registry npm
zwraca `EAI_AGAIN`. GitHub Actions świadomie pominięto.

**NEXT:** prawdziwy lockfile z zaufanego npm, `npm ci`, pełne testy
shared/backend i Firestore Admin Emulator; manualne IAM/billing/TTL,
monitoring, Auth/App Check, live Gemini/Vertex i odbiór Android/WWW.

---

## WP-07 — weryfikacja root npm przed instalacją (2026-10-26)

**Cały WP-07: PARTIAL.** Strukturalny audyt przyszłego `backend/package-lock.json`
odrzuca teraz dodatkowe root grupy zależności (`devDependencies`,
`optionalDependencies`, `peerDependencies`, `bundleDependencies` i
`bundledDependencies`) w `package.json` oraz w root lockfile. Odrzuca też
backendowe lifecycle scripts wykonywane podczas instalacji/pakowania.
To jawna polityka tylko dla obecnego backendu z trzema przypiętymi
zależnościami runtime. Dodanie legalnej grupy wymaga osobnego przeglądu
i zmiany polityki; nie ignorujemy jej po cichu.

**Weryfikacja:** oryginalny checker zaakceptował syntetyczny
`preinstall`; po zmianie został on odrzucony. Natywnie Node 22.16.0:
`node --test backend/test/check-lockfile.test.mjs`
`backend/test/lockfile-install-surface.test.mjs` — **15/15 PASS**
(9 dotychczasowych regresji i 6 nowych, w tym dwie integracje)
oraz cztery `node --check` — **4/4 PASS** na lokalnym kandydacie;
blob SHA oryginalnego testu i trzech testowanych plików jest zgodny z GitHub.
Nie wygenerowano lockfile ani nie wykonano `npm ci`, pełnej suity
backend/shared, Firebase Emulator, live Auth/App Check/Vertex ani
manualnego IAM, billing, TTL, monitoringu, wdrożenia i odbioru klientów.
Rejestr npm z tego środowiska nadal niedostępny (DNS). Actions pominięte.
Bez zmian bibliotek, schematów, Firestore/Room/Rules, sekretów i Sources/PDF.

**NEXT:** zaufany npm, prawdziwy zweryfikowany lockfile, `npm ci`,
pełne testy backend/shared i Firestore Admin Emulator, później
manualne IAM/billing/TTL/monitoring/Auth/App Check/Vertex/Android/WWW.

---

## WP-07 — budżet także podczas claim Firestore (2026-10-26)

**Cały WP-07: PARTIAL.** Poprzednio monotoniczny limit 100 s startował dopiero
po `jobs.claim`. Długa transakcja mogła więc rozpocząć kolejny płatny etap
Gemini tuż przed faktycznym timeoutem Firebase Callable 120 s. Teraz
budżet powstaje po podstawowej kontroli żądania, ale **przed** liczeniem
fingerprint, `jobs.claim` i odczytem zatwierdzonego profilu. Po
przekroczeniu limitu, cofnięciu zegara, błędnym odczycie lub wyjątku
budżet pozostaje zamknięty — nie wznowi wywołań modelu. Lease Firestore
nadal musi być aktualny. Nie przerywamy wywołań AI już trwających,
więc nie gwarantujemy odpowiedzi przed 120 s.

**Faktyczne testy:** Node 22.16.0 `node --test
backend/test/generation-work-budget.test.mjs`: **8/8 PASS** na
zweryfikowanym lokalnym kandydacie, `node --check` modułu i testu:
**2/2 PASS**. Dopisano 2 testy rdzenia dla opóźnionego claim i profilu,
**niewykonane natywnie**. Npm `EAI_AGAIN`: nadal brak zweryfikowanego
`backend/package-lock.json`, `npm ci`, pełnej suity backend/shared
oraz prawdziwego Firebase Admin Emulator. Actions celowo pominięto.
Bez zmian kontraktów, Firestore/Room/Rules, SDK, sekretów, danych dzieci
czy prywatnych Sources/PDF.

**NEXT:** działający zaufany npm i lockfile, `npm ci`, pełne testy
backend/shared, emulator Firestore, rzeczywisty pomiar czasu/kosztów
Gemini, Auth/App Check, IAM/billing/TTL/monitoring i odbiór klientów.

---
## WP-07 — budżet czasu przed kolejnymi wywołaniami AI (2026-10-26)

**Cały WP-07: PARTIAL.** Callable v2 ma timeout 120 s, a duży arkusz
może wywołać Gemini wiele razy w partiach. Zaufany generator od momentu
uzyskania lease pilnuje monotonicznego okna pracy 100 s, zostawiając
20 s na zamknięcie operacji. Przed każdym płatnym planner/writer/verifier
(i każdą partią) sprawdza okno razem z aktywnością Firestore lease;
ponawia sprawdzenie po asynchronicznym odczycie lease. Po przekroczeniu
limitu nie zaczyna następnego wywołania AI, nie zapisuje częściowego
arkusza i zwraca bezpieczne, ponawialne TEMPORARILY_UNAVAILABLE.
Nie anuluje już trwających żądań AI i nie gwarantuje końca poniżej 120 s.

**Faktycznie wykonano:** Node.js 22.16.0,
`node --test backend/test/generation-work-budget.test.mjs` **6/6 PASS**,
`node --check` nowego modułu i testu **2/2 PASS**. Dopisano 3 regresje
integracyjne rdzenia, **nie wykonano ich natywnie**. npm ping ponownie
zwrócił DNS `EAI_AGAIN`; nadal brak zweryfikowanego
`backend/package-lock.json`, `npm ci`, pełnej suity backend/shared,
Firebase Admin Emulator oraz live Gemini/Auth/App Check/Android/WWW.
Nie uruchamiano Actions (limit). Bez zmian zależności, kontraktów v1,
Firestore/Room/Rules, sekretów, danych dzieci i prywatnych Sources/PDF.

**NEXT:** zaufany npm + lockfile, `npm ci`, pełne natywne testy
backend/shared, Firebase Admin Emulator, pomiar realnej latencji i kosztu
Gemini oraz manualne IAM/billing/TTL/monitoring/Auth/App Check/klienci.
WP-07 nie jest DONE.

---

## WP-07 — ochrona rdzenia przed rzucającym getterem kodu błędu (2026-10-25)

**WP-07: PARTIAL.** `generation-core.mjs` odczytywał bezpośrednio
`e?.code` w `catch` dla etapów planner/writer/verifier. Obiekt błędu SDK
może mieć rzucający getter albo unieważniony Proxy; sam odczyt omijał wtedy
obsługę błędów protokołu generatora. Rdzeń używa teraz
`readTransientGeneratorCode`, który w `try/catch` odczytuje tylko kod
raz i akceptuje wyłącznie `RATE_LIMITED` lub
`TEMPORARILY_UNAVAILABLE`. Niezrozumiała metadana pozostaje
nieklasyfikowana; istniejący limit dwóch prób i końcowy
`GENERATION_FAILED` zostają zachowane. Brak informacji SDK w odpowiedzi.

**Faktycznie wykonano:** reprodukcję wyjątku poprzedniego odczytu
na Node.js 22.16.0; natywne `node --test backend/test/core-error-code.test.mjs
backend/test/provider-error-classifier.test.mjs` **10/10 PASS**
(3 nowe + 7 istniejących), trzy `node --check` dla helpera
i obu testów **PASS**. Testowane pliki mają SHA zgodne z GitHub.
Dodano sześć scenariuszy integracyjnych generatora (trzy etapy x dwa
rodzaje wyjątku), ale **nie uruchomiono ich natywnie**.
Bez `npm ci`, pełnej suity backend/shared i Firebase Emulator;
`registry.npmjs.org` nadal zwraca `EAI_AGAIN`, a zweryfikowany
`backend/package-lock.json` nie istnieje. GitHub Actions pominięto (limit).
Bez zmian SDK, schematów, Firestore/Room/Rules, sekretów, danych dzieci,
kontraktów i prywatnych Sources/PDF.

**NEXT:** przywrócić dostęp do zaufanego npm, wygenerować/zweryfikować
lockfile, wykonać pełne testy Node i Firestore Admin Emulator, a następnie
manualne IAM/billing/TTL/monitoring, Auth/App Check, Vertex/Gemini,
pomiar kosztów/latencji i odbiór Android/WWW.

---

## WP-07 — odporna klasyfikacja wyjątków w Firebase Callable (2026-10-25)

**Cały WP-07: PARTIAL.** Wyjątek SDK przekazany do catch handlera
Firebase Functions v2 może mieć rzucający getter `code` lub być
unieważnionym Proxy. Dotychczasowe `error?.code` samo mogło wtedy
rzucić drugi wyjątek, omijając jawnie bezpieczne mapowanie do
`HttpsError('internal', 'Generation service temporarily unavailable')`
i anonimowy wpis telemetrii `INTERNAL`. Nowy,
niezależny `isInvalidArgumentFailure` defensywnie bada **tylko**
`code`; niedostępne metadane oznaczają błąd wewnętrzny (fail closed),
a własny błąd walidacji `invalid-argument` pozostaje rozpoznawany.
Nie odczytujemy `message`, `cause`, `stack` ani danych użytkownika.

**Wykonane:** odtworzono wyjątek starego odczytu na Node.js 22.16.0;
nowe natywne testy klasyfikatora `node --test
backend/test/callable-error-code.test.mjs`: **6/6 PASS**,
`node --check` nowego modułu/testu: **2/2 PASS**.
Dodano 2 regresje pełnego syntetycznego handlera, **niewykonane
natywnie** w tym przebiegu. `backend/package.json` uwzględnia
nowy moduł w statycznym `check`. Zależności bez zmian;
DNS `registry.npmjs.org` nadal `EAI_AGAIN`, więc bez
zweryfikowanego `backend/package-lock.json`, `npm ci`,
pełnych testów backend/shared i Firebase Admin Emulator.
Rzeczywisty Auth/App Check, Vertex, IAM/billing/TTL/monitoring,
wdrożenie i Android/WWW nadal wymagają osobnych testów.
GitHub Actions nie uruchamiano (limit). Bez zmian kontraktów,
Firestore/Room/Rules, sekretów, danych dzieci lub Sources/PDF.
**NEXT:** zaufany lockfile, `npm ci`, pełne testy Node,
Firebase Emulator i manualny odbiór wdrożenia. WP-07 pozostaje PARTIAL.

---

## WP-07 — kanoniczna tożsamość artefaktów npm w lockfile (2026-10-25)

**Cały WP-07: PARTIAL.** Lokalny walidator
`backend/scripts/check-lockfile.mjs` dotąd dopuszczał dla wpisu
`node_modules/firebase-admin` dowolny inny artefakt z tego samego hosta
`registry.npmjs.org`, o ile URL zawierał `/-/`. Nie wystarczało
to do sprawdzenia związku nazwy i wersji paczki z plikiem tarball.
Teraz każda ścieżka wpisu, także zagnieżdżona i scoped, jest porównywana
z kanonicznym URL `/<nazwa>/-/<ostatni-segment-nazwy>-<wersja>.tgz`;
kod obsługuje też poprawnie kodowany slash dla scoped npm.
Niezgodna zadeklarowana `pkg.name` jest odrzucana zamiast umożliwiać
niejawny alias (ewentualny legalny alias wymaga osobnego przeglądu).
Sprawdzenie nadal jest offline, bez pobierania pakietów.

Zweryfikowano natywnie Node.js 22.16.0: **9/9 PASS**
(`node --test backend/test/check-lockfile.test.mjs`) oraz
`node --check` obu zmienionych plików — **2/2 PASS**. SHA obu
testowanych plików zgadza się z zapisanymi blobami GitHub. Nie było
`backend/package-lock.json`, `npm ci`, pełnej suity backend/shared
ani Firestore Emulator: sieć nadal zwraca `EAI_AGAIN` dla npm.
Nie jest to weryfikacja podpisów, archiwów, podatności czy zależności
przechodnich. Bez zmian wersji SDK, Firestore, Room, źródeł i sekretów.
GitHub Actions nie uruchamiano z powodu wyczerpanego limitu.

**NEXT:** wygenerować i przejrzeć rzeczywisty `backend/package-lock.json`
w zaufanym środowisku, wykonać `check:lockfile`, `npm ci`,
pełne testy backend/shared i Firestore Admin Emulator; następnie
manualne Auth/App Check, IAM/billing/TTL/monitoring, Gemini/Vertex,
wdrożenie oraz odbiór Android/WWW. WP-07 pozostaje PARTIAL.

---

## WP-07 — lokalny preflight pliku blokady zależności backendu (2026-10-25)

**Cały WP-07: PARTIAL.** Dodano nieuruchamiający npm walidator
`backend/scripts/check-lockfile.mjs` i 6 natywnych regresji. Walidator
sprawdza zgodność zestawu oraz dokładnych wersji 3 bezpośrednich
zależności z `backend/package.json`, wersję lockfile v3, integralność
struktury wpisów, wyłącznie HTTPS z `registry.npmjs.org` i obecność
metadanych SHA-512. Nie pobiera pakietów i nie weryfikuje faktycznych
sum tarballi — to nadal robi `npm ci`. Nie jest to audyt podatności.
Skrypt nie jest częścią domyślnego `npm test`, by brak lockfile nie
blokował istniejących testów.

**Faktycznie uruchomiono:** lokalny Node.js 22.16.0:
`node --test backend/test/check-lockfile.test.mjs` **6/6 PASS** oraz
`node --check` obu nowych plików **2/2 PASS**, na odtworzonym
kandydacie przed zapisem do GitHub. `npm ping` ponownie dał
`EAI_AGAIN`; nadal **nie wygenerowano ani nie zweryfikowano**
`backend/package-lock.json`. Bez pełnych testów native backend/shared,
Firestore Admin Emulator, live Auth/App Check, Vertex/Gemini,
Android/WWW i deploymentu. GitHub Actions celowo nie uruchomiono (limit).
Nie zmieniono wersji paczek, API, schematów, migracji, reguł,
sekretów ani Sources/PDF.

**NEXT:** w zaufanym środowisku z działającym npm wygenerować lockfile
przez `npm --prefix backend install --package-lock-only --ignore-scripts`,
uruchomić `npm --prefix backend run check:lockfile`, sprawdzić diff,
`npm --prefix backend ci`, `npm --prefix backend run check`,
`npm --prefix backend test`, `npm --prefix shared test`,
a następnie dedykowany Firebase Admin Emulator i manualne
IAM/billing/TTL/monitoring/Auth/App Check/Vertex/klienci.
Do czasu dowodów **WP-07 pozostaje PARTIAL**.

---

## WP-07 — zgodność prostych liczb dziesiętnych w niezależnej weryfikacji (2026-10-25)

**Cały WP-07: PARTIAL.** Dwa niezależne modele mogły wskazać tę samą
wartość liczbową w formie `2,50` i `2.5`, ale dotychczasowe porównanie
wyłącznie tekstowe uznawało to za rozbieżność, marnując próby i wywołania AI.
`backend/src/numeric-answer-equivalence.mjs` porównuje teraz dokładnie,
bez Number/float i zaokrągleń, proste zapisy dziesiętne dla
`formatId:numeric`: znak +/- (w tym -0), polski przecinek lub kropka,
zera wiodące i końcowe. Limit wejścia wynosi 128 znaków. Nie próbuje
obliczać wyrażeń, ułamków, jednostek, notacji wykładniczej ani zgadywać
matematycznej równoważności innych formatów; dla nich pozostaje ścisłe
porównanie dotychczasowe. Odrębny niezależny verifier wciąż dostaje
wyłącznie PublicTest bez PrivateAnswerKey. Punktacja klienta pozostaje
deterministyczna.

**Faktyczne testy:** lokalny Node.js 22.16.0, odtworzony na podstawie
plików repo (poprzedni moduł o SHA zgodnym z main):
`node --test backend/test/{answer-equivalence,numeric-answer-equivalence}.test.mjs`
**8/8 PASS**, z odtworzeniem odrzucenia `2,50` vs `2.5` na poprzednim
main. Kontrole `node --check` nowych/zmienionych plików PASS.
Nie wykonano pełnej suity backend/shared ani Firebase Admin Emulator,
live Auth/App Check, Vertex/Gemini, Android/WWW i wdrożenia. Nadal nie ma
zweryfikowanego `backend/package-lock.json`: `npm ping` zakończył
się DNS `EAI_AGAIN`. GitHub Actions celowo pominięte (limit).
Nie zmieniano kontraktów v1, Firestore/Room, rules, zależności npm,
sekretów, danych uczniów ani prywatnych Sources/PDF.

**NEXT:** w zaufanym środowisku z dostępem do npm wygenerować/zweryfikować
lockfile, wykonać pełne testy backend/shared i Firestore Admin Emulator;
następnie manualne IAM, billing, TTL/monitoring, live Auth/App Check/Vertex,
pomiar kosztów/latencji oraz kontrolowany odbiór Android/WWW.
Nie oznaczać WP-07 DONE przed wszystkimi bramkami.

---

## WP-07 — kontrolowane partie serwerowego Gemini writer (2026-10-25)

**Cały WP-07: PARTIAL.** Jedno wywołanie writer próbowało zwracać do 50
pytań wraz z prywatnymi rozwiązaniami, mimo sztywnego limitu tokenów wyjścia
i 40 000 znaków wejścia. Nowy `backend/src/writer-batches.mjs` dzieli
plan na maksymalnie dziesięć kolejnych partii po najwyżej pięć pytań.
Przed **pierwszym płatnym wywołaniem** sprawdza, czy wszystkie partie
mieszczą się w limicie wejścia. Każdą partię waliduje osobno, zachowuje
kolejność i składa kompletny arkusz dopiero po zakończeniu wszystkich
partii. Błąd którejkolwiek części nie zwraca częściowego arkusza.
Rdzeń przekazuje writerowi autorytatywną sondę lease; przed każdą płatną
partią sprawdzana jest aktualna dzierżawa. Utrata lease kończy próbę bez
kolejnych wywołań modelu i bez zapisu prywatnego klucza.

To **nie** jest gwarancja poprawności matematycznej ani jakości modelu:
niezależny verifier nadal musi rozwiązać cały publiczny arkusz.
Nie zmieniono kontraktów v1, Firestore/Room, reguł Firebase, danych dzieci,
zależności SDK, sekretów ani prywatnych PDF/Sources. Potencjalnie rosną
koszt i opóźnienie: do dziesięciu płatnych writer calls na próbę generacji;
przed wdrożeniem konieczny test rzeczywistej latencji w limicie
Callable 120 sekund oraz akceptacja budżetu.

**Faktyczne kontrole:** natywny lokalny Node.js 22.16.0: 6/6
ukierunkowanych testów bez SDK i dwa `node --check` PASS (odtworzona
implementacja helpera). Izolowany V8 z rzeczywistym kodem adaptera
i atrapami zależności: arkusz 12-zadaniowy powstał z partii
5+5+2, trzy sondy lease; utrata lease zatrzymała następną partię.
Nowe regresje integracyjne zapisano w repo, ale nie wykonano ich
natywnie. Pełne `npm --prefix backend test` i
`npm --prefix shared test`, Firebase Admin Emulator, live Vertex/Gemini,
Auth/App Check, Android/WWW i deploy **nie zostały wykonane**.
Brak zweryfikowanego `backend/package-lock.json` (poprzednio npm
DNS `EAI_AGAIN`). Actions świadomie pominięto (limit).

**NEXT:** sprawdzić dostęp do zaufanego npm i wygenerować/zweryfikować
lockfile, uruchomić natywną pełną suitę backend/shared oraz Firestore
Admin Emulator, następnie IAM/billing/TTL/monitoring, realne Auth/
App Check/Vertex, test latencji/kosztu i odbiór Android/WWW.
Nie oznaczać WP-07 DONE przed spełnieniem wszystkich bramek.

---

## WP-07 — zgodność prywatnego klucza z formatem odpowiedzi (2026-10-25)

**Cały WP-07: PARTIAL.** Wspólny `assertPrivateAnswerKey` weryfikował
czytelność i powiązanie identyfikatorów pytań, ale mógł zaakceptować nowy
klucz single-choice `Z` przy opcjach A/B, zestaw wielokrotnego wyboru
`A,Z` lub niepełny zapis a/b/c w OMJ. Była to luka na wspólnej granicy
w razie zapisów spoza zaufanego generatora. Dodano bez-zależnościowy
`shared/private-answer-shape-guard.mjs` i kontrolę przed przyjęciem
`PrivateAnswerKey v1`: jeden jednoznaczny ID lub tekst opcji, unikalny
podzbiór A–E, wyjątkowe `NONE` tylko dla czterech A–D w Olimpus,
komplet trzech decyzji a/b/c. Numeric/short_text/open_reasoning nie są
w ten sposób uznawane za matematycznie zweryfikowane. Istniejące testy
zgodności backendu pozostają osobną bramką. Brak zmian formatu v1,
bazy Room/Firestore, praw, zależności i prywatnych Sources/PDF; to
zaostrzenie walidacji **nowych** zapisów, bez automatycznej migracji.

**Wykonane kontrole:** Node.js 22.16.0: 4/4 ukierunkowane testy
niezależnego helpera PASS oraz 2/2 `node --check` PASS.
Izolowany V8 na rzeczywistym module kontraktu z brancha (z zastępczym
TextEncoder): 16/16 przypadków PASS; nie jest to pełne natywne Node.
Regresje wspólnego kontraktu dopisano, ale całej suity
`npm --prefix shared test` ani `npm --prefix backend test` nie uruchomiono.
Firebase Admin Emulator, rzeczywiste Auth/App Check, Vertex/Gemini i
Android/WWW pozostają niezweryfikowane. Rejestr npm jest niedostępny
(DNS `EAI_AGAIN`), nadal brak zweryfikowanego
`backend/package-lock.json`. GitHub Actions pominięto (limit).

**NEXT:** uzyskać zweryfikowane zależności i lockfile, uruchomić pełne
natywne testy shared/backend i Firestore Admin Emulator, następnie manualne
IAM/billing/TTL/monitoring, live Auth/App Check/Vertex i odbiór klientów.
Nie oznaczać WP-07 DONE przed wszystkimi bramkami.

---

## WP-07 — czytelność prywatnych odpowiedzi na wspólnej granicy kontraktu (2026-10-25)

**Cały WP-07: PARTIAL.** Ochrona czytelnych odpowiedzi działała przy
generowaniu, ale wspólny `assertPrivateAnswerKey` przepuszczał samodzielnie
wytworzony klucz zawierający wyłącznie niewidoczne `correctAnswer`,
`solution` lub `rubric`, a także bidi/control w objaśnieniu dystraktora.
Odtworzono akceptację na aktualnym poprzednim `main`. Wspólny kontrakt
`PrivateAnswerKey v1` egzekwuje teraz czytelność wszystkich tych pól
przed zapisem, niezależnie od producenta; prawidłowe polskie teksty, nowe
wiersze i emoji pozostają dozwolone. Nie zmieniono formatu ani wersji v1,
Firestore/Room, Security Rules, zależności czy prywatnych Sources/PDF.
Nie migrowano starych dokumentów ani nie publikowano prywatnych odpowiedzi.

**Faktyczne kontrole:** sześć ukierunkowanych przypadków na rzeczywistym
zmienionym module w izolowanym V8: PASS (cztery błędy odrzucone, dwie
poprawne odpowiedzi przyjęte); na poprzedniej wersji cztery błędne
przypadki były akceptowane. Natywny Node.js 22.16.0: dwie próby helpera
widocznego tekstu 2/2 PASS i `node --check` PASS; SHA helpera zgodne
z GitHub. Testy regresyjne wspólnego kontraktu dopisano, ale natywnie
na pełnym checkout ich nie uruchomiono. Pełna suita shared/backend,
Firebase Admin Emulator, live Auth/App Check/Vertex, Android/WWW
i deploy nie zostały wykonane; npm registry `EAI_AGAIN`, nadal brak
zweryfikowanego `backend/package-lock.json`. GitHub Actions pominięte.

**NEXT:** odtworzenie zweryfikowanego lockfile, pełne natywne testy
shared/backend i Firestore Admin Emulator; następnie manualne
IAM/billing, TTL/monitoring, Auth/App Check/Vertex, kontrolowany
deploy i odbiór Android/WWW. Nie oznaczać WP-07 DONE.

---

## WP-07 — zgodność identyfikatorów PublicTest z ocenianiem (2026-10-25)

**WP-07 nadal PARTIAL.** Granica wspólnego `PublicTest v1` dotąd akceptowała
`multiple_choice` z nieznanym ID (A,Z) oraz OMJ
`true_false_statements` z a,b,d, chociaż backend generatora ma ostrzejszą
kontrolę, a klient oczekuje odpowiednio A–E i dokładnie a/b/c. Na
`main` odtworzono obie nieprawidłowe akceptacje. Wspólny, niezależny
od Firebase helper oraz walidacja `PublicTest` i JSON Schema v1 odrzucają
takie arkusze niezależnie od writera. Prawidłowe A/B/C oraz dowolna
kolejność a/b/c pozostają wspierane, podobnie jak pozostałe formaty.
Nie dokonano automatycznej migracji dawnych testów; nie zmieniono
Firestore/Room, praw, Sources/PDF, sekretów ani zależności.

**Faktyczne kontrole:** lokalny Node 22.16.0: 4/4 testy helpera PASS,
2/2 `node --check` PASS. Izolowany V8 z odtworzonymi źródłami
kontraktu: 4/4 przypadki integracyjne PASS (2 odrzucenia, 2
akceptacje). Natywnych testów pełnego shared/backend, Firebase
Emulator, Auth/App Check, prawdziwego Gemini/Vertex, Android/WWW i
wdrożenia nie wykonano. Brak zweryfikowanego
`backend/package-lock.json` przy błędzie DNS npm `EAI_AGAIN`.
GitHub Actions świadomie pominięto (limit).

**NEXT:** zweryfikowany backend lockfile, pełne natywne testy
shared/backend i rzeczywisty Firestore Admin Emulator, następnie
manualne IAM/billing/TTL, Monitoring, live Auth/App Check/Vertex,
kontrolowany deploy i odbiór Android/WWW. Cały WP-07 nie jest DONE.

---

## WP-07 — spójność widocznych odpowiedzi w wspólnym PublicTest (2026-10-25)

**WP-07: PARTIAL.** Wspólny walidator `PublicTest v1` sprawdzał dotąd dokładne
ID odpowiedzi, ale akceptował dwa ID wyglądające identycznie po
normalizacji (np. `A` / ` a `), identyczne wizualnie opcje
(`12` / `１２`), niewidoczne jedyne treści oraz znaki sterujące bidi.
To pozwalało na zaakceptowanie niejednoznacznego arkusza przez innego
producenta payloadu niż serwerowy adapter Gemini. Potwierdzono na
poprzednim `main` siedem przykładowych akceptacji.

Dodano bez-zależnościowy `shared/public-visible-text-guard.mjs` i
podłączono go do wspólnego `PublicTest` dla tytułu, instrukcji, pytań,
umiejętności, podumiejętności oraz tekstów/ID opcji i stwierdzeń.
Kontrola odrzuca nieczytelne/podstępne ciągi i powtórzenia po porównawczej
normalizacji NFKC/case/whitespace/default-ignorables. Nie zmienia treści
wysyłanej uczniowi, zachowuje polski Unicode, emoji i prawidłowe łamanie
wierszy. Nie zmieniono numeru `PublicTest v1`, schematów, Firestore,
Room, reguł, zależności ani prywatnych Sources; nie przeprowadzono
automatycznej migracji starszych rekordów.

**Weryfikacja:** lokalny Node.js 22.16.0: nowy helper 4/4 testy PASS oraz
2/2 `node --check`; rzeczywisty kod kontraktu i jego testy z brancha
wykonane w izolowanym V8: 25/25 callbacków PASS z atrapami Node/fixture.
Dodatkowo 16/16 przypadków pośredniej walidacji pełnego modułu PASS w V8.
Pełnego natywnego `npm --prefix shared test`, backend suite, Firebase
Emulator i testów urządzeń **nie wykonano**. `npm ping` zwrócił
`EAI_AGAIN`; brak zweryfikowanego `backend/package-lock.json`.
Actions celowo nie uruchamiano.

**NEXT:** przywrócić dostęp do npm i odtworzyć weryfikowalny lockfile,
uruchomić pełne natywne testy shared/backend oraz Firestore Admin Emulator;
potem manualne IAM/billing/TTL, Auth/App Check/Vertex, monitoring, deploy
i odbiór Android/WWW. WP-07 pozostaje PARTIAL do spełnienia tych bramek.

---

## WP-07 — wspólna granica PublicTest dla Unicode-homoglifów w grafikach (2026-10-25)

**WP-07: PARTIAL.** Ochrona `backend/src/visual-key-guard.mjs` blokowała
homoglify nazw prywatnych metadanych w nowym wyniku Gemini, ale
`shared/generator-protocol.mjs` nadal akceptował taki sam nested visual
przy bezpośrednim tworzeniu/odczycie PublicTest przez innego producenta.
Odtworzono akceptację `cοrrectAnswer` (greckie omikron) i `sоlution`
(cyrylickie o) w rzeczywistym module z aktualnego main.

Ostatnia granica wspólnego kontraktu odrzuca teraz wszystkie nazwy kluczy
grafiki spoza drukowalnego ASCII, na dowolnej głębokości. Polskie opisy,
Unicode i emoji w **wartościach** pozostają dopuszczalne; istniejący
denylist pól prywatnych i limity rozmiaru pozostają w mocy. Test regresyjny
dodano do `shared/generator-protocol.test.mjs`. Zmiana zaostrza walidację
runtime bez zmian formatu v1, bazy Firestore/Room, reguł, dependencies,
sekretów, prywatnych Sources/PDF. Historyczne grafiki z kluczami Unicode
wymagają przeglądu, nie bezwarunkowej migracji.

Wykonano w izolowanym JS V8 na kandydackim pełnym module z GitHub:
**8/8 PASS**, sześć blokowanych kluczy i dwa poprawne warianty;
potwierdzono wcześniejszą akceptację problematycznych kluczy.
Natywnej suity `shared` ani `backend`, Firebase Emulator, rzeczywistego
Auth/App Check i Vertex/Gemini nie uruchomiono. Actions świadomie pominięto.
Brakuje zweryfikowanego `backend/package-lock.json` (poprzednio EAI_AGAIN),
IAM/billing/TTL/monitoringu, kontrolowanego deployu oraz odbioru Android/WWW.

**NEXT:** uzyskać zweryfikowany lockfile i uruchomić pełne
`npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test` oraz Firestore Admin Emulator; następnie
IAM/billing/TTL, live Auth/App Check/Vertex i kontrolowany odbiór klientów.
Cały WP-07 pozostaje PARTIAL.

---

## WP-07 — czytelne uzasadnienie niezależnego weryfikatora (2026-10-25)

**WP-07: PARTIAL.** Niezależny weryfikator mógł oznaczyć odpowiedź jako
matematycznie sprawdzoną, ale zwrócić `reasoning` zawierające wyłącznie
niewidoczne znaki Unicode lub sterowanie kierunkiem tekstu. Dotychczas
wystarczał `trim()`; zaufany rdzeń akceptował taką odpowiedź nawet z
alternatywnego portu modelowego. Obydwie granice używają teraz wspólnego
`hasSafeStudentVisibleText`: odrzucają nieczytelne i sterujące znaki
w uzasadnieniu niezależnej weryfikacji, zanim wynik może umożliwić zapis
prywatnego klucza. Nie jest to automatyczny dowód poprawności matematycznej,
a uzasadnienie weryfikatora nadal nie jest zwracane klientowi aktywnego testu.

Faktyczne kontrole: odtworzono starą akceptację na źródłowym kodzie obu
warstw w izolowanym JS V8. Pięć przypadków (jeden poprawny, cztery negatywne)
zostało ponownie sprawdzonych na zmodyfikowanych funkcjach z aktualnego main:
**5/5 PASS** w obu warstwach. Testy integracyjne Node dodano do
`backend/test/generation-core.test.mjs` i
`backend/test/gemini-model-ports.test.mjs`, ale **nie uruchomiono ich natywnie**.
Brak pełnej suity backend/shared, zweryfikowanego backend/package-lock.json,
Firebase Emulator, rzeczywistego Auth/App Check/Vertex, Android/WWW i wdrożenia.
npm registry pozostaje niedostępny (EAI_AGAIN); GitHub Actions pominięto.
Nie zmieniano schematów, Firestore/Room, reguł, zależności, sekretów ani Sources.

**NEXT:** zweryfikowany lockfile i natywna pełna suita Node, potem Firebase
Admin Emulator i manualne IAM/billing/TTL/monitoring, live Auth/App Check/Vertex,
kontrolowany deploy oraz odbiór Android/WWW. WP-07 pozostaje PARTIAL.

---

## WP-07 — ochrona nazw pól grafik przed homoglifami Unicode (2026-10-25)

**WP-07: PARTIAL.** Grafika visual nowego arkusza jest widoczna w
aktywnym teście. Klucz metadanych z grecką lub cyrylicką literą
(np. cοrrectAnswer) mógł ominąć ASCII-owy filtr nazw pól prywatnych,
chociaż wizualnie przypominał correctAnswer. Potwierdzono to na
rzeczywistym adapterze Gemini w izolowanym V8: poprzedni kod zaakceptował
takie pole w wyniku modelu.

Nowy bez-zależnościowy visual-key-guard.mjs wymaga drukowalnych ASCII
wyłącznie w **nazwach kluczy** zagnieżdżonej grafiki generowanej przez
model, zarówno w adapterze Gemini, jak i zaufanym rdzeniu, przed płatnym
weryfikatorem. Polskie napisy, inne alfabety i emoji w **wartościach**
pozostają dopuszczalne. Utrzymano niezależne sprawdzenie nazw prywatnych
i granic rozmiaru. Nie ma migracji zapisanych PublicTest/PrivateAnswerKey
v1, Room, Firestore ani zmian rules, zależności czy prywatnych PDF/Sources.

Wykonano lokalnie w Node.js 22.16.0: **3/3 PASS** testów nowego
helpera i **2/2 PASS** node --check dla helpera i testu.
Regresje adaptera i rdzenia dodano, ale nie uruchomiono ich natywnie.
Nie wykonywano pełnej suity backend/shared, Firebase Emulator,
Auth/App Check, Vertex/Gemini, Android/WWW ani deploy.
Brak zweryfikowanego backend/package-lock.json: DNS registry npm
niedostępny (EAI_AGAIN). GitHub Actions pominięto (limit).

**NEXT:** lockfile i pełne testy backend/shared/Firestore Admin Emulator,
potem manualne IAM/billing/TTL, monitoring, live Auth/App Check/Vertex,
kontrolowany deploy i odbiór klientów. WP-07 nadal PARTIAL.

---

## WP-07 — czytelne prywatne odpowiedzi i wyjaśnienia po zakończeniu próby (2026-10-25)

**WP-07: PARTIAL.** Nowy backendowy generator mógł zaakceptować poprawny kształt
`PrivateAnswerKey v1`, gdy `correctAnswer`, `solution`, opcjonalna `rubric`
lub opis dystraktora zawierały wyłącznie niewidoczne znaki Unicode.
Kontrola długości i `trim()` przepuszczała m.in. U+200B/U+2060.
Od tej zmiany wspólna bramka `hasReadablePrivateAnswer` blokuje takie treści
i kontrolne/bidi znaki przy generowaniu: zarówno w adapterze Gemini, jak
i niezależnie w zaufanym rdzeniu **przed płatnym weryfikatorem**.
Polskie objaśnienia, wielowierszowe rozwiązania, emoji, poprawne odpowiedzi
oraz `rubric:null` pozostają obsługiwane. Prywatne pola nadal nie trafiają
do PublicTest ani do modelu weryfikującego.

Natywnie w Node.js 22.16.0: **2/2 PASS** nowego testu bez SDK
(`node --test backend/test/private-answer-text-guard.test.mjs`),
oraz **2/2 PASS** kontroli składni helpera i testu, z istniejącym modułem
`visible-choice-guard.mjs` o SHA zgodnym z GitHub. Testy integracyjne
Gemini i rdzenia zostały dodane, ale nie wykonano ich jeszcze natywnie.
Brak zmian Firebase/Room, reguł, kontraktu v1, dziecięcych danych,
prywatnych Sources/PDF, sekretów oraz wersji npm. Brak zweryfikowanego
`backend/package-lock.json` z powodu DNS registry npm (`EAI_AGAIN`).
Nie wykonano pełnej suity backend/shared, Emulator Suite, live Vertex,
Auth/App Check ani odbioru klientów; GitHub Actions pominięte z powodu limitu.

**NEXT:** zweryfikowany lockfile i instalacja backendu, pełne natywne testy
backend/shared, Firestore Admin Emulator; następnie IAM/billing, TTL,
monitoring, realne Auth/App Check/Vertex, deploy i odbiór Android/WWW.
Cały WP-07 pozostaje PARTIAL.

---

## WP-07 — zgodność niezależnych odpowiedzi zamiast kolejności zapisu (2026-10-25)

**WP-07: PARTIAL.** Rdzeń generatora porównywał prywatną odpowiedź writera
i niezależną odpowiedź weryfikatora jako dwa ciągi znaków. Poprawne,
równoważne odpowiedzi `A` i tekst opcji `5`, zbiory `A,C` i `C,A`
oraz oceny OMJ `a:T,b:N,c:T` i `c:T,a:T,b:N` uchodziły za
niezgodne, powodując zbędną kolejną próbę Gemini lub odrzucenie arkusza.
W nowej bramce niezależnej weryfikacji klucz single-choice jest rozstrzygany
do jednej publicznej opcji, multiple-choice do zbioru jednoznacznych ID,
a T/N do decyzji powiązanych z ID stwierdzenia. `NONE` obowiązuje wyłącznie
dla Olimpus z dokładnie A/B/C/D. Rzeczywiście inne odpowiedzi, niejednoznaczny
tekst, zduplikowany klucz i nieznane identyfikatory nadal są odrzucane.

Weryfikator nie otrzymuje `PrivateAnswerKey` ani odpowiedzi writera.
Nowy kod działa wyłącznie na etapie potwierdzania **nowego** arkusza:
bez migracji PublicTest/PrivateAnswerKey v1, Firestore, Room, zmian Rules,
zależności npm, danych dzieci lub ujawnienia Sources/PDF.

Natywne Node.js 22.16.0: **4/4 PASS** testów nowego pomocniczego modułu
oraz **2/2 PASS** `node --check`, na plikach, których SHA Git blob
zgadza się z wersją GitHub. Zapisano także regresję integracyjną
`generation-core.test.mjs`, ale **nie wykonano jej natywnie** w tym
przebiegu. Nie wykonano `npm ci`, pełnych testów backend/shared,
Firestore Admin Emulator, realnego Auth/App Check, Vertex/Gemini,
Android/WWW ani deploymentu; Actions świadomie pominięto (limit).
DNS npm pozostaje niedostępny (`EAI_AGAIN`), nie tworzono
niezweryfikowanego `backend/package-lock.json`.

**NEXT:** w środowisku z działającym registry npm utworzyć zaufany lockfile,
uruchomić pełne testy Node backend/shared i Firestore Admin Emulator,
następnie wymagane IAM/billing/model-region, TTL, monitoring,
rzeczywisty Auth/App Check oraz kontrolowany deploy i odbiór klientów.
Cały WP-07 pozostaje PARTIAL.

---

## WP-07 — jednoznaczne identyfikatory odpowiedzi i stwierdzeń (2026-10-25)

**WP-07: PARTIAL.** Wygenerowany arkusz mógł zawierać opcje o różnych
identyfikatorach surowych (np. `A` i ` a ` lub `Ａ`), które dla
użytkownika lub warstwy oceniania oznaczają tę samą alternatywę. Wspólna
kontrola `hasDistinctChoiceIds` sprawdza po Unicode NFKC, przycięciu
i zmianie na wielkie litery, a ukryte/sterujące znaki w ID odrzuca.
Gemini i zaufany rdzeń egzekwują to zarówno dla `options`, jak i
`statements`, przed kosztownym weryfikatorem.

Natywny Node.js 22.16.0: 4/4 ukierunkowanych testów funkcji PASS;
`node --check` modułu i testów PASS na lokalnym kandydacie.
Odtworzono akceptację aliasów przez poprzedni moduł. Regresje
integracyjne adaptera i rdzenia dodano, ale ich nie uruchomiono natywnie.
Nie zmieniono zapisanych PublicTest/PrivateAnswerKey v1, schematów,
Firestore Rules, Room, zależności, danych dzieci ani prywatnych Sources.
Nadal brak zweryfikowanego backend/package-lock.json z powodu błędu
DNS npm `EAI_AGAIN`; pełne backend/shared, Firebase Emulator,
Auth/App Check, Vertex/Gemini i odbiór Android/WWW pozostają niewykonane.
GitHub Actions pominięto zgodnie z limitem.

NEXT: zaufany backend lockfile, pełne natywne testy backend/shared
i transakcje w Firestore Admin Emulator; następnie manualne
IAM/billing/model-region, TTL, monitoring, bezpieczny deploy i odbiór
klientów. WP-07 pozostaje PARTIAL.

---

## WP-07 — spójność prywatnej odpowiedzi z wariantami jednokrotnego wyboru (2026-10-25)

**WP-07: PARTIAL.** Nowy arkusz jednokrotnego wyboru mógł przejść
walidację strukturalną z kluczem `correctAnswer` niepasującym do żadnej
odpowiedzi widocznej dla ucznia. Dotychczas backend sprawdzał kształt
klucza, ale nie wiązał jego wartości z `options`. Zaufany alternatywny
writer mógł przekazać np. `Z` dla widocznych A/B i wywołać płatnego
weryfikatora, chociaż nie dało się zaznaczyć takiej odpowiedzi.

Wspólna bramka jakości `backend/src/single-choice-answer-guard.mjs`
jest używana **zarówno przez adapter Gemini, jak i rdzeń generatora**.
Przyjmuje klucz wskazujący jednoznacznie ID opcji albo jej widoczną
treść (zgodnie z istniejącą obsługą klientów); odrzuca odpowiedzi
nieistniejące, wielokrotne i niejednoznaczne, w tym konflikt identyfikatora
z tekstem innej opcji. Pozostałe formaty zachowują dotychczasową
interpretację. Walidacja dotyczy wyłącznie nowo generowanych arkuszy:
brak migracji PublicTest/PrivateAnswerKey v1, Firestore, Room, reguł
i dotychczasowych wyników. Źródła PDF i sekrety bez zmian.

Natywne Node.js 22.16.0: **8/8 PASS** dla odizolowanego helpera z
`visible-choice-guard.mjs` odtworzonym z GitHub i potwierdzonym SHA
`1f238537b6174be1e7259ec9b0f18678f7c3bdd8`; sprawdzono
`node --check` helpera i jego testu. Dodane testy regresyjne adaptera
i rdzenia wymagają pełnego natywnego uruchomienia. Nie uruchomiono
`npm ci`, kompletnej suity backend/shared, Firestore Emulator,
rzeczywistego Auth/App Check, Vertex/Gemini ani odbioru Android/WWW.
Registry npm nadal zwraca `EAI_AGAIN`, więc brak zweryfikowanego
`backend/package-lock.json`. GitHub Actions pominięte (limit).

NEXT: dostęp do npm, zweryfikowany backend lockfile i pełne testy
backend/shared/Firestore Admin Emulator; następnie IAM/billing/TTL,
monitoring, produkcyjne Auth/App Check/Vertex i testy klientów.

---

## WP-07 — bezpieczna klasyfikacja błędów z getterów SDK (2026-10-25)

**WP-07: PARTIAL.** Pola `status`, `statusCode`, `code` i `cause`
błędu zwróconego przez SDK mogą być getterami lub pułapkami Proxy.
Poprzedni klasyfikator potrafił wówczas ponownie rzucić oryginalnym
wyjątkiem dostawcy, omijając sanitizację i reguły kontrolowanego retry.
Klasyfikacja jest teraz defensywna: przy błędzie odczytu metadanych
kończy się bez retry i zwraca jedynie ogólny `Model request failed`.
Znane kody transportu, ograniczenie czterech poziomów `cause` i
pierwszeństwo jawnych trwałych błędów działają bez zmian.

Odtworzono obie awarie na aktualnym `main`: nowe regresje
z getterem `status/code`, getterem `cause` i unieważnionym Proxy
kończyły się surowymi wyjątkami (5/7 starych testów PASS). Po poprawce
natywny Node.js 22.16.0: **7/7 PASS**, dwa `node --check` PASS.
Pliki bazowe odtworzono z GitHub i porównano SHA blobów.
Zależności backendu pozostają bez zmian. DNS rejestru npm nadal
zwraca `EAI_AGAIN`; nie utworzono niezaufanego lockfile. Pełnych
testów backend/shared, emulatora Firestore, rzeczywistych Auth/App Check
i Vertex/Gemini, klientów ani wdrożenia nie wykonano.
Actions pominięte zgodnie z limitem. Brak zmian schematów, reguł,
danych uczniów, sekretów i prywatnych Sources/PDF.

NEXT: odzyskać dostęp do npm i przygotować zweryfikowany
`backend/package-lock.json`; następnie pełne testy natywne
backend/shared i Firestore Admin Emulator, odbiór IAM/billing/TTL,
monitoringu, Auth/App Check, Vertex oraz Android/WWW.
WP-07 pozostaje PARTIAL.

---

## WP-07 — retry po opakowanych błędach transportu Gemini (2026-10-25)

**WP-07: PARTIAL.** Adapter Gemini klasyfikował tylko pola kodu błędu
w najwyższym wyjątku. Typowy błąd `TypeError('fetch failed')`, którego
`cause.code` zawiera `ETIMEDOUT` / `ECONNRESET` / `EAI_AGAIN`,
tracił status przejściowy; rdzeń mógł zakończyć to samo żądanie
`GENERATION_FAILED` zamiast umożliwić bezpieczne odzyskanie po lease.
Nowy, niezależny klasyfikator sprawdza do czterech poziomów `cause` z
ochroną przed cyklami, tylko ograniczony katalog HTTP/gRPC/transport.
Jawne 401/403 i inne trwałe błędy na bliższym poziomie mają pierwszeństwo
przed głębszymi przyczynami. Do klienta nigdy nie trafia oryginalny
komunikat, adres URL, nagłówki ani treść wyjątku.

Natywnie Node.js 22.16.0: **5/5 PASS**
(`node --test backend/test/provider-error-classifier.test.mjs` na plikach
zweryfikowanych przez SHA blobów GitHub), plus dwa `node --check`.
Dodano także regresję integracyjną adaptera, lecz **nie uruchomiono jej
natywnie**. Nie przeprowadzono pełnych testów `backend/shared`,
`npm ci`, Firebase Emulator, Auth/App Check, realnego Vertex/Gemini,
Android/WWW ani deploymentu. Nadal brak zweryfikowanego
`backend/package-lock.json`, a kontener nie rozwiązuje DNS npm;
Actions celowo pominięto z powodu limitu. Nie zmieniono zależności,
schematów, Firestore/Room/Rules, sekretów ani prywatnych Sources/PDF.

NEXT: odzyskać npm, przygotować zweryfikowany lockfile i wykonać pełne
natywne testy backend/shared i Firestore Admin Emulator; następnie
manualne IAM/billing, TTL, monitoring, Auth/App Check, odbiór Vertex
oraz integrację Android/WWW. Całe WP-07 pozostaje PARTIAL.

---

## WP-07 — deduplikacja wizualnie identycznych promptów i slotów (2026-10-25)

**WP-07: PARTIAL.** Poprzednia deduplikacja planu arkusza ignorowała
NFKC, wielkość liter i odstępy, ale nie znaki Unicode
`Default_Ignorable_Code_Point` występujące wewnątrz etykiet.
Dwa sloty `Dodawanie` i `Doda<U+200B>wanie` uchodziły za odrębne.
Podobnie dwa pytania `Oblicz 2 + 3.` oraz
`Oblicz 2 +<U+200B> 3.` mogły dostać różne identyfikatory i
trafić do płatnego weryfikatora, mimo tej samej widocznej treści.

Wspólny podpis slotu usuwa niewidoczne znaczniki **jedynie przy
porównaniu**, zarówno w adapterze Gemini, jak i w rdzeniu. Rdzeń
wykorzystuje teraz tę samą kanoniczną sygnaturę tekstu co kontrola
unikalności odpowiedzi przy sprawdzaniu powtórzonych promptów.
Bez zmian tekstu dla ucznia, zapisanego PublicTest v1 i PrivateAnswerKey,
schematów, Firestore Rules, Room, zależności, Sources/PDF i sekretów.
Prawdziwie różne sloty (także z separatorem `|`) pozostają różne.

Odtworzono błąd na poprzednim `main`: poprzednie sygnatury nie
rozpoznawały obu aliasów, a oryginalny generator w izolowanym V8
zaakceptował podwójny prompt, wywołał verifier i zapisał prywatny
klucz. Po zmianie ten sam kod rdzenia z atrapami portów i protokołu
zwraca `GENERATION_FAILED`, nie wywołuje verifier ani nie zapisuje
klucza. **Natywnie Node.js 22.16.0: 8/8 PASS** na dwóch zrekonstruowanych
modułach o SHA identycznych z GitHub; `node --check` obu PASS.
Do repo dodano regresje dla podpisów, adaptera i rdzenia, ale nie
uruchomiono natywnie pełnej suity ani tych testów integracyjnych.
Brak zweryfikowanego `backend/package-lock.json`; `npm` zwraca
`EAI_AGAIN` (DNS). Firebase Emulator, live Auth/App Check, Vertex,
Android/WWW i wdrożenie pozostają niezweryfikowane. Actions pominięte
z powodu limitu.

NEXT: uzyskać zaufany lockfile i instalację zależności, uruchomić
`npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test` oraz Firestore Admin Emulator; następnie
manualne IAM/billing/TTL/monitoring, kontrolowany deploy i odbiór
klientów. WP-07 pozostaje PARTIAL.

---

## WP-07 — tekst pozornie niepusty, lecz niewidoczny (2026-10-25)

**WP-07: PARTIAL.** Nowy prompt, tytuł lub instrukcja mogły zawierać
wyłącznie znaki `Default_Ignorable_Code_Point`, np. U+200B lub U+2060.
Po wcześniejszym zabezpieczeniu przed C0/C1 i bidi
`hasSafeStudentVisibleText` nadal akceptował te wartości na podstawie
samego `trim()`. Teraz wymaga przynajmniej jednego widocznego znaku
po kanonizacji używanej już dla opcji. Zarówno Gemini, jak i rdzeń
generatora korzystają z tej wspólnej bramki. Poprawne polskie teksty,
znaki CJK, formatowanie wielowierszowe i emoji z ZWJ pozostają dozwolone.

Wykonano natywnie Node.js 22.16.0: **13/13 PASS**
(`node --test test/visible-choice-guard.test.mjs`) i dwa `node --check`.
Odtworzono poprzednią akceptację niewidocznych-only ciągów w JS V8.
Testy wykonano na lokalnych plikach o SHA zgodnych z blobami
gałęzi GitHub; nie są to pełne testy backendu.
Nie uruchomiono `npm ci`, pełnych natywnych testów backend/shared,
Firebase Emulator, Auth/App Check, Vertex ani Android/WWW.
`backend/package-lock.json` wciąż nie istnieje, a środowisko ma
blokadę DNS do npm. GitHub Actions celowo pominięto (limit).
Nie zmieniono schematów, reguł Firebase, Room, zależności,
sekretów ani prywatnych Sources/PDF.

NEXT: zweryfikowany lockfile i komplet natywnych testów backend/shared
oraz Admin SDK/Firestore Emulator w środowisku z siecią;
następnie manualne IAM/billing/TTL/monitoring, wdrożenie i odbiór klientów.

---

## WP-07 — kontrola tekstu widocznego dla ucznia (2026-10-25)

**WP-07: PARTIAL.** Dotąd kontrola niedrukowalnych znaków C0/C1/DEL
oraz sterowania kierunkiem tekstu (bidi) dotyczyła opcji odpowiedzi, lecz nie
tytułu i instrukcji zatwierdzonej polityki, etykiet slotów, pytań i
podumiejętności. Te same znaki w nowym pytaniu mogły wprowadzać ucznia w
błąd. Serwerowy walidator obejmuje teraz wszystkie te pola; adapter Gemini
i rdzeń generatora odrzucają niedozwolony tekst, a verifier sprawdza
wszystkie publiczne prompty przed pierwszym płatnym wywołaniem.
Nie przepisujemy historycznych arkuszy, nie zmieniamy schematu PublicTest v1,
Firestore, Room, reguł, zależności ani prywatnych materiałów Sources/PDF.

Natywne testy helpera Node.js 22.16.0 (lokalna kopia): **12/12 PASS**;
`node --check` obu plików PASS. Testy integracyjne adaptera i rdzenia
dodano do repo; pełnego natywnego backendu, `npm ci`, zweryfikowanego
`backend/package-lock.json`, Firestore Emulator ani produkcyjnego
Auth/App Check/Vertex nie wykonano. Brak manualnych IAM/billing, TTL,
monitoringu, kontrolowanego deployu i odbioru Android/WWW.
Actions pominięte (wyczerpany limit).

NEXT: zweryfikowany lockfile i natywne testy backend/shared i emulatora;
następnie wymagane bramki manualne.

---

## WP-07 — niedrukowalne znaki sterujące w opcjach (2026-10-25)

**WP-07: PARTIAL.** Niezależnie od wcześniejszej deduplikacji Unicode,
nowy arkusz nadal mógł otrzymać opcję `5<U+0000>`, `5<U+007F>` albo
`5<U+202E>`. Te niewidoczne znaki sterujące C0/C1/DEL i jawne znaczniki
kierunku pisma nie są treścią odpowiedzi i mogą wprowadzać ucznia w błąd.
Wspólna funkcja `backend/src/visible-choice-guard.mjs` odrzuca je teraz
w każdej nowej opcji/stwierdzeniu, również gdy brak innego duplikatu.
TAB/LF/CR, polskie znaki oraz sekwencje emoji ZWJ pozostają obsługiwane.
Nie zmieniono historycznych testów, schematów v1, Room/Rules, zależności,
sekretów ani prywatnych Sources/PDF.

Na poprzednim `main` (blob `42e766f7a7e51487be47b0acea81668679432daa`)
potwierdzono akceptację siedmiu niedrukowalnych wariantów jako odrębnych
odpowiedzi. Node.js 22.16.0: `node --test test/visible-choice-guard.test.mjs`
na zrekonstruowanych plikach ze zgodnymi Git blob SHA: **10/10 PASS**
(8 istniejących, 2 nowe; 24 sprawdzenia niedozwolonych znaków),
`node --check` obu plików PASS. Pełne testy zależnego backendu,
`npm ci`, zweryfikowany `backend/package-lock.json`, Firebase Emulator,
Auth/App Check, Vertex/Gemini, Android/WWW i produkcyjny deploy nie zostały
wykonane. GitHub Actions celowo pominięte (wyczerpany limit).

NEXT: zweryfikowane zależności/lockfile, pełna natywna suita backend/shared
i transakcje Firebase Emulator; następnie manualne IAM/Vertex/billing,
Firestore TTL, monitoring, Auth/App Check i odbiór klientów.

---

## WP-07 — niewidoczne znaki Unicode w opcjach odpowiedzi (2026-10-24)

**WP-07: PARTIAL.** Po wcześniejszej deduplikacji opcji według NFKC nadal
mogły przechodzić alternatywy identyczne dla ucznia, np. `5` i
`5<U+200B>` (zero-width space); sam znak U+200B mógł także stanowić
pozornie niepustą odpowiedź. Wspólny serwerowy
`backend/src/visible-choice-guard.mjs` usuwa znaki klasy Unicode
`Default_Ignorable_Code_Point` **wyłącznie na potrzeby porównania** i
odrzuca kanonicznie puste lub powtórzone opcje/stwierdzenia.
Adapter Gemini i rdzeń generatora już korzystają z tej samej funkcji.
Wynik nie modyfikuje treści pytania ani zapisanych wcześniej testów.

Odtworzono błąd na oryginalnym module z `main` (blob SHA
`b223d36a373b22999ebac21321566f778751ec58`). Natywnie w Node.js
22.16.0 uruchomiono `node --test test/visible-choice-guard.test.mjs`
w katalogu wyizolowanych plików z repo: **8/8 PASS** (5 wcześniejszych,
3 nowe), `node --check` obu plików PASS. SHA sprawdzonych plików:
`42e766f7a7e51487be47b0acea81668679432daa` i
`714827676e0f175c80d67ef7813a84b63f90bf4a`.
Nie uruchomiono pełnej suity Node, rzeczywistego Firebase Admin SDK,
Firestore Emulator, Auth/App Check, płatnego Gemini/Vertex, Android/WWW
ani Actions (limit). Nadal brakuje zweryfikowanego `backend/package-lock.json`,
bo środowisko nie rozwiązuje DNS npm. Bez zmiany wersji kontraktów,
Firestore/Room/Rules, zależności, sekretów lub Sources/PDF.

NEXT: zweryfikowany lockfile i pełna natywna suita backend/shared oraz
Firebase Emulator; następnie manualne IAM/Vertex/billing, Firestore TTL,
monitoring, Auth/App Check, kontrolowany deploy i odbiór klientów.

---

## WP-07 — unikalne widoczne treści odpowiedzi (2026-10-24)

**WP-07: PARTIAL.** Dwa odrębne identyfikatory odpowiedzi nie gwarantowały
dwóch różnych alternatyw: writer mógł zwrócić `A=5` i `B= ５ `, a rdzeń
przyjmował je jako odrębne odpowiedzi. Nowa wspólna kontrola jakości
`backend/src/visible-choice-guard.mjs` odrzuca powtórzone teksty opcji
oraz stwierdzeń po NFKC, normalizacji wielkości liter i odstępów. Adapter
Gemini odrzuca niepoprawny wynik modelu, a rdzeń powtarza kontrolę także
dla alternatywnego portu writer. Brak kolejnego wywołania płatnego
weryfikatora dla takiego arkusza, brak publikacji lub zapisu prywatnego
klucza odpowiedzi. Poprawne różne alternatywy pozostają dozwolone.

Na starym `main` potwierdzono, że adapter akceptował `5` oraz ` ５ `.
Natywne testy nowego, niezależnego modułu Node.js 22.16.0: **5/5 PASS**,
`node --check` dwóch plików PASS. Kontrole funkcji adaptera i rdzenia
w izolowanym JS V8 na kandydacie: zduplikowane odpowiedzi odrzucone,
różne odpowiedzi dopuszczone. Nowe testy integracyjne obu warstw zapisano,
ale **nie uruchomiono natywnie**. Brak pełnej suity Node, zależności
npm/backend lockfile, SDK/Firestore Emulator, live Auth/App Check/Vertex,
Android/WWW i wdrożenia; GitHub Actions celowo pominięto (limit).

Jest to bramka jakości nowych arkuszy, a nie niekompatybilna zmiana
PublicTest v1 ani migracja zapisanej historii. Starszych payloadów nie
przepisujemy. Nie zmieniono Firestore Rules, Room, schematów, zależności,
sekretów ani prywatnych Sources/PDF. NEXT: zweryfikowany lockfile,
pełne natywne testy backend/shared i Firestore Emulator; następnie
manualne IAM/billing/TTL/monitoring, deploy i odbiór Android/WWW.

---

## WP-07 — spójna deduplikacja slotów w adapterze Gemini i rdzeniu (2026-10-24)

Status całego **WP-07: PARTIAL**. PR #85 naprawił kolizję podpisu `skill|mechanism|formatId` w rdzeniu, ale serwerowy adapter `gemini-model-ports.mjs` nadal sklejał pola tym samym separatorem. W efekcie poprawne krotki `['alpha|beta','gamma','numeric']` i `['alpha','beta|gamma','numeric']` były odrzucane przez adapter jeszcze przed dotarciem do naprawionego rdzenia. Obie ścieżki korzystają teraz z jednego modułu `blueprint-slot-signature.mjs`: serializacja tablicy po NFKC, trim, lowercase i scaleniu odstępów. Rzeczywiste kanoniczne duplikaty pozostają odrzucane; dodatkowe pola i formaty nadal są walidowane.

Odtworzono błąd bezpośrednio na adapterze z poprzedniego `main` (model wywołany raz, następnie `Invalid model payload`). Zmodyfikowany adapter i weryfikacja wejścia writera: 4/4 ukierunkowane scenariusze **PASS w izolowanym JS V8** z atrapą wywołań AI i importu pola prywatnego. Nowy, niezależny moduł: **3/3 natywnych testów Node.js 22.16.0 PASS**, `node --check` obu lokalnie odtworzonych plików PASS. Integracyjny plik testów adaptera dodano do repo, ale **nie uruchomiono go natywnie**. Brak pełnego `npm --prefix backend test`, rzeczywistych SDK, Firebase Emulator, Auth/App Check, Vertex, Android/WWW i wdrożenia. Rejestr npm nadal zwraca DNS `EAI_AGAIN`; nie powstał zweryfikowany `backend/package-lock.json`. GitHub Actions celowo pominięto (limit).

Bez zmian schematów, reguł, zależności npm, kluczy, Room, prywatnych Sources/PDF i kontraktów publicznych. NEXT: odtworzyć zweryfikowane zależności i lockfile w środowisku z siecią, uruchomić natywne testy całego backend/shared i Firestore Emulator, następnie manualne IAM/billing/TTL/monitoring, bezpieczny deploy oraz odbiór Android/WWW. WP-07 pozostaje PARTIAL.

---

## WP-07 — bezkolizyjne podpisy slotów blueprint (2026-10-24)

Status całego **WP-07: PARTIAL**. Identyfikator pary umiejętność/mechanizm/format był budowany przez złączenie etykiet znakiem `|`. Różne legalne krotki, np. `['alpha|beta', 'gamma', 'numeric']` i `['alpha', 'beta|gamma', 'numeric']`, dawały taki sam podpis, więc preflight odrzucał prawidłowy blueprint, pomimo różnej semantyki slotów. Obie ścieżki deduplikacji (przed writer i podczas budowy arkusza) korzystają teraz z jednoznacznej serializacji tablicy z zachowaniem NFKC/małych liter/odstępów; rzeczywiste zduplikowane krotki nadal są blokowane.

Odtworzono błędne `GENERATION_FAILED` na rzeczywistym module `main` z atrapami Node/portów; na zmodyfikowanym kodzie w izolowanym JS V8 ten sam dwuslotowy arkusz uzyskał `ok`, pojedynczą operację planera/writera/weryfikatora, dwa prywatne wpisy klucza i zero `correctAnswer` w odpowiedzi publicznej. Dodano natywny test regresyjny Node, **ale nie uruchomiono go natywnie** z pełnego checkoutu. Nie wykonano pełnej suity Node, `npm ci`, Firestore Emulator, rzeczywistych Auth/App Check/Vertex, Android/WWW, wdrożenia ani Actions (limit). Nie zmieniano kontraktów, schematów, zależności, reguł, sekretów lub Sources/PDF. Brakuje zweryfikowanego `backend/package-lock.json`.

NEXT: zweryfikować zależności/lockfile w środowisku z npm, wykonać pełne natywne testy backend/shared i Firestore Emulator; następnie manualne IAM/billing/TTL/monitoring, kontrolowane wdrożenie i odbiór klientów. Cały WP-07 pozostaje PARTIAL.

---

## WP-07 — niewidoczne znaczniki Unicode w etykietach ReferenceProfile (2026-10-24)

Status całego **WP-07: PARTIAL**. Serwerowy preflight zatwierdzonego profilu odrzuca teraz znaki Unicode o własności `Default_Ignorable_Code_Point` w etykietach czterech rodzin cech i odpowiadających im kluczach rozkładów wag. Wcześniej np. `arithmetic` oraz `arithmetic<U+200B>` (niewidoczna spacja) przechodziły jako różne etykiety; ukryte znaczniki kierunku U+202E również były akceptowane. Zabezpieczenie blokuje znaki zerowej szerokości, soft hyphen, znaczniki bidi i selektory wariantów, ale nie odrzuca zwykłych polskich akcentów ani naturalnych etykiet w innych alfabetach. To walidacja zatwierdzonego wejścia **przed płatnym Gemini**, nie semantyczna analiza źródeł.

Kontrole wykonane: reprodukcja akceptacji niebezpiecznych etykiet na poprzednim module; Node.js 22.16.0 `node --check` zmodyfikowanego modułu i **4/4 natywnych testów celowanych PASS** na lokalnym pliku o Git blob SHA identycznym z gałęzią (`a56791b7e65e2c22e6b7f5005942f734ce1dbedf`), w tym 56 wariantów rodzin/znaków/obecności wag. Ponadto **7/7 callbacków testów z pliku committed `backend/test/reference-features.test.mjs` PASS** w izolowanym V8 bez `node:test` (to nie jest natywne wykonanie tego pliku). Nie uruchomiono pełnej suity Node, npm ci, Firebase Emulator, Auth/App Check, Vertex, Android/WWW ani produkcyjnego wdrożenia. Kontener nadal nie rozwiązuje DNS npm/GitHub; brak zweryfikowanego `backend/package-lock.json`. GitHub Actions celowo pominięto.

Nie zmieniono kontraktu JSON v1, schematu Firestore/Room, reguł, zależności, sekretów ani prywatnych Sources/PDF. Już zatwierdzone profile z takimi znacznikami wymagają ręcznej korekty i ponownej akceptacji; brak automatycznej migracji. NEXT: zweryfikowane zależności/lockfile i pełne testy Node/Firebase Emulator w środowisku z npm, następnie manualne IAM/billing/Vertex, TTL, monitoring, kontrolowany deploy i odbiór klientów. WP-07 pozostaje PARTIAL.

---

## WP-07 — kanoniczne duplikaty etykiet w ReferenceProfile (2026-10-24)

Status całego WP-07: **PARTIAL**. Dotychczasowe sprawdzenie unikalności
abstrakcyjnych etykiet traktowało `arithmetic` i `ARITHMETIC` jako
różne pozycje; analogicznie przechodziły duplikaty ukryte przez odstępy,
kompatybilne znaki Unicode i różne reprezentacje znaków złożonych.
Powodowało to niejednoznaczne wagi i mogło zaburzać kalibrację profilu
przekazywanego do Gemini. Zatwierdzony profil jest teraz odrzucany przed
płatnym wywołaniem modelu, jeśli w tej samej rodzinie występują etykiety
równoważne po NFKC, trim, lowercase i zwinięciu odstępów. Dokładna
zgodność zapisanych kluczy wag z listą jest nadal wymagana. Nie zmieniono
wersji ReferenceProfile v1, Firestore/Room/Rules, sekretów ani Sources/PDF;
istniejące zatwierdzone profile z takimi duplikatami wymagają korekty
i ponownej akceptacji, nie cichej migracji.

Odtworzono błąd na identycznym z GitHub module poprzedniego `main`:
profil z `['arithmetic', 'ARITHMETIC']` był akceptowany; po zmianie jest
odrzucany. Natywny Node.js 22.16.0: `node --check` modułu i testu PASS,
`node --test backend/test/reference-features.test.mjs` — **6/6 PASS**
(5 dotychczasowych i 1 nowa regresja z 10 niepoprawnymi wariantami
i przykładem poprawnym). Git blob SHA obu testowanych plików
jest identyczny z zawartością gałęzi. Brak pełnej suity backend/shared,
zweryfikowanego backend/package-lock.json, npm ci, Firebase Emulator,
Auth/App Check, rzeczywistego Vertex/Gemini, Android/WWW i wdrożenia.
GitHub Actions celowo nie uruchamiano (wyczerpany limit).

NEXT: zweryfikować zależności/lockfile w środowisku sieciowym, uruchomić
pełne natywne testy backend/shared i Firestore Emulator, potem manualne
IAM/billing/TTL/monitoring oraz bezpieczny deploy i odbiór klientów.
WP-07 NIE jest DONE.

---

## WP-07 — testowe profile zgodne z walidacją ReferenceProfile (2026-10-24)

Status **WP-07 PARTIAL**. Po zaostrzeniu walidacji zatwierdzonych profili
trzy pozytywne fixture'y integracyjne używały już niedozwolonych rozkładów:
brakowało zerowych koszyków `medium`/`hard`, w zagnieżdżonym profilu
koszyka `hard`, a test integracyjny Firestore przekazywał puste
`features`. Ścieżki sukcesu mogły zatem kończyć się
`PROFILE_UNSUPPORTED`, nie sprawdzając generowania i prywatnego klucza.
Syntetyczne fixture'y naprawiono, dodano jawny pozytywny preflight i dwa
negatywne scenariusze rozkładów. Przypadek maksimum punktowego poprawiono
z granicy włącznie 1 000 000 na wartość ponad limit: 1 000 001.

Kontrole naprawdę wykonane: Node.js 22.16.0, **5/5** tymczasowych
testów natywnych na bajtowo odtworzonym module reference-features (Git
blob SHA zgodny); **54/54** callbacków obu zmienionych testów na
rzeczywistych źródłach backend/shared w izolowanym V8 ze stubami Node
i Firestore (32 generatora, 22 portów). Odtworzono wcześniejsze
`PROFILE_UNSUPPORTED` i poprawne `ok` bez odpowiedzi po zmianie.
V8 nie zastępuje pełnych natywnych `node --test` ani rzeczywistego SDK.
Nie uruchomiono npm ci, nie wygenerowano zweryfikowanego lockfile,
nie uruchomiono pełnej suity Node, Firebase Emulator, Auth/App Check,
Vertex, Android/WWW ani GitHub Actions (wyczerpany limit).
Bez zmian kodu produkcyjnego, kontraktów, migracji, reguł, zależności,
sekretów i Sources/PDF.

NEXT: zweryfikowany lockfile backendu, pełne natywne testy backend/shared,
Firestore Emulator, potem manualne IAM/billing/TTL/monitoring, bezpieczny
deploy i odbiór Android/WWW. WP-07 NIE jest DONE.

---

## WP-07 — spójność rozkładów ReferenceProfile (2026-10-24)

Status całego WP-07: **PARTIAL**. Zatwierdzone profile WP-05 miały poprawne
rodziny i typy, ale walidator nadal akceptował np. obcy klucz o zerowej
wadze w `featureDistributions.skills`, rozkład trudności nie sumujący
się do 1 albo duplikaty etykiet. Przed płatnym Gemini serwer odrzuca
teraz takie dane jako `PROFILE_UNSUPPORTED`. Trudność wymaga trzech
kategorii easy/medium/hard i tolerancji 0,000002 dla agregatów WP-05.
Opcjonalne mapy wag muszą mieć dokładnie etykiety odpowiednich list;
dla umiejętności/mechanizmów nie narzucamy sumy 1, bo mogą współwystępować.

Faktyczne kontrole: Node.js 22.16.0; `node --check` modułu oraz testu
PASS; natywnie `node --test backend/test/reference-features.test.mjs`:
**5/5 PASS**. Sprawdzono identyczność SHA blobów testowanych plików
i zapisanych do GitHub. Nie uruchomiono pełnej suity Node, npm ci,
Firebase Emulator, prawdziwego SDK, Auth/App Check, Vertex, Android/WWW
ani Actions (wyczerpany limit). Brak zweryfikowanego lockfile.
Bez zmiany JSON Schema v1, Room, Firestore Rules, sekretów i Sources;
niespójne wcześniej zatwierdzone profile wymagają korekty i ponownej
akceptacji, nie automatycznej migracji.

NEXT: WP-07 — odtworzyć w zaufanym środowisku zależności i lockfile;
uruchomić pełne natywne Node/Firestore Emulator, a następnie ręczne
bramki IAM/billing/TTL/monitoring/produkcyjny deploy/odbiór klientów.

---

## WP-07 — weryfikacja struktury ReferenceProfile przed Gemini (2026-10-24)

Status całego WP-07: **PARTIAL**. Wspólny kontrakt `ReferenceProfile v1`
dopuszcza pięć rodzin abstrakcyjnych cech oraz opcjonalny rozkład
`featureDistributions`. Serwer wcześniej sprawdzał jedynie wielkość,
zagnieżdżenie i nazwy pól prywatnych. Profil z nieznanym polem
`features.generationHints` lub tekstową wagą mógł więc dotrzeć
do portu planera. Dodano zamkniętą walidację rodzin i typów
przed pierwszym wywołaniem płatnego Gemini; niepoprawny zatwierdzony
profil daje `PROFILE_UNSUPPORTED`, bez generowania ani ujawniania
odpowiedzi.

Testy naprawdę wykonane: Node.js 22.16.0, `node --check` walidatora
i pliku jego testów, `node --test backend/test/reference-features.test.mjs`
— **3/3 PASS**. Pięć prób funkcji `pin()` na kodzie źródłowym i
zastępczych importach Node w izolowanym V8 — **5/5 PASS**.
Dodane regresje w `generation-core.test.mjs` nie były uruchomione
natywnie. Brak zweryfikowanego lockfile backendu, pełnego testu Node,
Firebase Emulator, rzeczywistych Auth/App Check/Vertex, wdrożenia,
monitoringu, TTL i odbioru Android/WWW. GitHub Actions pominięto (limit).
Nie zmieniono Firebase Rules, wersji schematów, Room, sekretów ani Sources.

NEXT: WP-07 — zweryfikować instalację zależności i lockfile; wykonać
natywną pełną suitę Node i Firebase Emulator, a potem bramki manualne.

---

## WP-07 — ochrona publicznych grafik przed aliasami odpowiedzi (2026-10-24)

Status całego WP-07: **PARTIAL**. Wcześniej publiczny `visual` z
zagnieżdżonym `answer: "5"` lub `correctChoice` przechodził walidację
PublicTest, a Gemini verifier dostawał tę odpowiedź w promptcie.
Rozszerzono wspólną listę zakazanych nazw pól o jednoznaczne
aliasy odpowiedzi, poprawnego wyboru, indeksu wariantu i rozwiązania.
Kanonizacja NFKC usuwa separatory i ignoruje wielkość liter.
Adapter modelu odrzuca taki wynik writer przed przekazaniem do
publicznego klienta oraz takie wejście verifier **przed opłatą za model**.
Zachowano poprawne dane graficzne. Nie jest to wykrywanie odpowiedzi
ukrytej semantycznie w zwykłym polu `label`.

Błąd odtworzono na poprzednim `main` (akceptacja PublicTest i
rzeczywiste w symulowanym porcie wywołanie verifier z polem `answer`).
Po poprawce: 16/16 aliasów odrzuconych; **3/3 nowo dodanych callbacków
testowych PASS** w izolowanym JavaScript V8 na treści zmienionych
modułów, z atrapą Firebase/Gemini i funkcji Node. Testy Node zapisano
w repo, ale **nie uruchomiono ich natywnie** ani nie uruchomiono pełnej
suity shared/backend, SDK, Firebase Emulator, Auth/App Check, prawdziwego
Gemini, Android/WWW i GitHub Actions (wyczerpany limit).
Bez zmian Room, reguł Firebase, wersji kontraktu, pakietów npm,
sekretów i prywatnych Sources/PDF. Nie utworzono nieweryfikowalnego
backend/package-lock.json.

NEXT: zweryfikować lockfile i zależności backendu w środowisku sieciowym;
uruchomić pełne natywne testy shared/backend oraz Firebase Emulator.
Następnie rzeczywiste Auth/App Check/Vertex, IAM/billing, koszty,
Firestore TTL, monitoring, kontrolowany deploy, odbiór Android/WWW
oraz kontrola semantyczna grafik.

---

## WP-07 — integralność maksimum punktowego profilu (2026-10-24)

Status całego WP-07: **PARTIAL**. Zatwierdzona polityka punktacji Firestore
musi mieć dodatni maksymalny wynik równy punktom początkowym plus sumie
maksymalnych punktów poszczególnych zadań; wymagamy też co najmniej
jednego punktowanego zadania, liczb skończonych, limitu sumy 1 000 000
i tolerancji zaokrągleń 1e-7 dla punktacji ułamkowej. Nie narzuca to
zasad kar za błędne odpowiedzi ani rubryk częściowego zaliczenia.
Niespójny profil jest odrzucany jako PROFILE_UNSUPPORTED **przed
pierwszym płatnym wywołaniem AI**, zamiast publikować niemożliwy do
rzetelnego porównania wynik/ranking. Brak zmian kontraktów publicznych,
Room, Firestore Rules, Sources/PDF, sekretów i zależności npm.

Na poprzednim main odtworzono akceptację zawyżonego/zerowego maksimum.
Nowy bez-zależnościowy moduł i jego 6 testów zostały uruchomione
natywnie pod Node.js 22.16.0: **6/6 PASS**, a jego składnia przeszła
node --check. Sprawdzenie odrzucanych i akceptowanych profili na
rzeczywistym fragmencie generator-core: **6/6 PASS** w izolowanym
JavaScript V8 (bez natywnego uruchomienia całej suity).
Dwa testy integracyjne generatora dodano do repo, ale NIE uruchomiono
ich w natywnym Node; brak checkoutu private repo w kontenerze z
odciętym DNS. Backend package.json rozszerza check o nowy moduł;
zależności pozostały przypięte i bez zmian. Nie utworzono lockfile
bez rejestru npm. Nie uruchomiono Firebase Emulator, rzeczywistych
SDK, Vertex/Gemini, Auth/App Check ani GitHub Actions (limit).

NEXT: odtworzenie i audyt backend/package-lock.json w sieciowym
środowisku, pełne npm --prefix backend run check/test i
npm --prefix shared test, następnie Firestore Admin Emulator i
ręczne bramki IAM/Vertex, kosztów, TTL, monitoringu, kontrolowanego
wdrożenia oraz odbioru Android/WWW.

---

## WP-07 — autorytatywne sprawdzenie Firestore lease przed płatnymi etapami AI (2026-10-24)

Status całego WP-07: **PARTIAL**. Asynchroniczny heartbeat może nie uruchomić się na czas
po zatrzymaniu pętli zdarzeń, dlatego samo `renewFailed=false` nie potwierdza
ważnej dzierżawy. Zaufany port Admin Firestore ma teraz metodę `jobs.isActive`:
odczytuje `generationJobs` i sprawdza ownerUid, requestId, fingerprint,
bieżący leaseId, `status=working` oraz `leaseUntil > clock()`.
Przed kolejnym płatnym planner/writer/verifier i przed każdą partią Gemini verifier
rdzeń sprawdza tę metodę, gdy port ją udostępnia. Wynik false lub błąd odczytu
zatrzymuje pracę bez nowych wywołań modelu i bez utrwalenia answer key.
Metoda nie dokonuje zapisu; końcowa transakcja `jobs.finish` nadal weryfikuje
lease. Dotychczasowe wstrzykiwane porty testowe bez `isActive` działają jak
poprzednio; docelowy zaufany port Firestore implementuje kontrolę.

Przed poprawką odtworzono w izolowanym V8 sytuację, w której odrzuconej
dzierżawy w ogóle nie odczytano, wykonano planner i zapisano wynik.
Po poprawce na kodzie gałęzi: 5/5 scenariuszy rdzenia oraz 5/5 ukierunkowanych
kontroli Firestore PASS w izolowanym JavaScript V8 z atrapami zależności.
Nowe regresje zapisano jako testy Node, a zmienione moduły i testy przeszły
parsowanie składni V8; **nie wykonano natywnego Node.js ani Firebase Emulator**
i nie testowano prawdziwego Admin SDK. Nie ma zweryfikowanego
`backend/package-lock.json` (brak DNS do npm); Actions celowo pominięto.
Bez zmian schematów, Firestore Rules, Room, uprawnień klientów,
prywatnych Sources/PDF i sekretów. Dodatkowe odczyty Firestore przed płatnymi
etapami wymagają oceny kosztów przed wdrożeniem.

NEXT: zweryfikowany lockfile i zależności; natywne
`npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test`, następnie Firestore Admin Emulator,
rzeczywiste Auth/App Check i Vertex. Ręczne bramki: IAM/billing,
zatwierdzenie kosztów AI i odczytów Firestore, TTL, monitoring,
kontrolowany deploy oraz odbiór Android/WWW.

---

## WP-07 — zatrzymanie płatnej weryfikacji po utracie lease (2026-10-24)

Status całego WP-07: **PARTIAL**. Dłuższy arkusz może wymagać do ośmiu
osobnych wywołań Gemini verifier. Dotychczas rdzeń sprawdzał dzierżawę
tylko przed uruchomieniem całego weryfikatora. Utrata lease podczas pierwszej
partii nie zatrzymywała płatnych wywołań kolejnych partii.

Rdzeń przekazuje teraz zaufaną asynchroniczną kontrolę leaseHealthy.
Adapter sprawdza ją przed KAŻDĄ partią. Utrata dzierżawy lub wyjątek
sprawdzania powodują przejściowy TEMPORARILY_UNAVAILABLE bez następnych
wywołań modelu i bez zapisu answer key. Callback nie trafia do promptu.

Przed poprawką odtworzono 2 wywołania modelu mimo utraty dzierżawy po
pierwszej partii. Po poprawce ukierunkowana kontrola rzeczywistego modułu
w izolowanym JavaScript V8: 1 wywołanie modelu, 2 kontrole lease,
błąd TEMPORARILY_UNAVAILABLE. Rzucający lub niepoprawny guard blokuje
wszystkie wywołania. Dodano trzy regresje Node, ale nie uruchomiono ich
natywnie, tak jak pełnej suity, prawdziwego SDK i Firebase Emulator.
Brak zweryfikowanego backendowego lockfile (kontener bez DNS npm).
GitHub Actions celowo pominięto. Bez zmiany schematów, Rules, Room,
kontraktów klientów, Sources/PDF, sekretów i konfiguracji produkcyjnej.

NEXT: zweryfikowany lockfile i natywne testy shared/backend, Firebase Admin
Firestore Emulator, Auth/App Check; ręczna akceptacja kosztów multi-batch,
Vertex IAM/billing/region, TTL/monitoring, kontrolowany deploy i odbiór Android/WWW.

---

## WP-07 — weryfikacja długich arkuszy w kontrolowanych partiach (2026-10-24)

Status całego WP-07: **PARTIAL**. Adapter Gemini wcześniej przekazywał
cały PublicTest do jednego wywołania verifier z limitem 40 000 znaków
wejścia. Poprawny dłuższy arkusz przekraczał ten limit i blokował
generowanie, mimo dopuszczenia do 600 000 bajtów UTF-8 w kontrakcie.
Adapter dzieli teraz arkusz po pełnych pytaniach, zachowuje ich identyfikatory
i scala odpowiedzi niezależnego weryfikatora. Sprawdza prywatne pola we
WSZYSTKICH partiach przed pierwszym wywołaniem. Nie udostępnia odpowiedzi
generatora niezależnemu weryfikatorowi. Odrzucona partia przerywa
dalsze płatne wywołania weryfikatora.

Limit wynosi osiem partii i 40 000 znaków wejścia na wywołanie.
Zbyt duże pojedyncze pytanie lub przekroczony łączny budżet zostają
odrzucone przed kolejnymi wywołaniami weryfikatora. Nie oznacza to,
że każdy dopuszczalny PublicTest do 600 kB da się zweryfikować przez
Gemini. Krótkie arkusze nadal wymagają jednego wywołania; dłuższe
mogą wymagać do ośmiu na próbę (dwie próby generatora), dlatego
należy zatwierdzić koszty przed produkcyjnym uruchomieniem.

Potwierdzone odtworzenie błędu: na poprzednim `main` arkusz 24 pytań
po 2500 znaków był odrzucany przed wywołaniem Gemini; nowy adapter
zweryfikował go w dwóch partiach (symulowany transport).
W izolowanym JavaScript V8 na rzeczywistym kodzie i wszystkich
24 callbackach testowych `backend/test/gemini-model-ports.test.mjs`:
**24/24 PASS** (z atrapą `node:test`, `node:assert/strict`,
`structuredClone` i transportu modelu); sześć ukierunkowanych
kontroli nowego mechanizmu również przeszło. **Nie uruchomiono natywnego
test runnera Node.js**, rzeczywistego SDK, Firebase Emulator ani modeli.
Brak zweryfikowanego lockfile backendu: kontener nie rozwiązuje
`registry.npmjs.org`. GitHub Actions celowo pominięto. Bez zmian
Android/Room, Firestore Rules, kontraktów, Sources/PDF i sekretów.

NEXT: zweryfikowany lockfile z zaufanej instalacji npm, pełne
`npm --prefix backend test`, `npm --prefix shared test`,
`npm --prefix backend run check`, Firestore Emulator, zatwierdzenie
kosztów weryfikatora, Auth/App Check, Vertex, TTL/monitoring,
kontrolowany deploy i odbiór Android/WWW.

---

## WP-07 — walidacja blueprint w rdzeniu przed wywołaniem writer (2026-10-24)

Status całego WP-07: **PARTIAL**. Po otrzymaniu planu od niezależnego
adaptera core sprawdza dokładny kształt `slots` i cztery dozwolone pola
slotu, liczbę zgodną z polityką, dopuszczalne formaty, skalę trudności,
ograniczone etykiety oraz zduplikowane mechanizmy po normalizacji NFKC.
Nadmiarowe pola źródłowe/właściciela są odrzucane przed przekazaniem do
kolejnego płatnego modelu. Nie zmieniono kontraktu v1, Firestore Rules,
Room, danych Sources/PDF, sekretów ani aplikacji klientów.

Na poprzednim kodzie odtworzono faktyczne przekazanie `source_text` z
planu do writer i zaakceptowanie arkusza. Zmodyfikowany rdzeń i shared
protocol: **24/24** callbacków generator-core PASS w izolowanym
JavaScript V8 (w tym 2 nowe testy obejmujące 10 nieprawidłowych planów),
z zastępczymi funkcjami Node crypto/assert/test/structuredClone. To NIE
jest natywny `node --test`, pełna suita backendu, prawdziwy Firebase
Emulator ani SDK. Nie zweryfikowano backendowego lockfile; Actions
celowo pominięto. Manualnie pozostają Firebase Auth/App Check, Vertex
IAM/billing/model-region, TTL, alerty, kontrolowany deploy i odbiór
Android/WWW.

NEXT: zweryfikowany lockfile i instalacja zależności, natywne
`npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test` oraz Firestore Emulator. Potem bramki
integracyjne i odbiór rzeczywistych urządzeń.

---

## WP-07 — ścisłe typy identyfikatorów żądania (2026-10-24)

Status całego WP-07: **PARTIAL**. `requestId` i `contestId` w
`GeneratorRequest v1` muszą być ciągami znaków **przed** walidacją regex.
Wcześniej JavaScript `RegExp.test` konwertował np. 12-cyfrowy numer
`requestId` na tekst i przyjmował niepoprawne żądanie, mimo że wspólny
JSON Schema wymaga string. Callable odrzuca takie wejście jako
`invalid-argument` bez wywołania generatora. Zachowano istniejące
poprawne stringi, wersję v1 i izolację publicznego testu od odpowiedzi.
Dodano regresje w shared i Callable. Kontrole V8 na rzeczywistym kodzie:
3/3 przypadki odtworzone przed zmianą, 3/3 odrzucone po zmianie,
4/4 prawidłowe wejścia zaakceptowane; 3/3 syntetyczne wywołania
Callable odrzucone, poprawne przekazane. Dodatkowo **31/31** callbacków
regresyjnych (22 shared, 9 Callable) PASS w zaadaptowanym JavaScript V8
z zastępczymi funkcjami Node. **Nie uruchomiono natywnych
testów Node**, instalacji zależności ani Firebase Emulator; brak
zweryfikowanego backend lockfile. Actions pominięte. Bez zmian
Firestore Rules, migracji Room, sekretów, Sources/PDF i konfiguracji live.

NEXT: na pełnym checkout uruchomić `npm --prefix shared test`,
`npm --prefix backend run check`, `npm --prefix backend test`, potem
zweryfikować lockfile i Firestore Emulator. Manualne bramki: Auth/App Check,
Vertex IAM/billing, TTL, monitoring, deploy i odbiór Android/WWW.

---

## WP-07 — sumaryczny limit PublicTest przed Firestore (2026-10-24)

Status całego WP-07: **PARTIAL**. Wspólny PublicTest v1 otrzymał
limit 600 000 bajtów UTF-8 pełnego JSON. Wcześniej legalny zestaw
50 pytań mógł przekraczać 1 MiB, choć pojedyncze wizualizacje
miały limity. Granica działa przed płatną niezależną weryfikacją
oraz w walidacji odpowiedzi portu Firestore, chroniąc
`tests/{testId}` i `generationJobs.response`. Dodano testy
regresyjne shared/backend bez zmiany schematów, Room, Rules,
Sources/PDF ani sekretów.

Rzeczywiście wykonano: na starym kodzie odtworzono akceptację
publicznego JSON o rozmiarze 1 159 280 bajtów; na kandydacie
wykonano ukierunkowane kontrole w izolowanym V8: nadmiarowy
ASCII, wielobajtowy Unicode i poprawny mały test. Natywnych
testów Node oraz Firebase Emulator **nie uruchomiono**.
Lockfile backendu nie jest zweryfikowany; pozostały manualne
bramki Auth/App Check, Vertex IAM/billing, TTL, monitoring,
deployment i odbiór Android/WWW. GitHub Actions pominięto.

NEXT: zależności/lockfile, pełne natywne testy
`node --test shared/generator-protocol.test.mjs`,
`npm --prefix backend run check`, `npm --prefix backend test`
i Firestore Emulator, potem odbiory manualne.

---

## WP-07 — ograniczenie prywatnych odpowiedzi przed Firestore (2026-10-24)

Status WP-07: **PARTIAL**. Runtime PrivateAnswerKey v1 odrzuca puste, zbyt
długie i niepoprawne teksty: correctAnswer (2048 znaków), solution (8192),
rubric (4096), rubricVersion (128), maks. 20 uzasadnień dystraktorów
(nazwa do 64, uzasadnienie do 2048). Cały prywatny klucz w postaci JSON
nie może przekroczyć 600 000 bajtów UTF-8. Zostawiamy zapas względem
limitu pojedynczego dokumentu Firestore 1 MiB. Sprawdzanie następuje
przed płatnym niezależnym weryfikatorem oraz ponownie przed transakcją
Firestore. Schemat v1 uściślono bez zmiany identyfikatora wersji,
migracji istniejących danych, uprawnień klientów ani Sources/PDF.

Weryfikacja kandydata: **14/14** ukierunkowanych kontroli PASS w
izolowanym JavaScript V8 na treści modułu z zastępczym TextEncoder;
wcześniejszy kod akceptował 13 wadliwych wariantów. Dodano natywne
testy regresyjne shared, generatora i Firestore-port, ale **nie
uruchomiono** pełnej suity Node, rzeczywistych SDK ani Firebase
Emulator; nadal niezweryfikowany backend lockfile (brak DNS npm).
GitHub Actions pominięto. WP-07 wciąż wymaga ręcznych bramek TTL,
Vertex billing/IAM/region, Cloud Monitoring, Auth/App Check, deploy
i odbioru Android/WWW.

NEXT: zweryfikować zależności i lockfile w środowisku z npm, wykonać
pełne testy Node i Emulator; dopiero potem manualne bramki wdrożenia.

---

## WP-07 — walidacja PrivateAnswerKey przed zapisem Firestore (2026-10-24)

Status całego WP-07: **PARTIAL**. Przed transakcją `jobs.finish`
backend sprawdza pełny kontrakt PrivateAnswerKey v1 oraz zgodność
`testId`, `profileVersion`, `scoringModel` i kolejności odpowiedzi
z PublicTest. Brakujące pola, błędne typy i niezatwierdzone metadane
nie trafiają do bazy; odrzucenie nie zamyka trwale zadania ani nie zapisuje
publicznego testu. Nie zmieniono schematów, reguł Firebase, Room, limitów,
materiałów Sources ani sekretów.

Przed poprawką trzy uszkodzone klucze były zapisywane przez symulowany port
Firestore. Po poprawce **15/15 asercji PASS w izolowanym JavaScript V8**
na aktualnym walidatorze; kod dwóch zmienionych modułów przechodzi parsowanie
w V8. Dodano natywne testy Node dla kontraktu i transakcji, ale **nie
uruchomiono** ich, podobnie jak Firebase Emulator, zainstalowanych SDK,
prawdziwego Gemini/Vertex i Auth/App Check. Brak zweryfikowanego lockfile
backendu (npm niedostępny z kontenera); Actions celowo pominięto.
Pozostają bramki TTL, IAM/billing/Vertex, Cloud Monitoring, deploy i odbiór
Android/WWW. NEXT: lockfile, pełne natywne testy shared/backend/Emulator
w środowisku z zależnościami. Szczegóły: `backend/README.md`,
`docs/DATA_MODEL.md` i `docs/ROADMAP_PLATFORM.md`.

## WP-07 — zamknięta lista pól zatwierdzonej polityki punktacji (2026-10-24)

Status całego WP-07: **PARTIAL**. Przed uruchomieniem generatora backend
odrzuca zatwierdzone profile Firestore, których `policy` zawiera pola spoza
jawnej listy kontraktu: `title`, `questionCount`, `points`,
`startPoints`, `maxPoints`, `durationMinutes`, `instructions`,
`rubricVersion`. Wcześniej dodatkowe pola (np. `source_text`,
`privateAnswerKey` lub identyfikatory właściciela) mogły dotrzeć do
alternatywnego zaufanego portu modelu; adapter Gemini mógł je odrzucić,
ale granica core nie była szczelna. Teraz `PROFILE_UNSUPPORTED` pojawia
się przed płatnym wywołaniem modelu; nie powstaje prywatny answer key.
Poprawna opcjonalna `rubricVersion` działa bez zmiany kontraktu.

Weryfikacja: lukę odtworzono na poprzednim kodzie w izolowanym V8.
Po zmianie **20/20** callbacków `generation-core.test.mjs` PASS
w izolowanym V8 na treści modułu i prawdziwym shared protocol, z atrapami
Node crypto, `structuredClone` i test/assert. Dwa nowe testy zostały
dodane, ale **nie wykonano ich natywnie w Node.js**. Kontener ma Node 22.16.0,
lecz GitHub i npm są niedostępne przez DNS; brak zweryfikowanego lockfile,
pełnej suity, rzeczywistego Firebase Emulator i SDK. Actions pominięte
(limit). Bez zmian schematów, Firestore Rules, Room, Sources/PDF, limitów,
klientów i wdrożenia.

NEXT: przywrócić zależności, zweryfikować backendowy lockfile,
wykonać natywne testy Node/Firestore Emulator. Manualnie nadal wymagane:
TTL, Vertex IAM/billing/region, alerty, Auth/App Check, kontrolowany deploy
oraz odbiór Android/WWW.

---

## WP-07 — bezpieczny preflight abstrakcyjnych cech profilu (2026-10-24)

Cały WP-07: **PARTIAL**. Backend odrzuca teraz zagnieżdżone prywatne klucze
(np. `source_text`, `owner_uid`, warianty Unicode `correctAnswer`) oraz
nadmiernie duże, głębokie, cykliczne lub niefinitywne wartości
`referenceProfile.profile.features` **przed** wywołaniem planera, także przy
alternatywnym zaufanym porcie modelu. Błąd `PROFILE_UNSUPPORTED` jest
sanityzowany; nie powstaje answer key ani koszt wywołania AI.
Bez zmian schematów, kontraktów klientów, Room/Firestore Rules, limitów,
Source/PDF i sekretów.

Weryfikacja: wcześniejszy kod przepuszczał prywatne zagnieżdżone klucze
i nadmiarowe ciągi. Kod kandydata: **10/10** skoncentrowanych kontroli
`pin()` PASS w izolowanym V8, rzeczywisty moduł ze sprawdzonymi zależnymi
funkcjami shared. Dodatkowo **18/18** callbacków
`generation-core.test.mjs` PASS w adaptowanym V8 na kodzie gałęzi
(z atrapami Node crypto/structuredClone). Dwa nowe testy są częścią
tej suity, ale **nie uruchomiono ich natywnie w Node.js**.
Npm/GitHub z lokalnego kontenera: błąd DNS `EAI_AGAIN`. Nie uruchamiano
pełnej suity Node, SDK, Firebase Emulator, Vertex ani Actions (wyczerpany
limit). Manualnie nadal: lockfile, SDK i testy integracyjne, Firestore TTL,
Vertex IAM/billing/model-region, alerty, Auth/App Check, kontrolowany deploy
i odbiór Android/WWW.

NEXT: zweryfikować backendowy lockfile oraz wykonać pełny `npm --prefix
backend test` i emulator w środowisku z działającymi zależnościami.

---

## WP-07 — preflight zatwierdzonego profilu i punktacji (2026-10-24)

Cały WP-07 pozostaje **PARTIAL**. Przed płatnymi wywołaniami planera,
generatora i niezależnego weryfikatora backend odrzuca nieprawidłowe
`referenceProfile/policy` jako `PROFILE_UNSUPPORTED`. Sprawdza wersję
formatów z PublicTest v1, brak duplikatów formatów, długość/znaki nazwy
modelu punktacji i tytułu, czas 1–600 minut lub null, instrukcje oraz
punkty nieprzekraczające `maxPoints`. Dla prywatnego klucza kontroluje
opcjonalną wersję rubryki. Poprawne polityki, w tym `durationMinutes:null`
oraz brak opcjonalnych `instructions`, działają bez zmiany kontraktu.
Nie zmieniono Room, Firestore Rules, schematów, Sources/PDF, limitów
godzinowych, model routing ani sekretów.

Weryfikacja kandydata: na wcześniejszym kodzie odtworzono 12 przypadków
niepotrzebnego uruchomienia modeli z błędnymi profilami/politykami.
Po poprawce **16/16** callbacków testu `generation-core.test.mjs`
PASS w izolowanym JS V8, w tym 12 przypadków niepoprawnych danych i
test zachowania prawidłowego arkusza z pustym czasem. Rzeczywisty kod
modułu i kontraktu shared, z atrapą Node crypto/structuredClone i portów.
**Nie jest to natywny Node --test, pełna suita ani Firestore Emulator.**
Brak zweryfikowanego backendowego lockfile oraz uruchomienia z realnym
Firebase/GenAI SDK; GitHub Actions pominięte zgodnie z limitem.

NEXT: zweryfikowany backend lockfile i natywna pełna suita Node oraz
Firestore Emulator po przywróceniu dostępu do zależności. Manualnie:
Vertex IAM/billing/model-region, Firestore TTL i starsze liczniki,
Cloud Monitoring, Auth/App Check, kontrolowany deploy i odbiór Android/WWW.
Szczegóły: `backend/QUOTA_WP07.md` i `docs/ROADMAP_PLATFORM.md`.

---

## WP-07 — sprawdzanie lease przed każdą próbą planowania (2026-10-24)

Cały WP-07: **PARTIAL**. Backend przerywa pracę również wtedy, gdy lease
zostanie utracony podczas pobierania referenceProfile albo podczas
nieudanej weryfikacji pierwszej próby. Przed kolejnym wywołaniem planera
czeka na rozpoczęte odnowienie lease i odmawia kontynuacji po błędzie.
Zmniejsza to zbędne koszty AI; prywatny klucz odpowiedzi nie jest zapisywany
przez pracownika z utraconym lease. Brak zmian kontraktów, limitów,
Room/Firestore Rules, schematów, źródeł PDF i sekretów.

Weryfikacja kandydata: dwa błędne scenariusze odtworzone na poprzednim
kodzie; po poprawce **14/14** callbacków testowych generatora PASS w
izolowanym JavaScript V8 z prawdziwym modułem wspólnego kontraktu,
zastępczym crypto/structuredClone i atrapami portów. To **nie** jest
natywny `node --test`, pełna suita backendu ani Firebase Emulator.
`npm view firebase-admin@14.5.0` nadal zakończył się DNS `EAI_AGAIN`.
Actions nie uruchamiano (limit).

NEXT: zweryfikowany lockfile i pełne testy Node + Emulator po odzyskaniu
dostępu do npm. Manualnie nadal: TTL, IAM i billing Vertex, region/model,
monitoring, rzeczywiste Auth/App Check, kontrolowany deploy i odbiór Android/WWW.
Szczegóły: `backend/QUOTA_WP07.md`.

## WP-07 — przerwanie kolejnych wywołań AI po utracie lease (2026-10-24)

Cały WP-07 nadal **PARTIAL**. Podpakiet backendu usuwa zbędne,
kosztowne wywołania Gemini po nieudanym odnowieniu dzierżawy Firestore:
po etapie planowania i generowania oczekuje na ewentualne odnowienie
`jobs.renew` i w przypadku utraty lease nie uruchamia następnego
etapu writer/verifier. Końcowy zapis nadal bezpiecznie odmawia
utrwalenia odpowiedzi i prywatnego klucza dla wygasłego lease.
Bez zmian kontraktów publicznych, Firestore/Room, Rules, źródeł
PDF, wersji profili i sekretów.

Rzeczywista weryfikacja w bieżącym cyklu: **13/13** callbacków testu
`generation-core.test.mjs` (12 istniejących i 1 nowy z dwiema
podpróbami) PASS w izolowanym JS V8 z atrapami Node/crypto/structuredClone.
Przed poprawką wykazano dwie zbędne kontynuacje AI po utracie lease;
po poprawce dalsze wywołania były pomijane. Nie są to natywne
`node --test`, pełny backend ani Firebase Emulator. Npm nadal
zwraca DNS `EAI_AGAIN`; lockfile backendu i realne SDK pozostają
niezweryfikowane, Actions celowo nie uruchamiano.

NEXT: zweryfikowany lockfile i pełna natywna suita Node + Emulator
w środowisku z działającym npm. Osobno manualnie: zatwierdzenie
Vertex IAM/billing/model-region, TTL i starsze liczniki Firestore,
alerty, Auth/App Check na realnym projekcie, deployment oraz odbiór
Android/WWW. Szczegóły: `backend/QUOTA_WP07.md`.

## WP-07 — kanoniczna blokada prywatnych pól w grafice i promptach (2026-10-23)

WP-07 nadal **PARTIAL**. Wspólny kontrakt PublicTest i adapter Gemini
korzystają z jednej funkcji `isForbiddenGeneratorField` po normalizacji
nazw pól (Unicode NFKC, separatory, wielkość liter). Zagnieżdżone warianty
`Correct_Answer`, `SOURCE-TEXT`, `owner_uid` i zapis pełnoszeroki
rozwiązania są odrzucane zarówno w publicznej grafice, jak i przed wysłaniem
niezaufanych metadanych profilu do modelu. Bez zmian wartości etykiet,
API/schemaVersion, migracji Room/Firestore, Rules i Sources/PDF.

Kontrole: **22/22** skoncentrowanych asercji PASS oraz **37/37**
callbacków istniejących i nowych testów shared/Gemini PASS w izolowanym
JavaScript V8 na zapisanej gałęzi, z adaptowanymi importami i atrapą
Node assert/test; to **nie** jest natywny `node --test`. Dodano regresje shared i backend; pełne testy Node,
SDK, Firebase Emulator nie były wykonane. Lokalne GitHub/npm: DNS niedostępny
(`EAI_AGAIN`), lockfile backendu nadal niezweryfikowany. Actions pominięte.
Bez manualnego evidence: IAM/Vertex, TTL, alerty, Auth/App Check, deploy,
odbiór Android/WWW. NEXT: po uzyskaniu zależności natywne testy Node,
zweryfikowany lockfile i Firebase Emulator; następnie bramki manualne.

## WP-07 — naprawa starszych terminalnych błędów dostawcy (2026-10-23)

Cały WP-07 pozostaje **PARTIAL**. `jobs.finish` odmawia utrwalenia
`RATE_LIMITED` / `TEMPORARILY_UNAVAILABLE` jako terminalnego wyniku.
Firestore `jobs.claim` potrafi odzyskać historycznie zapisane `done`
z prawidłowym błędem retryable i zgodnym ownerUid, fingerprint oraz
requestId po okresie `leaseMs`. Atomowo tworzy nowy `leaseId`,
usuwa stary wynik błędu i nie pobiera drugi raz miejsca w limicie
godzinowym. Nieprawidłowy lub przyszły `updatedAt` oznacza bezpieczną
odmowę, zaś sukcesy i błędy nietymczasowe dalej odtwarzają się bez zmian.

Weryfikacja przed PR: **18/18** izolowanych asercji PASS w JavaScript V8
(zastępczy hash/UUID i symulowane transakcje, bez Firebase SDK).
Dodano 3 testy regresyjne Node, lecz ich natywnie **nie uruchomiono**.
`npm view` nadal zgłasza DNS `EAI_AGAIN`, brak zweryfikowanego
backend lockfile i pełnej suity Node/Firebase Emulator. Ręcznie nadal:
IAM/billing/model-region Vertex, Firestore TTL i starsze liczniki,
Cloud Monitoring, Auth/App Check, deploy i odbiór Android/WWW.
GitHub Actions pominięte (limit). Bez zmian w schemacie, Room,
Rules, publicznych kontraktach i Sources/PDF.

NEXT: lockfile i pełna suita Node oraz Firebase Emulator w środowisku
z npm; potem rzeczywista weryfikacja Firebase i odbiory.

## WP-07 — odnawianie lease podczas powolnych wywołań modeli (2026-10-23)

Status WP-07: **PARTIAL**. Timeout Callable 120 s może przekroczyć początkowe
90 s dzierżawy Firestore. Dodano `jobs.renew` w transakcji Admin SDK,
dostępne tylko dla aktywnego, niewygasłego lease przy zgodnym ownerUid,
requestId, fingerprint i leaseId. Core odnawia co 1/3 okresu (zwykle co 30 s),
zamyka timer przy zakończeniu oraz czeka na trwające odnowienie przed
zapisem. Niepowodzenie odnowienia blokuje zapis klucza odpowiedzi i zwraca
bezpieczny retry. Bez zmian limitu godzinowego, kontraktów publicznych,
schematów, Room, reguł, Sources/PDF ani sekretów.

Weryfikacja: **27/27** callbacków testów backendu PASS w izolowanym
JavaScript V8 z adaptowanym runnerem i atrapami crypto, zegara oraz
Firestore; przypadek z importem Node wykonano po zastąpieniu importu
w harnessie wstrzykniętym modułem. To NIE jest natywny `node --test`. Dodano 5 regresji do testów Node i
1 test rzeczywistego Firestore Admin SDK, ale te nowe testy nadal
wymagają wykonania w Node/Emulator Suite. Składnię modułów i testów
sprawdzono w V8. Brak sieciowego dostępu DNS do npm, zweryfikowanego
backend lockfile, pełnej suity native Node i emulatora. Nie uruchamiano
prawdziwego Gemini, Auth/App Check, Vertex, wdrożenia, Android/WWW
ani GitHub Actions (limit). Szczegóły: `backend/QUOTA_WP07.md`.

NEXT: zweryfikowany lockfile, pełny `npm --prefix backend test` i
Firestore Emulator, potem Vertex IAM/billing i model/region,
Firestore TTL, alerty Cloud Monitoring, rzeczywiste Auth/App Check,
kontrolowane wdrożenie i odbiór Android/WWW.

## WP-07 — liczbowe statusy gRPC dostawcy Gemini (podpakiet 2026-10-23)

Status całego WP-07: **PARTIAL**. Model-port mapuje liczbowe i numeryczne tekstowe statusy gRPC: `8` (RESOURCE_EXHAUSTED) na `RATE_LIMITED`, a `4` (DEADLINE_EXCEEDED) i `14` (UNAVAILABLE) na `TEMPORARILY_UNAVAILABLE`. Żądanie z takim błędem nie utrwala terminalnego `GENERATION_FAILED`; można je ponowić po zakończeniu lease bez powtórnego naliczenia godzinowej kwoty. Błędy uprawnień / złego żądania nie są retryable. Odpowiedź nie ujawnia komunikatu dostawcy.

Kontrole: 18/18 callbacków testów portu Gemini (w tym 11 nowych przypadków: 8 transient/3 permanent) **PASS w izolowanym V8 z adaptowanym runnerem** na aktualnych blobach GitHub. To **nie** jest natywny `node --test` ani test z prawdziwym GenAI SDK. `npm view firebase-admin@14.5.0` nie zadziałał (DNS EAI_AGAIN); zweryfikowany backendowy lockfile, pełny Node, Firebase Emulator, Auth/App Check, live Vertex, konfiguracja TTL/alertów, deployment i odbiór Android/WWW nadal nie są wykonane. Actions nie uruchamiano (limit). Szczegóły: `backend/QUOTA_WP07.md`.

NEXT: WP-07 — lockfile i pełny `npm --prefix backend test` oraz Firestore Emulator w zaufanym środowisku z dostępem do npm; potem IAM/billing/Vertex, TTL/alerty i rzeczywiste testy klientów.

## WP-07 — przejściowe błędy Gemini/Vertex bez utrwalania awarii (podpakiet 2026-10-23)

Status całego WP-07: **PARTIAL**. Rozszerzono ściśle dozwolone mapowanie
błędów dostawcy modelu: 429 / RESOURCE_EXHAUSTED => RATE_LIMITED,
408/500/502/503/504 / UNAVAILABLE / DEADLINE_EXCEEDED i wybrane błędy
transportu => TEMPORARILY_UNAVAILABLE. Błędy 400/401/403/422/
INVALID_ARGUMENT nadal są trwałe, nie są automatycznie klasyfikowane jako
przejściowe. Odpowiedź dla klienta nie ujawnia komunikatów ani adresów dostawcy.
Istniejący generator nie zapisuje tych błędów jako zakończonego zadania i
umożliwia wznowienie po lease bez powtórnego naliczania godziny właściciela.

Weryfikacja kandydata: **18/18** przypadków PASS w izolowanym V8 na
zmodyfikowanym module i mockowanym transporcie; to NIE jest natywne
`node --test` ani pełna suita. Do repo dodano dwa testy regresyjne.
DNS dla registry.npmjs.org nadal niedostępny, nie wygenerowano lockfile
ani nie zainstalowano SDK; nie uruchamiano Emulator Suite, rzeczywistego Gemini,
Auth/App Check, Android/WWW ani Actions (limit). Bez zmian API, schematów, Room,
reguł Firebase, Sources/PDF, sekretów lub kosztów chmury.

NEXT: zweryfikowany backend lockfile, pełne natywne testy Node i Firestore
Emulator; następnie manualne IAM/Vertex, TTL, Cloud Monitoring, Auth/App Check,
kontrolowane wdrożenie i testy na urządzeniach.

## WP-07 — asynchroniczne awarie sinka telemetrii (podpakiet 2026-10-23)

Stan WP-07: **PARTIAL**. `backend/src/generation-telemetry.mjs`
przechwytuje teraz także odrzucone asynchronicznie Promise z sinka
logowania. Niedostępny logger nie generuje nieobsłużonego odrzucenia,
nie opóźnia Callable ani nie zmienia wyniku generowania. Bez zmian pól
metryki, minimalizacji danych, kontraktów, Firestore/Room i sekretów.
Dodano dwa testy (odrzucona asynchronicznie obietnica oraz bezpieczny,
niezmienny rekord w asynchronicznym loggerze).

Kontrola kandydata: Node.js 22.16.0, natywne `node --test` dla testów
`generation-telemetry.test.mjs`: **7/7 PASS** (5 istniejących + 2 nowe);
`node --check` modułu i testu PASS. Blob SHA obu plików lokalnych jest
zgodne z GitHub. Nie wykonano całego backendu, SDK Firebase/GenAI,
Firestore Emulator, Cloud Monitoring, Auth/App Check, Vertex, Android/WWW
ani GitHub Actions (wyczerpany limit). Lockfile backendu nadal wymaga
odtworzenia i weryfikacji w środowisku z dostępem do npm.

NEXT: zweryfikowany lockfile i pełny `node --test` / Firebase Emulator,
a następnie ręczne Firebase TTL, Vertex IAM/billing/model-region, alerty,
Auth/App Check, kontrolowany deploy i odbiór Android/WWW.

## WP-07 — niezmienne trasy modeli Gemini (podpakiet 2026-10-23)

Stan WP-07: **PARTIAL**. Konfiguracja tras Gemini jest teraz kopiowana i
zamrażana przy rejestracji portów, po walidacji allowlisty. Zmiana obiektu
`routes` przez wywołujący kod po utworzeniu adaptera nie może zmienić modelu
używanego przez późniejsze wywołania. Dodatkowo Advanced zawsze wymaga
`gemini-3.8-flash` dla niezależnego weryfikatora; OMJ/olympiad nadal wymaga
Flash na wszystkich trzech etapach. Nie ma obniżania jakości przez override.
Modele domyślne BASIC/ADVANCED/OMJ pozostają bez zmian.

Dodano dwie regresje dla odrzuconej konfiguracji Advanced Lite oraz
mutacji `routes` po rejestracji. W izolowanym V8 wykonano **15/15**
scenariuszy portu Gemini na treści kandydata (13 istniejących + 2 nowe),
ze stand-in dla `structuredClone`. To **nie** jest natywny `node --test`,
pełny zestaw backendu, instalacja SDK ani test żywego Gemini.
Brak zweryfikowanego lockfile i dostępu DNS do rejestru npm; nie
uruchamiano Firebase Emulator, Auth/App Check, Vertex, Android/WWW ani
GitHub Actions (limit). Zmiana nie dotyczy Firestore, Room, kontraktów,
Sources/PDF, sekretów ani produkcyjnej konfiguracji dostawcy.

NEXT: odtworzyć zależności i zweryfikować lockfile, uruchomić pełne
testy Node i Firebase Emulator, a następnie spełnić manualne bramki WP-07:
Vertex IAM/billing/model-region, Firestore TTL, alerty, Auth/App Check,
kontrolowany deploy i odbiór Android/WWW.

## WP-07 — retry po ograniczeniu API Gemini (podpakiet 2026-10-23)

Status całego WP: **PARTIAL**. Usunięto trwałe zapisywanie transientnego
`RATE_LIMITED` dostawcy Gemini jako zakończonego zlecenia. Zapobiega to
nieskończonemu odtwarzaniu tego samego błędu przy idempotentnym `requestId`.
Po 90-sekundowym lease możliwe jest ponowne przejęcie tego samego zlecenia
bez ponownego naliczenia limitu godzinowego; wczesne retry daje
`TEMPORARILY_UNAVAILABLE`. Oddzielny limit godzinowy konta bez zmian.
Dodano dwa testy obejmujące 429 na każdym etapie AI, brak trwałego zapisu,
odtwarzanie lease i izolację prywatnego answer key.

Kontrola przed PR: **9/9** testów jednostkowych JS PASS w izolowanym V8
(7 istniejących i 2 nowe; mockowane crypto/structuredClone).
Nie jest to uruchomienie `node --test`; nie wykonano całego backendu,
Firebase Emulator, prawdziwego SDK, Auth/App Check, Vertex ani Actions.
Backend lockfile nadal niezweryfikowany przez niedostępne DNS npm.
Nie zmieniono klientowych kontraktów, Rules, Room, Sources, sekretów.
Po scaleniu tego podpakietu WP-07 pozostaje PARTIAL.

NEXT: zweryfikować lockfile i wykonać natywny `node --test`, pełny zestaw
backendu oraz Firebase Emulator, następnie manualne IAM/koszty, TTL, alerty
i odbiór Auth/App Check + Android/WWW przed wdrożeniem.

## WP-07 — ograniczenie rozmiaru grafik w PublicTest (podpakiet 2026-10-23)

Stan całego WP: **PARTIAL**. Wspólny walidator odpowiedzi generatora wymusza
limity wielkości, struktury i głębokości każdego visual, także przy zastosowaniu
alternatywnego, zaufanego portu writer omijającego adapter Gemini. Nadal
odrzuca pola prywatne i nieprawidłowe typy; nie zmieniono publicznej wersji
kontraktu, migracji Room, reguł Firestore, sekretów ani Sources/PDF.
Dodano regresje w shared i w backendzie, obejmujące zbyt długie ciągi,
zbyt liczne elementy, nieprawidłowe liczby, głębokie drzewa i poprawne diagramy.

Wykonane kontrole: **13/13** skoncentrowanych scenariuszy na kodzie kandydata
w izolowanym JavaScript V8 PASS; sprawdzenie parsowania zmienionego modułu
PASS. Testy nie były uruchamiane komendą node --test ani w pełnym checkout.
Nie wykonano nowych testów Node, pełnej suity backendu, Firestore Emulator,
SDK Firebase/GenAI, Auth/App Check, testów urządzeń i wdrożenia. DNS dla
registry.npmjs.org nie działa (EAI_AGAIN), dlatego nadal **brak zweryfikowanego
lockfile backendu**. GitHub Actions świadomie pominięto ze względu na limit.

Pozostałe manualne wymagania WP-07: zależności i lockfile, Emulator Suite,
IAM i koszty Vertex, Firestore TTL i starsze rekordy, monitoring i alerty,
rzeczywiste Auth/App Check, zaakceptowany deploy oraz odbiór Android/WWW.
NEXT: lockfile i pełne testy Node/emulatora w środowisku z działającym npm;
gdy nadal niedostępne — kolejny bezpieczny podpakiet WP-07 zgodnie z zależnościami.

## WP-07 — szczelność metadanych wizualnych PublicTest (podpakiet 2026-10-23)

Status całego WP: **PARTIAL**. Poprawiono kontrolę niesprawdzonych metadanych
`visual` w wyjściu modelu Gemini oraz wspólną ochronę publicznego kontraktu
przed `ownerUid`, `ownerUserId`, `studentId`, `sourceText` i
`credentials` na dowolnym poziomie zagnieżdżenia. Dodano testy regresyjne
odmowy i bezpiecznej grafiki. Nie zmieniono Firestore/Room/schemaVersion,
nie dodano sekretów ani materiałów Sources.

Kontrola przed PR: **15/15 PASS** w izolowanym JavaScript V8 na rzeczywistym
zmodyfikowanym kodzie i fixture'ach (bez SDK). To nie jest `node --test`;
pełne testy backendu, nowo dodane pliki testowe i Firebase Emulator nie zostały
uruchomione w tym przebiegu. Rejestr npm jest niedostępny (DNS), nie powstał
lockfile. Actions celowo pominięto. Ręczne bramki WP-07 bez zmian.
Dalszy zakres: sieciowa instalacja i zweryfikowany lockfile, pełne testy Node,
Firebase Emulator i odbiór środowiska.

## WP-07 — bezpieczna telemetryka wywołań Callable (podpakiet 2026-10-23)

Status całego WP: **PARTIAL**. Dodano anonimowe, skończone zdarzenie dla wywołań docierających do handlera Firebase Functions v2: status, kod błędu ze ścisłej allowlisty, wersja schematu i licznik. Nie logujemy UID, requestId, danych dzieci, Sources/PDF, prywatnego answer key ani tekstów błędów dostawców. Logger nie zmienia wyniku działania. Zapisano testy jednostkowe oraz syntetyczne testy integracyjne Callable i instrukcję ręcznej konfiguracji Google Cloud Logging/Monitoring. Zdarzenia odrzucone przez infrastrukturę przed handlerem nie muszą trafić do telemetrii.

Kontrole 2026-10-23: Node.js 22.16.0, **5/5 nowych testów jednostkowych PASS**, `node --check` nowego modułu, obu nowych plików testowych i zmienionego adaptera PASS. Nie uruchomiono nowych testów adaptera ani pełnej suity Node, rzeczywistych Firebase SDK, Emulator Suite, Vertex/Gemini, alertów Cloud Monitoring, Auth/App Check end-to-end, testów Android/WWW czy deployu. Brak zweryfikowanego lockfile backendu. Actions celowo nie uruchamiano (limit). Ręczne bramki: instalacja i weryfikacja zależności, uruchomienie emulatora, projekty/IAM/billing/model-region, polityka Firestore TTL i starsze liczniki, log-based metrics i alerty, zgoda na wdrożenie oraz testy odbiorowe. Następny agentowy zakres: lockfile i pełna weryfikacja backendu w środowisku sieciowym, jeżeli dostępna; w innym wypadku następny bezpieczny podpakiet WP-07. Szczegóły: `backend/MONITORING_WP07.md`.

## WP-07 — Firestore Admin SDK Emulator Suite (podpakiet 2026-10-23)

Status całego WP: **PARTIAL**. Dodano odrębny zestaw pięciu testów integracyjnych z prawdziwym Firebase Admin SDK i lokalnym Firestore Emulator (`backend/emulator-tests/firestore-admin.test.mjs`), niewchodzący do `npm test`. Testy obejmują sześć równoległych żądań i limit na godzinę, stałą retencję `expiresAt` w formacie Timestamp, idempotencję i fencing lease, izolację właścicieli, rozdzielenie publicznego testu i prywatnego answer key oraz odmowę dla uszkodzonego licznika. Zabezpieczenie uruchomienia wymaga loopback `FIRESTORE_EMULATOR_HOST` i dokładnego projektu `demo-matkonkurs-backend`; testy usuwają wyłącznie własne dokumenty. Konfiguracja emulatora Firestore już istnieje w `firebase.json`. Instrukcje: `backend/EMULATOR_WP07.md`.

**Faktyczne kontrole tego podpakietu:** Node 22.16.0, `node --check` nowego testu PASS; zgodność blob SHA lokalnej kopii i pliku w gałęzi sprawdzona. **Nie wykonano pięciu testów emulatora**, instalacji rzeczywistych Firebase SDK, walidacji lockfile, pełnego zestawu backendu, Auth/App Check, Vertex/Gemini, deploymentu ani Android/WWW E2E. Nie jest to evidence produkcyjne. Wymagane działania manualne: przygotować i sprawdzić backendowy lockfile, zainstalować zależności, przeprowadzić testy z działającym emulatorem i osobne testy reguł klienta, zatwierdzić IAM/billing/Vertex, TTL i sprzątanie rekordów, monitoring, wdrożenie oraz odbiory. Actions celowo pominięte ze względu na wyczerpany limit. **WP-07 pozostaje PARTIAL**.

## WP-07 — Gemini ports / optional Vertex ADC runtime (podpakiet 2026-10-23)

Status całego WP: **PARTIAL**. Serwerowe porty planowania, pisania i niezależnej weryfikacji korzystają ze ściśle walidowanego JSON oraz dozwolonych modeli Gemini. Weryfikator otrzymuje tylko publiczny test, bez prywatnego answer key/rubric. Wymuszono limity rozmiarów promptów i wyników, blokadę danych Sources/dzieci, prewalidację struktur oraz bezpieczne błędy dostawcy. BASIC Lite/Lite/Lite, ADVANCED Lite/Lite/Flash, OMJ wyłącznie Flash/Flash/Flash. W backendzie są **3 wywołania modelu na próbę**, a nie historyczne 2 po stronie Androida. Osobna fabryka `@google/genai` 2.30.0 wykorzystuje tylko serwerowy Vertex AI z ADC, jawnym projektem i regionem; nie eksportuje wdrażalnej funkcji ani nie uruchamia płatnych usług automatycznie.

Kontrole tego podpakietu: Node 22.16.0, 11/11 syntetycznych testów adaptera PASS, `node --check` obu modułów i testu PASS. **Nie wykonano:** instalacji realnego SDK, lockfile, całego backendu, Vertex/Gemini live, Firebase Emulator, Auth/App Check, kontroli matematycznej arkuszy na urządzeniach ani Actions (limit). Ręczne gate'y: koszty/Vertex i IAM, weryfikacja dostępności wybranych modeli/regionu, instalacja z lockfile, testy integracyjne, projektowy TTL i starsze liczniki, monitoring, deploy oraz akceptacja Android/WWW. WP-07 pozostaje PARTIAL. Szczegóły: `docs/ROADMAP_PLATFORM.md` i `backend/README.md`.

## WP-07 — Firebase Callable v2 / Admin SDK adapter (podpakiet, 2026-10-23)

Status całego WP: **PARTIAL**. Dodano fabrykę `backend/src/firebase-v2-adapter.mjs`, wiążącą dotychczasowy trusted generator i Firestore ports z Firebase Functions v2 `onCall({enforceAppCheck:true})`; `backend/src/firebase-runtime.mjs` pobiera instancję Admin Firestore z domyślnej aplikacji Firebase Admin. Brak Auth/App Check lub niepoprawny input są odrzucane; nie przyjmujemy UID ani poświadczeń App Check od klienta jako danych wejściowych. Wyjątki są maskowane. Rejestracja wymaga kompletnych planner/writer/verifier; nie ma wdrażalnego eksportu funkcji ani obejścia prywatności klucza odpowiedzi. Dodano zależności `firebase-admin` i `firebase-functions` (wersje przypięte).

Testy 2026-10-23: Node 22.16.0, osiem testów adaptera z atrapami generatora, Firestore i protokołu **8/8 PASS**; `node --check` dwóch modułów i nowego testu PASS. Nie są to testy pełnego repozytorium ani rzeczywistych Firebase SDK, Functions/Firestore Emulator, Gemini czy wdrożenia. GitHub Actions celowo nie uruchamiano. Ręczne gate'y: instalacja i kontrola zależności/lockfile, wdrożenie z prawdziwymi model ports, test Auth/App Check i Firestore z Emulator Suite i na autoryzowanym projekcie, weryfikacja uprawnień IAM, TTL dla `generationQuotaHours.expiresAt`, starszych rekordów oraz akceptacja Android/WWW. Cały WP-07 pozostaje PARTIAL. Dalszy podpakiet: bezpieczne porty modelowe Gemini i testy integracyjne.


# ROADMAP - MatKonkurs: active status and priorities

## WP-07 — TTL liczników godzinowych (podpakiet, 2026-10-23)

Status całego WP: **PARTIAL**. W podpakiecie dodano `backend/src/quota-retention.mjs`, a transakcje w `backend/src/firestore-ports.mjs` zapisują `generationQuotaHours.expiresAt` jako datę Firestore (koniec właściwej godziny UTC + 72 godziny). Retry, odzyskanie lease i rate-limit nie przedłużają retencji. Istniejące liczniki z aktywnej godziny bez tego pola otrzymują je przy inkrementacji. Testy jednostkowe i transakcyjne obejmują cztery scenariusze w każdym pliku.

Kontrola 2026-10-23: Node.js 22.16.0, `node --test` skoncentrowany na TTL **8/8 PASS** i `node --check` dwóch modułów produkcyjnych PASS. Kod modułów został odtworzony z GitHub i zweryfikowany względem blob SHA; w testach transakcyjnych użyto symulatora Firestore i atrapy nieużywanego tu fragmentu protokołu. To **nie** jest pełny zestaw backendu, Firebase Emulator ani dowód działania Firebase Admin SDK. GitHub Actions celowo pominięto ze względu na wyczerpany limit.

Ręczne bramki: włączenie polityki Firestore TTL dla `generationQuotaHours.expiresAt`, ocena i zatwierdzenie sprzątania starszych dokumentów bez pola, test w autoryzowanym projekcie Firebase. Usuwanie TTL jest asynchroniczne. Cały WP-07 pozostaje PARTIAL również po scaleniu podpakietu: brakuje rzeczywistych adapterów Admin SDK, Callable Auth/App Check, Gemini, emulatorowych testów transakcji, monitoringu i alertów, deploymentu i testów end-to-end Android/WWW. Nie oznaczać DONE bez spełnienia wszystkich kryteriów i zmian na `main`. Zależności i kryteria: `docs/ROADMAP_PLATFORM.md`; ograniczenia: `backend/QUOTA_WP07.md`.


## WP-07 — Backend checkpoint (2026-10-21)

Status: **PARTIAL**. Fundament zaufanego generatora i granica Callable są w `main` od PR #47. Podpakiet scalony w PR #48 z gałęzi `feature/wp-07-atomic-hourly-quota-20261019` wprowadza transakcyjny limit nowych zleceń na właściciela w godzinie UTC (domyślnie 8), bez podwójnego naliczania retry/idempotentnych odczytów/odzyskania lease. Przekroczenie limitu zwraca `RATE_LIMITED` przed wywołaniem modelu. Ten podpakiet jest w `main` od PR #48. **WP-07 pozostaje PARTIAL**, ponieważ pozostałe kryteria i integracje nie są jeszcze spełnione.

W `main` zapisano **27 testów Node**: 6 generatora, 13 portu Firestore na symulatorach (w tym 7 nowych scenariuszy quota/optimistic concurrency), 8 syntetycznych testów granicy Callable. Siedem odpowiadających im przypadków quota uruchomiono ponownie lokalnie 2026-10-21: 7/7 PASS na odtworzonym module `backend/src/firestore-ports.mjs` o Git blob SHA `5f9129b24bb655fad49061e93225be95cc6fc348`. To testy z symulatorem, nie Firebase Emulator; **w przebiegu z 2026-10-21 nie wykonano pełnego kompletu 27 testów na aktualnej wtedy gałęzi**. Wcześniejszy lokalny kandydat osiągnął 27/27 PASS, lecz nie należy mylić go z nowym pełnym uruchomieniem. GitHub Actions nie uruchamiano (limit konta).

Natywne sprawdzenie 2026-10-22: `npm --prefix backend run check` PASS i `npm --prefix backend test` 27/27 PASS na odtworzonym lokalnym pakiecie, z kodem produkcyjnym o SHA zgodnym z GitHub. Plik testów `backend/test/firestore-ports.test.mjs` w lokalnym pakiecie różni się od obecnej wersji na `main`, więc nie jest to dowód wykonania pełnego zestawu na identycznym checkout `main`. Firebase Emulator i Actions nie były uruchamiane.

Nadal potrzebne: rzeczywiste Firebase Admin SDK, Firebase Auth/App Check, adaptery Gemini, retention/TTL, abuse monitoring i alerty, testy współbieżności Firebase Emulator, wdrożony Callable, live AI i testy end-to-end Android/WWW. Nie uruchamiać produkcyjnie ani nie oznaczać WP-07 DONE. Zależności i pełne kryteria: `docs/ROADMAP_PLATFORM.md`. Szczegóły limitów: `backend/QUOTA_WP07.md`.


## P0-ANDROID-AI-VISUAL-GROUNDING-20261014

Status: **PARTIAL** - Android code and regression cases committed on branch `fix/ai-visual-grounding-and-structured-json-20261014`; device-signed APK, full Gradle/JUnit, live Gemini and manual review of complete generated papers are not yet verified. This is a user-reported P0 regression package and does not claim Firebase quota changes or WWW/backend parity.

Evidence: screenshots of five Puchacz Piotr grade-1 AI questions (pencils with unrelated grid, shape sequence shown as numerical bars, anonymous number line, weighing shown as a table, board with the destination cell pre-highlighted). The device diagnostics for installed debug APK `1.0.383041751-8a00b728` show `GenerationQualityException` failures in `GeminiExamService.parseObject/parseQuestions` during 14 October, one confirmed `STAGE_READY/GENERATION_FINISHED` at 04:36 UTC, and also earlier configuration/429/network/response-stopped failures. The first errors were historically seen on 12 October; do not present them as proof of a currently disabled API. `PatternSyntaxException` has a separate prior patch and Android instrumentation gate.

Scope: structured Firebase response schemas for both generation and answer-blind verification, distinct schema-bearing clients even when both BASIC calls use Lite, repair feedback on bounded quality retry, extra verifier flags for visual consistency, and deterministic rejection of unrelated or answer-leaking diagrams. The AI schema uses only reviewed eight visual shapes and optional visual fields. A repeating symbol sequence can use an original Unicode shape strip (existing `matchsticks` safe text format), not a bar chart/table. Android number-line renderer and PDF print show actual numeric ticks and only explicitly grounded points. Local visual templates no longer invent checkerboards, clock times, cube face labels or geometric measurements. AI cohorts move to `sourced-ai-v6` to isolate historical results.

Regression source: `GeneratedVisualGroundingTest` and `SourceVisualFactoryGroundingTest` (JUnit, committed but unexecuted without Android Gradle environment). Standalone 6-case JVM grounding smoke test executed with Kotlin compiler and passed; it is not equivalent to full `testDebugUnitTest`.

Manual acceptance: generate five BASIC 5- or 8-task grade-1 Puchacz sets with newly available Lite capacity; inspect the arithmetic and each visual against words before solving, confirm hidden unknown answers, on-screen/print/PDF parity and independent math verification. Check a full offline Puchacz paper, Alpik/Kangur diagrams, an advanced contest and OMJ if Flash capacity allows. Install an APK only after verifying **matching certificate fingerprint** with installed debug build; do not uninstall and lose Room. Separately verify project quota, App Check and API availability in Firebase Console on provider 429, DNS or configuration errors. No secrets, Room migration, Firebase Rules or source PDF publications.

Next: manual Android build + device/live acceptance, then mirror the contract and safeguards in the WWW shared generator when its backend moves forward.

 
## P0-AI-TIER-ROUTING-20261012

Status: **PARTIAL**. Implementation on `feature/ai-tier-routing-remoteconfig-20261012`; verification requires an Android CI unit-test/build run, GitHub-signed APK, actual Gemini Lite paper, independent maths review and device/Firestore App Check acceptance. No backend/WWW parity claim.

Evidence: AI Studio screenshots on 2026-10-12 for this project display **Gemini 3.5 Flash-Lite: 500 RPD, 10 RPM, 250k TPM**. The previous screenshot showed **Gemini 3.8 Flash: 20 RPD**, with observed provider 429 after crossing that boundary. These are observed project quotas, not promises of future capacity or a paid plan. The supported Firebase model IDs are `gemini-3.5-flash-lite` and `gemini-3.8-flash`. Source: https://firebase.google.com/docs/ai-logic/models and https://firebase.google.com/docs/ai-logic/quotas.

Policy:
- BASIC: Puchacz grades 1–3, Kangur 2–4, Alfik 1–3, LEON 1–3, excluding requested `hard`/`open_training`: Lite generates and **separately verifies**. Ideal ceiling **250 short papers/day** at 2 Lite calls each, minus retries, concurrency and other project limits.
- ADVANCED: older/harder Kangur/Alfik/LEON, Olimpus, custom, and intentionally hard/open modes: Lite generates, Flash **independently verifies**; with Flash's 20 RPD, ceiling about 20 papers per day assuming one Flash call each.
- OLYMPIAD: OMJ classes 6–8 uses Flash both for generation and answer-blind verification (ideal ceiling 10/day before retries); Remote Config cannot silently downgrade OMJ to Lite.
- Maintain existing plan-and-questions JSON validation, novelty checks, diagram quality, answer-blind verification and fail-closed on invalid arithmetic/keys.
- Android Firebase Remote Config optional, nonblocking (defaults work before fetch); six allowlisted keys: `ai_model_{basic,advanced,olympiad}_{generation,verification}`. Accept only the two reviewed model IDs; fall back to embedded defaults on unknown/unavailable values.
- Keep rate-limit cooldowns local and **model-specific**: exhausted Flash must not block independent BASIC Lite paper; preflight both model cooldowns so a known exhausted Flash verifier does not waste a new Lite-generation call. Legacy single-model cooldown is mapped to Flash, without clearing data.
- New model choices and tier are encoded in a `-sourced-ai-v5-{tier}-{signature}` profileVersion to preserve result/ranking cohort boundaries. No secrets, billing, destructive Room migration, Firestore Rules or manual workflow dispatch.

Manual follow-up: install a signed Android APK over existing app, verify version suffix, generate an easy BASIC 5-question Kangur/Alfik paper in new daily quota, verify mathematical answers as a person, generate one advanced short paper and OMJ when Flash quota resets, test Remote Config override only with allowlisted values and public App Check. Add matching Web model routing in separate WP because WWW currently has its own generator.


## P0-ANDROID-AI-QUOTA-20261012

Status: **PARTIAL** — implementation and regression fixtures in branch; compiled Android release, live quota verification, certificate-compatible device update and actual quota reset are manual gates. This is a bounded recovery package, NOT provider quota removal.

Device evidence: diagnostic export 2026-10-12 records installed **1.0.129-698f3dc3**, even though GitHub release `github-7` exists. At 17:51–17:54 UTC (~19:51–19:54 CEST) repeated AI attempts fail at `STAGE_PLAN` with `com.google.firebase.ai.type.QuotaExceededException` before any mathematics can be checked. An earlier 14:56 UTC OMJ paper did succeed. Therefore the current blocker is Gemini/Firebase quota/capacity/plan access (HTTP 429), not the math rendering patch. The log does not reveal which project-level limit was hit; do not invent the reset time for RPM/TPM/TPD.

Changes:
- Map Firebase `QuotaExceededException` to a distinct, actionable Polish dialog offering explicit OFFLINE. No automatic billing/Blaze, alternate API key, hidden offline substitution or rate-limit bypass.
- After a **confirmed provider 429**, persist a local 10-minute **anti-spam cooldown** across app restarts; reject new AI generation attempts locally before sending anything. This is NOT a claim that the provider quota has reset after 10 minutes. Handle stale/wrong-clock timestamps conservatively.
- For a valid generated paper, co-generate the explicit `plan` and `questions` object in one request, validate slot ordering, distinct stable mechanisms and exact question-plan correspondence, then run the **separate independent, answer-blind verification** call as before. Baseline 3 Gemini calls → 2 (up to 4 if quality retry). Preserve output/answer-key boundaries, deduplication, corpus policy, and stop on invalid quality rather than publish a paper. The algorithmic format is now `sourced-ai-v4`.
- Suppress the generic retry toast when the detailed AI provider dialog is already available.
- Tests: `AiQuotaBackoffTest`, `GeminiCombinedPlanTest`. No secrets or Room migration.

Manual acceptance: install a newly signed APK on top of the existing application without erasing data, verify reported version and signer, test the quota dialog and cooldown once provider returns 429, then inspect Firebase/Google AI Studio project/model usage and limits. After quota/capacity recovers generate one short paper and check mathematical verification plus PDF. Do not mark DONE until a real device/live Gemini run succeeds.


## P0-ANDROID-VERSIONCODE-20261012

Status: PARTIAL until release APK installation on top of `1.0.129-698f3dc3` is validated without uninstalling. Android CI and release - GitHub have independent `GITHUB_RUN_NUMBER` counters. Release `github-6` on new code may have `versionCode=100006`, which is lower than installed `versionCode=100129`; the phone will reject in-place replacement despite newer SHA. Do not advise uninstall or allowDowngrade.

Fix: derive `versionCode` and visible build ID from `GITHUB_RUN_ID / 100`, shared across workflow types, and keep exact SHA8 in versionName. Release workflow asserts both embedded code and versionName, signs with existing persistent keystore, emits `BUILD_INFO.txt`, and builds automatically on main. Target new release after this patch, not `github-6`. Tests: `tests/test_android_version_provenance.py`. Manual acceptance: check signer SHA-256 against installed APK and update installation preserving Room.

## P0-ANDROID-OMJ-MATH-QUALITY-20261012

Status: **PARTIAL** — kod zmieniony; nowe APK, pełny Android Gradle build, test instrumentacyjny Android 16, żywy Gemini i kontrola poprawności zestawu przez człowieka pozostają do potwierdzenia. Nie ma zmian w Room, kluczu podpisu, regułach Firebase ani w istniejących wynikach.

Źródło: rzeczywisty raport z APK `1.0.129-698f3dc3` i zrzuty 12 października. OMJ klasa 6: LaTeX był pokazywany dosłownie (`$AB$`, `\le`, `\times`, `\ldots`, `\circ`), wynik T/F pokazywał wewnętrzny klucz `a:T,b:N,c:N`, a przegląd wyników pomijał same stwierdzenia a/b/c; PDF także pomijał stwierdzenia. Dla podzbioru 11 liczb ze zbioru 1..20 odpowiedź `b:N` jest **błędna**: 10 par `(i, i+10)` dowodzi, że `b:T`.

Poprawa implementacyjna:
- Wspólny bezpieczny normalizator ograniczonej składni matematycznej na Androidzie: ekrany, wyniki, podgląd wydruku, HTML/PDF i udostępnianie. Nieznane makra LaTeX są odrzucane przy tworzeniu **nowych** zadań AI zamiast trafić do ucznia; nie jest to pełny silnik TeX.
- Po teście stwierdzenia T/F są widoczne wraz z pytaniem, a odpowiedzi formatują się jako `a) Prawda; b) Fałsz; ...` zamiast klucza technicznego. Wydruk zawiera tekst każdego stwierdzenia i pola `[P] [F]`; karta odpowiedzi nie oferuje już A–E dla T/F.
- Weryfikator OMJ T/F ma niezależnie uzasadnić każdą z trzech odpowiedzi i podać kontrprzykład, gdy neguje zdanie ogólne. Brak uzasadnienia, brak liter a/b/c lub niezgodność z pierwszym kluczem zatrzymuje cały arkusz. To **nie** daje gwarancji poprawności matematycznej każdego zadania.
- Nowe arkusze AI otrzymują wersję profilu `sourced-ai-v3`; dotychczasowe próby v2 pozostają bez ingerencji i są oznaczone ostrzeżeniem, gdy ogląda się wynik.
- Wiadomości o błędach AI rozróżniają przerwanie odpowiedzi, błąd serwera i DNS (w odróżnieniu od błędu konfiguracji API).

Testy dodane: `MathNotationTest`, `ResultAnswerFormatTest`, `OmjIndependentProofGateTest`. Manualne potwierdzenie wymaga pobrania APK z commitem tego pakietu, porównania odcisku podpisu, wygenerowania 5 nowych OMJ oraz sprawdzenia tekstu z działaniami, pytań a/b/c w wynikach, zapisu PDF, rzetelności uzasadnienia i braku sekretów w wydruku. Żaden dawny błędny klucz nie jest po cichu poprawiany.

## P0-ANDROID-INCIDENT-20261012 — naprawa zgłoszenia z urządzenia

Status: **PARTIAL** do czasu nowego APK, testu na Androidzie 16 i rzeczywistej aktywacji Firebase AI Logic. Kod korekcyjny przygotowano na gałęzi `fix/android-ai-offline-pdf-sync-20261012`; samo wystawienie PR/merge ani test JVM nie potwierdza akceptacji urządzenia/produkcji.

Dane źródłowe: lokalny dziennik użytkownika z 2026-10-12, z błędami `APINotConfiguredException` w generowaniu AI oraz `PatternSyntaxException` w `KangurCore.render` i `AlfikCore.render`; ekran 0 wspólnych/0 lokalnych profili i zgłoszenie utraty ścieżki PDF.

Zakres poprawy w kodzie:
- Android ICU: domknięcie wzorca regex escaped `}` w silnikach Kangura i Alfika oraz test instrumentacyjny obu rendererów.
- Firebase AI Logic: rozpoznawanie błędu brakującej aktywacji od błędów jakości generacji. Nie ustawiamy API ani billing za użytkownika; prywatnego klucza Gemini nie umieszczamy w aplikacji.
- PDF: print-only intent jest zachowany po jawnie wybranym offline lub ponownej próbie AI; po uzyskaniu nowego arkusza systemowy dialog drukowania/PDF otwierany jest automatycznie. Nie uruchamiamy podejścia ani nie obchodzimy ochrony rozwiązań podczas aktywnej próby.
- Firestore: wymuszony odczyt `Source.SERVER`; rozróżnienie pustej kolekcji, wadliwych zdalnych profili i rzeczywistego błędu dostępu; bezpieczny wyjątek w dzienniku lokalnym. Nie seedujemy Firestore z niezweryfikowanych źródeł.
- Zestaw testów statycznych `tests/test_android_incident_recovery.py`; uruchomienie pełnego Android Gradle, instrumentacji, live Gemini i Firestore nadal wymagane.

Manual acceptance: na tym samym zainstalowanym pakiecie z poprawną konfiguracją projektu sprawdzić krótkie AI dla Kangur/Alfik, dwa generowania offline na Androidzie 16, PDF przez offline po błędzie AI oraz bezpośrednie AI→PDF, a w ustawieniach rozróżnienie server-empty / profil na serwerze / odmowa App Check. Wdrożenie wymaga nowego APK podpisanego zgodnie z obecną instalacją. Brak resetu Room, reguł Firestore, sekretów, korpusu źródłowego i płatnych usług.

Istniejące WP-06...22 oraz zakończone audyty pojedynczych konkursów pozostają bez zmiany statusów.


## SOURCE-ALFIK-VISUAL-ANSWER-COMPLETION - 2026-10-11

Status: PARTIAL (code and corpus audit complete; full Android build, live Gemini and device acceptance remain MANUAL).

All 110 supplied Alfik PDFs were re-inventoried by SHA and canonical private path: 100 question papers / 2904 numbered positions plus 10 bundled key PDFs. Key matching now distinguishes the February 2021 key from the November 2021 edition. November 2021 answer coverage is taken from the official JERSZ report for 24 Nov 2021, so the developer audit covers 2904/2904 historical positions without inventing missing historical answers. Five cancelled tasks and one task with two accepted letters are preserved explicitly.

Every question PDF page was scanned for text and non-text graphic structure. The conservative structured index found 68 confirmed/likely graphic-dependent positions overall, 60 in primary-school sources; the broader 285 text-risk flags from PR28 remain as a safety net instead of being silently reclassified. No historical question text or image bytes are client assets.

Alfik source contract is v3. Twenty-five existing structural families can emit bounded structured visuals; full offline papers target 3 visual tasks in grades 1-3 and 2 in grades 4-8 while retaining family dedup/history. Android and WWW use the same family/visual seed data. Web and Android AI accept only allowlisted structured visual JSON; SVG/HTML/URL/binary model output is rejected. Independent AI verification receives the structured visual with the public task. Android on-screen Compose, Android print HTML, WWW solving/results and WWW print are wired for generated diagrams.

Private developer evidence lives under tools/source-importer/private/alfik: canonical 110-document manifest, portable answer/visual audit builders and compact summaries. Original PDFs remain in the separately supplied private sorted archive and are not bundled into APK/PWA/Firestore. See docs/ALFIK_COMPLETE_AUDIT_20261011.md.

Updated 2026-10-11 after the sequential Kangur source audit.

## Preserve the complete platform scope

Read AGENTS.md before work. The full original WP-00 through WP-22 requirements,
dependencies and acceptance criteria remain in docs/ROADMAP_PLATFORM.md. The entire
previous active roadmap, including Android/WWW parity, descriptive assessment,
diagnostics, release evidence and manual gates, is preserved byte-for-byte in
[docs/ROADMAP_BEFORE_SOURCE_RECOVERY.md](docs/ROADMAP_BEFORE_SOURCE_RECOVERY.md).
Its current WP status table remains in force except for the clarifications below.
No requirement has been removed. A code package marked DONE does not prove that
its source corpus was analyzed or its results published to production.

## SOURCE-GENERATOR-RECOVERY - user-requested intervention

Status: PARTIAL. Implementation and scoped checks complete; new APK/web build,
real-device behavior, live Gemini and deployment remain MANUAL.

The five submitted Puchacz grade-3 papers contain 45 positions but only nine
mathematical families. The old local bank had ten templates, sampled with
replacement; full-prompt deduplication treated name/number changes as new tasks.
The domino template has insufficient premises and a false key. The online service
could silently substitute/mix local questions. Do not blame an over-specific
Sources matrix or assume a particular Firebase error without device evidence.

A manually reviewed seed from THREE complete 2026 grade-3 source PDFs (one per
stage) is now consumed by both Android and WWW AI. It is a pool of abstract topics,
not copied prompts or a fixed one-task-per-position plan. It is not the whole 445
PDF corpus or a WP-05 statistical aggregate meeting its multi-source gate.
Other contest/grade combinations explicitly report no bundled seed. Existing
confirmed Android Room/reference_library_v1 profiles remain separate context.
Production Firestore contents and device Room counts have not been inspected.

Implemented: explicit AI/offline choice and titles, no hidden offline fill in AI,
blind independent answer verification, bounded previous-paper method/hash history,
36 finite grade-3 Puchacz offline families sampled without replacement, byte-identical
shared/Android source JSON and a WWW matrix viewer at /matrix.html. Other Android
contest banks and generic local WWW bank are not rewritten here. Old history,
Room schema, Firebase rules, secrets, signing key and billing stay unchanged.

Verification: 18 whole-bank fixture checks + 11 real-Puchacz/diversity Kotlin/JVM
checks; 7,200 numeric answers independently recomputed from new prompts; 12 Node
checks; 16 offline DOM checks across mobile/desktop. New Gemini/environment sources
compiled against explicit API doubles, not an Android SDK build. HTTP localhost
navigation was blocked; DOM checks do not certify Vite/Hosting routing. No live AI
or production source import was executed. See [docs/GENERATOR_SOURCE_RECOVERY.md](docs/GENERATOR_SOURCE_RECOVERY.md).

## Current status clarifications

- WP-03/04: importer/index implementation remains DONE; full private corpus run,
  reviewed feature extraction and production publication are separate evidence.
- WP-05: aggregation implementation DONE, NOT all source observations complete or
  production referenceProfiles populated. One reviewed source per stage is labelled
  as a seed instead of lowering the existing statistical quality gate.
- WP-06: PARTIAL (branch `feature/wp-06-generator-contract`). Versioned generator request/response schemas, fixtures, idempotency/retry and active-test answer-key guards implemented; awaiting PR/merge. Runtime backend and Android/WWW clients remain subsequent WPs.
- WP-07: PARTIAL, sourced client practice and finite local bank improvements; no
  trusted shared generator, full visual-task parity or calibrated difficulty yet.
- WP-08: PARTIAL, descriptive practice review from PR25 remains; official-rubric
  server evaluation and answer-key separation are still missing.
- WP-14/15: PARTIAL, client practice/print and visible source provenance improve;
  generated textual representations do not replace full diagram/multipart support.
- WP-21: TODO for actual Android-WWW-backend integration; scoped/mocked tests are
  not end-to-end acceptance.
- All other WP statuses remain as recorded in the preserved previous active table.

## P0-ANDROID-PRINT-ANSWER-LEAK - 2026-10-11

Status: **DONE in main after merge of this changeset; while unmerged, PARTIAL**.

Audit confirmed a real Android leak: `ExamScreen` could open `PrintPreviewScreen`
during an active attempt, and the preview exposed `WITH_SOLUTIONS`, rendering
`correctAnswer` and `fullSolution`. The patch carries an explicit
`allowSolutions` capability from the navigation origin. Active `Screen.Exam`
can print/share only public paper modes; only a completed `Screen.Result` may
authorize the solutions mode. The export/share functions sanitize the requested
mode again, so hiding the chip is not the only control.

Regression coverage: `ExampleUnitTest.testActiveAttemptPrintPolicyCannotRevealSolutions`
and `tests/print-security-boundaries.test.py`. Full Android Gradle/device print
verification remains MANUAL in this environment. No Firebase rules, secrets,
Room schema, source matrices or scoring logic changed.
## NEXT

WP-06 is merged in PR #45. Continue with WP-07 — backend generation with Firebase AI Logic / Gemini. No backend or Android/WWW integration is claimed without live evidence. In
parallel, finish reviewed evidence per contest/grade/stage, authorized publication
of approved abstract profiles, client version/provenance inspection and live AI /
App Check testing. WP-07/08 must precede trusted central ranking publication.
Use the existing persistent signing key for a NEW release workflow on updated main.
Publish WWW through the existing phone workflow; no database reset is required.

## SEQUENTIAL-CONTEST-AUDIT - current owner override

Work on ONE contest per explicit request. First: Alfik. STOP after its audit,
tests and PR/merge; await the owner's "continue" before the next contest. Do not
release APKs or deploy Hosting during this sequence. This overrides automatic
advancement to NEXT until the owner resumes normal platform work.

Alfik status: PARTIAL (source review and code/scoped tests prepared; actual SDK,
Moshi/Java-resource packaging, live AI and device acceptance remain MANUAL).
110 headers classified, 16 complete source papers reviewed, 456 source tasks.
Current grade 1-8 profiles plus separate 2025/2022 observations are now consumed
by Android and WWW source paths. 108 original finite patterns, 60 per grade,
last-three-sheet exclusion and explicit exhaustion; not infinite originality.

Evidence: 16 scoped Kotlin checks, 7200 Kotlin/JS parity cases, 72000 numerical
solutions independently recomputed from prompts, 41 selected Node checks and
18 matrix DOM checks. See docs/ALFIK_AUDIT.md. GitHub is the authority for actual
PR/merge status; do not infer a successful merge from this file or local tests.
Kangur, LEON, OMJ and Olimpus audits were TODO at the Alfik checkpoint; the later
Kangur section supersedes its TODO. Puchacz's earlier partial audit and all
remaining platform work above are preserved. No secrets/rules/Room change.

## SOURCE-ALFIK-FULL-CORPUS - single-contest follow-up, 2026-10-10

Status: PARTIAL for production/device acceptance. Previous PR #27 is
merged at its 16-reviewed-paper scope; the follow-up full-corpus source audit
was merged as PR #28. Neither code acceptance nor 73 teacher-reviewed source
profiles are implied. Owner requested complete archive classification.

110 PDF files were parsed; 100 papers contain 2904 numbered tasks. Corrected
primary-school group: 73 documents / 2130 tasks; separate 18 secondary
+ 9 former gymnasium papers / 774 tasks; 10 answer keys. All 110 have unique
SHA-256. Historical class/year/edition is determined from PDF headings and
NOT filenames or inherited directory names. Original PDF copies stay PRIVATE.
16 SP papers were fully editorially reviewed in the previous cycle; others
were text-indexed and classified heuristically, NOT all independently solved.
285 potentially illustration-dependent SP tasks still need human inspection.
Full private-corpus evidence is not represented as 73 teacher-reviewed profiles.

Code package: source-matrix `alfik-sources-2026-v2` adds 73 primary observations
plus 37 nonprimary/key archive metadata; Android/WWW source context is strictly
grade+school filtered. Existing authored 108 offline families (60 per grade)
now selected per score tier with source-derived grade topic weights and
within-paper topic diversity, without relaxing bounded 3-paper nonrepeat.
Old 2022 layouts preserved as source observations, not current scoring override.
Original questions, source PDF bytes, key answers and paths are not shipped.

Acceptance: scoped JVM/JS/DOM tests, sorted private archive/manifest. Pending:
Gradle/Android SDK build, device checks, real Gemini/App Check and Firebase
publication. See docs/ALFIK_CORPUS_REVIEW.md; do not declare production DONE
until evidence and merge exist. No release/Hosting deploy requested.

## SOURCE-KANGUR - sequential next contest, 2026-10-11

Status: implemented and scoped-tested; production acceptance remains PARTIAL.
Actual PR/merge state must be verified in GitHub, not inferred from this file.
The owner explicitly requested continuation after Alfik28; stop after Kangur.

All 22 supplied PDF files / 86 pages opened and classified. 18 question papers
contain 495 positions, including 12 primary papers / 315 positions from 2023-2025.
All primary pages rendered and inspected; every primary task assigned an editorial
dominant topic. 234 positions carry visual context. Not all source solutions were
independently solved. Secondary Junior/Student6 papers, 2026 key/poster and two
instructions are excluded from primary profiles. No 2026 question paper exists
in this supplied subset. Sorted original PDFs and manifest delivered privately.

Implemented: canonical category source catalog `kangur-sources-2026-v1` identical
in Android resource and WWW; 60 authored numeric/textual constructions, 48 for
Zaczek/Maluch and60 for Beniamin/Kadet; source-weighted per-band topic balance;
21/24/30 questions, five unique answer options with one correct; complete-set
selection instead of the old grade-agnostic shared pool of 25 generators. Fixed
square-cut correct-answer-as-distractor bug by replacing the faulty bank.

Offline accepted-sheet history spans previous3 papers. Category-shared scope
prevents grade3->4 from resetting Maluch exclusions. Persist before handing out
questions, including print-only papers. Two fresh full sheets use disjoint IDs;
a third full sheet is refused when finite stock is exhausted. No pretend novelty,
no silent reset/corrupt-history fallback. Related abstract reasoning may still
occur across distinct constructions. Android scope is device/category; WWW adds
pupil/account scope. AI history remains existing scope with recent method/hash
and blind verification. Source/AI context never includes original tasks or keys.
Full diagram repertoire and official difficulty calibration remain incomplete.

Evidence:8 scoped JVM core +6 native adapter checks,12960 Kotlin/JS parity cases,
64800 independently recomputed numeric solutions,20 Node checks (14core+6route),
10 offline DOM checks. Explicit platform/legacy-import/AI doubles; NOT full APK,
Moshi-resource JUnit, Vite production, live Gemini, App Check or Firestore test.
See docs/KANGUR_AUDIT.md and docs/KANGUR_TEST_EVIDENCE.txt. No manual build/release,
Hosting deploy, secrets/key changes, Room migration or Firebase-rule change.

Next: LEON after the owner's next explicit 'kontynuuj'. OMJ/Olimpus remain queued;
Puchacz partial source work and all platform requirements are preserved.


## SOURCE-LEON - sequential next contest, 2026-10-11

Status: implementation and scoped validation prepared; production acceptance remains PARTIAL.
All 8 supplied Wiosna-2025 LEON PDFs (16 pages) were opened/rendered: exactly one paper
per grade 1-8 and 217 numbered positions, counts 25/25/26/25/29/29/29/29. Source
uses A-D and mixes single/multiple-selection semantics. It does not state duration
or complete scoring; 45 minutes is labelled training-only. Eight clearly visual
positions were tagged. Historical answers were not independently solution-checked;
one paper per grade is not enough for statistical calibration.

The separate 16-file analog archive has 320 generated tasks, but normalized unique
structural shapes per 40 are only 22/20/25/21/19/21/19/21 by grade, so it is not
accepted as no-repeat evidence.

New leon-sources-2026-v1 is byte-identical in shared/Android resources and sends AI
only grade-scoped abstract observations. Offline: 60 authored self-contained
numeric/textual constructions, grade gates, source-weighted topic diversity, A-D
with one correct answer. The previous three accepted sets are retained per grade
(device on Android, pupil+grade on WWW). Two fresh full sheets have disjoint
construction IDs; a third full sheet is refused instead of recycling variants.
This does not reproduce the full visual/multiple-select source repertoire.

Executed: 8 Kotlin core checks, 27,600 Kotlin/JS parity cases, 68,400 independently
recomputed answers, 8 Node core checks, 6 LeonQuestions wrapper checks and 18
Chromium matrix checks. Validation caught and fixed a digit-range bug before commit.
Browser plugin unavailable; Playwright fallback used. Not run: full Android SDK /
Moshi build, complete npm/Vite suite, live Gemini/App Check, Firestore/ranking,
device/Hosting. No release/deploy, secret, signing, rule or DB migration.

Next sequential contest: OMJ after explicit 'kontynuuj'. Olimpus remains queued.


## SOURCE-OMJ - sequential next contest, 2026-10-11

Status: implementation and scoped validation prepared; production acceptance remains PARTIAL.
All 214 supplied OMJ/OMG PDFs (856 pages) were opened, text-extracted, fingerprinted
and classified. All SHA-256 values are unique. Inventory: 80 question papers,
71 solution files, 60 statistics files, 2 Kwadrat magazines and 1 thematic test
compilation. The canonical question-paper set contains 79 papers.

Latest supplied complete test: XXII OMJ, 2026-09-24 - 15 tasks, three independent
T/N decisions per task, 75 minutes, source-confirmed 1 / 0.5 / 0 scoring.
Latest supplied complete first-degree open/task paper: XXI OMJ, 2025-10-08 -
7 proof/reasoning tasks, 100 minutes, 3 / 1 / 0 source scoring. The supplied archive
does not yet contain a complete XXII open/task paper; do not claim otherwise.
Source papers are common, not grade-specific, so grade 6-8 changes do not reset
offline or AI novelty history.

Canonical client matrix omj-sources-2026-v1 contains abstract metadata only.
Offline bank: 60 authored test mechanisms and 30 open proof mechanisms. Accepted
construction IDs remain excluded cumulatively until finite-bank exhaustion:
four 15-task test sheets are disjoint, then another full sheet is refused; four
7-task open sheets use 28 unique mechanisms, then another full sheet is refused.
No cosmetic recycling through names/numbers/grade.

AI receives mode-specific abstract source context only. Web/Android descriptive
generation now lets an independent verifier provide the canonical answer/solution
for open questions without seeing the generator key. OMJ open practice scoring is
source-shaped 3/1/0; AI review remains practice-only and central-ranking ineligible.

Pre-PR scoped evidence: 4 Node core tests, 162000 construction/runtime instances,
48000 independent semantic arithmetic checks, 16200 Kotlin/JS parity items, Kotlin
core smoke, Android-wrapper stub test and 30/30 open-bank static checks. Validation
found and fixed two real family bugs (non-integral isosceles angle; invalid larger
number in sum/difference task). Browser plugin unavailable; regular Chromium
Playwright was attempted but this runtime blocked localhost and file navigation
with ERR_BLOCKED_BY_ADMINISTRATOR, so no rendered-browser claim is made here.
See docs/OMJ_AUDIT.md and docs/OMJ_TEST_EVIDENCE.txt.

No release/Hosting deploy, secrets, signing, Firebase rules or database migration.
Next sequential contest: Olimpus after the owner's next explicit 'kontynuuj'.


## SOURCE-OLIMPUS - sequential next contest, 2026-10-11

Status: implementation and scoped validation prepared; production acceptance remains PARTIAL.
The owner supplied the missing official autumn-mathematics source set: 10 PDFs,
two years (2024 and 2025) for each primary-school grade 4-8. Every PDF has 2 pages
and 30 numbered A-D questions: 20 pages / 300 source positions total. All ten
SHA-256 values are unique. Historical PDFs are observations for topic/representation
shape; original tasks, drawings and answer keys are not bundled.

Current 2026 format is pinned separately from official Olimpus pages rather than
inferred from the archive: mathematics is for grades 4-8, 30 questions, four
independent A-D decisions, 80 minutes (+10 organisational), with none/one/several/all
answers potentially correct. A pupil may abstain from the whole question for 0.
Practice scoring mirrors the current instruction: 120 starting points and +1/-1
for each of the four decisions, bounded to the 0-240 result range. The current
grade-specific topic scope is bundled separately from historical observations.

Canonical matrix `olimpus-sources-2026-v1` is byte-identical in shared and Android
resources. It contains 10 abstract source records, current official profile/topic
scope, visual-density estimates and 81 authored recipe families. Eligible family
counts are 61/67/71/74/81 for grades 4-8, so two full 30-question local sheets are
structurally disjoint; another full sheet is refused when fewer than 30 unused
families remain. Local history is pupil+grade scoped. The bank explicitly supports
0, 1, several and all four correct decisions. Technical NONE means “none of A-D”
and is kept distinct from a blank whole-question abstention.

Android and WWW use the native multi-choice format and source-specific AI context.
AI generation/verifier paths accept an empty correct set only for Olimpus and keep
the second independent solve. A source-derived visual target is enforced for AI;
the finite local bank remains primarily textual and does not claim full reproduction
of source diagrams.

Pre-PR scoped evidence: JS core stress across five grades and 200 seeds, Kotlin core
stress across five grades and 200 seeds, Android wrapper smoke, 18,000 Kotlin/JS
parity rows and independent arithmetic validation over all 81 authored families.
See docs/OLIMPUS_AUDIT.md. Full Android SDK/device, live Gemini/App Check, Firebase,
Hosting and release acceptance remain outside this sequential audit.

No release, Hosting deploy, secrets, signing, Firebase rules or database migration.
Sequential contest source audits are now complete through Olimpus. Resume normal
ROADMAP/NEXT only after the owner's next explicit instruction.


## VISUAL-PARITY-CROSS-CONTEST - 2026-10-11

Status: implementation in branch; merge only after current Android/Web checks.

A cross-contest visual audit found that Alfik already had end-to-end structured
graphics, while Kangur, LEON, Puchacz and the Olimpus offline path still lost part
of the visual representation present in source papers. OMJ's current canonical
test/open papers are self-contained text and do not justify an artificial visual
quota.

Implemented in this package:
- shared source-informed visual targets for Alfik, Kangur, LEON, Puchacz, Olimpus;
- visual-first offline family selection without copying source artwork;
- structured visuals on Android and WWW for grid/clock/number-line/polygon/chart/
  table/matchsticks/cube-net; trapezoid and cube-net rendering added end-to-end;
- the same proportional visual minimum in AI generation before blind verification;
- Puchacz visual review covers grades 1-3 and stages 1-3; grades 1-2 remain honestly
  labelled as visual-only source context until their complete topic matrices exist;
- current stale Android regression expectations for old Olimpus and LEON profiles
  corrected.

Generated questions remain text-complete even with a diagram. The goal is parity
of the mathematical representation, not reproduction of copyrighted source art.
See docs/VISUAL_COVERAGE_AUDIT_20261011.md.

No release, Hosting deploy, Firebase rule/database change or secret/signing change
is part of this package.

---

## WP-07 — spójność prywatnych kluczy wielokrotnego wyboru i T/N (2026-10-25)

**WP-07: PARTIAL.** Dotychczas zaufany rdzeń i adapter Gemini sprawdzały
dopasowanie klucza do opcji tylko dla single_choice. Nowy arkusz
multiple_choice mógł zawierać np. opcje A/B i prywatny correctAnswer=A,Z,
a true_false_statements trzy stwierdzenia a/b/c i dwa rozstrzygnięcia
dla b. Takie arkusze przechodziły do niezależnego, płatnego weryfikatora
i mogły prowadzić do błędnej oceny po stronie Androida.

Wspólny, bez-zależnościowy guard używany w adapterze Gemini i rdzeniu
odrzuca nieistniejące i powtórzone litery spoza A–E w multiple_choice, niejawne
separatory oraz błędne klucze T/N; wymaga dokładnie a/b/c i jednej oceny
T/N dla każdego stwierdzenia. Specjalny NONE zachowano **tylko**
dla punktacji Olimpus z czterema opcjami A–D. Reguła dotyczy
wyłącznie nowo generowanych arkuszy. Nie zmieniono JSON Schema,
PublicTest/PrivateAnswerKey v1, Firestore, Room, źródeł, sekretów ani
zależności. Poprawny payload nadal oddziela prywatny klucz od testu.

Natywny Node.js 22.16.0 wykonał **4/4 PASS**
(backend/test/structured-answer-guard.test.mjs) na zapisanym helperze
i nowym teście o SHA zgodnym z GitHub, ze zrekonstruowaną lokalnie
zależnością visible-choice-guard.mjs. Dwa node --check PASS.
Dodatkowe testy integracyjne generation-core i gemini-model-ports
zostały dodane, ale nie zostały uruchomione natywnie.
Brak zweryfikowanego backend/package-lock.json (DNS npm EAI_AGAIN);
pełna suita backend/shared, Firestore Emulator, Auth/App Check,
prawdziwe Vertex/Gemini, Android/WWW i wdrożenie pozostają otwarte.
GitHub Actions celowo pominięto zgodnie z limitem.

**NEXT:** w zaufanym środowisku z npm utworzyć i zweryfikować
backend/package-lock.json, uruchomić pełną suitę Node backend/shared
i Firestore Admin Emulator; następnie manualne IAM/billing/TTL/monitoring,
realny Vertex/Auth/App Check, kontrolowany deploy oraz odbiór klientów.
Do czasu spełnienia bramek WP-07 pozostaje PARTIAL.


---

# Archiwum wpisów WP-07 z `docs/ROADMAP_PLATFORM.md` (122 sekcji, przeniesione 2026-11-02)

### WP-07 — plain own-data Firestore claim envelope (2026-11-02)

**PARTIAL.** Claim readers use `node:util.types.isProxy` followed by plain/null-prototype and own enumerable descriptor checks for `state`, `leaseId` and `retryAfterSeconds`. Accessors, Proxies, nonenumerable or inherited fields no longer authorize billable generation or change quota retry hints. The actual Admin port returns plain object literals. Native Node 22 isolated tests: 1/6 new PASS before, 29/29 total PASS after, five syntax checks PASS. Not a full offline run or actual Firebase Emulator/npm install. Production cutover and legacy former-owner reads remain manual gates. WP-07 PARTIAL.

---

### WP-07 — rozwiązania PDF przy częściowym wyniku opisowym (2026-11-02)

**PARTIAL.** Po zakończeniu treningu opisowego bramka eksportu osobno weryfikuje partialCount i wrongCount, w tym spójne flagi partial przy detalach. Odmowa dla aktywnej sesji i niespójnego wyniku pozostaje, starszy format bez partialCount nie zmienia znaczenia. Błąd odtworzony na main, 12/12 izolowanych sprawdzeń JS V8 PASS po naprawie; trzy testy Node dodane, lecz jeszcze nieuruchomione na pełnym checkoutcie. Bez zmian kontraktów, danych, uprawnień, zależności i prywatnych źródeł. NEXT: pełne testy Node i ośmiu etapów offline, lockfile/npm ci, prawdziwy Emulator, testy manualne PDF/Auth/App Check. Luka byłego właściciela w legacy attempts/skillStats pozostaje. WP-07 nie DONE.

---

### WP-07 — czytelne pseudonimy: pełna klasa niewidocznych znaków Unicode (2026-11-02)

**PARTIAL.** Aktywne zapisy WWW/PWA odrzucają teraz nie tylko ręcznie wypisane znaczniki, lecz klasy Unicode `Default_Ignorable_Code_Point` i `Cf` (plus znaki kontrolne/separatory). Dozwolone są prawidłowe emoji ZWJ i selektory prezentacji emoji/keycap. Zewnętrzny BOM jest odrzucany przed `trim`. Student v1, Firestore Rules, Android, Room i dane pozostają bez zmian; ograniczenie nie jest regułą serwerową. Izolowane natywne Node 22: 4/4 regresje PASS i dwie kontrole składni PASS. Nie wykonano pełnych testów WWW/offline, npm lock/ci, emulatorów ani manualnego odbioru. Luka dawnego właściciela w legacy `attempts`/`skillStats` pozostaje otwarta. NEXT: pełna macierz, zweryfikowany lockfile/emulatory, kompatybilność starszych klientów, backup, IAM/App Check, monitoring/rollback i zgoda operatora. WP-07 nie DONE.

---

### WP-07 — Proxy boundary in offline runner environment (2026-11-02)

**PARTIAL.** The Node offline child-environment filter now refuses Proxy and revoked Proxy input before descriptor/ownKeys reflection. Proxy traps cannot execute while filtering credentials; ordinary process.env and plain/null-prototype inputs are unchanged. New isolated Node 22 regression: 1/4 new tests PASS before, 4/4 new tests and 14/14 combined existing/new tests PASS after; 2 syntax checks PASS. This is not a full checkout offline matrix, security sandbox, reviewed backend lock/npm ci, Emulator Suite or manual evidence. No schema, rules, client, private source, or production data change. Direct former-owner reads of legacy attempts and skillStats remain unresolved; backup, ownership audit, older-client compatibility, IAM/Auth/App Check, monitoring/rollback and explicit operator approval remain mandatory. **WP-07 NOT DONE.**

---

### WP-07 — fail-closed report descriptors in Admin migration preflight (2026-11-02)

**PARTIAL.** The operator-only aggregate summary now rejects Proxy-backed top-level or nested inventory reports before descriptor/prototype reflection, and refuses hidden (non-enumerable) required fields. Normal plain/null-prototype counters, orphan detection, and unconditional `manualApprovalRequired:true` remain unchanged. This does not change Firestore, Room, clients, rules, schemas, private sources, credentials or live data. An isolated Node 22 reproduction found 1/4 baseline passing cases; after the change 5/5 native regression tests plus 2 syntax checks passed, with SHA-matched GitHub blobs. Full offline matrix, reviewed backend lock/npm ci, real Rules/Admin Emulator and operator evidence are still absent. Former-owner reads of legacy `attempts` and `skillStats` remain possible under old rules. NEXT: full-checkout suites, emulator, backup/owner-orphan audit, older-client compatibility, IAM/Auth/App Check, rollback and explicit manual approval. WP-07 not DONE.

---

### WP-07 — combined Admin preflight includes legacy skillStats (2026-11-02)

**PARTIAL.** The operator-only `inspectAttemptMigrationAdminPreflight({db})` now runs all four existing read-only inventories in sequence: legacy Attempt v1, Attempt v2, mirror coverage and legacy `skillStats` ownership. The pure summary requires the fourth report and rejects mismatched counts, false review flags, missing reports and accessors. Its aggregate-only output adds `scannedSkillStats`, `linkedSkillStats`, `missingStudentsSkillStats`, `ownerMismatchSkillStats`. A clean attempt mirror cannot hide missing/transferred pupils in skill statistics. There is no database/Room schema change or Firestore Rules, client, source material, SDK, dependency or deploy change.

Actual checks: Node.js 22.16.0 native isolated summary suite **14/14 PASS**, two syntax checks **PASS**, SHA-identical GitHub blob copies; 14 integration cases in a V8 adapted graph of the real Admin audit modules **14/14 PASS**, but not native Node/SDK. Full checkout offline matrix, backend lockfile/npm ci, real Firebase Admin/Rules Emulator and manual operator evidence remain unexecuted. No production data were accessed. Sequential scans remain non-transactional; a false `reviewRequired` never overrides `manualApprovalRequired:true`. Existing legacy Firestore Rules still permit former-owner direct reads. NEXT: full local acceptance, Emulator Suite, private backup/current ownership and orphan audit, older-client and IAM/Auth/App Check tests, monitoring/rollback and manual authorization. **WP-07 not DONE.**

---

### WP-07 — aggregate-only legacy skillStats ownership inventory (2026-11-02)

**PARTIAL.** A new inert, operator-only Admin Firestore audit covers `skillStats/{statId}`, which the existing Attempt v1/v2 inventories did not inspect. `inspectLegacySkillStatsAdminInventory({db})` compares the old envelope owner to the student's current parent, counting linked, missing and transferred records without returning IDs, skill details or raw SDK errors. It uses unfiltered collection scans, pre/post counts, two complete document-revision passes and a second student-parent revision check. These are best-effort concurrency checks, **not** a transactionally consistent backup or authorization to migrate/delete. No SDK initialization, writes, Rules, Android/WWW or schema changes.

Actual local verification: Node.js 22.16.0, **9/9 native helper tests PASS**, **2/2 syntax checks PASS**, using an isolated reconstructed operator-options helper; both new GitHub blobs match the locally tested files. Full eight-stage checkout, reviewed backend lockfile/npm ci, real Firebase SDK/Admin/Rules Emulator, live data and production approval were **not** performed; Actions skipped (quota). Before any change to legacy read permissions: full private backup, current-owner/orphan audit, older-client compatibility, IAM/Auth/App Check, monitoring/rollback and manual authorization. Old-owner direct legacy `attempts` and `skillStats` reads remain permitted by current Rules; **WP-07 NOT DONE.**

---

### WP-07 — shared chronology for primary and fallback legacy history (2026-11-02)

**PARTIAL.** The active primary Firestore read already ordered valid RFC3339 instants correctly, while the index-error pagination fallback sorted timestamp strings. A common dependency-free helper now uses absolute UTC and fractional precision in both paths, keeping undated archived rows last; existing ownership and session fences remain. Five isolated native Node 22 helper tests and two syntax checks PASS. Two new fallback integration regressions were added but NOT run on the complete checkout (DNS); eight-stage offline matrix, reviewed backend lock/npm ci, real SDK/Emulators, Android/browser and Actions (quota) remain pending. No Rules/data/schema/Room/private Sources/deploy changes; former-owner direct legacy reads remain unresolved. NEXT: trusted full Node/offline suite, demo Emulators and manual owner/orphan, backup, App Check, old-client and rollback/approval gates. WP-07 not DONE.

---

### WP-07 — active legacy owner query no longer omits pre-versioned missing dates (2026-11-02)

**PARTIAL.** Active WWW/PWA history previously sorted its Firestore query by optional `payload.completedAt`, making Firestore exclude pre-versioned attempts without that field before the existing snapshot/500-row checks. The owner-only server read now bounds at 501, verifies every snapshot, sorts by validated chronological instant in memory and puts undated legacy attempts last. Current-pupil ownership and session guards stay intact. Focused native Node 22 on isolated helper tests: 5/5 PASS and two syntax checks, with substitute modules for snapshot/date validation; not a full-checkout test or SDK/Emulator evidence. No schema, rules, stored data, Android, dependency, Sources or deployment changes. Former-owner direct legacy reads persist in Rules. NEXT: trusted full offline runner, reviewed backend lockfile/npm ci, actual demo Admin/Rules Emulator; manual backup, owner/orphan audit, older-client compatibility, IAM/Auth/App Check, monitoring, rollback and approval. WP-07 not DONE.

---

### WP-07 — no secret getter evaluation in offline test environment (2026-11-02)

**PARTIAL.** The Node offline child environment previously enumerated values before filtering keys; a rejected `NPM_TOKEN` accessor could still execute, and an allowlisted PATH getter could supply untrusted data. It now inspects own enumerable property descriptors, ignores rejected keys without reading their values, and rejects accessors on allowed host/locale keys. Native Node 22 isolated subset: 10/10 tests and two syntax checks pass (old 6 + four new cases; pre-fix two new regressions failed). This is not a sandbox or a full-checkout/emulator/CI claim. No dependencies, Firestore Rules, database schema, Android/Web runtime or private source content changed. NEXT: complete offline matrix, reviewed backend lock/npm ci, demo Admin/Rules Emulator and manual production gates; former-owner legacy read remains unresolved. **WP-07 remains PARTIAL.**

---

### WP-07 — complete multi-pupil page budgets for staged history reads (2026-11-02)

**PARTIAL.** The inactive composed v1/v2 history reader capped each source at 100 pages even though a verified owner may have up to 200 current pupils. A realistic case with 101 pupils holding one mirrored result each failed after 100 legacy pages despite only 101 records. The prepared SDK adapter now derives a bounded per-source page budget from its server-confirmed roster and page size: `ceil(10000 / pageSize) + pupilCount + 1`. The coordinator validates this budget (at most 10201) and retains the old 100-page default for generic independent callers. Independent 10k-document limits, single-use cursors, no partial return on failure and owner/session checks remain intact.

**Actual checks:** reproduced the old 100-page rejection with 101 legacy/v2 pupils in an isolated JavaScript V8 harness; after the change, both sources yielded 101/101 and invalid budgets failed before SDK callbacks while the generic 100-page limit still refused endless scans. The two actual GitHub test modules ran in an adapted V8 `node:test`/`assert` harness (**26/26 PASS**). Added native Node regression cases but did **not** execute native Node against a trusted full checkout, the complete offline matrix, Firebase SDK/Emulator, npm ci, Android, browser or Actions (quota). DNS still prevents direct Git checkout. No active client, Rules/index/schema, dependency, private Sources, data or production rollout change. Former-owner direct legacy reads remain a server-side gap. NEXT: trusted full-checkout Node tests, eight-stage offline suite, audited backend lockfile/npm ci, actual demo Rules/Admin Emulator, backup and owner/orphan audit, IAM/Auth/App Check, legacy client compatibility, monitoring, rollback and operator approval. **WP-07 not DONE.**

---

### WP-07 — opt-in composed current-pupil legacy reader (2026-11-01)

**PARTIAL.** The prepared, non-active `collectValidatedOwnerAttemptHistory` now forwards an explicit `legacyReadScope:'current-students'` to its existing server-only SDK adapter instead of silently using the default owner-wide legacy query. Default `all-owner` remains compatible, invalid scopes fail closed, and existing final ownership-roster confirmation is retained. Added integration regressions for transferred/deleted students, multi-pupil pagination, mirrored v2 documents and roster changes. This is a read-only, opt-in preparation; active `firebase.js`, Android/Room, Firestore Rules, indexes, schemas, private Sources and production records do not change. A focused V8 wrapper test reproduced the missing forwarding; the proposed wrapper passed the scope/roster/invalid-input probes. Additionally **22/22 tests PASS** from the actual updated GitHub test file and production modules in a V8 adapter for imports, node:test and simplified assertions. This is **not native node --test**, the full offline suite, Firebase SDK or Rules Emulator. The new native Node/Firebase checks remain pending without full checkout and dependencies. NEXT: native Node suites, full offline runner, audited backend lockfile/npm ci and actual Rules/Admin Emulator, then manual backup, owner/orphan audit, Auth/IAM/App Check, old-client compatibility, monitoring, rollback and approval. Former-owner direct access through legacy Rules is still unresolved. **WP-07 not DONE.**

---

### WP-07 — staged per-current-pupil legacy query for future Rules cutover (2026-11-01)

**PARTIAL.** The inactive WWW/PWA `prepareOwnerAttemptSdkPageReaders` now optionally builds server-only, owner-plus-current-pupil filtered legacy queries via `legacyReadScope:'current-students'`; cursor pagination stays per pupil, with same-owner transferred/deleted pupils excluded and checked against the confirmed roster. A new `attempts` composite index covers the proposed owner/student filters. The default owner-only mode, active `firebase.js`, Firestore Rules, Android/Room, schemas, backend and all live data are unchanged. The new client query **does not itself fix** direct former-owner SDK access: the legacy `allow read` still trusts archived `ownerUserId`.

Actually run: Node.js 22.16.0 native focused existing and new tests **28/28 PASS**, syntax **2/2 PASS**, on a reconstructed SHA-matched source subset. Not run: full eight-stage offline suite, real Firebase SDK/Admin/Rules Emulator, npm ci and audited backend lockfile, Gradle, browser, live rollout or Actions (quota). Before any opt-in activation or Rules tightening, prove index and query authorization in Emulator (including older clients, transferred/deleted profiles), review missing/orphaned legacy records, backup, IAM/Auth/App Check, monitoring/rollback and obtain manual approval. **WP-07 not DONE.**

---

### WP-07 — immutable student identity in legacy skill stats (2026-11-01)

**PARTIAL.** The previous `skillStats/{statId}` update rule permitted a parent who owns two pupils to rewrite an existing skill record's `payload.studentId` to the other pupil. The rule now preserves the old pupil ID on all updates, including overwrite-style `set`, while retaining normal corrections for the same pupil. Added a static regression for both legacy attempts and skill stats, plus a prepared Rules Emulator regression for a same-owner two-pupil case. No schema, Room, Android, WWW, backend dependencies, or production data changed.

Evidence: the actual GitHub static suite evaluated against the actual GitHub rules and required fixture files in an isolated JavaScript V8 adapter, 10/11 before, **11/11 PASS** after; edited CJS files parsed. Real Node full-checkout suite and Firebase Emulator **NOT RUN**. No production rules deployment, Actions, backend lockfile, npm ci, or migration. Old-owner direct legacy reads are still unresolved. NEXT: trusted full checkout and native suite, real local Rules Emulator, audit of old clients and existing data, manual approval/deploy/rollback plus backup, IAM/Auth/App Check, ownership audit and monitoring. **WP-07 not DONE.**

---

### WP-07 — explicit locale allowlist for offline Node children (2026-11-01)

**PARTIAL.** The offline runner previously forwarded arbitrary LC_* variables (including possible LC_API_TOKEN or LC_FIREBASE_KEY values) to its child test processes. The filter now permits only standard POSIX/glibc locale categories and existing basic host keys. This is defense in depth, not a filesystem/network sandbox, and does not change production services, schemas, Firestore Rules, Android, web, child records, private Sources or dependencies.

Actual verification: Node 22.16.0 isolated two-file subset with matching Git blob SHAs; two new tests reproduced the leak before patch, then 6/6 native tests PASS and 2/2 syntax checks PASS. Not run: full checkout/eight-stage runner, trusted backend/package-lock.json and npm ci, Firebase Admin/Rules Emulator, Android/WWW, live services or GitHub Actions (quota). Former-owner direct legacy reads, backup/current-owner-orphan audit, IAM/Auth/App Check, older-client compatibility, monitoring/rollback and manual acceptance remain outstanding. **WP-07 not DONE.**

---

### WP-07 — fail-closed Firestore Rules Emulator invocation (2026-11-01)

**PARTIAL.** The client Rules test suite clears all emulator Firestore documents between tests. The previous check only required a nonempty `FIRESTORE_EMULATOR_HOST`, which did not reject remote hosts, invalid ports or conflicting project variables. A dependency-free CJS guard now requires `demo-matkonkurs-rules` via the explicit project environment, checks all supplied project ID variables and a loopback endpoint with TCP port 1–65535, and executes before loading the Rules SDK. The preflight test is now included in the eight-stage offline runner. No Rules, backend SDK dependencies, migrations or production data were changed.

Actual verification: Node.js 22.16.0, 2/2 native preflight tests and 3 syntax checks PASS in an isolated reconstruction. The spawned suite used a stand-in with the same patched bootstrap, NOT the complete Rules suite or a real Firebase Emulator. Still required: full checkout/offline runner, audited backend lockfile and npm ci, actual Admin and Rules Emulator runs, manual Auth/App Check/IAM, owner/orphan and backup audit, legacy client compatibility, monitoring/rollback, deployment approval. Old-owner legacy direct reads are unresolved; WP-07 not DONE.

---

### WP-07 — shared demo-only gate for Firestore Admin emulator suites (2026-11-01)

**PARTIAL.** The general Admin emulator suite now uses the same dependency-free, fail-closed project/loopback/port policy as the inactive attempt-backfill Admin suite. Previously the general suite allowed a contradictory `GOOGLE_CLOUD_PROJECT` and a loopback host with TCP port 0 or greater than 65535. It now validates both project environment variables, restricts the port to 1–65535 and refuses before importing local backend runtime modules or the Firebase Admin SDK. Existing backfill gate behavior is preserved; no production service, Rules, schema, dependency, user data or migration is changed.

Actual evidence: Node.js 22.16.0, 2/2 focused tests and 3/3 syntax checks on a reconstructed subset (the general entrypoint was a lightweight stand-in after its gate), not a full-checkout run or SDK/emulator test. GitHub Actions skipped (quota). NEXT: reviewed `backend/package-lock.json` and `npm ci`, complete eight-stage offline suite, true Admin/Rules Emulator on demo projects, followed by separate manual Auth/App Check, IAM/billing/TTL/monitoring, old-client compatibility, backup/owner-orphan audit, rollback and deployment approval. Former-owner direct legacy reads remain unresolved. **WP-07 not DONE.**

---

### WP-07 — serializacja konfliktów w testach Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Poprawiono przygotowane, ale jeszcze niewykonane testy konkurencyjnej zmiany właściciela ucznia i edycji legacy. Poprzedni test wykonywał i oczekiwał na zewnętrzny zapis **wewnątrz** transakcji po `tx.get()`, co przy pesymistycznej blokadzie odczytu Firestore mogło zakleszczyć suite. Nowe scenariusze rozpoczynają pisanie równolegle **poza** transakcją i sprawdzają dwa legalne porządki serializacji: odmowę stworzenia kopii po zmianie źródła/właściciela albo utworzenie niezmiennej kopii **przed** zmianą. Używają precyzji nanosekund `createTime/updateTime`, wymagają neutralnej odmowy przy braku kopii, zachowują fikcyjne dane, ograniczone sprzątanie i bramkę demo projektu. Nie deklarują deterministycznej liczby retry; to nie jest dowód testu emulatorowego.

**Wykonane:** Node.js 22.16.0, 9/9 natywnych testów nowego helpera serializacji PASS, 2/2 kontrole składni helpera i testów PASS na odtworzonym lokalnie podzbiorze. Pełne testy `backend/emulator-tests/*.test.mjs` **nieuruchomione**: brak kompletnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i Firebase Emulator. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, Rules Emulator, Android/WWW, usług live, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** pełny checkout, audyt lockfile i `npm ci`, lokalna macierz offline oraz rzeczywiste testy Admin/Rules Emulator, w tym obserwacja obu możliwych kolejności zapisu. Bezpośredni odczyt legacy przez dawnego właściciela nadal nie jest rozwiązany. Przed wdrożeniem wymagane: backup, audyt bieżącej własności/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

### WP-07 — real Admin SDK emulator regression fixtures prepared (2026-11-01)

**PARTIAL.** Added five SDK-backed, demo-project-only Firestore emulator cases for the inert transactional v1-to-v2 backfill (create-only conflict, owner transfer, legacy mutation/deletion, concurrent writes, and the read bridge). A fail-closed environment check executes before any SDK/backfill imports; two dependency-free Node regression cases verify rejection of absent or unsafe emulator configuration. Native Node.js 22.16.0 local subset: 2/2 guard tests PASS and 2/2 syntax checks PASS. The five actual emulator scenarios remain **unexecuted** due to missing reviewed backend lockfile, npm installation and emulator/complete checkout. No client, schema, Rules, Room, private Sources, production data or deployment changes. Continue with full offline suites, audited dependencies, Admin/Rules Emulator tests, backup/current-owner-and-orphan audit, IAM/Auth/App Check, old client compatibility, monitoring/rollback and manual operator acceptance. Former-owner direct legacy reads remain unresolved. **WP-07 not DONE.**

---

### WP-07 — atomic Student v1 identity check (2026-11-01)

**PARTIAL.** The inert privileged backfill transaction now checks current `students/{studentId}.studentId` matches the target parent path and current `ownerUserId` matches the legacy attempt owner. Both must be own data properties; accessor and Proxy inputs fail closed. Previously matching owner UID alone was insufficient. Additional ordinary Student v1 fields remain supported. Focused native Node 22 regression and prior transaction tests: **13/13 PASS**, syntax **3/3 PASS** on a reconstructed subset with a simplified WWW identity-path helper; not the full repository or Firebase SDK/Emulator. No data, schema, Rules, Room or dependencies changed. NEXT: full offline suites and SDK/Rules emulators, backend dependency lock/install validation and manual owner/orphan audit, backup, old-client compatibility, IAM/App Check, monitoring/rollback and explicit operator approval. Former-owner legacy direct reads remain unresolved. **WP-07 not DONE.**

---

### WP-07 — inert Admin backfill read bridge to atomic writer (2026-11-01)

**PARTIAL.** createOwnerFencedAdminBackfillAdapter({db}) supplies getLegacy/getStudentOwner/getV2 with strict canonical Firestore snapshot/path checks and createV2 bound to createAtomicOwnerFencedV2Writer(db). Constructor does nothing on import and performs no network/write before explicit method calls. V2 existence queries do not return private payloads. Tests on an isolated reconstructed Node 22 subset: 10/10 PASS with fake Firestore, 2/2 syntax checks; both new files match tested Git blob SHA, but existing dependencies were reconstructed rather than fully checked out. No real Firebase SDK/Rules Emulator, npm ci/verified lockfile, full offline suites, Android/Web build, live deployment or GitHub Actions (quota).

**NEXT:** full offline/SDK tests, fake-account Admin/Rules Emulator with retry/transfer race, verified backend lockfile and npm ci, then separate owner/orphan audit, backup, IAM/Auth/App Check, legacy-client compatibility, monitoring/rollback and operator approval. Legacy direct reads by former owners remain unresolved. No schema, Room, Rules, private Sources or user data changed. **WP-07 not DONE.**

---

### WP-07 — transactional owner-fenced create-only adapter (2026-11-01)

**PARTIAL.** Prepared `tools/attempt-backfill/atomic-owner-fenced-create.mjs` for operator-only v1 → v2 copying. A single Firestore Admin transaction reads the current `students/{studentId}` owner, unchanged legacy `attempts/{attemptId}`, and absent `attemptsV2` target before `transaction.create`. The earlier nontransactional adapter contract is retained for tests but must not be used for production migration. This is not a production backfill, a Rules deployment, an active client v2 switch or a repair of former-owner direct legacy reads.

Actual evidence: **7/7 native Node 22 tests using a fake transaction PASS**, 2 syntax checks PASS; imported WWW modules match `main` Git blob SHAs. No full checkout/offline matrix, Firebase Admin/Rules Emulator, trusted backend lockfile/npm ci, Gradle, browser/live tests or GitHub Actions (quota). NEXT: emulator race/parent/source/target validation with synthetic accounts, full eight-stage offline matrix, dependency audit, manual backup/current-owner-orphan audit, IAM/Auth/App Check, old-client compatibility, monitoring/rollback and explicit approval. WP-07 remains PARTIAL.

---

### WP-07 — bezpieczne kolekcje wejściowe create-only (2026-11-01)

**PARTIAL.** `readBackfillEntryOptions` odrzuca niegęste, zmodyfikowane lub większe niż 10 000 elementów prywatne tablice `legacyDocuments` i `existingV2Documents` zanim operatorowy backfill użyje `Array.map` albo adaptera SDK. Własne akcesory na indeksach nie są wykonywane, niestandardowe iteratory/dodatkowe pola/symbole i prototypy są odrzucane; Proxy nie jest sandboxem. Błąd API migracji pozostaje neutralny. Nowe natywne testy jednostkowe Node 22 na podzbiorze o zgodnych Git blob SHA: 2/8 PASS przed, 16/16 PASS po wraz z istniejącymi testami helpera; 3 kontrole składni PASS. Dwa dopisane testy integracyjne nie zostały uruchomione. Bez produkcyjnych odczytów/zapisów, zmiany reguł, schematu lub zależności. Cały runner offline i Firebase Emulator nieuruchomione (brak pełnego checkoutu/DNS); backend lockfile i `npm ci` nadal wymagają zaufanego npm. Pozostają backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. Odczyt legacy przez dawnego właściciela nadal otwarty. **WP-07 nie DONE.**

---

### WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

**WP-07 PARTIAL.** Operatorski, nieaktywny `copyLegacyAttemptsCreateOnly` odrzuca teraz arytmetycznie sprzeczne `startPoints/earnedPoints/totalPoints` zarówno w planie, jak i przy ponownych odczytach przed `create`. 32/32 testy w izolowanej adaptacji V8 (31/32 przed poprawką), bez natywnego Node i Firebase Emulator; Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit. Przed migracją wymagane: backup, audyt aktualnej własności uczniów i osieroconych dokumentów, IAM/Auth/App Check, Rules/Admin Emulator na fikcyjnych kontach, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. Bez zatwierdzenia nie włączać zapisu v2 ani nie usuwać legacy. Nie włączać migracji ani nie uznawać WP za DONE.

---

### WP-07 — automatic discovery of offline operator regressions (2026-10-31)

**PARTIAL.** The offline runner now retains its mandatory historical regression list and automatically discovers newly added `*.test.mjs` files directly under `tools/` and `tools/attempt-backfill/`. Missing mandatory tests or missing/empty tool directories fail precheck; Firebase SDK/emulator tests remain separate. Node 22 focused tests on the new discovery module: **3/3 PASS**, two syntax checks PASS. Runner integration tests have been added but not run against the complete repository because checkout DNS is unavailable. No backend lockfile/npm install, Firebase Emulator, data migration, Rules deployment, IAM/App Check or other manual evidence. Actions skipped (quota). **WP-07 not DONE.**

---

### WP-07 — active legacy public Attempt v1 shape gate (2026-10-31)

**PARTIAL.** The active web history now checks types and bounds of every present public field after the Firestore envelope is detached; a row claiming `schemaVersion:'1.0'` must also be complete, have coherent scoring/counts and valid ranking compatibility fields. Older partial history without a declared version remains compatible but is not accepted as complete v1 evidence. Any invalid row refuses the whole remote page and preserves local history. Actual native Node 22 tests on a reconstructed six-file subset with GitHub-matching blob SHAs: both focused helper and active page suites **18/18 PASS**, six syntax checks PASS. This is not the complete checkout or full offline matrix. No schemas, Firestore Rules, Room, dependencies, private Sources, production data or deploy changed. NEXT: full Node/offline matrix, audited backend lockfile, Firebase Rules/Admin Emulator on fictitious accounts, and separate manual ownership, compatibility and rollout approvals. Legacy server read permissions remain unresolved. **WP-07 not DONE.**

---

### WP-07 — read-only mirror coverage inventory (2026-10-30)

**PARTIAL.** Added an operator-only, aggregate-only legacy/v2 mirror comparator using unfiltered Admin SDK streams and the composite pupil/attempt identity. It detects missing copies, different payloads and orphaned versioned records without writes or leaking child identifiers. Double enumerations and revision/count checks are not a transaction or parental entitlement check. Native Node 22 isolated tests: **9/9 PASS**, syntax: **2/2 PASS**; no complete checkout, Firestore Emulator, npm install, production data or rollout. Existing backend lockfile and manual acceptance gates remain outstanding. Next: offline matrix, verified dependencies, Admin/Rules Emulator, separate parent ownership audit and controlled migration approvals.

---

### WP-07 — active web history pages require committed server data (2026-10-30)

**PARTIAL.** Active legacy WWW/PWA history now uses `getDocsFromServer` for indexed and fallback pages and rejects query/document snapshots with cache, pending writes or missing confirmation metadata before inspecting any row. It also refuses inconsistent document paths, owners and Attempt IDs; the existing current-student roster gate still applies. This is an active client safeguard only: legacy Firestore Rules, older clients, v2 migration, backend, and live data remain unchanged. Native Node 22.16.0 focused tests **7/7 PASS** and two syntax checks **PASS** on a SHA-matched isolated subset; static branch integration inspection **PASS**. No full checkout/offline matrix, trusted backend lockfile, npm ci, Firebase SDK/emulators, Gradle, Vite, production deploy or manual acceptance. Actions skipped due quota. Next: emulator tests, owner-rule strategy for old clients, verified lockfile and full regression matrix, then backup/IAM/Auth/App Check/rollout/rollback approvals. **WP-07 is not DONE.**

---

### WP-07 — active legacy history owner-roster guard (2026-10-30)

**PARTIAL.** The live WWW/PWA legacy `loadHistory` now requires two server-confirmed owner-scoped `students` snapshots and validates every returned attempt's `studentId` against the original roster. Missing/transferred pupils, added/replaced children, cached/pending snapshots and account changes fail closed without replacing local/pending history. The adapter remains on legacy `attempts` and does not enable the prepared v2 dual-read. Native Node 22 isolated helper tests **8/8 PASS**, syntax checks **2/2 PASS**; full repo/integration tests, SDK/emulators and manual acceptance not run. GitHub Actions skipped due quota.

**Remaining server gap:** legacy Firestore Rules still allow reads based on historical `ownerUserId`. This client-only guard does not protect old clients or direct SDK reads. Adding a per-pupil Rules condition may invalidate owner-wide queries; migration/Rules strategy needs explicit emulator compatibility tests and operator approval. No live data, schema, Room or dependency changes. NEXT: complete Node offline tests, verified backend lockfile, Firebase Rules/Admin Emulator, private orphan audit and manual backup/IAM/Auth/App Check/rollout/rollback gates. WP-07 is **not DONE**.

---

### WP-07 — bieżący właściciel musi posiadać każdego ucznia z historii (2026-10-30)

**PARTIAL, przygotowane bez aktywacji.** Skomponowany czytnik v1/v2 waliduje znormalizowane `studentId` wobec początkowej oraz końcowej serwerowej listy uczniów właściciela. Sam archiwalny `ownerUserId` nie daje prawa do wyniku po usunięciu lub przeniesieniu ucznia. Brak członkostwa blokuje cały odczyt, nigdy nie zmienia ani nie kasuje danych. 35/35 adaptowanych callbacków V8 PASS, wcześniej 33/35; brak natywnego Node/Emulator i manualnego evidence. Dalej: pełna macierz offline, backend lockfile/SDK, fikcyjny Rules Emulator i bramki migracji; WP-07 nie jest DONE.

---

### WP-07 — końcowy odczyt listy uczniów podczas przygotowanego dual-read (2026-10-30)

**PARTIAL.** Nieużywany przez aplikację adapter właściciela pobiera ponownie `students` po stronicowanych odczytach historii. Weryfikuje identyczny zestaw uczniów, powiązanie ownera, sesję i serwerowe metadane zatwierdzenia; odrzuca usunięcie, zmianę ownera, dodanie albo zamianę ucznia w trakcie odczytu. Nie jest to transakcyjny Firestore snapshot i nie upoważnia do migracji. Brak zmian schematu, Rules, Room, zależności i aktywnego odczytu. **64/64 adaptowanych testów V8 PASS**, 4 sondy starej/nowej wersji; brak natywnego pełnego Node, Firebase Admin/Rules Emulator, zaufanego `backend/package-lock.json`, `npm ci`, live oraz manualnych bramek. GitHub Actions pominięto (limit). **NEXT:** pełna macierz offline, fikcyjny emulator, ręczny audyt/backup/IAM/Rules/App Check, zgodność starych klientów i rollback. WP-07 pozostaje PARTIAL.

---

### WP-07 — revision-confirmed Attempt v2 inventory (2026-10-30)

**PARTIAL.** The operator-only Admin SDK inventory now requires two complete collection-group streams with identical document paths and Firestore `updateTime` metadata, in addition to counts before and after. This detects edits and equal-count replacements observed between reads, but is not a transactional snapshot and doubles scan reads. No writes, schema changes, live migration or client activation. Actual verification: 12/12 adapted V8 test callbacks plus 10/10 focused probes; no native full-repo Node, real SDK, emulator, verified backend lockfile or manual gates. GitHub Actions skipped due quota. Continue WP-07 acceptance using `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

### WP-07 — create-only backfill odrzuca niespójne archiwalne wyniki (2026-10-30)

**PARTIAL.** Operator-only biblioteka backfill korzysta teraz ze wspólnego `isCoherentAttemptScore` również podczas preflightu i ponownego odczytu: fałszywy procent, `maxPoints=0` lub nadwyżka punktów nie przechodzą do magazynu v2. Akceptowane są zachowane zaokrąglenia i ujemne punkty po karach przy 0%. Nie ma deployu, zmiany reguł, danych lub nowych zależności. Natywne testy Node 22.16.0: 16/16 PASS w odtworzonym podzbiorze; brak pełnego offline runnera, Firebase Emulator i manualnego evidence. `backend/package-lock.json` nadal wymaga przeglądu/utworzenia po dostępie do zaufanego npm. GitHub Actions pominięto. Szczegóły: `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

### WP-07 — owner-scoped Firestore SDK pagination adapter prepared, not enabled (2026-10-30)

**PARTIAL.** The new `web/src/attempt-firestore-pages.js` injects existing modular Firestore SDK operations, uses server-only reads, owner-scoped student and attempt queries, document-ID pagination with a +1 sentinel, bounded student enumeration and opaque single-use cursors. Versioned attempts are queried only under validated student paths, never with an unrestricted collection-group query. Late Auth responses, cache reads, malformed results and SDK errors fail closed. Raw records are not trusted until the existing dual-read reconciler validates their envelopes. No live Firebase/SDK call, client activation, migration, source upload or Rules deployment occurred. No additional packages or lockfile updates.

Focused Node 22.16.0 tests on a reconstructed SHA-matched subset: **13/13 new SDK-stub tests and 11/11 existing coordinator tests PASS**, plus **2/2** syntax checks. This is not a browser, real SDK, Rules Emulator, full offline matrix or end-to-end result. Backend lockfile and manual WP-07 gates remain outstanding; Actions skipped intentionally due quota. See `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

### WP-07 — create-only backfill library prepared, not executed (2026-10-29)

**PARTIAL.** The new operator-only `tools/attempt-backfill/create-only.mjs` follows the previous Attempt v2 path preflight. It defaults to dry-run counters, rejects unexpected/private fields and foreign student ownership, re-reads and compares legacy source, and relies solely on a documented atomic create-if-absent adapter after explicit operator acknowledgements. Those acknowledgements are **not independently verified evidence**. No production Admin SDK adapter, backfill, rules deploy, client switch, contract migration or child data has been run.

Actually verified: Node.js 22.16.0 focused synthetic tests **13/13 PASS** in an isolated checkout subset with matching blob SHAs, two module/test syntax checks. Added test to the existing eight-stage offline matrix, but the full matrix, Firebase emulators, dependency installs, Gradle, browser and cloud acceptance were NOT run due checkout DNS. Actions intentionally skipped due quota. Keep WP-07 PARTIAL. NEXT: full checkout, emulator/manual security gates and reviewed backend lockfile, then controlled nonproduction migration, dual-read and rollback. See `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

### WP-07 — student-scoped Attempt v2 storage preparation (2026-10-29)

**PARTIAL.** A future noncolliding location `students/{studentId}/attemptsV2/{attemptId}` now has owner/student/attempt-bound Firestore Rules and a read-only migration preflight helper with isolated Node tests. Payload remains Attempt v1. Existing `attempts/{attemptId}` writes/reads and Android Room are unchanged; no backfill, client rollout, Rules deployment, npm install or Firebase Emulator acceptance has occurred. The full migration, dual-read, old-client strategy and rollback are specified in `docs/ATTEMPT_STORAGE_V2_WP07.md`. Node 22 isolated helper test 8/8 PASS, syntax 2/2 PASS; Rules Emulator tests committed but not run. Keep WP-07 PARTIAL and all prior dependencies/manual gates intact; Actions intentionally skipped (quota).

---

### WP-07 — fail-closed collisions of legacy attempt IDs (2026-10-29)

**PARTIAL.** After the local two-part history identity fix, Firestore still persists `attempts/{attemptId}`. To prevent one parent's second pupil from silently overwriting the first, Firestore Rules now require `payload.studentId` to remain unchanged on update. WWW/PWA synchronization acknowledgments and deletion filter by (studentId, attemptId); a read-and-delete transaction checks the stored pupil identity and retries on concurrent edits. Save errors leave the local pending copy intact. This is a compatibility safety gate, **not** a schema migration and **not** a solution allowing two colliding IDs to coexist remotely. Future versioned document IDs and a non-destructive migration must be designed and tested with old clients. No changes to Room, Sources/PDF, private answer keys, child personal data or npm dependencies.

Executed: reconstructed Node 22 focused unit test **7/7 PASS**, helper/test syntax **2/2 PASS**. New complete WWW/Rules regression suites, full offline suite, npm ci, Firebase emulator, Android/WWW browser and live cloud gates remain unexecuted. GitHub Actions deliberately skipped due quota. Backend lockfile and manual security/production evidence remain outstanding. **WP-07 is not DONE.**

---

### WP-07 — history merge integrity across student profiles (2026-10-29)

**PARTIAL.** WWW/PWA local history deduplication now uses the student ID together with the attempt ID instead of discarding a second pupil's colliding entry. When local and remote copies of one pupil's attempt disagree, the score arithmetic already required for archived statistics decides precedence; coherent wins over contradictory percentages, with local precedence retained on ties. Invalid unique entries remain recoverable. No Attempt v1/Firestore/Room migration or permission changes, and this is **not** a guarantee against document-path ID collisions in Firestore. Focused native Node 22 tests on reconstructed helper: 7/7 PASS, 2/2 syntax; whole checkout/SDK/emulators/Gradle and manual acceptance remain missing. Actions deliberately skipped. **WP-07 not DONE.**

---

### WP-07 — trustworthy archived WWW statistics (2026-10-29)

**PARTIAL.** A finite but inconsistent percentage in restored local/remote history (for example 2/10 points and 99%) previously inflated the average/best result despite the score text being escaped. A shared SDK-free guard now verifies the percentage against the legacy scoring formula with a 0.5-point rounding tolerance, rejects zero maxima and unsafe types, and computes aggregate statistics from trusted percentages only. Corrupt records are preserved and counted as archived sheets, but excluded from averages; the UI warns instead of silently showing false performance. With no valid score the average/best display is a dash, not a fabricated 0%. No schema, Room, Firestore Rules, private answer key, Sources/PDF, dependency or child-data changes.

Executed: Node 22.16.0 reconstructed focused test suite **12/12 PASS**, syntax **2/2 PASS**, exact helper blob matched GitHub; source-level V8 syntax parse of four updated branch files **4/4 PASS** (imports removed for parse-only). This is not a full checkout test or browser execution. Still missing: complete eight-stage offline suite, reviewed `backend/package-lock.json`, controlled npm installs, Firebase Admin/Rules Emulators, Android/WWW/PWA and live Auth/App Check/Gemini/Vertex plus manual IAM/billing/TTL/monitoring/deployment evidence. GitHub Actions skipped due quota. **Do not mark WP-07 DONE.**

---

### WP-07 — safe display of archived web scores (2026-10-29)

**PARTIAL.** Legacy history may contain locally restored, malformed point fields. The web history view previously inserted `totalPoints`/`maxPoints` directly into `innerHTML`. The SDK-free `presentHistoryScore` now accepts only finite numeric scores/percentages and emits a neutral label for invalid data; the UI escapes the label, while local records are retained rather than dropped. The completed-result heading escapes its numeric fields too. Native isolated Node 22 helper tests: **7/7 PASS**, syntax checks **2/2 PASS**. No full browser/Android/SDK/emulator/npm/production acceptance, no changed schemas, rules, private answer keys, child data, or Sources/PDF. GitHub Actions skipped due quota. **NEXT:** full offline suite, verified backend lockfile, controlled npm installs, Firebase Emulator and manual cloud/client gates; not DONE.

---

### WP-07 — Firestore client operations isolated across account changes (2026-10-29)

**PARTIAL.** The WWW client now fences account-bound student reads, ranking reads and profile/attempt mutations on the same Firebase Auth user object before and after awaited SDK operations, with a second guard between a record read and a dependent write/delete. The history callback also uses the original Auth user identity rather than only UID, rejecting stale results after sign-out/re-login on the same UID. A stale operation rejects with `session/changed`. No new schema, rule, migration, child data or source material is introduced; the client-side fence cannot replace Firestore Rules or cancel an already sent request. Native Node 22 focused guard tests 6/6 PASS; no full Firebase SDK, browser, emulator or live acceptance. Actions skipped (quota). **NEXT:** complete WP-07 acceptance and verified backend lockfile. Not DONE.

---

### WP-07 — WWW account-change fence for indexed history (2026-10-29)

**PARTIAL.** Indexed history reads now check the active account before starting and after the awaited result; delayed index failures cannot flip the fallback mode after logout. Owner-only pagination retains its existing per-page checks. A stale result is rejected with `session/changed`. Added five `cloud-utils-account-switch.test.js` cases. Actual checks: 6/6 targeted V8 probes, 24/24 adapted callbacks across three regression suites; no native Node full checkout, Firebase emulator, npm install, browser, Gradle or deployment due local DNS. No schema, rules, contract, child data, private source or answer-key change; Actions skipped (quota). **NEXT:** full checkout / offline suites / reviewed backend lockfile and complete manual WP-07 gates. Not DONE.

---

### WP-07 — web SDK error accessor hardening (2026-10-29)

**PARTIAL.** `cloud-utils` fails closed on throwing/revoked/volatile provider error metadata, without coercing untrusted objects to strings. Indexed history fallback still requires genuine Firestore index evidence; known Auth/App Check guidance is static. Original module and two regression suites from the branch: 15/15 focused checks and 19/19 adapted V8 callbacks PASS; no native full-checkout Node, emulator, dependency install, Android or browser evidence. Manual IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex and deployment still pending; backend lockfile remains unreviewed. Actions skipped (quota). No schema/rules/private Sources/answer-key changes. **NEXT:** native `node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js`, eight-stage offline matrix, reviewed backend lockfile and full WP-07 gates. Do not mark DONE.

---

### WP-07 — visual label semantic integrity for Android and WWW (2026-10-29)

**PARTIAL.** Both clients now reject non-text labels, dropped unknown polygon sides, blank required chart/table headings and misleading axis point names (including prototype-like keys). Finite numeric table cells and optional blank cube face captions remain supported. Current shared schemas, Room/Firestore and answer-key separation are unchanged. V8 adapted web regression **9/9 PASS**; Kotlin helper compiled against stubs, **not** full Android/Gradle. Full checkout tests, audited backend lockfile, installs, emulators and manual Firebase/Vertex/client acceptance remain pending. Actions skipped due quota. **NEXT:** complete WP-07 validation; do not mark DONE.

---

### WP-07 — nieprawidłowe opcjonalne pola grafik Android/WWW (2026-10-29)

**WP-07 PARTIAL.** Wygenerowany model mógł przesłać np. `filledCells: {}`, `points: []`, `labels: "tekst"` albo `faceLabels: null`. Android i WWW cicho zastępowały takie *obecne, lecz niepoprawne* struktury pustymi listami/mapami; uczeń mógł otrzymać niekompletny rysunek. Oba parsery odrzucają teraz niepoprawny typ obecnego pola. Całkowite pominięcie pola nadal daje dotychczasowy pusty domyślny zbiór; poprawne dane zachowują wynik. Renderer WWW odrzuca też niepoprawny, nienullowy payload `false` / `0` / pusty tekst zamiast po cichu ukrywać rysunek. Poprawne `null` / brak grafiki nadal są dozwolone. Bez migracji, zmian kontraktów, Room/Firestore/Rules, zależności, danych dzieci i prywatnych Sources/PDF.

**Faktyczne kontrole:** na bajtach `web/src/visual.js` z GitHub, po modyfikacji w V8: 11/11 wadliwych payloadów odrzuconych, 10/10 poprawnych/nieobecnych zachowań i 8/8 renderów; poprzednio 8/8 wadliwych kolekcji akceptowano oraz 3/3 błędne falsy payloady pomijano. Fragment składni czterech Kotlinowych bramek `?: if (...) throw ... else ...` skompilowano `kotlinc` na atrapach klas JSONObject, **nie** jest to kompilacja modułu Android. Testy Node i JUnit zostały zapisane, ale pełnego checkoutu nie udało się pobrać (DNS), więc natywnych testów Node, Gradle i emulatora **nie wykonano**. GitHub Actions celowo pominięte (limit).

**NEXT:** pełny checkout, `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs`, `gradle --no-daemon testDebugUnitTest`, zweryfikowany `backend/package-lock.json`, `npm ci`, Firebase Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA oraz wdrożenie. **Nie oznaczać WP-07 DONE.**

---

### WP-07 — fail-closed WWW visual numeric inputs (2026-10-29)

**PARTIAL.** Legacy WWW diagram normalization refuses missing/null/boolean/empty/object numeric coordinates and rejects malformed explicitly supplied chart `yMax` instead of inventing zero or a fallback scale. Correct numbers and decimal numeric strings retain their prior meaning. Five Node regressions are checked into `web/src/visual.test.js`; 31/31 focused V8 probes passed on the edited module. Native full-checkout Node, npm, Firebase Emulators, browser, Android and live services were not run (DNS). No schemas, persistence, rules, dependencies or private reference PDFs changed. Actions skipped (quota). NEXT: trusted full checkout and WP-07 acceptance including reviewed backend lockfile, emulator and manual cloud/client evidence. **WP-07 is not DONE.**

---

### WP-07 — web errors without provider diagnostic leakage (2026-10-29)

Status **PARTIAL**. User-visible web error mapping no longer forwards untrusted SDK messages, synthetic index-fallback messages, arbitrary AI error codes or inherited JavaScript object properties. Known Firebase/Auth/App Check scenarios retain static support hints; unknown diagnostics fail to a neutral message without source paths, tokens or student identifiers. This change does not affect Firebase rules, data ownership, schemas or dependencies.

Verification: 12/12 focused V8 probes against the edited production module. The native `web/src/cloud-utils.test.js` regression was committed but not run on a full checkout. Actions intentionally skipped (quota). Still required: complete Node/offline suites, reviewed backend lockfile, controlled npm installation, both Firebase Emulators, production security/IAM/billing/monitoring/App Check/Gemini/Vertex and Android/WWW/PWA acceptance. WP-07 is NOT DONE.

---

### WP-07 — legacy WWW history export completion integrity (2026-10-29)

**PARTIAL.** `web/src/completed-attempt-guard.js` verifies a saved
completed session against a second deterministic `evaluateExam` pass
before `toAttempt` exports any offline history. It checks bounded
timestamps, current question IDs and point maxima, detailed saved
answers/flags/points, totals, counts and percentages. Active sessions
and corrupt completions do not produce history records. `finishSession`
validates before committing; restore re-scores from locally saved
answers without deleting them. All exported attempts remain
`rankingEligible:false`. This is a local integrity guard, **not**
trusted backend proof or isolation of `PrivateAnswerKey`.

Node.js 22.16.0 checks actually executed: 6/6 native guard regressions,
2/2 reconstructed `session.js` integration with synthetic dependencies,
3/3 syntax checks, SHA match of three production/tested GitHub blobs.
Full checkout tests, reviewed backend npm lockfile, npm ci, Firebase
emulators, browser/Android and live cloud acceptance not run. GitHub
Actions skipped (quota). No new packages, data schemas, Firestore
Rules, Room migration, child data or private Sources/PDF exposure.

**NEXT:** full checkout web tests and eight-stage offline matrix,
trusted backend lockfile, controlled install, emulator and manual
security/deployment acceptance. **WP-07 not DONE.**

---

### WP-07 — print scorer consistency gate (2026-10-29)

**PARTIAL.** Legacy WWW solution export now requires internally
consistent `evaluateExam` totals, percentage, item counters and
per-question IDs/flags/points, not only completion timestamps.
Negative quarter penalties and partial decision scoring remain valid;
ordinary paper print still excludes answers. This is not server-side
answer-key isolation or an authoritative completion receipt.
Targeted Node 22 test: **7/7 PASS**; syntax **2/2 PASS** with
a `visual:null` renderer double. Full repo/offline matrix,
root/backend npm ci, Firebase emulators, live services and
manual Android/WWW/PWA acceptance were not run. GitHub Actions
skipped due to exhausted quota. No schema/dependency/rules changes.
**NEXT:** full checkout, eight-stage offline suite, trusted backend
lockfile and complete local/manual WP-07 acceptance.

---

### WP-07 — bezpieczna interpolacja metadanych w wydruku WWW (2026-10-29)

**PARTIAL.** `web/src/print.js` koduje teraz `profile.grade` i `question.points` przed interpolacją w HTML dokumentu `window.open/document.write`. Pozostałe pola tekstowe miały już `escapeHtml`, wizualizacje zachowują odrębną walidację. Test regresyjny symuluje wstrzyknięcie aktywnych znaczników w obu trybach wydruku. Granica aktywnych/ukończonych sesji nie uległa zmianie; lokalny legacy klient nadal przechowuje klucz odpowiedzi.

Wykonano rzeczywiste `node --test web/src/print.test.js` na identycznych GitHub-blobach w Node 22.16.0 (**4/4 PASS**) i `node --check` (**2/2 PASS**) z atrapą `visual.js` dla `visual:null`. Pełny checkout, npm ci, Vite/Chromium, Firebase Emulator, Gradle, live Auth/App Check/Gemini/Vertex i manualne IAM/billing/TTL/monitoring/wdrożenie **nie zostały wykonane**. Zaufany `backend/package-lock.json` nadal niezatwierdzony, Actions pominięte (limit). Nie modyfikowano kontraktów, schematów, Room, reguł, zależności i poufnych źródeł.

**NEXT:** pełna macierz offline na checkoutcie, audyt backend lockfile, kontrolowane instalacje, Firebase Emulator, rzeczywisty eksport w przeglądarce i manualny odbiór. **WP-07 nadal PARTIAL.**

---

### WP-07 — browser JavaScript and local CommonJS syntax checks (2026-10-28)

**WP-07: PARTIAL.** The existing seventh offline stage now parses
`.mjs`, `.js` and `.cjs` files in backend/shared/importer plus
`web/src`, the Vite config, local Firebase certificate tooling and
`tests`. Critical files are required. Node `--check` does not execute
modules, resolve imports or replace browser/Gradle/SDK tests.

Executed: Node 22.16.0, exact GitHub-blob-identical local module/test
copies, **6/6 tests PASS**, **2/2 syntax checks PASS**. Two intentionally
broken JS/CJS fixtures were detected. Not executed: full checkout
seven-stage matrix, dependency installs, Firebase emulators, live
services, Android/WWW/PWA acceptance or deployment. The trusted
`backend/package-lock.json` and manual IAM/billing/TTL/monitoring,
Auth/App Check/Gemini/Vertex evidence are still missing. Actions skipped.
**NEXT:** full offline matrix, reviewed backend lock, controlled installs,
emulators and manual gates. **Do not mark WP-07 DONE.**

---

### WP-07 — offline syntax coverage without Firebase SDK (2026-10-28)

**PARTIAL.** The dependency-free offline matrix now includes a seventh
stage parsing backend production and emulator-test entry points, shared
contracts, tools and the Sources importer with native Node `--check`.
A complete checkout is required for the actual matrix. The syntax
stage never imports Firebase/GenAI or executes tested source files;
it does not replace npm dependencies, runtime tests or Firebase emulators.

Native Node.js 22.16.0 executed **15/15 focused regressions PASS**
and **4/4 syntax checks PASS** on four byte-identical committed blobs.
The synthetic seven-stage matrix passed **7/7**, while an injected
syntax error correctly resulted in **6/7** with a failure report. The focused fixture catches malformed modules, absent
targets and inherited startup-code environment values. This is not
evidence for full source coverage on a real checkout, root/backend
`npm ci`, Firebase Admin/Rules Emulator, real App Check/Vertex/Gemini
or Android/WWW/PWA integration. No data, schema, package versions,
rules, Room or private Sources/PDF changed. Actions intentionally skipped.

**NEXT:** recover full checkout and run `node tools/run-offline-tests.mjs`
(7 groups), audit trusted `backend/package-lock.json`, install dependencies,
run local Firebase emulators, then complete manual IAM/billing/TTL/
monitoring/cloud/client/deployment acceptance. **WP-07 remains PARTIAL.**

---

### WP-07 — klucze uzasadnień dystraktorów (2026-10-28)

**PARTIAL.** Walidatory private answer key i pisarza Gemini odrzucają
nazwy pól prototypowych i prywatnych (`__proto__`, `sourceText`),
niewidoczne znaki oraz duplikaty `A/a` lub `A/Ａ` po NFKC.
Przed poprawką 5 błędnych map przechodziło, po poprawce 18/18
izolowanych prób V8 PASS. Regresje Node dodane, ale pełnego
checkoutu i macierzy nie uruchomiono (DNS GitHub). Bez zmian
kontraktu v1, scoringu, zależności, Firestore/Room/Rules
i prywatnych Sources/PDF. GitHub Actions pominięto (limit).
Wymagane: zatwierdzony `backend/package-lock.json`, root/backend
`npm ci`, oba Firebase Emulatory, manualne IAM/billing/TTL/monitoring,
Auth/App Check/Vertex/Gemini, Android/WWW/PWA i deploy.
**NEXT:** pełny checkout, macierz offline, przegląd lockfile, instalacje
i emulatory, następnie manualny odbiór. **WP-07 nadal PARTIAL.**
Dokument: `backend/PRIVATE_REASON_KEYS_WP07.md`.

---

### WP-07 — spójny werdykt niezależnej weryfikacji w partiach (2026-10-28)

**PARTIAL.** Adapter Gemini odrzuca od razu `qualityPassed: true`,
jeżeli choć jedna odpowiedź ma `mathChecked` albo `visualGrounded`
inne niż `true`. Wcześniej taki sprzeczny wynik przechodził do
kolejnej, płatnej partii weryfikatora; dopiero rdzeń odrzucał arkusz.
Werdykt negatywny nadal zatrzymuje dalsze partie. Nie zmieniono
kontraktów, modeli, Firebase, klientów ani prywatnego answer key.
Odtworzono błąd na oryginalnym adapterze (2 wywołania mimo fałszywej
kontroli), przetestowano helper natywnie (Node 22, 4/4 PASS,
2/2 składnia), a zmieniony adapter w V8 z mockiem modelu
odrzucił dwa przypadki po pierwszej partii; poprawny nadal działa.
Pełne testy integracyjne (dodane do repo) pozostają niewykonane
na kompletnym checkoutcie, podobnie jak npm ci i oba emulatory.
Brakuje zatwierdzonego backend/package-lock.json. Manualne bramki
IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex/Android/WWW
i wdrożenie bez zmian. GitHub Actions pominięto (limit).
Dokument: `backend/VERIFIER_CHECK_CONSISTENCY_WP07.md`.
**NEXT:** pełny odbiór WP-07, nie oznaczać DONE.

---

### WP-07 — shared PublicTest math notation parity (2026-10-28)

**PARTIAL.** The shared PublicTest visible-choice guard previously
used NFKC, collapsing mathematically distinct `x²/x2` and
`H₂O/H2O` options even when the backend writer accepted them.
It now matches the backend's NFC + fullwidth ASCII folding semantics.
Fullwidth/case/spacing/invisible duplicates and NFKC-canonical option
**IDs** remain guarded. This is a runtime semantic correction, not
a v1 schema, scoring, Firestore/Room, permissions, dependency or data
migration. Private answer keys and Sources/PDF stay isolated.

Native Node 22.16.0 on SHA-identical reconstructed helper/test files:
**7/7 focused tests PASS, 3/3 syntax PASS**. Five previous false
duplicate judgments reproduced in V8; full generator-protocol
integration regression committed but **not run** on a full checkout.
Missing full offline matrix, trusted backend lockfile, npm ci, both
Firebase emulators, live Auth/App Check/Gemini/Vertex and manual
cloud/client/deployment acceptance; Actions skipped (quota).
**NEXT:** complete WP-07 local and manual gates. Do not mark DONE.

---

### WP-07 — approved answerFormat distribution mass (2026-10-28)

**PARTIAL.** Approved WP-05 featureDistributions.answerFormats now requires a nonempty distribution with total weight 1, allowing six-decimal rounding of source counts. Skills, mechanisms and visualElements remain multi-label and are not forced to sum to 1. The optional distribution family remains optional; no schema/Room/Firestore/contract/version change. Existing invalid approved records need Admin-side review rather than silent rewrite.

Native reconstructed Node 22.16.0 targeted tests: baseline 1/3 PASS, fixed 3/3 PASS; syntax 2/2 PASS. Full checkout, lockfile npm ci, Firebase emulators, live cloud and Android/WWW acceptance not run. GitHub Actions skipped (quota); WP-07 remains PARTIAL. NEXT: complete full local acceptance and manual gates.

---

### WP-07 — reject markup-like numeric answer payloads (2026-10-28)

**PARTIAL.** A new-generation numeric private answer or independent blind-verifier response must not qualify merely because a numeric prefix precedes HTML-like markers, code delimiters, @/# labels or pictographs. The shared backend lexical guard now rejects such inputs while allowing ordinary quantities, units, math punctuation and symbolic constants. This is neither an HTML sanitizer nor a mathematical proof; legacy client scoring and stored attempts are unchanged.

Actually run: Node.js 22.16.0 focused native regression **2/2 PASS**, two syntax checks **2/2 PASS** and 29 targeted JS probes. Complete checkout offline suite, trusted backend lockfile, npm ci, Firebase Admin/Rules Emulator and manual cloud/client acceptance **not run**; Actions skipped (quota). No schema, dependency, Firebase rules, Room, child data or private Sources/PDF change. **NEXT:** complete WP-07 local and manual acceptance. **Do not mark DONE.**

---

### WP-07 — npm NODE_ENV/NODE_PATH preflight (2026-10-28)

**PARTIAL.** Before root/backend npm ci, the existing execution guard
now rejects nonempty NODE_ENV or NODE_PATH in any casing. Production
NODE_ENV causes npm to omit devDependencies (including root Firebase
test tools); NODE_PATH can change Node module resolution. Existing
npm configuration and Node loader/TLS gates remain unchanged. No
dependency versions, data contracts, Android/WWW, Firestore/Room/Rules,
secrets or private source PDFs changed.

Node.js 22.16.0 focused regression: **9/11 PASS before**
(two reproduced failures), **11/11 PASS after** and **2/2 syntax PASS**;
native npm config lookup confirmed production omits dev packages.
No full checkout, npm ci, installed package tests, emulators, live SDK,
manual deployment/clients or GitHub Actions (quota) were run.
Still missing trusted backend/package-lock.json.
**NEXT:** full offline matrix, reviewed backend lockfile, npm ci,
Firebase Admin/Rules Emulator and manual cloud/client acceptance.
Do not mark WP-07 DONE.

---

### WP-07 — minimal offline test subprocess environment (2026-10-28)

**PARTIAL.** All six offline suites now receive only an allowlist of basic
host/locale/Java/terminal settings; inherited credentials, npm configuration,
proxy settings and home-directory hints are not forwarded. The parent process
and operating-system filesystem/network access remain outside this control.
Native Node 22.16.0 isolated helper tests: **4/4 PASS**, syntax **2/2 PASS**,
including a real subprocess. The complete checkout matrix and runner integration
tests were **not run**, nor were npm ci, Firebase emulators or live/manual
cloud and client checks. Actions skipped (quota). **NEXT:** WP-07 acceptance.

---

### WP-07 — isolated Node startup environment for offline test children (2026-10-28)

**PARTIAL.** The six offline regression commands no longer inherit any
`NODE_*` variable, including `NODE_OPTIONS`, `NODE_PATH`,
`NODE_ENV` and `NODE_TEST_CONTEXT`. This prevents ambient loader hooks
from silently changing child test execution, but does **not** sandbox
test code or protect a parent Node process that started with unsafe flags.
On the reconstructed runner and two new focused tests, native Node 22.16.0
reported **2/2 PASS**, and both syntax checks passed. Full checkout
regressions, reviewed backend lockfile, npm ci, Firebase emulators and
manual cloud/client evidence were not executed. Actions intentionally
skipped (quota). **NEXT:** finish WP-07 acceptance gates.

---

### WP-07 — hidden Unicode numeric key preflight (2026-10-28)

**PARTIAL.** New numeric answers are rejected if they contain
Default_Ignorable_Code_Point or nonrendering C0/C1/DEL controls
(other than TAB/LF/CR); writer and blind verifier both enforce the same
preflight. Historical scores, schema v1, Room, Firestore Rules, dependencies
and private Sources/PDF remain unchanged. Focused native Node 22.16.0
on reconstructed helper/tests: **9/9 PASS**, syntax **2/2 PASS**;
V8 probes on actual GitHub helper code: 20/20 post-change PASS.
Full checkout integration tests, audited backend lockfile, `npm ci`,
Firebase Emulators, live Auth/App Check/Gemini/Vertex and manual client
acceptance are **not** done. GitHub Actions skipped due quota.
**NEXT:** complete WP-07 offline, dependency, emulator and manual gates.

---

### WP-07 — malformed numeric interior operands (2026-10-28)

**PARTIAL.** The server-side preflight for newly generated numeric keys
and independent verifier answers now rejects incompatible adjacent
operators and ordinary multi-letter prose after an operator, without
changing legacy Android/WWW scoring or any shared schema. Unary signs,
symbolic operands, function notation, units and coordinates remain allowed.
This is lexical filtering, not mathematical evaluation.

Actual verification on a reconstructed four-file Node.js 22.16.0
subset: **12/12 focused tests PASS**, **4/4 syntax PASS**.
Integration regression cases were committed but not run against a full
checkout. `backend/package-lock.json`, full offline matrix, `npm ci`,
Firebase emulators and manual cloud/client gates remain outstanding;
GitHub Actions intentionally skipped (quota). See
`backend/NUMERIC_CONTENT_WP07.md`. **NEXT:** WP-07 acceptance.

---

### WP-07 — minimal demo emulator process environment (2026-10-28)

**WP-07 PARTIAL.** Both local demo Firestore commands now receive
only OS/locale/Java essentials and pinned demo-project IDs, followed
by isolated HOME/XDG settings. Arbitrary inherited credentials,
npm_config_*, NODE_OPTIONS and proxy secrets are not forwarded.
This is defense-in-depth, not a network sandbox, executable provenance
validation or live Firebase acceptance. Native Node.js 22.16.0 on
exact new helper/test source: **5/5 PASS**, syntax **2/2 PASS**.
Updated runner integration tests are committed but not executed
on a full checkout. Full offline suite, audited backend lockfile,
npm ci, both emulators and manual cloud/client gates remain open;
Actions skipped (quota). See backend/LOCAL_ACCEPTANCE_WP07.md.
NEXT: WP-07 acceptance.

---

### WP-07 — trailing operator preflight for new numeric answers (2026-10-28)

**PARTIAL.** The generation-time numeric key and independent
verification reject unfinished trailing arithmetic operators
(e.g. `5+`, `5/`, `x=5=`) without changing persisted scoring,
clients, schema versions, Rules, Room, dependencies or private Sources.
Node.js 22.16.0 targeted original+new helper tests **9/9 PASS**,
two syntax checks PASS; writer/verifier integration regressions were
committed but not executed on a full checkout. No reviewed backend
lockfile, `npm ci`, Firebase Emulator, live cloud, devices or manual
acceptance. GitHub Actions intentionally not invoked (quota).
Details: `backend/NUMERIC_CONTENT_WP07.md`. **NEXT:** full
WP-07 offline/lockfile/emulator and manual gates.

---

### WP-07 — balanced numeric answer delimiters (2026-10-28)

**PARTIAL.** Fresh numeric keys and blind-verifier decisions reject
unclosed, extra or cross-matched () / [] delimiters without changing
legacy Android/WWW scoring, contracts, Firestore/Room or private Sources.
Native Node.js 22.16.0 on SHA-identical helper/test: **7/7 PASS**,
syntax **2/2 PASS**; integrated regression tests are committed but not
run on a full checkout. No npm ci, backend lockfile, Firebase Emulator,
live SDK, Android build or manual acceptance. GitHub Actions skipped
(quota). See backend/NUMERIC_CONTENT_WP07.md.
**NEXT:** complete WP-07 offline/dependency/emulator and manual gates.

---

### WP-07 — cyfry ukryte w tekście nie potwierdzają odpowiedzi numeric (2026-10-28)

**WP-07 PARTIAL.** Nowy generator odrzuca odpowiedzi typu `owoc5`,
`wynik to 2` czy `abc=5` jako prywatny klucz `numeric` oraz jako
zgodną odpowiedź blind verifier, mimo że historyczny skorer porównywał
identyczne teksty. Wymagana jest liczba lub prosty zapis matematyczny na
początku albo przypisanie jednej zmiennej (np. `x=5`). Zachowano
ułamki, współrzędne, pierwiastki, stałe i jednostki. Jest to tylko
konserwatywny filtr leksykalny, nie dowód poprawności matematycznej.
Bez zmiany historycznej punktacji, zależności, schematów, Room,
Firestore Rules, uprawnień i prywatnych Sources/PDF.

**Wykonano:** natywny Node.js 22.16.0 na dokładnych kopiach helpera
i testu: 4/5 PASS przed zmianą (nowa regresja FAIL), **5/5 PASS** po,
`node --check` **2/2 PASS**; blob SHA zgodne z GitHub. Dodano testy
integracyjne writera i blind verifier, **nie wykonano** ich na pełnym
checkoutcie. Brak `npm ci`, pełnej macierzy offline, emulatorów,
live Gemini/Vertex oraz ręcznej akceptacji; GitHub Actions pominięto
(limit). Dokument: `backend/NUMERIC_CONTENT_WP07.md`.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
zweryfikowany `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator i ręczne IAM/billing/TTL/monitoring,
Auth/App Check, Android/WWW/PWA oraz wdrożenie.
**Nie oznaczać WP-07 DONE.**

---

### WP-07 — odpowiedzi numeric wymagają wartości liczbowej (2026-10-28)

**WP-07 PARTIAL.** Writer nie przyjmuje słownego `owoc` jako
prywatnego klucza pytania `numeric`; blind verifier nie uznaje
`owoc`/`OWOC` za poprawne wyłącznie dlatego, że stary scorer
traktuje je jako ten sam tekst. Wymagana jest cyfra albo samodzielna
stała symboliczna. Bez zmian historycznej punktacji, schematów,
Firebase/Room, zależności oraz prywatnych źródeł.

Wykonano: natywne testy nowego helpera Node.js 22.16.0 **3/3 PASS**,
jego `node --check` **2/2 PASS** i ukierunkowane izolowane próby V8.
Testy integracyjne dodano, **nie uruchomiono** na pełnym checkoutcie.
Nie przeprowadzono pełnej macierzy offline, `npm ci`, emulatorów,
rzeczywistych Gemini/Vertex/Auth/App Check i manualnej akceptacji;
GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
audyt `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator, następnie ręczne IAM/billing/TTL/
monitoring/klienci Android/WWW/PWA/deploy.
Dokument: `backend/NUMERIC_CONTENT_WP07.md`.
**Nie oznaczać WP-07 jako DONE.**

---

### WP-07 — nie pomijać jednostek w niezależnej weryfikacji (2026-10-28)

**PARTIAL.** Nowy backendowy guard odmawia dopasowania
`5 cm` z `5` podczas generowania `numeric`/`single_choice`
i dopasowania prywatnego klucza nowego pytania. Jednostka i jej
brak nie dowodzą tej samej odpowiedzi. Aliasy tej samej jednostki
oraz ID opcji zachowano. Historyczna punktacja Android/WWW,
wersje kontraktów i Firestore/Room bez zmian. Node helper 3/3 PASS,
składnia 2/2; V8 34/34 z ręcznym harness (brak natywnej pełnej
suity). Pełne testy, lockfile, emulatory oraz ręczny odbiór
chmury/klientów nadal wymagane. Patrz
`backend/UNIT_PRESENCE_WP07.md`. NEXT: pełna macierz WP-07,
audyt lockfile/npm, emulatory i manualne bramki.

---

### WP-07 — parity lokalnego testu runnera z izolacją HOME (2026-10-28)

**PARTIAL.** Po wprowadzeniu izolowanego HOME w demonstracyjnych
procesach Firebase wcześniejszy test runnera nadal wymagał zwykłego
HOME i odrzucał kontrolowane `CLOUDSDK_CONFIG`. Poprawiono regresję
tak, aby sprawdzała izolowane ścieżki HOME/USERPROFILE/APPDATA/XDG,
prawidłowy katalog gcloud, usuwanie dwóch odrębnych katalogów po teście
oraz filtrowanie wyłącznie odziedziczonych zmiennych chmurowych.
Bez zmiany rzeczywistego runnera, dependency graph i schematów.

Native Node 22.16.0 na SHA-zgodnym podzbiorze repo: przed zmianą
10/11 testów PASS (stary test FAIL), po zmianie **11/11 PASS**,
cztery kontrole składni PASS. Pełna offline suite, `npm ci`,
Firebase Admin/Rules Emulator, realne usługi, Android/WWW/PWA
i manualny odbiór **nie wykonane**; GitHub Actions pominięte.
Wymagany nadal zatwierdzony `backend/package-lock.json`.
**NEXT:** full checkout/offline matrix, audited locks, installed SDK,
emulators and cloud/client gates. WP-07 pozostaje **PARTIAL**.

---

### WP-07 — przypięcie poleceń Firebase Emulator (2026-10-28)

**WP-07 PARTIAL.** Po izolacji zmiennych i HOME runner lokalnego odbioru
weryfikuje również rzeczywiste argumenty obu poleceń Firebase CLI.
Akceptowane są wyłącznie dwa znane wywołania `npx --no-install firebase
emulators:exec --only firestore` z właściwym projektem `demo-*` i
odpowiednim skryptem testowym. Zmienione `--project`, powtórzone flagi,
inny podproces, deploy i próba instalowania CLI są odrzucane przed spawn.
Komunikat nie wypisuje argumentów potencjalnie zawierających sekrety.

**Faktycznie wykonano:** Node.js 22.16.0, nowe testy helpera **6/6 PASS**,
kontrole składni helpera i testu **2/2 PASS**. Dodano test integracyjny
runnera i włączono helper do macierzy offline; bez pełnego checkoutu nie
uruchomiono tych integracji natywnie. Nie wykonano `npm ci`, rzeczywistych
emulatorów, live SDK, Android/WWW/PWA ani Actions (limit). Bez zmian
zależności, schematów, Rules, Room, sekretów i Sources/PDF.

**NEXT:** kompletny checkout i macierz offline, zweryfikowany
`backend/package-lock.json`, kontrolowane root/backend `npm ci`, Admin/Rules
Emulator, manualne IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex,
integracja klientów i wdrożenie. Szczegóły: `backend/LOCAL_ACCEPTANCE_WP07.md`.
**Nie oznaczać WP-07 DONE.**

---

### WP-07 — odseparowane HOME dla demonstracyjnych emulatorów (2026-10-28)

**Status całego WP-07: PARTIAL.** Dwie demonstracyjne bramki Firebase Emulator używają oddzielnych tymczasowych HOME i ustawień konfiguracji gcloud/Firebase/XDG, aby nie dziedziczyć lokalnych plików ADC i sesji CLI. Katalog jest usuwany po zakończeniu lub błędzie. Inne bramki zachowują zwykłe HOME. Projekt pozostaje demo-only. Cache binariów emulatora może wymagać ponownego przygotowania; izolacja nie blokuje ruchu sieciowego ani nie jest odbiorem prawdziwego Admin SDK, Auth/App Check czy IAM.

**Testy wykonane:** nowy helper + test w Node.js 22.16.0 — 3/3 PASS, 2/2 kontrole składni PASS, z rzeczywistym potomnym Node i syntetycznym ADC. Testy integracyjne runnera zapisane, lecz nie wykonane na pełnym checkoutcie. Nie wykonano npm ci, Firebase Emulator, Actions (limit), Android/WWW ani usług live. Brakuje audytowanego backend/package-lock.json. Następne: pełna macierz, lockfile/npm, emulatory i manualny odbiór.

---

### WP-07 — demo-only emulator child environment (2026-10-28)

**PARTIAL.** The WP-07 local acceptance runner now strips inherited
Google/gcloud, Firebase, Firestore, Gemini/Vertex and App Check environment
variables (case-insensitively) before its two demo emulator subprocesses.
It pins GCLOUD_PROJECT, GOOGLE_CLOUD_PROJECT and GCP_PROJECT to the
step's `demo-*` project and rejects a non-demo project. This avoids
carrying stale credential, quota-project or remote-emulator variables
from a developer shell into Firebase CLI. It does not alter the host
environment or require new dependencies.

**Native checks:** on SHA-matched reconstructed source and tests,
Node.js 22.16.0 **9/9 PASS** and two syntax checks PASS (new regressions
were FAIL before the fix). No full checkout/offline suite, npm ci,
Firebase Emulator, live SDK or Android/WWW tests were performed; no
GitHub Actions (quota). Filesystem ADC, proxies and real network calls
remain separate manual security gates. WP-07 is **PARTIAL**.
NEXT: reviewed backend lockfile, full offline matrix, controlled installs,
emulators and cloud/client acceptance. See `backend/LOCAL_ACCEPTANCE_WP07.md`.

---

### WP-07 — spacje między oznaczonymi decyzjami OMJ (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier akceptuje trzy jawne,
rozdzielone spacjami, przecinkami lub średnikami decyzje `a:T b:N c:T`.
Nie dopuszcza pominiętych etykiet, zlepionych tokenów ani nadmiarowych
decyzji. Android i klientowy scoring, PrivateAnswerKey v1, Firestore,
Room oraz Sources pozostają bez zmian. Prywatny klucz nie trafia do
weryfikatora. Na odtworzonym module Node.js 22.16.0: 5/5 PASS
i `node --check` PASS. Testów na pełnym checkoutcie nie wykonano;
Actions pominięto. Pełna dokumentacja i otwarte bramki:
`backend/OMJ_WHITESPACE_VERIFIER_WP07.md`. **WP-07 nie jest DONE.**

---

### WP-07 — nie utożsamiać 5% i 5 w nowym generatorze (2026-10-27)

**WP-07 PARTIAL.** Historyczny skorer Android i shared traktuje brak
jednostki jako dopuszczalny także przy procencie, przez co `5%` jest
równoważne `5`; matematycznie to różne wartości. Nowa bramka backendu
odrzuca procentowy klucz w `numeric`, natomiast `single_choice`
nadal dopuszcza procentowe opcje z jednoznacznym kluczem ID lub zapisem
procentowym. Weryfikator niezależny nie akceptuje jednostkowego `5`
zamiast `5%`. Zachowana jest odmowa generowania pary `5` / `5%`
w jednym single_choice wobec obecnej punktacji klientów.
Bez zmiany schematów v1, Room, Firestore, zależności, Scores, Sources/PDF
ani sekretów. Wersjonowanie nowej punktacji klientów pozostaje osobne.

**Rzeczywista weryfikacja:** odtworzenie błędu w starym kodzie,
3/3 natywne testy Node nowego helpera i 2/2 składnia na lokalnym podzbiorze;
ukierunkowane próby V8 zmodyfikowanych modułów przeprowadzono izolowanie.
Nowe regresje integracyjne zapisano, lecz nie uruchomiono na pełnym checkoutcie;
Actions celowo pominięto (limit).

**NEXT:** pełna macierz offline na checkoutcie, zaufany
`backend/package-lock.json`, kontrolowane npm ci, Firebase Admin/Rules
Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex
oraz Android/WWW/PWA z wersjonowaną punktacją. Dokumentacja:
`backend/PERCENTAGE_SCALAR_GUARD_WP07.md`. **Nie oznaczać DONE.**

---

### WP-07 — factorial-like numeric answer ambiguity (2026-10-27)

**PARTIAL.** Legacy Android scalar scoring (and its shared parity helper)
treats `5!` as `5`, though factorial five is 120. Before new backend
generation is accepted, the writer/core now reject numeric keys and
single-choice keys/options ending in an ambiguous numeric bang (including
optional units); the answer-blind verifier fails closed on matching outputs.
This does not modify clients, historical tests, v1 contracts, persistent
scores, Firebase Rules/Room, dependencies, Sources/PDF or secrets.
Factorial notation in question prompts and worked solutions is still allowed.

**Verified:** baseline false match reproduced; native Node.js 22.16.0
3/3 new helper tests and 2/2 syntax checks PASS on Git blob-identical
reconstructed files; integrated V8 probes on the actual branch 62/62 PASS.
Committed generator/verifier regressions remain unexecuted natively on a
complete checkout. GitHub Actions skipped (quota).

**NEXT:** full checkout/offline suite, trusted backend/package-lock.json,
controlled root/backend npm ci and Firebase Emulator; manual IAM/billing,
TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, scoring
migration for historical cases and deployment. See
`backend/FACTORIAL_SCALAR_GUARD_WP07.md`. **WP-07 remains PARTIAL.**

---

### WP-07 — math-preserving visible answer signatures (2026-10-27)

**WP-07 PARTIAL.** The generation-time visible-text duplicate guard now keeps mathematically meaningful superscripts, subscripts and fractions distinct (`x²/x2`, `H₂O/H2O`, `½/1/2`) by using NFC rather than NFKC. Narrow fullwidth ASCII folding still catches visually identical `５/5`, while case/whitespace and default-ignorable folding preserve previous duplicate checks. Answer identifiers retain the stricter NFKC policy. Public/private contracts, persistent data and scores are unchanged.

Focused native Node.js 22.16.0: 17/17 test cases PASS on a reconstructed 15+2 test set and 2/2 syntax checks PASS. Production blob SHA matched GitHub; reconstructed test file SHA did not, and the full offline checkout/emulator suite was **not run**. Actions not invoked (quota). Missing backend lockfile review, `npm ci`, Firebase Emulator, IAM/billing/TTL/monitoring, Auth/App Check, live Gemini/Vertex, Android/WWW/PWA, privacy audit and deployment acceptance. See `backend/MATH_NOTATION_VISIBLE_CHOICES_WP07.md`. **Overall WP-07 remains PARTIAL.**

### WP-07 — canonical approved cohort identifiers (2026-10-27)

**PARTIAL.** The generator preflight now rejects non-NFKC spelling variants and ambiguous whitespace in approved `profileVersion`, `scoringModel` and optional `rubricVersion` identifiers. These keys determine ranking/scoring cohorts, so normalization must **not** silently rewrite existing Firestore records. The check still accepts precomposed Polish text and single ordinary spaces. No change to mathematical answers, shared schema v1, Firestore Rules, Room, dependencies or private source content. On a SHA-matched locally reconstructed pair of files, native Node 22.16.0 test evidence was 4/4 PASS (new regression failed before the change) and two syntax checks passed. Full checkout, backend lockfile/npm ci, Firebase emulators, live IAM/Vertex/Auth/App Check and client acceptance remain unverified (Actions skipped due quota). Manual audit and explicit administrator migration decisions are required for pre-existing noncanonical profile IDs. **NEXT:** full WP-07 offline/lockfile/emulator and manual gates. See `backend/APPROVED_IDENTIFIERS_WP07.md`.

---

### WP-07 — reject inherited Firestore claim lease tokens (2026-10-27)

**WP-07 PARTIAL.** The generation core accepts only own `leaseId` fields
on trusted `jobs.claim` results. Prototype-provided tokens never authorize
a model stage, even with a faulty positive authoritative probe. The bounded
token is read once; throwing accessors and revoked Proxies fail closed.
No contract, schema, Rules, Room, dependencies, private Sources or keys
changed. Added unit and generator-boundary regressions; 15 isolated V8
assertions PASS, but native full-checkout tests, npm ci, Firebase Emulator
and live cloud/client/manual evidence are still missing (Actions skipped).
NEXT: complete WP-07 offline/lockfile/emulator acceptance and manual gates.

---

### WP-07 — bounded retry hint from quota claim (2026-10-27)

**WP-07 PARTIAL.** A trusted jobs.claim adapter with rate_limited state
can expose a throwing, inherited, changing or malformed retryAfterSeconds.
The generator now reads the own hint once and falls back to 3600 seconds;
valid 1..3600 values are unchanged. The rate-limit rejection never starts
Gemini or finalizes a generation job. No schema, Firestore Rules, Room,
contract v1, dependency, child data, secret or Sources/PDF change.

**Executed:** Node.js 22.16.0, 7/7 native isolated claim-state tests,
2/2 syntax checks PASS; generator integration regression added but not
run natively in a complete checkout. GitHub Actions skipped (quota).
**Missing:** full offline matrix on checkout, reviewed backend/package-lock.json,
root/backend npm ci, Firebase Admin/Rules Emulator, IAM/billing/TTL/monitoring,
Auth/App Check, live Gemini/Vertex, Android/WWW/PWA and deploy evidence.
**NEXT:** full checkout offline tests, trusted lockfile review, controlled
npm ci and emulator acceptance, then manual cloud/client gates.
No whole-WP DONE claim. Details: backend/LEASE_CLAIM_WP07.md.

---

### WP-07 — spójny odczyt stanu zlecenia Firestore (2026-10-27)

**WP-07 PARTIAL.** Generator odczytuje `claim.state` dokładnie raz
i odmawia płatnego generowania po błędnym, zmiennym, nieznanym lub
rzucającym wyjątek stanie adaptera. Poprzednia ścieżka odczytywała
ten sam getter pięć razy, przez co specjalnie spreparowany
`unknown -> claimed` mógł zezwolić na model AI. Bez zmian
Firebase Rules, Firestore/Room schema v1, kontraktów, zależności,
danych dzieci, prywatnych Sources/PDF i sekretów.

**Wykonano:** Node.js 22.16.0, 4/4 natywne testy helpera
na odtworzonym module i 2/2 kontrole składni PASS.
Odtworzono poprzedni błąd w starym dispatcherze.
Dodano 3 regresje integracyjne, lecz nie uruchomiono ich natywnie
na pełnym checkoutcie. Actions pominięto z powodu limitu.

**Niewykonane / NEXT:** `node tools/run-offline-tests.mjs`
na pełnym checkoutcie, zaufany `backend/package-lock.json` (brak),
root/backend `npm ci`, Firebase Emulator, IAM/billing/TTL/
monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, deploy.
Szczegóły: `backend/LEASE_CLAIM_WP07.md`. **WP-07 nie jest DONE.**

---

### WP-07 — Firestore claim lease token fail-closed (2026-10-27)

**WP-07 PARTIAL.** The trusted generation core rejects a claimed Firestore job
without a bounded, nonempty ASCII lease identifier (letters/digits/_/-,
maximum 128 characters). A throwing, absent, invisible or malformed lease
token stops before profile reads or paid Gemini stages. The token is read
exactly once then reused for heartbeat renew, authoritative isActive probe
and finish. A separate probe guard refuses to call a faulty isActive port
when no valid token exists. The real Admin adapter still creates random UUIDs
and validates owner/request/fingerprint/lease against Firestore.
No changes to schema v1, Rules, Room, dependencies or private Sources/PDF.

**Executed:** Node.js 22.16.0: 9/9 lease-probe unit tests PASS on
locally reconstructed source, syntax PASS; baseline reproduced incorrect
acceptance of missing token with an always-true test port. Two new
integration regressions are committed to generation-core.test.mjs but
**were not run natively on a full checkout**. No npm ci, full backend/shared
suite, Firebase Admin/Rules Emulator, live Gemini/Vertex or device tests.
GitHub Actions intentionally skipped (quota).

**Manual / NEXT:** obtain and review backend/package-lock.json; run full
node tools/run-offline-tests.mjs on authorized checkout, then reviewed
root/backend npm ci, Firebase emulators and IAM/billing/TTL/monitoring,
Auth/App Check, data audits, Android/WWW/PWA and deployment acceptance.
Documentation: backend/LEASE_CLAIM_WP07.md. **WP-07 is not DONE.**

---

### WP-07 — niewidoczne znaki w zatwierdzonych identyfikatorach wersji (2026-10-27)

**Cały WP-07: PARTIAL.** Zatwierdzone pola `profileVersion`,
`scoringModel` i opcjonalne `rubricVersion` mogą wyznaczać odrębne
kohorty wyników mimo identycznego wyglądu. Wcześniej `pin()` w
`generation-core` dopuszczał np. U+200B w nazwie profilu/modelu
oraz DEL/C1 w wersji rubryki. Nowy `backend/src/approved-identifier-guard.mjs`
odrzuca C0, DEL, C1 i Unicode Default_Ignorable_Code_Point przed
wywołaniem płatnego modelu. Dotyczy też sytuacji, w której wersja żądania
dokładnie odpowiada skażonej wersji w zatwierdzonym profilu. Dozwolone
widoczne polskie znaki i poprawne dotychczasowe wersje zachowano.
Brak migracji dokumentów, schematu v1, Room, Firestore Rules, zależności
lub publikacji prywatnych Sources/PDF.

**Kontrole lokalne:** natywny Node.js 22.16.0 na odtworzonym helperze:
3/3 testy PASS (w tym 18 odrzucanych znaków), `node --check` 2/2 PASS.
Do `generation-core.test.mjs` dodano integracyjne regresje odmowy
przed planowaniem, ale **nie uruchomiono ich** na pełnym checkoutcie.
Nie uruchomiono GitHub Actions (brak limitu). Nie potwierdzono
`backend/package-lock.json`, root/backend `npm ci`, pełnych testów
backend/shared, Firebase Emulator ani wdrożenia/live Gemini/Vertex.

**Manual:** audyt istniejących ReferenceProfile i decyzja administratora
o poprawie wersji bez nadpisywania pochodzenia historycznych wyników;
IAM/billing/TTL/monitoring, Auth/App Check, Android/WWW/PWA, emulatory
i wdrożenie. Dokumentacja: `backend/APPROVED_IDENTIFIERS_WP07.md`.
**NEXT:** pełny checkout + macierz offline, zatwierdzony backend lockfile,
kontrolowane instalacje i Firebase Emulator; potem ręczne bramki.
**WP-07 nie jest DONE.**

---

### WP-07 — OMJ independent verifier: logical truth aliases (2026-10-27)

**PARTIAL.** The independent server verifier may express publicly visible
OMJ statement decisions as `TAK/NIE`, `P/F` or `TRUE/FALSE` instead of
the writer's canonical `T/N`. Server-only
`canonicalOmjStatementAnswer` resolves bounded Android-compatible aliases
only with exactly one explicitly labelled decision for a/b/c; missing,
duplicate, unknown, extra and unlabeled entries are rejected. The writer
and PrivateAnswerKey v1 still require canonical T/N; no answer key reaches
the verifier or active Android/WWW clients. No schema, Firestore, Room,
source library, package dependency or scoring changes.

Executed: Node 22.16.0 4/4 native parser tests and 2/2 syntax checks PASS
on Git SHA-matched new files; isolated V8 integration ran all nine current
`answer-equivalence` tests (80/80 assertions PASS) from GitHub source.
Not run: full checkout/native backend suite, `npm ci`, Firebase Emulator,
live Gemini/Vertex, Android/WWW and cloud acceptance. Actions skipped
(quota). Documentation: `backend/OMJ_BLIND_VERIFIER_ALIASES_WP07.md`.
**NEXT:** reviewed backend lockfile, full offline suite on checkout,
controlled installs/emulators, then IAM/billing/TTL/Auth/App Check and
client/deployment evidence. Whole WP-07 remains **PARTIAL**.

---

### WP-07 — niezależna weryfikacja: nie scalać wykładników z cyframi (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier dla `short_text` i
`open_reasoning` używał Unicode NFKC, przez co uznawał `x²` za `x2`,
`m²` za `m2`, a `５` za `5`. Takie odpowiedzi matematycznie nie muszą
być równoważne. Usunięto NFKC z tekstowego porównania używanego wyłącznie
do przyjęcia nowych wygenerowanych arkuszy. Zachowano tolerancję wielkości
liter i odstępów. Format `numeric` korzysta nadal z odrębnego,
konserwatywnego porównania liczbowego. Scoring Android/WWW, istniejące
PrivateAnswerKey, schemat v1, Firestore, Room, Sources/PDF i zależności bez zmian.
To bramka zgodności tekstu, **nie** dowód matematyczny ani produkcyjne
potwierdzenie ocen AI.

**Rzeczywiste kontrole:** 18/18 ukierunkowanych asercji w izolowanym
JavaScript V8 na pełnym kodzie modułu z naniesioną zmianą; na poprzednim
`main` 12/12 przypadków rozbieżności z NFKC dawało niebezpieczną
akceptację. Do repo dodano regresję Node, ale pełnej natywnej suity
na checkoutcie nie wykonano. GitHub Actions celowo pominięto (limit).

**Niewykonane / manual:** natywna pełna macierz Node, zweryfikowany
`backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator,
realne Vertex/Gemini, IAM/billing/TTL/monitoring/Auth/App Check,
audyt wcześniejszych danych, Android/WWW/PWA oraz wdrożenie.
**NEXT:** pełny checkout + offline suite, zatwierdzone lockfile i
instalacja, emulatory i ręczny odbiór. WP-07 nadal **PARTIAL**.

---

### WP-07 — aliasy litery odpowiedzi single_choice zgodne z Androidem (2026-10-27)

**Cały WP-07: PARTIAL.** Android `DeterministicScorer.extractOptionLetter` odczytuje
`A`, `odp. A`, `Odpowiedź A`, `opcja A`, `[A]` i `A)`. Serwerowy
writer guard, blind verifier i wspólny walidator PrivateAnswerKey
wcześniej odrzucały wiele takich poprawnych wariantów. Dodano wspólną
funkcję `shared/option-letter-alias.mjs` i regresje wszystkich trzech
granic. Dalej wymagane jest dokładnie jedno dopasowanie do widocznej
opcji; konflikt z tekstem innej opcji, ukryte znaki, pełnoszerokie
litery i listy kilku odpowiedzi nie przechodzą. Nie zmieniono
punktacji klientów, schema v1, Room, Firestore, zależności ani prywatnych Sources/PDF.

**Faktycznie wykonano:** Node.js 22.16.0 — 2/2 natywne testy
nowego helpera i `node --check` PASS; 39/39 izolowanych asercji
V8 na dokładnym kodzie istniejących modułów z nowymi modyfikacjami
PASS (przed zmianą wszystkie trzy odrzucały `Odp. A`).
Pełne testy Node w checkoutcie, `npm ci`, Firebase Emulator,
Gradle, Gemini/Vertex i odbiór Android/WWW nie zostały wykonane.
GitHub Actions celowo pominięte (limit). Manualnie nadal: IAM,
billing, TTL/monitoring, Auth/App Check, kontrola kosztów,
wdrożenie oraz audyt istniejących danych.

**NEXT:** pełny checkout i macierz offline, sprawdzony
`backend/package-lock.json`, kontrolowane `npm ci`,
Firebase Admin/Rules Emulator oraz odbiór klientów i usług live.
WP-07 pozostaje PARTIAL.

---

### WP-07 — deny read access to unapproved reference profiles (2026-10-27)

**WP-07 PARTIAL.** The client-readable `referenceProfiles` collection
now exposes documents only when `resource.data.approved == true`.
Unreviewed/draft records are invisible to authenticated and anonymous
client SDKs; Admin SDK may still access them. This is a read boundary,
not evidence that approved payloads are safe, nor a change to backend
approval logic. Clients listing profiles must query
`where('approved', '==', true)` because Rules are not result filters.
`reference_library_v1`, Firestore schema v1, private Sources/PDF,
Room and ranking/answer-key boundaries are unchanged.

**Checks:** targeted static V8 tests against the complete modified
rule/config files; baseline and after-state reported in PR. A Firebase
Rules Emulator regression was added but **not executed**. No `npm ci`,
Firebase deployment, live Auth/App Check or Android/WWW integration
performed; GitHub Actions intentionally skipped (quota).
**Manual:** review current referenceProfiles documents, client queries,
run emulator and deploy rules in an authorized project.
**NEXT:** full checkout offline matrix, reviewed backend lockfile,
root/backend `npm ci`, Admin/Rules emulators and remaining cloud/client
acceptance. WP-07 remains **PARTIAL**, not DONE.

---

### WP-07: prevent client-attested ranking eligibility (2026-10-27)

**PARTIAL.** Owner-scoped client writes to `attempts` must carry
`payload.rankingEligible=false`. Client SDKs cannot promote their own
scores to ranking candidates or update an existing eligible attempt. Owner-initiated deletion remains allowed.
Server/Admin may store eligible attempts only after separately established
verification; old `rankingEligible=true` values are **not proof** of
backend verification and require provenance audit. Public tests/private
answer keys, Firestore collection names, schema v1, Room, private Sources
and child identifiers are unchanged.

The committed static security suite passed 6/6 in a JS V8 harness using
the exact repository file contents, with the two protections absent on
the previous main. The new Firestore Rules emulator regression has **not**
been executed; neither `npm ci`, real Auth/App Check nor deployment
occurred. Manual Rules deployment, migration/provenance evaluation and
client compatibility review remain outstanding; Actions skipped (quota).
**NEXT:** full offline checkout, trusted backend lockfile, root/backend
install, emulator suites and manual production gates. WP-07 stays PARTIAL.

---

### WP-07: Firestore Timestamp upper bound for leases and TTL (2026-10-27)

**PARTIAL.** The operational Firestore lease and quota retention guards now
use the actual Firestore Timestamp millisecond ceiling
(`253_402_300_799_999`, end of year 9999), not JavaScript Date's larger
limit. Expired/stored lease validation, extension, clock preflight and
quota TTL share the bound. No change to 72-hour retention, schemas,
Firestore/Storage Rules, dependencies, Android/WWW or private sources.

Node.js 22.16.0 on a locally reconstructed, dependency-free subset: `node --test backend/test/firestore-clock.test.mjs backend/test/quota-retention.test.mjs` **15/15 PASS**; four `node --check` PASS. Restoring the old upper bound in that subset made the new regression suite fail (12/15 PASS). The tested source and test blobs were matched to the committed Git blob SHA. **Not run:** full checkout/offline matrix, installed Firebase Admin SDK/Emulator, `npm ci`, actual TTL, Vertex/App Check, Android/WWW, or GitHub Actions (quota).
Unreviewed `backend/package-lock.json`, trusted root/backend dependency installation, Firebase Admin/Rules Emulator, IAM, billing, TTL setup/monitoring, live Auth/App Check and Gemini/Vertex, E2E clients and deployment remain outstanding. WP-07 is **PARTIAL**; this is not SDK or production acceptance.
Next: complete offline checkout matrix, reviewed backend lockfile, controlled
`npm ci`, Firebase Admin/Rules Emulator and manual cloud/client acceptance.

---

### WP-07: require completed Gemini candidate (2026-10-27)

**PARTIAL.** The planner, writer, and answer-blind verifier now use a shared
server-only response gate that requires exactly one GenAI candidate with
`finishReason === 'STOP'` before parsing a bounded JSON object. Previously
missing `candidates` were accepted when `response.text` held valid JSON.
No source documents or private answer keys are exposed to the verifier.

A baseline V8 reproduction confirmed the old bypass. The newly committed
isolated parser/test blobs passed Node 22.16.0 **5/5 tests** and **2/2**
syntax checks; exact modified model-port code in V8 with dependency stubs
rejected five noncomplete candidates and accepted one STOP example. The
full integration test was committed but not run on a full checkout.
Backend lockfile, `npm ci`, Firebase Emulator, live model, Auth/App Check,
IAM/billing/TTL/monitoring and Android/WWW evidence remain open; GitHub
Actions intentionally skipped. Details: `backend/MODEL_COMPLETION_WP07.md`.
WP-07 remains **PARTIAL**. Next: full offline checkout tests, audited
backend lockfile, controlled install/emulators, then manual gates.

---

#### WP-07: authoritative lease probe is mandatory before paid model calls (2026-10-27)

**PARTIAL.** The generation core no longer accepts a missing `jobs.isActive`
method as an active Firestore lease. An extracted dependency-free probe now
requires strict `true` from the owner/request/lease-scoped check, and a
still-valid work budget after its asynchronous read. Errors, missing ports
and ambiguous values fail closed. This keeps unverified workers from
starting billable AI and from writing private keys. Test fixtures explicitly
implement the port; a separate integration regression covers its absence.

Local Node 22.16.0: 8/8 focused helper tests and 2/2 syntax checks PASS;
JS V8 parse of modified core and integration test PASS. Full native
backend/shared suites, real Firebase Emulator, trusted backend lockfile,
`npm ci`, live cloud and Android/WWW acceptance were **not run**.
No schema, dependency versions, Firestore Rules, Room, private Sources
or secrets changed. Actions deliberately skipped. See
`backend/EMULATOR_WP07.md`. WP-07 remains PARTIAL.

#### WP-07: npm environment/install preflight before npm ci (2026-10-27)

Status **PARTIAL**. The full local acceptance plan now includes an explicit
dependency-free environment gate between lockfile audits and npm installation.
It rejects environment npm_config overrides, Node execution/TLS overrides
and default user/global npmrc files without logging values. Scope is local
supply-chain hardening, not trusted npm install or Firebase acceptance.
Node 22 focused local tests 24/24 PASS and six syntax checks PASS on
SHA-identical copies; inherited NODE_EXTRA_CA_CERTS was detected.
No complete checkout/npm ci/SDK/Emulator/live gates; no dependency or data
changes. Actions skipped. See `backend/LOCAL_ACCEPTANCE_WP07.md`.

#### WP-07: reject backend npmrc registry/install overrides (2026-10-26)

**PARTIAL.** The backend `check:lockfile` gate now rejects a local
`backend/.npmrc`, including an empty file, before `npm ci`.
Previously only `npm-shrinkwrap.json` was rejected at this filesystem
boundary. This closes the backend-specific gap left after the root
`.npmrc` protection. No package, version, schema, client, Firebase
rule, private source or secret changes.

Native Node.js 22.16.0 on two SHA-matched reconstructed files:
the old behavior failed both new tests (4/6 PASS), then **6/6 PASS**
with the fix; syntax **2/2 PASS**. Not a full checkout or a
complete backend test suite. A reviewed backend lockfile, trusted npm
registry, `npm ci`, Firebase Emulators, production/cloud and
Android/WWW acceptance remain outstanding. User/global/environment
npm configuration still requires separate review. Actions skipped
under exhausted quota; WP-07 remains PARTIAL.

---

#### WP-07: backend npm lock source markers (2026-10-26)

**PARTIAL.** Backend lockfile v3 validator now rejects any `link`,
`inBundle` or `bundled` key in root or installed package records, even
when the value is false and tarball/SRI metadata is valid. This closes
the backend parity gap after root-lock preflight hardening. Native Node
22.16.0 on a SHA-matched reconstructed subset: **19/19 PASS**
(13 new marker tests, six existing install-surface tests); three syntax
checks PASS. Original code accepted 12 invalid cases. No real backend
lockfile, full checkout, npm ci, Firebase Emulator, live IAM/App Check/
Gemini, Android or web acceptance; Actions intentionally skipped.
See `backend/LOCAL_ACCEPTANCE_WP07.md`. **NEXT:** trusted backend
lockfile and complete offline/full test gates; WP-07 is not DONE.

---

#### WP-07: root lock link and bundled-source flags (2026-10-26)

**PARTIAL.** Root `package-lock.json` now fails preflight if any package
record, including the root, declares `link`, `inBundle` or `bundled`.
The previous validator accepted all three markers alongside canonical
registry URLs and SRI; 12 mutated cases now fail in isolated V8 while the
real 762-package lock still passes. The new Node regression was not run on
a full checkout. Both `npm ci` checks, the missing reviewed backend lockfile,
Firebase emulator and production IAM/TTL/App Check/Vertex/Android/WWW
evidence remain outstanding. GitHub Actions intentionally skipped.
Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

#### WP-07: root transitive npm selector provenance (2026-10-26)

**PARTIAL.** The root install preflight now rejects malformed transitive npm
package names and selectors for local files, git, workspaces, remote URLs and
nested/malicious aliases across dependencies/optionalDependencies/peerDependencies.
Ordinary registry ranges/tags and four reviewed npm aliases remain supported.
The checked-in lock (762 packages, 1396 selectors) passed isolated V8 checks;
14 focused old/new mutation probes passed. Native tests on the complete
checkout, a trusted backend lockfile, npm ci, SDK/emulators and manual
cloud/device acceptance remain outstanding. Actions intentionally skipped.
Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

#### WP-07: root npm lock transitive registry provenance (2026-10-26)

**Dodatkowa weryfikacja natywna:** Node.js 22.16.0 na lokalnie
odtworzonych dwoch zmienionych plikach o blob SHA identycznych
z GitHub: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` obu plikow **2/2 PASS**.
Nie jest to pelny checkout ani test zainstalowanych SDK.

**PARTIAL.** The root Firebase test-tool dependency preflight now checks
all 762 lockfile entries for registry.npmjs.org tarball/version provenance,
sha512 integrity metadata, valid nested node_modules paths and explicitly
declared npm aliases. The actual current lockfile passed in isolated V8,
including seven focused mutation scenarios; full native checkout tests,
verified backend lockfile/npm ci, Firebase Emulator and IAM/billing/TTL/
monitoring/App Check/Vertex/Android/WWW evidence remain outstanding.
Actions deliberately skipped. See `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

#### WP-07: root npm install-surface preflight (2026-10-26)

**PARTIAL.** Root Firestore test-tooling now has an independent
dependency-free preflight before its `npm ci`. It detects shadow
`npm-shrinkwrap.json` and root `.npmrc`, unreviewed npm resolution
policies and lifecycle scripts, and direct dependency/lockfile drift.
The local full acceptance workflow now has ten gates; the six offline
suites incorporate regression checks for the root guard and runner.
Node 22.16.0 verified **19/19** tool tests and **6/6** syntax checks
on a SHA-matched reconstructed subset, not the full checkout.
No package installation or SDK/emulator/live Firebase acceptance occurred.
Backend lockfile, trusted registry and IAM/billing/TTL/monitoring,
Auth/App Check/Vertex and Android/WWW evidence remain outstanding.
GitHub Actions skipped. Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

#### WP-07: conservative symbolic numeric answers (2026-10-28)

**PARTIAL.** New generator-side numeric preflight now recognizes bounded
radicals `√(2)`, `√(π)`, `x=√(2)` and simple mathematical constants
`x=π`, `π+e`, without accepting prose suffixes or arbitrary expressions.
It is applied by the existing writer key guard and blind verifier while
preserving the private answer key boundary, legacy scorer and v1 contracts.
Native Node 22 focused subset: 13/13 PASS on SHA-checked source/tests;
full checkout, backend lockfile, npm ci, emulators and manual gates pending.
Actions skipped (quota). See `backend/NUMERIC_CONTENT_WP07.md`.

#### WP-07: reproducible local acceptance gate (2026-10-26)

**PARTIAL.** `tools/verify-wp07-local.mjs` explicitly separates dependency-free
offline suites from a fail-fast local SDK/Firestore emulator and client Rules
acceptance procedure. The latter demands an operator-reviewed root and backend
lockfile, starts with the backend lock preflight, then separate root/backend
`npm ci`, Node suites, Admin emulator and Security Rules emulator restricted
to local demo projects. Nothing deploys or starts Actions.
Local runner unit tests passed 6/6 on Node 22.16.0; two syntax checks passed;
only synthetic fixtures were executed, **not the full checkout suites**.
No trusted backend lockfile or live SDK/emulator/cloud evidence exists yet.
Manual IAM/billing/TTL/monitoring, Auth/App Check/Vertex, performance,
deployment and Android/WWW testing stay open. See
`backend/LOCAL_ACCEPTANCE_WP07.md` and `ROADMAP.md`.

#### WP-07: validation of registry dependency names in npm lock (2026-10-26)

Status: **PARTIAL**. The offline preflight now rejects path-like or malformed
dependency identifiers in transitive selectors, root manifest dependencies and
installed `node_modules` paths. Legacy mixed-case and valid scoped npm names
remain supported; no dependency or schema migration. Real source/test content
passed 14/14 isolated V8 scenarios with Node API stubs; 3/3 native Node tests
covered only a copied helper, not the full checkout. npm lockfile/install,
full backend/shared and emulator suites, Vertex/Auth/App Check, IAM/billing,
TTL/monitoring/deploy and Android/WWW manual evidence remain open. Actions
intentionally skipped. Details and next steps: `ROADMAP.md`.

#### WP-07: blind single-choice verifier / Android scalar parity (2026-10-26)

The backend independent verifier previously compared single-choice
answer text literally, rejecting Android-equivalent numeric spellings
(e.g. `5 cm` vs `5cm`). Option resolution now reuses the
existing conservative client numeric comparator, but accepts a match
only when exactly one displayed option resolves. Different explicit
units, Unicode lookalikes, expressions and legacy colliding options
still fail closed. The verifier still sees PublicTest only; private
keys remain server-side. New generation only: no v1 schema,
persisted Firestore/Room, security rules, SDK packages or Sources
are changed.

Native Node.js 22 focused tests on SHA-matched reconstructed source:
baseline regression 5/6 (expected prior failure), candidate 10/10
PASS with 3 syntax checks PASS. Full checkout offline matrix,
trusted npm lockfile/npm ci, backend/shared/Firestore Emulator,
live Auth/App Check/Vertex, IAM/billing/TTL, monitoring, deploy
and Android/WWW acceptance remain outstanding. DNS npm EAI_AGAIN;
Actions skipped under quota. Entire WP-07 remains PARTIAL.

#### WP-07: one authoritative npm lockfile and reviewed root resolution (2026-10-26)

The offline backend lock audit now rejects a shadowing `npm-shrinkwrap.json`
and root `overrides`, `workspaces`, `packageExtensions` in both package
manifest and lock metadata. This prevents a reviewed `package-lock.json`
from silently diverging from npm's chosen resolution inputs. Scoped tests:
4/4 Node.js PASS and 2/2 syntax PASS on committed source/test blobs.
No verified backend lockfile or npm ci/full backend/shared suite/Firestore
Emulator has been completed (npm DNS EAI_AGAIN). IAM, billing, TTL, live
Auth/App Check/Vertex, monitoring, deploy and Android/WWW remain manual.
Actions skipped due quota; **entire WP-07 remains PARTIAL**.

#### WP-07: root dependency/lifecycle allowlist before installing (2026-10-26)

Checkpoint **PARTIAL**. Offline backend lock audit also rejects
unreviewed root dev/optional/peer/bundled dependency sections in either
package.json or lockfile root, and rejects backend root install/package
lifecycle scripts. No versions or backend runtime behavior change.
Dependency-free native Node 22 tests: 15/15 PASS (nine earlier
regressions, six new); four syntax checks PASS.
This is not a transitive lifecycle-script audit, real npm install,
tarball verification or emulator evidence. npm registry DNS remains
unavailable. Remaining: trusted lockfile, npm ci, full tests, Firebase
Admin Emulator, live Auth/App Check/Vertex and manual deployment gates.
Actions skipped under quota.


Checkpoint 2026-10-26 (work budget includes Firestore claim): The
100-second monotonic paid-work limit now begins at trusted request entry
before the request fingerprint, Firestore claim and profile lookup.
Previously slow claims could permit paid model calls near Callable's
120-second hard timeout. Once the deadline is reached, a clock reading
is invalid, time goes backwards or the clock throws, the budget latches
closed. An existing in-flight provider request is not cancelled.
Focused native Node budget tests 8/8 PASS; two new core regression
tests committed but not natively executed. A verified npm lockfile,
`npm ci`, full backend/shared tests, real Emulator/SDK, Gemini latency
and cost, Auth/App Check, TTL, monitoring, IAM and clients remain open.
Actions intentionally skipped. WP-07 stays PARTIAL.

Checkpoint 2026-10-26 (monotonic Callable work budget): the trusted core
stops starting additional paid AI calls at a 100-second elapsed cutoff
within the existing 120-second Callable deadline. It rechecks after slow
Firestore lease probes and before writer/verifier batches, returning a
transient protocol error without committing partial papers. Existing
lease enforcement remains authoritative; in-flight provider calls are not
cancelled. Native focused Node 22 tests 6/6 PASS; three core integration
regressions committed but not natively executed. Full backend/shared,
trusted lockfile/npm ci, Firebase Emulator, live Vertex latency/cost,
Auth/App Check, IAM/billing/TTL/monitoring and Android/WWW acceptance
remain open. Actions skipped due quota. WP-07 PARTIAL.

Checkpoint 2026-10-25 (Callable SDK exception metadata):
The Functions v2 catch boundary now inspects `error.code` defensively,
so a throwing property getter or revoked SDK Proxy cannot bypass the
sanitized `HttpsError('internal', ...)` or privacy-safe `INTERNAL`
telemetry. Native dependency-free Node 22.16.0 classifier tests 6/6
PASS and syntax checks 2/2 PASS; two synthetic adapter regressions
committed but not executed. Full backend/shared, trusted npm lockfile,
Firebase Admin Emulator, live Auth/App Check/Vertex, IAM/billing/TTL,
monitoring and Android/WWW acceptance still missing (npm DNS EAI_AGAIN).
No API/schema/Room/Firestore Rules/dependency changes; Actions skipped.
Entire WP-07: PARTIAL.


Checkpoint 2026-10-25 (bounded Gemini writer batches): Up to 50 blueprint
slots are preflighted as at most ten sequential writer calls of five questions
each (and <=40k input characters per call). Writer rejects malformed batches,
never exposes a partial paper, preserves ordering, and checks authoritative
Firestore lease before each paid chunk. Independent verifier remains mandatory.
No schema/DB/rules/Room/SDK migration. Focused standalone native Node 22 tests
6/6 PASS; isolated V8 model adapter 12 questions in chunks 5+5+2 and stale-lease
check PASS. Added integrated regressions are not native test evidence. More
provider calls per generation may breach existing 120-second Callable budget:
manual latency/cost acceptance is required. Full native suites, audited backend
lockfile, SDK/Firestore Emulator, Vertex/IAM/billing, Auth/App Check, TTL,
monitoring, deployment and Android/WWW E2E are still open. Actions skipped.
Entire WP-07: PARTIAL.



Checkpoint 2026-10-25 (shared PrivateAnswerKey scorer shape):
The shared private-key validator now binds newly persisted answers to their
public choice/statement formats, even if a writer bypasses the trusted backend
preflight. Single-choice must uniquely resolve to an ID or text, multi-select
must select unique existing A-E IDs (Olimpus NONE only with A-D), and OMJ
requires one T/N decision per a/b/c. Numeric and open reasoning still need
independent mathematical verification. No schema v1, persisted history,
Firestore/Room, Rules, dependency or private-source migration. Focused native
Node 22 guard tests 4/4 PASS, isolated V8 full contract 16/16 PASS; the full
native suites/Emulator, verified npm lockfile, Auth/App Check/Vertex, IAM,
billing, TTL, monitoring and client acceptance remain open. Actions skipped.
Entire WP-07: PARTIAL.


Checkpoint 2026-10-25 (shared PrivateAnswerKey readable fields):
The final shared `assertPrivateAnswerKey` guard now rejects invisible-only
correctAnswer/solution/rubric and unreadable or bidi-controlled distractor
explanations before a backend writer can persist them. This matches the
existing dependency-free shared visible-text policy while keeping post-test
solutions separate from active PublicTest. No v1 schema/Firestore/Room/Rules,
SDK dependencies or Sources are changed. Baseline acceptance was reproduced;
six focused candidate cases in isolated V8 PASS; native shared guard focus
2/2 PASS on a SHA-matched file. New shared integrated regression tests are
committed but not run natively. Full shared/backend npm tests, trusted
lockfile, Firebase Admin Emulator, IAM/billing/TTL/monitoring, Auth/App
Check/Vertex, controlled deploy and clients remain open; Actions skipped.
Entire WP-07: PARTIAL.

Checkpoint 2026-10-25 (readable blind-verifier reasoning):
Both Gemini's verifier adapter and the trusted core now require readable
independent `reasoning`, rejecting invisible-only or control/bidi-marked
output before a new answer key can be saved. The model never receives the
private key. Old acceptance reproduced in isolated JS V8; five focused
new-function cases per layer PASS. Integration regressions added but not
run natively; the whole WP-07 remains PARTIAL. npm registry DNS EAI_AGAIN,
verified backend lockfile, full native tests, Firestore Emulator, IAM/billing,
TTL, monitoring, real Auth/App Check/Vertex, controlled deploy and Android/WWW
acceptance remain unresolved. Actions skipped because the quota is exhausted.

Checkpoint 2026-10-25 (blind independent answer agreement): backend
verifier compares the resolved single-choice option, unordered multi-choice
A-E selections (Olimpus NONE only with four A-D options), and per-ID a/b/c
OMJ T/N decisions. The independent model still receives only PublicTest.
Real disagreements and malformed keys are rejected; no changes to stored v1
keys, schema, rules, Room or dependency versions. New dependency-free
native Node 22 tests: 4/4 PASS, source/test syntax 2/2 PASS with SHA-matched
GitHub files. Integrated core regressions committed but not natively run.
Full backend/shared, verified npm lockfile, Firestore Admin Emulator, live
Auth/App Check/Vertex, Android/WWW, cloud TTL/monitoring, IAM/billing and
deploy remain outstanding. WP-07 PARTIAL; Actions intentionally skipped.

Checkpoint 2026-10-25 (canonical option/statement IDs):
Both trusted core and Gemini now reject new alternatives whose IDs collide
under NFKC/trim/case normalization or carry hidden/control marks, before paid
independent verification. Applies to choices and true/false statements only
during new generation; no persisted schema, Room or Firestore Rules migration.
Node 22 native focused guard tests 4/4 PASS; full backend/SDK/Emulator and
integration regressions still require execution. Verified backend lockfile,
Auth/App Check, Vertex IAM/billing, TTL, monitoring and client acceptance
remain open. WP-07 PARTIAL; Actions intentionally skipped.


Checkpoint 2026-10-25 (single-choice answer-key coherence): Gemini and trusted
core now require a newly generated single-choice private answer to match exactly
one public option ID or visible text. Invalid/ambiguous answers are rejected
before independent billable verification; other formats and historical v1 keys
remain unchanged. Native isolated helper tests: 7/7 PASS on Node 22.16.0;
integration regressions added but not run natively. npm registry EAI_AGAIN,
verified backend lockfile, full backend/shared, Firebase Emulator/SDK, live
Auth/App Check/Vertex, deployment and Android/WWW evidence remain open.
WP-07 stays PARTIAL; Actions intentionally skipped (exhausted quota).


Checkpoint 2026-10-25 (invisible-only public headings/prompts):
`hasSafeStudentVisibleText` now rejects generated public strings whose
only non-whitespace characters are Unicode default-ignorables, e.g. U+200B.
This closes an empty-rendered prompt/title/instruction gap without changing
persisted v1 schemas or source publication policy; Gemini and generator core
already share this gate. Native Node 22.16.0: 13/13 focused unit tests PASS,
two syntax checks PASS on SHA-matched branch files. Full native backend,
verified npm lockfile, Firebase Emulator/SDK, live Auth/App Check/Vertex,
deployment and Android/WWW acceptance remain unverified. Actions skipped.
WP-07 remains PARTIAL.


Checkpoint 2026-10-25 (student-visible control marks): the existing
choice/statement C0/C1/DEL/bidirectional-control guard now also covers
approved title/instructions, blueprint labels, prompts and subskills.
The Gemini verifier preflights all public question prompts before billing;
a separate trusted generator core repeats checks for alternate writers.
No schema migration, Sources exposure or new dependencies. Focused native
helper tests 12/12 PASS; integrated native backend and Firebase Emulator,
lockfile, Auth/App Check, Vertex and deployment remain outstanding.
WP-07 remains PARTIAL and Actions are intentionally skipped (quota).


Checkpoint 2026-10-25 (non-rendering answer controls): generation-time
choice/statement guard now rejects C0/C1/DEL non-printing controls and
explicit bidirectional text controls even if all choice signatures differ.
Old main admitted `5<U+0000>` and `5<U+202E>`. It preserves TAB/LF/CR,
Polish text and emoji ZWJ sequences. Native Node 22.16.0 focused helper
suite **10/10 PASS** and syntax checks passed against Git-blob-matched
copies. Full backend with dependencies, npm lockfile, Firestore Emulator,
live Auth/App Check/Vertex, Android/WWW and deployment remain unverified.
WP-07 stays PARTIAL; GitHub Actions skipped (exhausted quota).


Checkpoint 2026-10-24 (invisible answer-option aliases): the shared
Gemini/core generation-time guard now compares choices after removing
Unicode Default_Ignorable_Code_Point marks; it also rejects options whose
canonical visible text becomes empty. The existing NFKC/case/whitespace
deduplication remains in force. This closes a gap where `5` and
`5<U+200B>` passed as separate displayed answers. Native Node 22.16.0
helper tests: 8/8 PASS, and two syntax checks PASS on SHA-matching local
copies. Integrated adapter/core tests, full suite, npm lockfile, Firebase
Emulator, live Auth/App Check/Vertex and deployment are unverified. No
persisted schema, rules, migrations, private Sources or dependency changes.
WP-07 stays PARTIAL; GitHub Actions intentionally skipped.

Checkpoint 2026-10-24 (distinct visible answer choices): generation-time
quality guard now rejects duplicate displayed option or statement texts
after Unicode NFKC, lowercasing and whitespace folding. It is checked by
both trusted core and Gemini writer adapter, preventing ambiguous generated
papers (e.g. A=5, B= ５) even when IDs differ. The persisted PublicTest v1
contract remains backward compatible; no migration of existing tests.
Old adapter accepted the duplicate. Standalone helper: 5/5 native Node
22.16.0 PASS plus syntax checks. Focused V8 checks passed on candidate
core/adapter; integration regressions added but not executed natively.
Full backend suite, verified lockfile, Firebase Emulator, live Vertex,
Auth/App Check and deployment gates remain outstanding. Actions skipped.
WP-07 stays PARTIAL.



Checkpoint 2026-10-24 (Gemini/core tuple parity): PR #85 fixed
delimiter collisions in generator-core, but the Gemini adapter's planner/writer
still joined skill/mechanism/format with a literal pipe. A single imported
tuple-signature helper now prevents this false duplicate at both boundaries,
preserving canonical duplicate detection and without changing contracts,
dependencies or private Sources. Before the change, the current main adapter
rejected the two distinct delimiter-bearing slots. The patched adapter passed
4/4 focused checks in isolated V8 using a model stub; the helper passed
3/3 native Node 22.16.0 tests and syntax checks. The new integrated adapter
regression is committed but not natively run; full backend, Firebase Emulator,
npm lockfile, Auth/App Check, Vertex and production gates remain pending.
WP-07 stays PARTIAL. GitHub Actions intentionally skipped.

Checkpoint 2026-10-24 (invisible ReferenceProfile labels): approved
abstract feature lists and optional distribution keys reject Unicode
`Default_Ignorable_Code_Point` marks. An invisible U+200B suffix or bidi
override U+202E could previously bypass canonical uniqueness and reach
paid AI stages under a falsely distinct feature label. Legitimate accented
or non-Latin labels are still permitted. Targeted native Node 22.16.0
4/4 smoke tests PASS against a Git-blob-identical patched module (including
56 negative variations), and 7/7 committed test callbacks PASS in isolated
V8 only. The complete committed Node suite, dependency lockfile, Firebase
Emulator, live SDKs and manual cloud gates were not executed. No schema
version, Firestore Rules, Room, dependency or Sources change; existing
invalid approved profiles require review/reapproval. WP-07 remains PARTIAL.


Status: **PARTIAL**

Checkpoint 2026-10-24 (canonical feature label uniqueness): approved WP-05
feature lists cannot contain equivalent labels disguised with casing,
whitespace, or Unicode compatibility forms. NFKC + trim + lowercase +
whitespace folding prevents double-counting in each family; exact
list-to-weight-key matching remains required. Previously a profile
with `arithmetic` and `ARITHMETIC` passed preflight. Native Node
22.16.0 focused tests **6/6 PASS** and source/test syntax checks PASS
on byte-identical GitHub blobs. SchemaVersion v1, Room, Rules, Sources,
dependencies and secrets unchanged. Existing invalid profiles must
be reviewed and reapproved. The complete backend suite, verified
backend lockfile, Firebase Emulator, Auth/App Check, real Gemini and
production acceptance are still pending; Actions intentionally skipped.
WP-07 remains PARTIAL.

Checkpoint 2026-10-24 (reference distribution coherence): approved
WP-05 `features` must use exactly easy/medium/hard frequencies summing
to 1 within six-decimal rounding tolerance; optional weighted maps must
match each declared feature label precisely, with no duplicate labels.
This prevents unreviewed or malformed aggregate labels from entering
the paid Gemini model context. No schemaVersion bump: server-side
quality gate for approved v1 reference profiles, with correction and
reapproval required for inconsistent existing documents. Native
Node.js 22.16.0 tests: **5/5 PASS** and two `node --check` PASS on files
whose Git blob SHAs matched the tested copies. Full backend/npm lockfile,
Admin SDK/Emulator, real Auth/App Check/Vertex and client E2E remain
unverified; Actions skipped due quota. WP-07 remains PARTIAL.

Checkpoint 2026-10-24 (ReferenceProfile v1 features preflight): backend odrzuca
zatwierdzone profile o dodatkowych lub błędnie typowanych rodzinach `features`
zanim model otrzyma ich treść. Zgodność z istniejącym schematem v1;
brak zmiany wersji danych. Natywnie wykonano 3/3 testy samego walidatora;
pełne testy Node/SDK/Emulator i wdrożenie nadal pozostają otwarte.

Checkpoint 2026-10-24 (visual answer aliases): Runtime PublicTest
validation and Gemini model boundaries now reject answer-like names such as
`visual.answer`, `correct_option`, `correctIndex`, `isCorrect`,
`solutionText`, including normalized variants. An answer hint inside
visual metadata previously passed to the independent verifier.
Three added regression callbacks passed in an isolated V8 harness
(16/16 field aliases, writer output rejection and verifier zero-call
preflight), but the full Node suite, installed SDK, Firestore Emulator,
live provider and device acceptance have **not** been run. Ordinary
labels may still semantically reveal answers, requiring human review.
No schemaVersion bump, dependency change, Firestore Rules or Room migration.
WP-07 remains PARTIAL pending verified lockfile, integration tests and
manual cloud acceptance.


Checkpoint 2026-10-24 (additive maximum scoring): approved
Firestore `policy` is checked before any paid Gemini stage for a
positive, finite and bounded maximum equal to `startPoints + sum(points)`,
with 1e-7 tolerance for fractional arithmetic. Rejecting zero or
inconsistent point totals prevents incoherent percentages and rankings.
Six dependency-free Node unit tests were run natively (6/6 PASS);
two generator-core integration regressions remain unexecuted natively.
No public schema or existing contest penalty rules changed, and
WP-07 remains PARTIAL pending lockfile, full suite, emulator and live gates.

Checkpoint 2026-10-24 (autorytatywny lease read): zaufany port Firestore
`jobs.isActive` weryfikuje owner/fingerprint/token/status/termin dzierżawy
przez odczyt dokumentu przed kolejnym wywołaniem modelu, w tym między
partiami Gemini verifier. Nieudany odczyt lub wygasły/przejęty lease
zatrzymuje płatne wywołania, bez zapisu prywatnych odpowiedzi.
Obecny heartbeat i końcowe fencing pozostają. Jest to zabezpieczenie
częściowe; nie stanowi dowodu wykonania rzeczywistych transakcji
w Firebase Emulator. Weryfikacja izolowana V8: 5/5 kontroli rdzenia
i 5/5 metod portu PASS; brak natywnych testów Node/SDK/emulatora,
zweryfikowanego backend lockfile i odbioru kosztów dodatkowych odczytów.
WP-07 pozostaje PARTIAL.


Checkpoint (2026-10-24): Gemini verifier dzieli dluzsze PublicTest po calych
pytaniach na maksymalnie osiem wywolan do 40 000 znakow kazde. Weryfikuje
caly publiczny payload pod katem prywatnych pol przed pierwszym wywolaniem;
negatywna partia przerywa dalsza weryfikacje. Krótkie arkusze pozostaja
jednowywolaniowe. Jest to podpakiet WP-07 PARTIAL, a nie dowod dzialania
prawdziwego Gemini: 24/24 callbackow testowych w izolowanym V8, brak natywnego Node,
SDK, Firebase Emulator, lockfile i bramek manualnych. Potencjalny wzrost
liczby platnych wywolan wymaga odrebnego zaakceptowania kosztow. Nie zmieniono
PublicTest/PrivateAnswerKey ani praw dostepu.


Checkpoint 2026-10-24 (identifier typing): the shared request guard now
rejects non-string requestId/contestId before regex matching. Numeric request
IDs could previously pass JavaScript coercion despite violating the v1 JSON
Schema. Affected Callable requests fail before generator invocation. Native
Node/SDK/Emulator acceptance and the backend lockfile remain outstanding.

Checkpoint 2026-10-24: PublicTest v1 ma sumaryczny limit 600 000 bajtów
UTF-8 przed weryfikatorem i zapisem Firestore. Per-pytanie limity
wcześniej pozwalały na dokumenty przekraczające 1 MiB, co mogło
powodować niedziałające transakcje i kosztowne retry. Dodano regresje
shared, generatora oraz portu Firestore. Native Node i Emulator
nieuruchomione; lockfile oraz ręczne bramki pozostają otwarte.


Cel: przenieść generowanie uprzywilejowane z klienta do wspólnego backendu.

Już istnieje: wieloetapowy `GeminiExamService` po stronie Androida.

Do wykonania: `backend/`, pipeline blueprint/generation/validation/verification, pobranie referenceProfile, zapis testu według kontraktu, kontrolowany fallback.

Kryteria akceptacji:
- backend generuje test zgodny z profilem,
- klient nie potrzebuje dostępu do prywatnych źródeł,
- brak sekretów w repo.

Zależności: WP-06.

Evidence (fundament objęty PR #47): `backend/src/generation-core.mjs`, `backend/src/firestore-ports.mjs`, `backend/src/callable-boundary.mjs`, wspólny kontrakt WP-06, testy i `backend/README.md`. Node.js 22.16.0 dnia 2026-10-19: `node --test backend/test/*.test.mjs` **19/19 PASS** (5 generator, 6 transakcyjny symulator Firestore, 8 syntetyczne zdarzenia Callable); `node --check` PASS. Siedem blob SHA lokalnie testowanych plików zgodnych z gałęzią. Firebase Emulator, produkcyjne Auth/App Check, Firebase Admin SDK/Gemini, abuse limits, wdrożenie i Android/WWW nie zostały wykonane. To tylko fundament, nie zintegrowany backend; WP-07 pozostaje PARTIAL także po merge.

Dodatkowy podpakiet WP-07 (limit godzinowy, gałąź `feature/wp-07-atomic-hourly-quota-20261019`): `backend/src/firestore-ports.mjs` nalicza atomowo nowe zlecenia na identyfikator właściciela i godzinę UTC (domyślnie 8, konfigurowalny pułap 1–240). Idempotentny replay, konflikt parametrów i odzyskanie wygasłego lease nie naliczają dodatkowego zlecenia. Po przekroczeniu limitu serwis zwraca kontraktowe `RATE_LIMITED` z `retryAfterSeconds` przed wywołaniem AI; zapis w `generationQuotaHours` jest dostępny tylko backendowi dzięki domyślnej odmowie w Firestore Rules. Szczegóły: `backend/QUOTA_WP07.md`.

Dowody ograniczone: na gałęzi znajdują się 27 przypadków Node (6 generator, 13 Firestore na symulatorze, 8 Callable na syntetycznych zdarzeniach); siedem dodatkowych przypadków quota uzyskało wcześniej 7/7 PASS w lokalnym teście z symulatorem z dnia 2026-10-21. W bieżącej kontroli wykonano 19/19 kontroli statycznych kodu, kontraktu i reguł; nie uruchomiono pełnych 27 testów Node na aktualnym checkout, Firebase Emulator, Admin SDK, prawdziwego Auth/App Check ani Gemini. Actions celowo pominięto z powodu limitu. Podpakiet może zostać scalony oddzielnie, lecz cały WP-07 pozostaje PARTIAL do integracji i testów live. Dalsze zależności: Admin SDK i Callable z uwierzytelnieniem/App Check, rzeczywisty adapter Gemini, retencja TTL i alertowanie, emulatorowa weryfikacja transakcji, wdrożenie, Android/WWW. Nie twierdzić, że manualne dowody zostały wykonane.


---

#### WP-07: retencja godzinowych liczników generowania (samodzielny podpakiet)

Zaufany port Firestore zapisuje pole `expiresAt` w `generationQuotaHours` jako natywną datę przekazywaną do Firestore Admin SDK (Timestamp). Termin jest niezmienny: koniec godziny UTC plus 72 godziny. Przyrost licznika uzupełnia to pole także w starszym dokumencie z aktywnej godziny. Retry, odzyskanie wygasłego lease i rate-limit nie przedłużają retencji. Nowe testy obejmują deterministyczny czas wygaśnięcia oraz scenariusze transakcyjne na symulatorze Firestore; nie stanowią dowodu działania Firebase Emulator ani środowiska produkcyjnego.

Wdrożenie wymaga osobnej, ręcznej konfiguracji polityki Firestore TTL dla `generationQuotaHours.expiresAt`, weryfikacji starszych rekordów i zatwierdzonej procedury ich ewentualnego sprzątania. Usunięcie po TTL jest asynchroniczne. Podpakiet nie modyfikuje publicznych kontraktów, Room, Security Rules, materiałów Sources ani danych uczniów. Cały WP-07 pozostaje **PARTIAL**: nadal potrzebne są adaptery Firebase Admin SDK / Callable Auth i App Check / Gemini, monitoring nadużyć, testy emulatorowe i end-to-end, wdrożenie oraz potwierdzenia manualne. GitHub Actions są pomijane do odwołania ze względu na limit.

---

#### WP-07: Firebase Functions v2 Callable / Admin SDK adapter (samodzielny podpakiet)

W `backend/src/firebase-v2-adapter.mjs` przygotowano połączenie dotychczasowych zaufanych portów Firestore i generatora z transportem `firebase-functions/v2/https.onCall`, wymuszając `enforceAppCheck: true`. Weryfikowana przez Firebase tożsamość konta i App Check pochodzą wyłącznie z kontekstu Callable; błędne lub podrobione pola wejściowe są odrzucane, a wyjątki nie ujawniają danych wewnętrznych. `backend/src/firebase-runtime.mjs` udostępnia fabrykę opartą na prawdziwych importach Admin SDK i Functions v2, wymagającą dostarczenia zaufanych adapterów planowania, pisania i niezależnej weryfikacji. Pakiet nie eksportuje jeszcze wdrażalnej funkcji, nie dodaje sekretów i nie zmienia reguł ani schematów.

Testy adaptera: 8/8 PASS na Node 22.16.0 przy użyciu atrap zależności; kontrola składni nowych modułów PASS. Wciąż nie przeprowadzono testów z zainstalowanymi Firebase SDK, całego backendu, Emulator Suite, rzeczywistego Auth/App Check ani AI. Brak gotowych adapterów Gemini, testów live, deployu, monitoringu i zatwierdzonych bramek ręcznych. Nie oznaczać WP-07 DONE. Actions pominięte zgodnie z limitem konta.

#### WP-07: Gemini model ports / optional Vertex ADC runtime (2026-10-23)

Status całego WP-07: **PARTIAL**. Dostarczono serwerowe porty planner/writer/verifier na `@google/genai` z kontrolą JSON, dopasowaniem liczby zadań i identyfikatorów, blokadą prywatnych pól w promptach, budżetem wejścia i niezależną, pozbawioną answer key weryfikacją. Bezpieczny dobór modeli: BASIC Lite/Lite/Lite, ADVANCED Lite/Lite/Flash, OMJ Flash/Flash/Flash. Każdy arkusz używa 3 wywołań modelu przed ewentualnym retry; to nie jest stary 2-call Android. Funkcja serwerowa jest nadal niewyeksportowana i niewdrożona.

Opcjonalna fabryka Vertex AI wymaga jawnego projektu/regionu, ADC, właściwego IAM, aktywowanej usługi i świadomej zgody na koszty. Nie zmieniono automatycznie obecnej konfiguracji Gemini Developer API w Androidzie/WWW. `@google/genai` 2.30.0 jest przypięte w backend, lecz instalacja i lockfile wymagają osobnej weryfikacji. Lokalne testy mockowanego transportu: 11/11 PASS; Node syntax PASS. **Brak** testu realnego SDK/Vertex, Firebase Emulator, zdalnego App Check/Auth, produkcyjnej jakości matematycznej, testów Android/WWW i wdrożenia. Monitoring nadużyć, TTL w projekcie i manualne zatwierdzenie billing/IAM pozostają otwarte. Actions pominięte z powodu limitu.

#### WP-07: Firestore Admin SDK Emulator Suite (2026-10-23)

Zestaw pięciu testów w `backend/emulator-tests/firestore-admin.test.mjs` sprawdza docelowe transakcje prawdziwego `firebase-admin` na lokalnym Firestore Emulator, przy kontrolowanym `demo-matkonkurs-backend` i loopback, bez możliwości przypadkowego uruchomienia na produkcji. Zakres: współbieżność quota, idempotencja/lease fencing, Timestamp TTL, separacja właścicieli, prywatny answer key i odmowa dla uszkodzonego licznika. To wydzielony, niewdrożeniowy podpakiet testowy; nie zmienia publicznego API ani kontraktów. W tym cyklu `node --check` PASS, ale **testy emulatorowe nie zostały uruchomione** ze względu na brak zainstalowanych SDK/lockfile/emulatora. Wciąż potrzebne rzeczywiste uruchomienie, Auth/App Check, instalacja zależności, monitoring i manualne odbiory środowiska. Szczegóły `backend/EMULATOR_WP07.md`. Cały WP-07: **PARTIAL**.

#### WP-07: ochrona metadanych wizualnych PublicTest (2026-10-23)

Status całego WP-07: **PARTIAL**. Zagnieżdżony `visual` wygenerowany przez
Gemini jest ponownie walidowany przed zbudowaniem publicznego testu. Wspólny
walidator PublicTest odrzuca dodatkowo identyfikatory właściciela i ucznia,
metadane Sources oraz poświadczenia nawet przy alternatywnym writer porcie.
Dodano regresje dla niebezpiecznych pól, zbyt dużych struktur i poprawnego
diagramu liczbowego. To jest wzmocnienie istniejącej granicy prywatności
bez zmiany `schemaVersion`; nie wdraża backendu.

Kontrole kandydata: **15/15 PASS** w izolowanym evaluatorze JavaScript V8
na zmodyfikowanych treściach modułów i istniejących fixture'ach. Nie uruchomiono
natywnie nowych plików `node --test`, pełnego backendu, instalacji SDK, emulatora,
Vertex ani Actions (limit). DNS rejestru npm nadal niedostępny; lockfile brak.
Manualne evidence WP-07 (IAM/billing/App Check, TTL, monitoring, E2E, deploy)
pozostaje do wykonania.

#### WP-07: wspólna granica rozmiaru metadanych wizualnych (2026-10-23)

Podpakiet ogranicza wielkość oraz głębokość metadanych graficznych w
wspólnym walidatorze PublicTest, niezależnie od konkretnego portu Gemini.
Wymusza limity per grafika (512 węzłów, 20 000 jednostek UTF-16, głębokość 18,
100 pól na obiekt, 100 elementów na tablicę i 8192 znaków na ciąg), skończone
liczby i zakaz prywatnych pól. Nie zmienia kontraktowego schemaVersion 1.0,
Room, Firestore Rules ani publicznych danych Sources. Dodano regresje warstwy
shared i generatora backendowego dla alternatywnego portu writer.

Kontrola kandydata: 13/13 skupionych prób wykonania rzeczywistego źródła
JavaScript w izolowanym silniku V8 PASS. Nie wykonano nowo zapisanych testów
Node, pełnej suity backendu, emulatorów ani realnych SDK; npm registry jest
niedostępne przez DNS i nie można rzetelnie wytworzyć/zweryfikować lockfile.
GitHub Actions celowo pominięte. Stan całego WP-07: **PARTIAL**.
Nadal wymagane: instalacja zweryfikowanych zależności i lockfile, testy Node
i Firebase Emulator, rzeczywiste Auth/App Check, Vertex/IAM/billing,
Firestore TTL, monitoring, kontrolowany deploy i odbiór Android/WWW.

---

#### WP-07: idempotentne ponowienie po 429 dostawcy AI (2026-10-23)

Stan całego WP-07: **PARTIAL**. Zmiana `backend/src/generation-core.mjs`
nie utrwala błędu `RATE_LIMITED` zgłoszonego przez model w stanie
`generationJobs.status=done`. Po wygaśnięciu istniejącego lease to samo
`requestId` może wznowić próbę bez nowej opłaty w limicie godzinowym;
wczesny retry nadal otrzymuje `TEMPORARILY_UNAVAILABLE`.
Odrębny, przedrezerwacyjny limit godzinowy Firestore zachowuje swoje zasady.

Sprawdzenie na rzeczywistych treściach JS ze zmodyfikowanym modułem:
**9/9** przypadków w izolowanym V8 PASS (siedem istniejących i dwa nowe),
z atrapą kryptograficznego fingerprintu i `structuredClone`.
**Nie uruchomiono natywnego Node, pełnej suity backend, Emulator Suite,
rzeczywistych SDK ani Actions**. Lockfile zależności nadal niezweryfikowany
(brak DNS npm). No client contract, schema, Firestore Rules, Room, Sources/PDF,
secret, release or deployment changes. Manualne gate'y WP-07 bez zmian:
Firebase TTL, Vertex IAM/koszty, App Check/Auth, alerty i testy E2E.

#### WP-07: niemodyfikowalne trasy Gemini i minimalny model weryfikatora (2026-10-23)

Status całego WP-07: **PARTIAL**. Zatwierdzona konfiguracja
`planner/writer/verifier` jest snapshotowana i zamrażana przy utworzeniu
portów, więc późniejsze modyfikacje obiektu przekazanego jako `routes`
nie zmienią wysyłanego modelu. Dla klasy Advanced nie wolno podmienić
weryfikatora Flash na Lite; dla OMJ/olympiad Flash obowiązuje we wszystkich
trzech krokach. Domyślna polityka doboru modeli pozostaje identyczna.
Dwa nowe testy regresyjne opisują obie granice.

Kontrola 2026-10-23: **15/15** skoncentrowanych scenariuszy Gemini przeszło
w izolowanym JavaScript V8 na treści zmodyfikowanego modułu oraz testów
(13 istniejących + 2 nowe; podstawiony `structuredClone`). Nie jest to
natywny `node --test` ani pełna suita. Nie zainstalowano SDK i
nie zweryfikowano lockfile: rejestr npm pozostaje niedostępny przez DNS.
Nie było uruchomienia Firestore Emulator, Vertex/Gemini live, Auth/App Check,
Android/WWW ani CI Actions (wyczerpany limit). Bez zmian publicznych
schematów, Room, Rules, Sources i sekretów. Dalsze kryteria WP-07 bez zmian.


---

#### WP-07: odporność na asynchroniczne błędy loggera (2026-10-23)

Zakres podpakietu: wywołanie telemetryczne jest nieblokujące, a Promise
odrzucone przez niestandardowy sink są jawnie konsumowane. Przed zmianą
asynchroniczny logger mógł wywołać `unhandledRejection` pomimo istniejącego
`try/catch` dla błędów synchronicznych. Schemat metryk, allowlista,
brak identyfikatorów uczniów/użytkowników i prywatny answer key bez zmian.
Dodano dwa testy regresyjne. Node.js 22.16.0: **7/7 PASS** w natywnym
`node --test` skoncentrowanym na module, `node --check` PASS; źródła
testowane lokalnie zgodne z Git blob SHA zapisanymi na gałęzi.
Nie wykonano pełnej suity backendu, emulatora ani testów live SDK.
WP-07 nadal **PARTIAL**; pozostałe bramki z ROADMAP bez zmian.

---

#### WP-07: preflight zatwierdzonych referenceProfiles i punktacji (2026-10-24)

Status całego WP-07: **PARTIAL**. Przed wywołaniem AI generator
waliduje również pozornie zatwierdzoną konfigurację profilu i scoringu:
formaty PublicTest v1, unikalność formatów, nazwę punktacji, ograniczony
tytuł, czas, instrukcje, punkty względem maxPoints i opcjonalną wersję
rubryki. Niespójna konfiguracja kończy się bez wywołań modelu jako
`PROFILE_UNSUPPORTED`; prawidłowe profile nadal mogą generować arkusze.
12 scenariuszy wcześniej uruchamiało model, a po poprawce nie uruchamia
żadnego. 16/16 callbacków testu generatora PASS tylko w izolowanym
JS V8 z atrapami Node/portów; brak natywnego Node, Firebase Emulator,
zweryfikowanego lockfile, prawdziwego SDK i manualnych akceptacji.
Bez zmian architektury, schematów, prywatności i wdrożeń.

---

#### WP-07: limit PrivateAnswerKey przed zapisem (2026-10-24)

Status **PARTIAL**. Runtime i JSON Schema v1 ograniczają poprawność, rozmiar
i liczbę prywatnych odpowiedzi/rubryk/uzasadnień; dodatkowo runtime
wymaga maksymalnie 600 000 bajtów UTF-8 całego klucza. Backend sprawdza
go przed kolejnym wywołaniem AI oraz przed transakcją Firestore.
14/14 skoncentrowanych kontroli V8 PASS (13 błędnych przypadków
przepuszczanych wcześniej). Natywne Node, SDK i Firebase Emulator
nieuruchomione; backend lockfile niezweryfikowany. Brak konfiguracji
produkcji, migracji, zmiany Rules, Room lub Sources. Actions pominięte.

#### WP-07: prywatnościowy monitoring wyników wywołań Callable (podpakiet 2026-10-23)

Status WP-07: **PARTIAL**. Backend dodaje jednokrotne, skończone zdarzenie o wyniku wywołania w `firebase-v2-adapter` przez `generation-telemetry.mjs`. Zdarzenie zawiera tylko wynik i kontrolowany kod; bez identyfikatorów, promptów, danych ucznia, Sources i prywatnego klucza odpowiedzi. Obsługa wyjątków loggera jest bezpieczna. Utworzono testy sanitizacji i integracji granicy Callable oraz procedurę ręcznego uruchomienia metryk logowych i alertów. Node 22.16.0: 5/5 nowych czystych testów telemetrycznych PASS, kontrola składni nowego modułu, testów i zmodyfikowanego adaptera PASS; test integracyjny Callable i pełna suita nieuruchomione. Nie przeprowadzono SDK/emulator/live AI, testów IAM/App Check, nie utworzono log-based metric ani alertu w Cloud Monitoring. Zależności nadal nieinstalowane i brak zweryfikowanego lockfile. Projekt nie wdraża funkcji automatycznie. GitHub Actions pominięte (limit). Szczegóły: `backend/MONITORING_WP07.md`. Dalsze WP-07: lockfile i rzeczywiste testy backend/Firestore/Functions, manualna konfiguracja TTL i alertów, świadome wdrożenie, odbiór Android/WWW. Nie oznaczać DONE.

#### WP-07: recovery of historical provider failures (2026-10-23)

Status: **PARTIAL**. The Admin Firestore port refuses finalization of
retryable errors. An old terminal `RATE_LIMITED` or
`TEMPORARILY_UNAVAILABLE` job can be reclaimed after a lease-length
cooldown with a fresh fenced token, without incrementing the
owner-hour quota. The operation verifies owner, fingerprint, requestId
and timestamp, and leaves successful/permanent jobs unchanged.
Three native tests were added but not run; isolated V8 mock checks
passed 18/18. No schema, Rules, Room, private Sources, deployment or
external configuration changes. npm/lockfile, emulator and Auth/App Check
remain outstanding.

#### WP-07: preflight of untrusted abstract features (2026-10-24)

Status: **PARTIAL**. The trusted core now bounds and checks nested
`referenceProfile.profile.features` before planner invocation for *all* port
implementations. Canonically private keys, huge/deep/cyclic data and nonfinite
numbers are rejected without billed AI calls. Existing public/private
contracts, Firestore/Room schemas, Rules, quota and Sources remain unchanged.
Two committed Node regressions cover invalid metadata and valid nested
features; 10/10 focused probes and 18/18 adapted `generation-core.test.mjs`
callbacks passed in isolated JavaScript V8 with Node substitutes. Native Node,
dependency installation and Emulator Suite were **not run**.
Verified backend lockfile, Firebase/GenAI SDK integration, TTL, Vertex
IAM/billing/region, monitoring, Auth/App Check, controlled deployment and
Android/WWW acceptance are still outstanding. Actions skipped (account quota).

#### WP-07: explicit allowlist for approved scoring-policy metadata (2026-10-24)

Status: **PARTIAL**. The trusted generation core validates approved
`referenceProfile.policy` against the PublicTest v1 scoring-policy field
allowlist before invoking *any* planner port. Previously an unexpected key
containing private source data or identifiers could be forwarded to an
injected planner, even though the Gemini adapter performs a separate check.
Unknown policy extensions now fail closed with sanitized `PROFILE_UNSUPPORTED`;
they are not silently accepted or forwarded. Known optional `rubricVersion`
continues to work. This does not change the schema version, public output,
quota accounting, Firestore Rules, Room or Sources handling.

A differential V8 check reproduced the leak on the previous module.
20/20 generator-core test callbacks then passed on the patched source and
actual shared protocol, using mock Node primitives. Two native Node regression
tests were committed but not executed as `node --test`. Full installed
dependency tests, Firebase Emulator/SDK, Vertex, App Check, TTL, monitoring
and Android/WWW acceptance remain outstanding. GitHub Actions were skipped.

#### WP-07: integrity of private answer-key commits (2026-10-24)

Status WP-07: **PARTIAL**. The shared runtime `assertPrivateAnswerKey` checks
PrivateAnswerKey v1's complete field/type allowlist and binds test ID,
profileVersion, scoringModel and ordered answer IDs to the matching PublicTest.
`backend/src/firestore-ports.mjs` refuses corrupt or extended keys before
the Admin transaction persists either public or private data. No automatic
migration, schema version bump, Room/Rules change, source publication or
secret material. Existing stored documents are not rewritten.

Differential V8 simulation showed three malformed keys were formerly stored.
The candidate passed 15/15 focused V8 assertions and syntactic parsing of
the two production modules; committed Node regressions still require a native
run. No npm lockfile, Firebase Emulator, real SDK/Auth/App Check, Vertex,
TTL configuration, monitoring, deploy or Android/WWW acceptance in this
cycle. Actions skipped due to exhausted quota. NEXT: dependency/lockfile
verification and full native shared/backend/Firestore Emulator suites, then
manual cloud gates. Do not mark WP-07 DONE.

#### WP-07: lease-aware multi-batch independent verification (2026-10-24)

Status: **PARTIAL**. The trusted core now supplies an async lease probe
to the Gemini verifier adapter. After a failed heartbeat renewal, the next
verification batch is cancelled before an additional billable model call.
The callback never crosses the server/model boundary; the existing Firestore
lease-fenced completion transaction remains the final persistence gate.
No contract/schema, Firebase Rules, Room, Android/WWW, Sources or secrets change.

Baseline: two model invocations despite lease loss after the first batch.
Isolated V8 check on the revised module: one model call, two health checks,
sanitized transient failure; a throwing/invalid guard generates no calls.
Three native Node regressions added but not run. Full Node suite, verified npm
lockfile, Firebase Emulator, real SDK, Auth/App Check, Vertex cost and IAM,
TTL/monitoring, deployment and Android/WWW acceptance remain outstanding.
Actions intentionally skipped due to quota.

### WP-07 checkpoint — readable private answer explanations (2026-10-25)

Status: **PARTIAL**. Generation-only protection now rejects private answer
keys with invisible-only or direction-control-tainted answer/solution/rubric/
distractor explanation in both the Gemini adapter and the trusted generator
core. This ensures explanations shown after completion are readable, without
leaking them during an active test or changing historical v1 keys.

Executed: native Node.js 22.16.0 focused test 2/2 PASS, 2 syntax checks
PASS, with the existing visible-choice guard matched to its GitHub blob SHA.
Adapter/core regression tests added but not executed natively. Full installed
backend/shared tests and Firestore Admin Emulator remain blocked by npm DNS
`EAI_AGAIN`; IAM/billing/Vertex, TTL, monitoring, App Check, deploy and
client evidence remain manual. GitHub Actions intentionally skipped.
NEXT: resolve verified dependencies and execute full tests before deployment.

#### WP-07: offline dependency lockfile structural gate (2026-10-25)

Standalone dependency-preflight subpackage: backend/scripts/check-lockfile.mjs
and backend/test/check-lockfile.test.mjs. Native Node 22.16.0: 6/6 tests
PASS and 2/2 syntax checks PASS on the prepared source; no real registry
access or npm install was performed. Requires exact backend direct dependency
pins, lockfile v3, registry HTTPS source and SHA-512 integrity metadata.
This is NOT an npm ci replacement: the actual backend/package-lock.json is
still missing because registry DNS returns EAI_AGAIN. No new packages or
dependency versions, schema, DB, Rules, Sources or secrets. WP-07 PARTIAL;
next audited npm lockfile, npm ci, full suites and Firebase Admin Emulator,
then IAM/billing/TTL/monitoring, Auth/App Check/Vertex and client acceptance.
GitHub Actions intentionally skipped.



---

# Archiwum wpisów WP-07 z `backend/README.md` (59 sekcji, przeniesione 2026-11-02)

### WP-07 — normalized approved answerFormat weights (PARTIAL, 2026-10-28)

A WP-05 reference source question has exactly one answer format. When an approved reference profile supplies optional featureDistributions, its answerFormats weights now must be nonempty and total 1 within six-decimal aggregation rounding. Other label families can be multi-label and are not mass-normalized. No persisted schema, Firebase rules, dependency or client changes. Invalid approved records require human remediation, not automatic rewriting.

Actual Node 22.16.0 regression on SHA-matched reconstructed source: 1/3 PASS before, 3/3 PASS after, 2/2 syntax checks. Entire offline matrix, backend npm lockfile/install, Firebase emulators, live Gemini/Auth/App Check and Android/WWW device acceptance not run. Actions intentionally skipped; entire WP-07 remains PARTIAL.

---

### WP-07 — guarded quota retry hint (PARTIAL, 2026-10-27)

A rate-limited Firestore claim may contain an advisory retryAfterSeconds.
The generator now reads this own adapter field only once inside a guarded
helper, and uses the existing 3600-second conservative fallback when absent,
malformed, inherited, throwing or revoked. No raw SDK errors reach callers;
no model call or job finalization follows a rate-limited claim. A valid
1..3600 integer keeps its original behavior. This does not change quota
transactions, Firebase rules, schema, dependencies, Room or private Sources.

Node 22.16.0: 7/7 isolated claim-state native tests PASS, including three
new rate-limit cases; 2/2 syntax checks PASS. Generator integration
regression is committed but full-checkout tests were not run. Missing:
trusted backend/package-lock.json, npm ci, Firebase Admin/Rules Emulator,
IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW
acceptance and production deployment. Actions intentionally skipped (quota).
Whole WP-07 remains PARTIAL. NEXT: full offline suite on checkout, reviewed
lockfile, controlled installs/emulators and manual gates.

---

### WP-07 — valid claim token before generation (PARTIAL, 2026-10-27)

Generation now requires a validated, once-read leaseId from the
authoritative Firestore claim. The lease-probe unit test suite passed
9/9 on locally reconstructed files; full integration and Firebase
Emulator tests, npm ci, backend lockfile review and live acceptance
remain outstanding. Actions were not triggered. Details:
LEASE_CLAIM_WP07.md.

---

### WP-07 — rejestrowe pochodzenie root npm lockfile (PARTIAL, 2026-10-26)

Root preflight sprawdza obecnie 762 wpisy zaleznosci Firebase tooling,
kanoniczne `registry.npmjs.org`, `sha512` i cztery jawne aliasy npm.
Weryfikacja aktualnego root lockfile oraz 7/7 sond V8 PASS.
Brak natywnych testow na pelnym checkoutcie, backend lockfile, `npm ci`,
emulatorow oraz odbioru IAM/billing/TTL/App Check/Vertex/Android/WWW.
Szczegoly: `ROOT_INSTALL_PREFLIGHT_WP07.md`.

---

### WP-07 — root npm ci preflight (PARTIAL, 2026-10-26)

Przed root `npm ci` narzędzie `tools/verify-wp07-local.mjs`
wykonuje teraz `node tools/check-root-install-surface.mjs`:
porównuje bezpośrednie root devDependencies z lockfile v3 i odmawia
shadow `npm-shrinkwrap.json`/`.npmrc`, niezatwierdzonych polityk i
skryptów lifecycle. Nie zastępuje osobnego backend lockfile ani audytu
paczek. Zmiany zostały uruchomione w odtworzonym podzbiorze:
Node 22.16.0, **19/19 PASS** tool tests, **6/6 PASS** składnia.
Nie uruchomiono pełnego checkoutu, npm ci, emulatora lub usług live.
WP-07 **PARTIAL**, Actions pominięte.
Szczegóły: [ROOT_INSTALL_PREFLIGHT_WP07.md](ROOT_INSTALL_PREFLIGHT_WP07.md).

---

### WP-07 — powtarzalny lokalny odbiór (PARTIAL, 2026-10-26)

Pełna instrukcja: [LOCAL_ACCEPTANCE_WP07.md](LOCAL_ACCEPTANCE_WP07.md).
Na checkoutcie `main` użyj `node tools/verify-wp07-local.mjs --offline`;
uruchamia istniejącą macierz Node bez zewnętrznych paczek. Tryb
`node tools/verify-wp07-local.mjs --full --reviewed-lockfiles`
wolno uruchomić **dopiero po rzeczywistym przeglądzie** root i backend
lockfile; kontroluje `npm ci`, testy shared/backend, Firebase Admin Emulator
i reguły Firestore wyłącznie w lokalnych projektach demo. Nie wdraża
chmury i nie zastępuje manualnych bramek. W tym podpakiecie uruchomiono
tylko 6/6 natywnych testów samego nowego runnera i 2/2 kontrole składni
(Node 22.16.0), nie macierz na pełnym checkoutcie. Brak zatwierdzonego
backend lockfile, `npm ci` i emulatorowego evidence. Actions pominięto.
WP-07 pozostaje PARTIAL.

---

### WP-07 — walidacja nazw zależności npm (PARTIAL, 2026-10-26)

Preflight `scripts/check-lockfile.mjs` sprawdza teraz także poprawność
nazw paczek w zależnościach tranzytywnych, direct manifest i ścieżkach
`node_modules`, nie tylko bezpieczne selektory wersji oraz kanoniczne
adresy tarballi. Niedozwolone są względne/absolutne ścieżki, wielokrotne
ukośniki, kodowane separatory i niepoprawne nazwy `@scope/name`.
Zwykłe paczki i historyczne wielkie litery zachowują zgodność.
Testy: 14/14 scenariuszy V8 na rzeczywistej zawartości modułu/testu
(z atrapami API Node), 3/3 natywne Node na odtworzonym helperze,
nie na pełnym checkoutcie. `npm ci`/backend SDK/Emulator pozostają
nieprzetestowane; brak zweryfikowanego lockfile i dostępu do npm.
Szczegóły i NEXT: `ROADMAP.md`. WP-07 PARTIAL.

---

### WP-07 — jawny pakiet testów offline (PARTIAL, 2026-10-26)

Z katalogu głównego: `node tools/run-offline-tests.mjs` albo
`npm run test:offline` (Node >= 22, bez instalacji npm). Narzędzie
wykonuje sześć osobnych kontroli: shared schema, shared unit, backend
unit, source importer unit, statyczny model reguł i regresje runnera.
Brak wymaganych testów, timeout lub proces zakończony błędem powodują
niezerowy wynik; testy emulatora i usług live nie są podmieniane
przez atrapy. Przed wydaniem nadal niezbędne są prawdziwy zaufany lockfile,
`npm ci`, pełne SDK/Emulator i odbiór manualny.

W bieżącym przebiegu wykonano tylko testy samego runnera na sztucznym
repo (Node 22.16.0: 5/5 PASS, 2/2 syntax PASS), nie pełną suitę
rzeczywistego checkoutu. npm registry nadal nie było dostępne; nie
wygenerowano lockfile ani nie uruchomiono Actions. WP-07 PARTIAL.

---

### WP-07: npm resolution and alternate-lock preflight (PARTIAL, 2026-10-26)

The backend structural lockfile check now rejects a sibling
`npm-shrinkwrap.json` before auditing `package-lock.json`; npm ci may
otherwise use the alternate root lock instead of the reviewed one.
Root `overrides`, `workspaces` and `packageExtensions` are explicitly
unreviewed resolution policies and are rejected from both package.json
and root lock metadata. Future policy changes require independent review.

Dependency-free Node 22.16.0 regressions: 4/4 PASS; 2/2 syntax checks
PASS; tested module and test blobs match GitHub SHAs. These checks do
not prove registry authenticity, transitive script safety or actual
package contents. The backend lockfile does not yet exist; npm registry
DNS EAI_AGAIN prevents trusted `npm ci` and full installed-dependency tests.
The existing CLI script itself and full backend/shared suite were not
run natively. Firebase Emulator, live Vertex/Auth/App Check, IAM/billing,
TTL, monitoring, deployment and Android/WWW acceptance remain outstanding.
GitHub Actions intentionally skipped due to account limits. WP-07 PARTIAL.

---

### WP-07: account for Firestore claim time (PARTIAL, 2026-10-26)

The trusted generator starts its 100-second monotonic work budget at
authenticated online request entry, **before** fingerprint generation,
the Firestore job claim and approved profile lookup. Before this fix,
an unexpectedly slow claim could push subsequent paid Gemini calls
dangerously close to the Callable 120-second deadline. After expiry,
a backwards/invalid clock reading or an exception, the budget is
permanently closed. Existing Firestore lease validation is unchanged.
The mechanism cannot interrupt already-running model calls or guarantee
completion below 120 seconds.

Local Node 22.16.0 budget tests: 8/8 PASS; two syntax checks PASS.
Two integrated generation-core regressions were added, not natively run.
Npm remains unavailable (DNS EAI_AGAIN), so there is no verified backend
lockfile, npm ci, full backend/shared suite or real Firebase Emulator
evidence. Live Auth/App Check, Vertex/Gemini, IAM/billing, TTL,
monitoring, deployment and Android/WWW acceptance are outstanding.
Actions skipped due exhausted quota. No SDK/DB/rule migration, child
data, secrets or private Sources/PDF change.

---

### WP-07: stop new paid AI stages before Callable timeout (PARTIAL, 2026-10-26)

Firebase Callable v2 has a 120-second timeout. A long generated paper can
require up to ten writer and eight independent verifier requests in one
attempt. The trusted generator now uses a monotonic 100-second work budget
from the **claimed job**. Before every paid planner/writer/verifier call,
including each batch via the existing lease probe, it stops when the budget
expires. The probe is checked again after any in-flight lease renewal or
Firestore lookup. On expiry it returns a sanitized retryable
`TEMPORARILY_UNAVAILABLE` without finalizing the job or storing an
incomplete paper/private key. The normal Firestore lease remains authoritative.

This prevents **additional** model calls near a timeout; it cannot interrupt
an already-running provider request, guarantee completion within 120 seconds
or certify costs. The standalone budget unit suite ran natively in Node
22.16.0: **6/6 PASS** with two syntax checks. Three generator integration
regressions are committed but **not** run natively; the full backend/shared
suite and Firebase Admin Emulator still require a trusted npm lockfile.
The npm registry was again unavailable (`EAI_AGAIN`). Manual live Vertex
latency/cost, Auth/App Check, IAM/billing, TTL, monitoring and Android/WWW
acceptance remain outstanding. Actions intentionally not run (quota).
No Firestore/Room/schema, dependency versions, child data or Sources change.

---

### WP-07: fail-closed provider error code in generator core (PARTIAL, 2026-10-25)

The trusted generator used to inspect `e?.code` directly in the catch
of planner, writer and verifier. A throwing SDK getter or revoked Proxy could
escape that catch instead of returning a protocol-safe response. The new
`readTransientGeneratorCode` only reads `code` once inside a guard, accepts
two known sanitized retry codes and otherwise preserves the existing bounded
retry and `GENERATION_FAILED` behavior. No provider diagnostics are returned.

Native Node 22.16.0: 10/10 tests PASS (3 new + 7 existing provider
classifier tests), 3/3 syntax checks PASS, Git blob SHAs match the tested
sources; original failure reproduced. Six generator-core integration regressions
committed but **not run**. No full suite, npm install, Firebase SDK/Emulator,
live Auth/App Check/Vertex, Android/WWW, deployment, or lockfile acceptance
(npm DNS `EAI_AGAIN`). Actions intentionally skipped. WP-07 PARTIAL.

---

### WP-07: fail-closed Callable SDK exception metadata (PARTIAL, 2026-10-25)

Firebase Functions v2's final `catch` no longer dereferences untrusted
`error.code` directly. `src/callable-error-code.mjs` protects the
`invalid-argument` distinction against throwing SDK getters and revoked
Proxies; unknown/unreadable codes become sanitized `internal` errors
with only an anonymous `INTERNAL` telemetry outcome. This does not
alter Auth/App Check enforcement or expose raw provider exceptions.

Native Node 22.16.0 unit suite `node --test
backend/test/callable-error-code.test.mjs`: **6/6 PASS**; two syntax
checks PASS, baseline getter crash reproduced. Two Callable adapter
integration regressions committed but **not executed natively**.
No `npm ci`, full backend/shared test suite, Firebase Emulator,
live Firebase SDK/Vertex, deployment or device E2E evidence (npm DNS
`EAI_AGAIN`, no trusted backend lockfile). Actions intentionally skipped.
WP-07 remains PARTIAL.

---

### WP-07: match registry tarballs to lockfile packages (PARTIAL, 2026-10-25)

The offline `check:lockfile` preflight now binds each `packages` entry to
the canonical npm registry tarball for that exact package name and version,
including scoped and nested dependencies. Merely using HTTPS on
`registry.npmjs.org` is no longer enough to pass if a package's archive URL
points to another npm package or version. Correct npm scope-slash escaping
is accepted; an unexpected `name` alias in lock metadata fails closed and
requires manual review rather than silent approval.

Native Node.js 22.16.0: `node --test backend/test/check-lockfile.test.mjs`
**9/9 PASS**; `node --check` on the implementation and test **2/2 PASS**.
The locally executed source and test Git blob SHAs match the committed files.
This is only a structural check. It does not prove genuine registry content,
package integrity, transitive closure, install-script safety or lack of
vulnerabilities. No trusted `backend/package-lock.json` exists yet; npm
registry DNS still fails with `EAI_AGAIN`, so `npm ci`, full test suites,
Firestore Emulator and production acceptance have not been run. Do not use
this as deploy evidence. Actions intentionally skipped (quota).
WP-07 remains PARTIAL.

---

### WP-07: offline backend lockfile structural audit (PARTIAL, 2026-10-25)

`npm --prefix backend run check:lockfile` now checks lockfile v3 against
exact direct dependency pins, enforces registry HTTPS URLs and SHA-512
metadata, and rejects local links and non-registry tarballs. It performs no
network requests and does not install dependencies. Six native tests pass
on Node 22.16.0; both new modules pass `node --check`.
This is a metadata shape audit, **not** cryptographic tarball validation,
`npm ci`, vulnerability scanning, Firebase SDK or Emulator evidence.

As of this change, `backend/package-lock.json` is still absent and
`npm ping` fails DNS `EAI_AGAIN`. Generate and review the lockfile
using an authorized npm registry before deployment, run
`npm --prefix backend run check:lockfile` and `npm --prefix backend ci`,
then the full shared/backend test suites and Firebase Admin Emulator.
Do not claim WP-07 DONE or invoke Actions with the exhausted quota.

---

### WP-07: conservative decimal agreement for blind numeric verification (PARTIAL, 2026-10-25)

For `numeric` questions only, independently produced plain decimal answers
are compared without floating-point arithmetic: Polish comma versus dot,
leading and trailing zeros, optional signs and negative zero. This aligns
with the deterministic Android scalar scorer for the supported subset.
Expressions, fractions, units and scientific notation are **not** inferred
to be equivalent; other formats retain strict comparison. The verifier
receives PublicTest only, never the writer's private answer.

Native Node 22.16.0 on SHA-checked restored modules: 8/8 targeted
tests PASS, syntax checks PASS. Full backend/shared suite, SDK,
Firebase Emulator, live Gemini, App Check, clients and deploy NOT run.
The backend lockfile remains unverified (npm EAI_AGAIN); Actions skipped.
No DB migration, dependency upgrade, public source material or secrets.

---

### WP-07: readable independent-verifier reasoning (PARTIAL, 2026-10-25)

Gemini verifier output has to contain a readable `reasoning` value; a
zero-width-only string or a bidi/control mark is not independent mathematical
evidence. Both the adapter and trusted core reject such verification output.
The trusted core applies this check even when a different verifier port is
injected. The independent model still sees only PublicTest, never private keys.
Five isolated V8 cases per layer passed (including the original failure);
the new native integration regressions are committed but **not executed**.
No model-correctness guarantee, data/schema migration, dependency upgrade,
source PDF disclosure or production release is claimed. Full Node/SDK/
Firestore Emulator/live AI/App Check acceptance remains pending.

### WP-07: reject Unicode-spoofed visual field names (PARTIAL, 2026-10-25)

Model-generated visual metadata is student-visible during an active test.
A non-ASCII homoglyph key such as Greek-omicron cοrrectAnswer could look
like a private correctAnswer field while bypassing the ASCII-normalized
forbidden-field check. Both the Gemini adapter and trusted generator core
now reject non-ASCII **field names** anywhere in a newly generated visual
before independent verification. Polish text, emoji and other Unicode in
diagram VALUES remain unchanged. Stored PublicTest v1, private keys,
Firebase/Room, JSON schemas, sources and SDK versions are not migrated.
The existing shared canonical forbidden-field check is still enforced.

Native Node.js 22.16.0: visual-key-guard 3/3 PASS and node --check on
the new helper and test PASS. Existing adapter accepted the spoofed
field in an isolated V8 baseline; regression cases are added to
Gemini/core tests but have not been run natively in this run.
Full backend/shared, Firebase Admin Emulator, Auth/App Check,
Vertex and device acceptance remain outstanding, as does a
verified backend/package-lock.json (npm registry DNS EAI_AGAIN).
Actions intentionally not run (quota). WP-07 remains PARTIAL.

---

### WP-07: readable post-test private explanations (PARTIAL, 2026-10-25)

The newly generated private answer fields (`correctAnswer`, `solution`,
nullable `rubric`, and `distractorReasons` values) are validated through
`src/private-answer-text-guard.mjs` in BOTH the Gemini adapter and the
trusted generator core. Answers or explanations composed only of nonrendering
Unicode marks, or containing prohibited C0/C1/bidi controls, are rejected
before independent billable verification. Existing PrivateAnswerKey v1 data
is not rewritten; active public test data remains separate from solutions.
Valid Polish, multiline explanations, emoji, and a null rubric work as before.

Native Node.js 22.16.0 focused test: **2/2 PASS** and **2/2 syntax checks PASS**.
Existing `visible-choice-guard.mjs` used by the test matches the GitHub
blob SHA. New adapter/core integration regressions are committed but have
NOT been executed natively; full backend/shared, Firebase Admin Emulator,
Auth/App Check, Vertex and client acceptance are still required.
No SDK upgrades, lockfile inventions, source PDFs, secrets, Firestore/Room
migrations or Rules changes. npm registry DNS still returns `EAI_AGAIN`.
GitHub Actions intentionally skipped due to exhausted quota.

### WP-07: semantic agreement of blind verifier answers (PARTIAL, 2026-10-25)

The independent verifier receives only PublicTest (never a private answer key).
Previously the trusted core compared answers as normalized strings: single-choice
writer `A` versus independent solver `5` (the displayed value for A),
multi-choice `A,C` versus `C,A`, and OMJ decisions with reordered statement
IDs were incorrectly marked as mathematical disagreement. This could waste a
second Gemini generation attempt and reject a correct paper.

`src/answer-equivalence.mjs` compares new answers according to existing client
scoring semantics: single-choice resolves to one displayed option, multi-choice
compares unique A-E selections as a set (including Olimpus-only `NONE`), and
OMJ T/N compares decisions by the exact a/b/c statement IDs. A real difference,
ambiguous option match, repeated choice, invalid ID or malformed response
still fails closed. Numeric/text/open responses keep the previous strict
NFKC/whitespace/case comparison; no AI-based mathematical equivalence is
assumed. Persisted v1 keys, Firestore/Room, Security Rules, Sources, client
payload and dependency versions are unchanged.

Native Node.js 22.16.0 on two GitHub SHA-matched new files:
`node --test backend/test/answer-equivalence.test.mjs` **4/4 PASS**;
`node --check` source and test **2/2 PASS**. Generator-core integration
regressions have been committed, but NOT executed natively in this cycle.
No `npm ci`, complete backend/shared suite, Firebase Admin Emulator,
Auth/App Check, live Gemini/Vertex, Android/WWW acceptance or deploy.
Registry DNS `EAI_AGAIN` prevents a verified `backend/package-lock.json`.
GitHub Actions intentionally skipped because the account quota is exhausted.
Entire WP-07 remains PARTIAL.

### WP-07: canonical option and statement IDs (PARTIAL, 2026-10-25)

Newly generated choices and true/false statements use one server-side
`hasDistinctChoiceIds` gate in Gemini and the trusted core. IDs must be
nonempty, free of control and default-ignorable characters, and unique under
NFKC + trim + uppercase. This prevents an ID such as `A` from coexisting
with ` a ` or fullwidth `Ａ` even when the choice texts differ. The
generation-only rule never rewrites old PublicTest v1 data or stored scores.
A bad writer result is rejected before independent billable verification.

Executed: native Node.js 22.16.0 focused helper test 4/4 PASS,
`node --check` on candidate helper/test PASS; baseline accepted aliases.
Committed integration regressions are not claimed as natively executed.
Backend lockfile, full native suites, real Firebase SDK/Firestore Emulator,
Auth/App Check, Vertex/Gemini, IAM/billing/TTL, monitoring, deploy and
Android/WWW acceptance are still outstanding. Actions skipped due to quota.

### WP-07: unambiguous single-choice answer keys (PARTIAL, 2026-10-25)

The Gemini writer and trusted generation core now reject newly generated
single-choice questions whose private correctAnswer cannot be resolved to
exactly one displayed public option ID or text. This catches unavailable
choice IDs and collisions between an option ID and a different option's
visible answer before paying the independent verifier. The existing clients
support both ID and text answers, so valid existing representations remain
accepted. Other formats and historical stored v1 keys are unaffected.

Node.js 22.16.0 isolated helper tests: 8/8 PASS, both node --check PASS.
The imported visible-choice-guard dependency was reconstructed exactly from
main with verified Git blob SHA. Adapter/core integration regressions were
committed, but not run natively. Full backend/shared/npm ci, verified backend
lockfile, Firebase Admin Emulator, live Auth/App Check/Vertex, Android/WWW
and production acceptance are still outstanding (npm EAI_AGAIN).
Actions were intentionally skipped. WP-07 remains PARTIAL.

### WP-07: safe access to provider error metadata (PARTIAL, 2026-10-25)

The provider retry classifier now fails closed when an SDK error has a
throwing status/statusCode/code/cause getter or revoked Proxy. A provider
exception is no longer rethrown while reading retry metadata, so the
adapter retains its sanitized nonretryable `Model request failed`
response. Recognized HTTP/gRPC/transport retries and cause precedence
are unchanged. This is defensive handling of untrusted SDK objects,
not a change to any persisted schema.

Reproduced both failures on byte-matched prior `main` files: new
regressions failed 2/2 before the patch. Node.js 22.16.0 after the patch:
7/7 native targeted tests PASS; both `node --check` PASS. Full native
backend/shared suites, dependency lockfile, Firestore Emulator, Auth/
App Check, live Vertex, Android/WWW and deployment remain outstanding.
npm registry DNS still fails with EAI_AGAIN; GitHub Actions skipped due
to exhausted quota. WP-07 stays PARTIAL.

### WP-07: retry on wrapped GenAI network errors (PARTIAL, 2026-10-25)

The GenAI adapter previously inspected only the top-level status/code.
Node fetch and SDK wrappers can instead throw `TypeError('fetch failed')`
with a transient `cause.code`. The new dependency-free
`src/provider-error-classifier.mjs` recognizes a bounded set of nested
transport, gRPC and HTTP statuses (up to four cause levels), preserves
top-level authentication/argument failures as permanent, rejects cyclic
diagnostics and never exposes provider error messages or credentials.
This allows the existing job lease/retry mechanism to recover from transient
provider failures without storing a terminal generation failure. No schema
or dependency version has changed.

Node.js 22.16.0 native focused tests: **5/5 PASS** and source/test syntax
checks PASS on blob-matched files. An adapter regression was committed but
not run natively in this cycle. The full backend/shared suite, npm lockfile,
real SDK/Firestore Emulator, Auth/App Check, Vertex, Android/WWW and cloud
operations remain unverified. GitHub Actions were deliberately skipped.
WP-07 remains PARTIAL.

### WP-07: invisible-alias blueprint and prompt dedup (PARTIAL, 2026-10-25)

The Gemini planner and trusted backend core now identify slots consistently
after removing Unicode default-ignorable characters in skill/mechanism labels.
The generator also uses the existing answer-choice canonicalization for
deduplicating generated student-visible prompts. Previous behaviour accepted
two otherwise identical tasks differing only by a zero-width mark. The new
quality guard rejects them before the independent billable verifier or private
key persistence; it does not rewrite the public prompt text or historical
PublicTest v1 data. Literal pipe separators in different tuple components
still identify distinct legitimate slots.

Verified with Node.js 22.16.0: **8/8 PASS** targeted native tests on
byte-matched standalone source files (Git blob SHA checked), plus syntax
checks. Actual core logic was exercised in isolated V8 with replacement
ports/protocol: prior main returned an `ok` duplicate paper and invoked the
verifier; the updated branch returned `GENERATION_FAILED` without any
verifier call or private-key write. These are **not** full native integrated
backend tests. Dedicated regression cases were added to backend tests but
were not run natively. Backend npm registry DNS still fails (`EAI_AGAIN`);
no verified lockfile, full SDK/Firestore emulator, live provider, App Check,
device acceptance, deployment or GitHub Actions evidence. WP-07 stays PARTIAL.

### WP-07: reject invisible-only generated public text (PARTIAL, 2026-10-25)

A newly generated prompt, title or instruction consisting exclusively of
Unicode `Default_Ignorable_Code_Point` characters could satisfy the old
`trim()` check while rendering empty to a student. The common
`hasSafeStudentVisibleText` gate now requires nonempty text after the same
canonicalization already used for answer choices. Gemini and the trusted
generator core use this gate; ordinary multiline Polish text and emoji
ZWJ sequences still work. This is a generation-time quality guard only,
not a persisted PublicTest v1 migration.

Native Node.js 22.16.0 on SHA-matched reconstructed branch files:
`node --test test/visible-choice-guard.test.mjs` **13/13 PASS**,
`node --check` on source and test PASS. Previous behavior was reproduced
on the exact main module in isolated V8. The full backend/shared suite,
verified lockfile/npm installation, Firebase Admin SDK emulator, live
Auth/App Check, Vertex, Android/WWW and deployment were not performed.
GitHub Actions intentionally skipped due to quota. WP-07 remains PARTIAL.

### WP-07: non-rendering generated-choice controls (PARTIAL, 2026-10-25)

Generated alternatives were still accepting C0/C1 and DEL non-printing
characters as well as explicit Unicode direction controls (for example
`5<U+0000>` and `5<U+202E>`) when no duplicate answer was present.
The shared dependency-free `src/visible-choice-guard.mjs` now rejects
these characters before Gemini verification or trusted persistence.
TAB/LF/CR are allowed for genuine multiline options; Polish, other writing
systems and emoji joined with ZWJ remain valid. This affects only newly
generated choices/statements and does not rewrite historical PublicTest v1.

The old guard demonstrably admitted these values. Native Node.js 22.16.0
`node --test test/visible-choice-guard.test.mjs`: **10/10 PASS**
(8 existing plus 2 control-character regressions), and `node --check`
on source/test PASS. Reconstructed tested files matched GitHub blob SHAs.
The whole backend/shared dependency suite, audited npm lockfile, Firestore
Emulator, live Firebase Auth/App Check/Vertex and deployment were not run;
GitHub Actions deliberately skipped (quota). WP-07 remains PARTIAL.

### WP-07: invisible-character answer aliases (PARTIAL, 2026-10-24)

The dependency-free `src/visible-choice-guard.mjs` is used by both the
Gemini writer parser and trusted generation core for choice/statement
validation. It compares NFKC/lowercase/whitespace-normalized texts after
discarding Unicode `Default_Ignorable_Code_Point` marks **only in the
signature**. For instance, `5` and `5<U+200B>` count as duplicate options;
a string of only zero-width marks cannot be a valid displayed answer.
Distinct regular Polish, non-Latin and emoji text remains supported.
This is a conservative quality guard for newly generated papers, not a
mutation of existing public tests or a PublicTest v1 migration.

Native focused verification in Node.js 22.16.0:
`node --test backend/test/visible-choice-guard.test.mjs` (8/8 PASS)
and `node --check` on source/test PASS, run from a reconstructed two-file
working copy SHA-matched to GitHub. The previous guard demonstrably let
`5<U+200B>` pass. Full suite, npm lockfile, Firebase Emulator/Admin SDK,
live providers, App Check, device acceptance and deployment are still
unverified; Actions skipped (account limit). WP-07 remains PARTIAL.

### WP-07: visually distinct generated choices (PARTIAL, 2026-10-24)

Separate option IDs are not enough: the Gemini writer previously accepted two
different IDs with the same displayed answer, such as `5` and ` ５ `.
A dependency-free quality guard now rejects canonically duplicate alternative
texts (NFKC/case/whitespace), including repeated true/false statements, both
in the Gemini adapter and the trusted core for alternate writers. Distinct
alternatives remain valid. This is generation-time validation only; historical
PublicTest v1 documents and stored answer keys are not rewritten.

Reproduced the previous acceptance; 5/5 native Node.js 22.16.0 tests on the
standalone helper and syntax checks passed. Targeted V8 function checks passed;
new adapter/core regression tests have been committed but not run natively.
The complete backend suite, package-lock/npm install, Firebase Emulator, live
SDK/Vertex/App Check, deployment and device acceptance remain outstanding.
Actions intentionally skipped (quota). WP-07 remains PARTIAL.

### WP-07 — shared blueprint tuple identity in Gemini and core (PARTIAL, 2026-10-24)

The Gemini planner/writer adapter still joined `skill|mechanism|formatId` with
literal pipes even after PR #85 fixed this collision in the generator core.
Two distinct legitimate tuples could therefore be rejected before reaching the
core. Both layers now import one dependency-free tuple-signature function that
normalizes NFKC, casing and whitespace and JSON-serializes tuple boundaries.
Canonical duplicates remain rejected. No schema, dependencies, Firestore/Room,
rules, secrets or private Sources/PDF have changed.

Reproduced the old adapter rejection on the previous main. In the patched
adapter, four focused cases passed in isolated JS V8 with a mocked model and
private-field dependency. The standalone helper passed 3/3 native Node.js
22.16.0 tests, plus syntax checks; the committed Gemini adapter integration
regression was not run natively. Full backend/shared tests, npm registry and
verified lockfile, real SDK/Firestore Emulator, Auth/App Check, Vertex,
Android/WWW, deployment and Actions remain unverified or intentionally skipped.
WP-07 remains PARTIAL.

### WP-07 — unambiguous blueprint slot signatures (PARTIAL, 2026-10-24)

Previously the core concatenated normalized `skill|mechanism|formatId`. Distinct
approved slot labels containing a literal pipe could produce the same signature
(e.g. `['alpha|beta', 'gamma', 'numeric']` vs.
`['alpha', 'beta|gamma', 'numeric']`), incorrectly rejecting a valid paper
before writer or during construction. Both deduplication sites now serialize
the normalized **tuple** as JSON, preserving component boundaries and all
existing normalization-based duplicate checks.

Reproduced failure on the prior main generator core in isolated JS V8, using
its actual source and stubbed Node/Firestore/GenAI ports: two planning attempts,
zero writer calls, terminal `GENERATION_FAILED`. Patched core: one plan, one
writer, one verifier, two private answers, an answer-free public response,
and `ok`. An integrated Node regression was added but **not run natively**.
No full Node suite, verified backend lockfile, npm ci, Firebase Emulator,
real SDK/Auth/App Check/Vertex, Android/WWW, deploy or Actions were run.
There are no dependency, schema, Firestore/Room, security-rule, secret or
Sources/PDF changes. WP-07 remains PARTIAL.

### WP-07 — repair backend integration fixtures for approved ReferenceProfile (PARTIAL, 2026-10-24)

The stricter approved-profile validator requires all difficulty buckets
`easy`, `medium`, `hard` (including zero-weight buckets), totaling 1.
Three positive test fixtures still used obsolete shapes:
`generation-core.test.mjs` provided only `easy`, its nested-feature
scenario omitted `hard`, and `firestore-ports.test.mjs` supplied empty
`features`. These caused successful paths to return
`PROFILE_UNSUPPORTED`, masking the independent generation/persistence
behaviour those tests were designed to cover. Synthetic fixtures are now
compatible with the current schema. A positive preflight assertion and two
negative distribution cases were added to prevent recurrence. An unrelated
scoring limit regression expecting 1,000,000 to be over an inclusive
1,000,000 ceiling now tests 1,000,001 instead.

Verification: the *unchanged* `backend/src/reference-features.mjs` was
recreated byte-for-byte (Git blob SHA matched) and tested with native Node.js
22.16.0: **5/5 temporary focused assertions PASS**. In addition, **54/54**
callbacks from the two actual amended test files passed in isolated
JavaScript V8 with the current backend/shared module sources and substitute
Node/Firestore primitives (32 generation-core + 22 Firestore-port cases).
The original core success fixture had returned `PROFILE_UNSUPPORTED`
before repair; with valid features it returned an answer-free public test.
The 54 V8 callbacks are *not* native `node --test` and their substitutes
are not the Firebase Admin SDK or a real Firestore transaction emulator.

No verified backend lockfile or installed npm dependencies, complete native
backend/shared suite, Firestore Emulator, live Auth/App Check/Gemini/Vertex,
cloud IAM/TTL/monitoring, Android/WWW checks, deployments or GitHub Actions
were exercised. npm remains unreachable from this container (DNS). Runtime
generator logic, schema versions, Firestore/Room data, rules, secrets, source
PDFs and dependency versions were not changed. WP-07 stays PARTIAL.

NEXT: prepare a reviewed backend lockfile with working npm registry access;
run native `npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test`, and isolated Firestore Emulator integration.
Then complete the separate IAM/billing, TTL, monitoring, App Check, controlled
deployment and client acceptance gates.

### WP-07 — coherence of approved reference feature distributions (PARTIAL, 2026-10-24)

The model boundary now requires the approved difficulty distribution to
contain exactly `easy`, `medium`, `hard` and total 1 (tolerance 0.000002
for six-decimal WP-05 aggregates). Each optional weighted feature map must
use **exactly** the labels declared in its corresponding feature list, and
duplicate list labels are rejected even without weighted maps. This prevents
an approved profile with extra zero-weight, missing or mismatched metadata
from reaching the planner; it does not inspect the meaning of labels.

The public v1 JSON Schema and persisted Firestore/Room versions are unchanged.
These are stronger acceptance rules for **approved WP-05 aggregates**, not
a new wire format. Existing inconsistent approved documents require human
review, correction and reapproval; never silently rewrite source evidence.
`node --check` on the changed module/test and native
`node --test backend/test/reference-features.test.mjs`: **5/5 PASS**
on Node.js 22.16.0, tested files verified by matching Git blob SHAs.
No full backend suite, npm install/lockfile verification, Firebase Emulator,
live Auth/App Check/Gemini, cloud deployment or device E2E was performed.
GitHub Actions intentionally skipped (quota). WP-07 stays PARTIAL.

### WP-07 — strict ReferenceProfile v1 feature preflight (PARTIAL, 2026-10-24)

The backend generator now validates approved abstract `features` against the
actual `shared/contracts/v1/reference-profile.schema.json` family before any
Gemini planner, writer or verifier request. Previously an approved profile with
an unreviewed key such as `features.generationHints`, malformed numeric weights,
or incorrectly typed skill lists could pass the generic size/privacy guard and
be forwarded as model context. The trusted core now requires the five v1
families, allows only optional `featureDistributions` with its four named
maps, verifies finite weights within [0,1], and rejects unexpected fields.
The existing aggregate size, nesting and private-field guards still apply.
Valid WP-05 aggregates and the optional distributions remain supported.
No original Sources content, secrets, Room migration or Firebase Rules changed.

Native Node 22.16.0 validation of the standalone dependency-free module:
`node --check` and `node --test backend/test/reference-features.test.mjs` —
3/3 tests PASS. Five core `pin()` preflight cases passed in isolated V8
with actual generator/scoring/privacy module contents and substituted Node
imports; this is NOT the native complete generation-core suite.
The new integrated generator test was committed but not run natively.
Full backend suite, verified npm lockfile, Firebase Emulator, Auth/App Check,
Vertex, cloud configuration and Android/WWW acceptance remain outstanding.
Actions intentionally skipped (account limit). WP-07 stays PARTIAL.

### WP-07 — visual answer-alias privacy guard (PARTIAL, 2026-10-24)

Untrusted generated graphics could previously embed a plain `answer` or
`correctChoice` field even though `correctAnswer` was forbidden. The active
PublicTest validator accepted that nested data and the Gemini verifier could
receive it, defeating independent answer-blind verification. The shared
normalized private-field denylist now also rejects common answer/choice/index
and correctness-hint aliases, including casing, separators and fullwidth
Unicode. The writer rejects such graphic output before public publication;
the verifier rejects it before incurring a model call. Benign visual geometry
and labels remain valid. This is defense in depth: the rule cannot determine
whether a generic text label semantically reveals the answer.

Before the fix, focused checks reproduced acceptance of a public visual with
`answer: '5'` and one Gemini verifier call containing that value. After
the fix, 16/16 alias checks and the three new test callbacks passed in an
isolated JavaScript V8 evaluator on the actual branch module contents.
**The new Node test files were not executed natively**, nor were the complete
backend/shared suites, Firebase Emulator, GenAI SDK, Auth/App Check or real
Vertex. The backend npm lockfile remains unverified and Actions remain
intentionally unused. No Room, Firestore Rules, deployed resource, secret,
private Sources or dependency versions changed. WP-07 remains PARTIAL.

### WP-07 — approved maximum scoring integrity (PARTIAL, 2026-10-24)

The trusted backend now verifies that an approved scoring policy's
`maxPoints` equals `startPoints + sum(points)` (1e-7 tolerance for
floating-point scores) with a positive scorable paper and bounded values.
This is a preflight invariant for maximum attainable scores, **not** a
replacement for contest-specific penalties or partial-credit rules.
A mismatched/zero/unsafe policy fails with `PROFILE_UNSUPPORTED`
before the planner, writer or verifier can incur charges. PublicTest v1,
Room, Rules, private Sources and npm dependency versions are unchanged.

Dependency-free `src/scoring-policy.mjs` has six native Node 22.16.0
unit tests (6/6 PASS on the exact new source and test bytes);
`node --check` PASS. Two generator-core integration regressions
were added but are NOT claimed as native Node test evidence; isolated V8
preflight checks passed on the candidate code. The package `check`
script includes the new module. The complete backend, Firebase Emulator,
real SDK/Vertex, Auth/App Check and Android/WWW remain untested. The
backend lockfile is still unavailable without an npm-registry network.
GitHub Actions intentionally skipped (exhausted quota).

### WP-07 — authoritative Firestore lease read before model stages (PARTIAL, 2026-10-24)

An asynchronous heartbeat is not sufficient evidence of a currently valid
generation lease: a stalled event loop can skip renewals until after expiry.
The trusted Admin Firestore jobs port now exposes read-only `jobs.isActive`,
which checks the persisted working job, authenticated parent owner, canonical
request fingerprint, current lease token and strict `leaseUntil > clock()`.
The generator's existing `leaseHealthy` probe invokes it before the planner,
writer and verifier and passes the same probe to each billed Gemini verifier
batch. A failed read, expired lease or changed token aborts additional model
calls with a sanitized transient response; the private key remains server-only.
The final transactional `jobs.finish` still enforces fencing. The additional
reads require cost/latency assessment. Test-only injected ports without
`jobs.isActive` retain the previous heartbeat behavior.

Regression coverage was added to `test/generation-core.test.mjs` and
`test/firestore-ports.test.mjs`. The previous bug was reproduced in an
isolated V8 evaluator; updated production modules passed five focused core
scenarios and five Firestore-state checks with controlled stubs. These
**were not native Node tests**, real Firebase Admin SDK or emulator runs.
Backend dependencies/lockfile, full Node tests, Firebase Emulator,
Auth/App Check, Vertex/IAM/billing, TTL, monitoring and Android/WWW
acceptance remain open. GitHub Actions intentionally skipped.

### WP-07 — check the lease between billed verifier batches (PARTIAL, 2026-10-24)

The trusted generator now passes its existing asynchronous lease health probe
to the multi-batch Gemini verifier. A failed renewal during one model call must
stop subsequent model calls before they incur charges. Each verifier batch
checks the live lease immediately before invoking GenAI; throwing or failing
checks yield a sanitized transient error, without finalizing the Firestore job.
The callback stays server-side and is not serialized into any model prompt.
Standalone verifier diagnostics without a lease callback remain supported,
while an invalid supplied callback is rejected before billing.

On the previous module two batches ran despite a failed lease after batch one.
On the patched module an isolated V8 check observed one model invocation and
two lease checks; throwing or invalid guards produced zero paid invocations.
Three Node regression tests were added but not executed in a native runner.
Full SDK/Firestore Emulator tests, verified npm lockfile, Auth/App Check and
manual cloud deployment gates remain pending.

## WP-07 — Trusted generator backend (PARTIAL)

### Batched answer-blind Gemini verification (WP-07 PARTIAL, 2026-10-24)

The 40,000-character GenAI input budget previously prevented independent
verification of otherwise valid longer PublicTest papers. The verifier port
now preflights the entire PUBLIC test for forbidden fields, partitions complete
questions into at most eight budgeted requests, validates IDs within each
response, and assembles the independent answers for the trusted core. One
failed batch stops further paid model calls; single oversized questions or
papers needing more than eight batches fail before billing. This does not
increase the 600,000-byte storage allowance or transmit PrivateAnswerKey.
Small papers still use one verifier call; larger ones may incur up to eight
verification calls per generation attempt (and up to two attempts). Approve
billing and verify actual provider limits before enabling a deployment.

Candidate V8 checks: 24/24 test callbacks PASS (plus six targeted checks)
on the actual patched module, with mocked Node assert/test and GenAI;
native Node tests were added but NOT executed, nor were SDK, emulator,
App Check or live Vertex. The backend npm lockfile remains unverified.

`src/generation-core.mjs` is a dependency-free, server-only generator pipeline. The branch contains `src/callable-boundary.mjs`, a guard for verified Firebase Functions v2 `onCall` events. It is NOT a deployed callable endpoint, does not independently authenticate arbitrary HTTP requests, and has no deployed Gemini endpoint or Android/WWW consumer.

Trusted ports:
- `profiles.resolve(request)`: approved, version-pinned abstract profile and validated scoring policy.
- `jobs.claim({ownerUid, requestId, fingerprint})`: atomic, owner-scoped idempotency claim: claimed/pending/done/conflict.
- `planner.plan(...)`: pinned blueprint for the requested contest.
- `writer.generate(...)`: original questions with private answer data.
- `verifier.verify(...)`: independently solve the **public** test; never receive the private answer key.
- `jobs.finish({...job, response, privateAnswerKey})`: atomic completion with private answer key stored in backend-only storage; never in client JSON.

The service checks profile/grade/edition/category/stage, bounds the number of tasks, detects duplicate mechanisms and prompts, separates public tests from private answers, and rejects invalid generations. Its error/retry contract is in `shared/GENERATOR_PROTOCOL_WP06.md`.

Firestore port candidate: `src/firestore-ports.mjs` implements `profiles.resolve` and transactional `jobs.claim/finish` using a **trusted Admin Firestore handle** provided by the caller. Job IDs are SHA-256 of the owner UID and request ID. A reissued request with changed parameters is a conflict; concurrent or expired leases are fenced by a lease token checked inside the finish transaction. Approved abstract profiles are addressed by hash of contest ID and profile version. Successful jobs write `tests/{testId}` (public owner-scoped payload) separately from `privateAnswerKeys/{testId}` (backend-only). The `generationJobs` collection is server-only under the default-deny Firestore rules. This code is not a deployed Cloud Function and does not itself verify identity or App Check.

The current WP-07 branch has 35 committed Node test cases: six generator, thirteen baseline simulated Firestore, eight synthetic Callable, four isolated quota-TTL unit tests and four additional quota-TTL transaction tests. The previous seven quota cases passed separately on 2026-10-21. The eight TTL cases passed separately on 2026-10-23 against SHA-matching production modules with a stub of the unrelated shared protocol export. The complete 35-test branch suite has **not** been executed in this cycle. These local simulations do not establish Firebase Emulator, Auth/App Check, Admin SDK or live Gemini behavior.

**Deployment blockers / WP-07 remaining:** Firebase Auth and App Check verification at the callable/HTTP entrypoint, real Firebase Admin SDK wiring of the prepared transaction/profile ports, Gemini adapter live/provider acceptance, abuse monitoring, actual emulator tests (including concurrency/lease expiration), live-model acceptance and deployment verification. Android and WWW integration belong to later WPs. Secrets and Sources PDF content must never be public or committed. Firebase Rules and Room have not been changed.

Checks available locally with Node 22 (including the Callable boundary syntax):
```sh
npm --prefix backend run check
npm --prefix backend test
```

The current branch is a **reviewable WP-07 foundation subpackage**, not a completed WP-07 release. The current `ROADMAP.md` status stays PARTIAL until every WP-07 acceptance criterion is satisfied and merged into `main`. Do not deploy this module as a callable endpoint or claim real Auth/App Check validation until the remaining trusted entrypoint and adapters are implemented. GitHub Actions are intentionally not required while the project quota is exhausted.

### Bounded private-key validation (WP-07 PARTIAL, 2026-10-24)

Shared PrivateAnswerKey v1 now rejects empty or oversized answer/solution/
rubric strings and unbounded distractor reasons. An aggregate 600,000-byte
UTF-8 JSON ceiling leaves room under Firestore's 1 MiB document limit.
The generator validates private material before the independent paid verifier;
the Firestore port checks it again before creating test/answer documents.
Field limits are also reflected in JSON Schema; aggregate size is a runtime
check. This does not grant client access to answer keys.

14/14 focused V8 validator checks PASS on the candidate (13 invalid cases
accepted by the predecessor). Native Node regression tests were added but
not run here; SDK, npm lockfile, Firebase Emulator and Auth/App Check/
Vertex deployment evidence remain missing. No cloud changes were made.

### WP-07 hourly quota checkpoint (2026-10-21)

The current branch contains transaction-based hourly quota checks, including
seven original quota regression tests and eight new TTL tests (35 backend test cases overall).
Idempotent replays and lease renewal do not consume extra slots.
A seven-case local regression run passed on 2026-10-21; Firebase Emulator,
Admin SDK, Auth/App Check, Gemini, retention, monitoring, deployment and
Android/WWW integration remain outstanding. This is not a deployed service.

### WP-07 Gemini model ports (2026-10-23, subpackage)

`src/gemini-model-ports.mjs` supplies explicit planner, writer and **independent answer-blind verifier** ports for the existing trusted generator. The generator calls them **separately** (plan, write, verify; normally 3 model calls, up to 6 for two attempts), so Android's historical 2-call quota estimate **must not** be reused for this backend. The verifier receives only a `PublicTest`; the private generated answer key stays server-side. The ports enforce JSON responses, expected cardinalities/IDs, allowed model IDs, finite prompt budgets, rejections of private Sources and personal fields in model input, sanitization of provider errors, and a Flash-only minimum for OMJ. These safeguards supplement, but do not replace, deterministic math checking and real human review.

`src/gemini-vertex-runtime.mjs` is an **optional server-only** factory using pinned `@google/genai` with `vertexai:true`, an explicit project/location and Application Default Credentials. It supplies all three ports to the Firebase runtime factory, but exports **no deployable Cloud Function**. This is a distinct provider from existing Firebase AI Logic client-side Gemini Developer API. Vertex requires explicit operator approval of billing, project/model/region access, IAM and quotas; no provider fallback or secret/API key is embedded. The reviewed model IDs (`gemini-3.5-flash-lite` and `gemini-3.8-flash`) still require compatibility confirmation in the chosen Vertex project.

Local isolated check: Node 22.16.0 `node --test backend/test/gemini-model-ports.test.mjs` **11/11 PASS** and `node --check` for both model modules and the test PASS. Those tests use a mock `ai.models.generateContent` and **do not install or exercise the real Google/Firebase SDKs**, real model responses, JSON-schema compatibility, Emulator Suite or IAM. `backend/package.json` pins `@google/genai@2.30.0` but a lockfile has not been generated or validated in this offline runner. Install, create and review the backend lockfile in a trusted networked environment before any deploy; run full backend tests and Emulator/Vertex end-to-end acceptance. GitHub Actions intentionally skipped because of account quota. WP-07 remains PARTIAL.

### WP-07: privacy-safe Callable outcome telemetry (2026-10-23, PARTIAL)

The v2 Callable adapter now emits one bounded, allowlisted generation-outcome record through `src/generation-telemetry.mjs`. It contains only `metric`, `schemaVersion`, `outcome`, `reason` and `count`; it never includes an owner UID, request ID, child data, Sources, prompts, private answers or provider error text. Invalid requests and model/Firestore failures use sanitized codes. Logging failures cannot modify the response. See [MONITORING_WP07.md](MONITORING_WP07.md) for the exact schema, blind spots and **manual** Cloud Logging/Monitoring alert setup. The handler still has no production deploy export; App Check denials before handler execution are not measured by this record.

Node 22.16.0 isolated telemetry tests: 5/5 PASS; syntax checks of telemetry module, its tests, the v2 adapter and the adapter integration test PASS. The latter integration cases and the **full backend suite were not executed in this run**, nor were real SDKs, Emulator Suite or a cloud alert policy. No package dependency versions, public contracts, Room schema, Security Rules or secret configuration changed. WP-07 remains PARTIAL.

### WP-07: model-generated public visuals — nested metadata guard (2026-10-23, PARTIAL)

The Gemini writer validates every non-null visual recursively using the same
bounded, private-field-denying guard already used for model prompts. Nested keys
for correct answers, solutions, rubrics, Sources text, owner IDs, child IDs and
credentials fail before the public test is constructed. The shared generator
response validator additionally rejects owner/source/credential keys even if a
different trusted writer port bypasses the Gemini adapter. Legitimate bounded
visuals (for example a number line with ticks and labels) remain supported.
No public schema version, Firestore rules, Room model, or source corpus changed.

Candidate validation: 15/15 focused JavaScript V8 assertions passed in an
isolated evaluator using the exact patched source text and the canonical shared
fixtures. This was **not** a native Node.js test run or an execution of the
committed `node --test` files. Full Node suite, installed SDKs, lockfile,
emulator and live model/App Check evidence remain outstanding. An npm registry
DNS lookup in this runner failed, so no dependency install or lockfile was
created. Actions intentionally not triggered due to exhausted quota.

### WP-07: transient provider throttling and idempotent retry (2026-10-23)

If the trusted planner, writer or independent verifier reports upstream `RATE_LIMITED`
(e.g. a sanitized Gemini HTTP 429), the generator now returns a bounded retryable
error **without** finishing the `generationJobs` record. The existing 90-second
lease expires normally; a later retry with the same request ID can reacquire it,
with lease fencing and **without** incrementing the hourly owner quota again.
Requests retried before lease expiration receive `TEMPORARILY_UNAVAILABLE`.
By contrast, an hourly quota rejection occurs *before* job creation and retains
its own retry-until-next-UTC-hour behavior. Provider error text is never returned
to the client. No forced lease deletion or untrusted client write is performed.

Regressions in `test/generation-core.test.mjs` cover all three model stages,
no terminal error persistence, pending state, lease re-claim and private key
isolation. The patched core plus the nine scoped test functions passed in a
sandboxed JavaScript V8 evaluator with injected crypto and structuredClone
stand-ins; this was **not** a native `node --test` run. The backend npm registry
is unavailable from this environment, so the missing verified lockfile, complete
Node suite, installed SDKs, Firestore/Functions emulators and real Gemini remain
unverified. No Actions were launched. WP-07 is still PARTIAL.

### WP-07: pinned and bounded Gemini route configuration (2026-10-23)

Custom `routes` are validated and captured as immutable planner/writer/verifier
values at adapter construction. In particular, Advanced independent verification
must remain Flash, and olympiad must remain Flash for every stage. Changing
an external routes object after registration has no effect on future model calls.
Default tier routing remains unchanged and no paid service is enabled.

Two new `gemini-model-ports.test.mjs` cases cover an attempted Advanced Lite
downgrade and mutable route configuration after registration. **15/15**
Gemini scenarios passed in an isolated JavaScript V8 evaluator on candidate
source using a stand-in for `structuredClone`. This is **not** a native Node
`node --test` run, real GenAI SDK or provider test. The full backend suite,
Firebase Emulator, package lockfile validation, IAM/billing, cloud Auth/App Check
and release approvals are still outstanding. GitHub Actions intentionally skipped.

### WP-07: retry-safe transient Gemini/provider failures (2026-10-23)

The GenAI port maps known recoverable transport/provider errors to the existing
sanitized protocol codes. HTTP 429 and gRPC `RESOURCE_EXHAUSTED` become
`RATE_LIMITED`; HTTP 408/500/502/503/504, gRPC `UNAVAILABLE` /
`DEADLINE_EXCEEDED`, and Node `ETIMEDOUT` / `ECONNRESET` / `EAI_AGAIN`
become `TEMPORARILY_UNAVAILABLE`. Invalid/auth/permission failures (HTTP
400/401/403/422 and `INVALID_ARGUMENT`) are *not* relabeled retryable.
No raw provider URLs or error messages cross the server boundary. Both transient
codes leave the job unfinished so an identical request ID may reclaim its lease
without charging the owner quota again, as documented in `QUOTA_WP07.md`.

Isolated V8 candidate execution covered 18 recoverable and permanent-status
scenarios (18/18 PASS) with the patched production module, a mocked GenAI
transport and no installed SDKs. This does **not** represent a native
`node --test` run of the newly committed tests. Run
`node --test backend/test/gemini-model-ports.test.mjs`, the complete backend
suite and the real SDK/emulator checks in a network-enabled checkout before
release. npm registry DNS remained unavailable in this runner. No package,
lockfile, Room, public schema, Firestore Rules, Vertex billing or release changes.
Overall WP-07 is PARTIAL.

### WP-07 — live generation lease renewal (2026-10-23)

The Firebase Callable timeout (120 seconds) exceeds the initial 90-second
generation job lease. The trusted Admin Firestore `jobs.renew` atomically
extends only a working, unexpired job matching owner UID, request ID,
request fingerprint and current lease ID. Long model calls renew at one
third of the configured lease (normally 30 seconds). The generator stops
the timer on every return and waits for in-flight renewal before saving.
If renewal fails, the private answer key is never committed and the client
gets only a sanitized retryable error. A superseded worker cannot resurrect
its claim. Renewals do not charge an extra hourly quota, change TTL, update
client contracts or modify Firestore Security Rules.

Candidate checking: 27/27 JavaScript V8-adapted regression callbacks
passed on the committed branch. The V8 harness substitutes a mock for
Node's dynamic import in one case and mocks crypto, timers and Firestore.
This is not native Node test evidence. This is not a native Node `--test` run or real Admin SDK
emulator evidence. An additional emulator test is committed but NOT run.
Backend lockfile, full Node tests, Firebase Emulator, Auth/App Check, Vertex
billing/IAM and Android/WWW acceptance remain pending. GitHub Actions skipped
due to exhausted quota.

### WP-07: preventing terminal transient-result replays (2026-10-23)

Firestore `jobs.finish` now refuses to persist retryable errors. For
historical `generationJobs.status=done` with a valid retryable provider
failure, `jobs.claim` performs an owner/fingerprint-matched recovery only
after one lease interval from `updatedAt`, rotates the lease token and
clears the stale error without recharging the hourly quota. Completed
tests and permanent errors remain immutable. Invalid historical times
fail closed. This does not configure or deploy Firebase.

Three native Node regression callbacks are added to
`test/firestore-ports.test.mjs` but remain unexecuted. The scoped V8
candidate exercised 18 assertions with mocked hash/UUID and
transactions; no Firebase SDK or real emulator. npm DNS still fails
(`EAI_AGAIN`), backend lockfile remains unverified.

### WP-07: shared normalized private-field boundary (2026-10-23, PARTIAL)

The Gemini adapter imports `isForbiddenGeneratorField` from the shared
generator protocol instead of maintaining a divergent list. The same normalized
denylist now protects server model prompts and nested graphic metadata in
active PublicTest responses, including mixed-case, punctuation and Unicode-width
spelling variants of private answer, rubric, child/owner ID and Sources keys.
The validator rejects these structures; it does not rewrite labels or verify
the semantic accuracy of diagrams. This is a defensive subpackage, not a
production-ready backend.

Verification: 22/22 focused V8 assertions PASS plus 37/37 callback tests from
committed shared/Gemini regression files PASS in isolated V8 on the branch
(with adapted ESM imports, Node test/assert stand-ins and fixtures).
These are **not** native Node tests; the committed regression files have
not been executed with `node --test`. Full backend/SDK/Firestore Emulator,
validated backend lockfile, Auth/App Check, Vertex approval, TTL, cloud monitoring,
deployment and Android/WWW acceptance are still required. npm and GitHub are not
reachable by DNS from the isolated local shell; GitHub connector writes are
separate. GitHub Actions intentionally skipped due to the limit.

### WP-07 approved profile/policy preflight (2026-10-24)

An approved Firestore `referenceProfile` is still untrusted input until the
generation core validates its pinned identity and scoring policy. The
generator now checks v1 question formats, scoring-model identifier, title,
duration, instructions, points and optional rubric version **before**
starting model calls. Unsupported policies return the sanitized
`PROFILE_UNSUPPORTED` error and never start an AI generation attempt.
Valid null duration and optional instructions remain compatible with
PublicTest v1. The private answer key boundary is unchanged.

Regression coverage: 12 malformed approved payload cases plus a valid
nullable-duration case. A complete adapted V8 run of
`generation-core.test.mjs` passed 16/16 callbacks; it is not native Node.js
or an installed SDK/Emulator run. For the real gate run
`npm --prefix backend run check` and `npm --prefix backend test`,
then the separate emulator suite, after verifying dependencies and lockfile.
No deployment or cloud configuration was performed.

### WP-07 — approved abstract feature preflight (2026-10-24)

The core validates the approved `referenceProfile.profile.features` tree **before**
calling a planner, including an injected alternative trusted model port. Nested
keys that canonicalize to private generator fields (for example `source_text`,
`owner_uid` or Unicode variants of `correctAnswer`) are refused. In addition to model-port checks, the core limits features to
18 nesting levels, 512 nodes,
100 entries per array/object, 8192 characters per string and a 20000-character
total including object keys. Nonfinite numbers, unsupported types and cycles
also fail closed with the existing `PROFILE_UNSUPPORTED` response.

Two Node regression tests cover eight invalid configurations and a valid nested
profile. In isolated V8, 10/10 focused preflight probes and 18/18 adapted
`generation-core.test.mjs` callbacks passed on the branch source with Node
crypto/structuredClone substitutes; this is **not** native Node.js,
Firebase Emulator or live Gemini evidence. No schema version, Firestore Rules, Room data, request quota or
Sources files change. All other WP-07 manual gates remain open.

### WP-07 — allowlist of approved scoring-policy fields (2026-10-24)

Only `title`, `questionCount`, `points`, `startPoints`,
`maxPoints`, `durationMinutes`, `instructions` and optional
`rubricVersion` may appear in a Firestore-approved `policy`.
The core checks the complete key set before invoking planner/writer/verifier,
including alternative injected trusted model ports. Additional keys,
including disguised source data and private identifiers, cause
`PROFILE_UNSUPPORTED` without an AI call or saved answer key.
Changes to the policy format require a reviewed contract/version migration,
not arbitrary extra fields.

Two regression tests cover rejected unknown keys and valid optional
`rubricVersion`. Before the change the sensitive field reached an injected
model port; on the proposed code, 20/20 test callbacks passed in an isolated
V8 runner with real shared protocol logic and Node substitutes. This is
**not** native Node, a full test run, real SDK or Firebase Emulator evidence.
The backend lockfile and deployment gates remain open; Actions skipped.

### WP-07: PrivateAnswerKey v1 contract integrity at Firestore commit (2026-10-24)

The trusted Firestore `jobs.finish` port now uses the shared
`assertPrivateAnswerKey(publicTest, key)` validator before opening the
completion transaction. Besides matching test ID and answer count/order, it
requires exact PrivateAnswerKey v1 fields and types, the **same profileVersion
and scoringModel as PublicTest**, a valid rubricVersion and typed answer
records, including all required `solution`, `rubric` and
`distractorReasons` fields. Unknown metadata is rejected rather than
persisted. Errors do not create `tests` or `privateAnswerKeys` and do not
finalize the working job, allowing a subsequent valid, lease-fenced finish.
The key remains strictly backend-only. No schema version or Firebase Rules
change is required: this enforces the existing JSON Schema v1.

Differential check: before this change three malformed keys (mismatched
profileVersion, missing solution, and unknown private source metadata) were
accepted and persisted by an in-memory Firestore simulation. With the new
shared validator, 15/15 focused assertions passed in isolated JavaScript V8
and both updated production modules parsed in V8. The committed Node unit
tests for the shared validator and Firestore transaction port have **not** been
run natively. Firebase Emulator, SDKs, npm dependency installation, deployment
and end-to-end Auth/App Check remain pending. Actions intentionally skipped.
WP-07 remains PARTIAL.

### WP-07 — aggregate public paper size for Firestore (2026-10-24)

Shared PublicTest v1 validation now enforces a **600,000-byte UTF-8 JSON**
ceiling for the complete paper, before independent model verification and at
the Firestore response validation boundary. A PublicTest is stored in both
`tests/{testId}.payload` and `generationJobs.response.publicTest`; the
headroom prevents 50 individually valid visuals/prompts from exceeding the
1 MiB Firestore document cap. This is a runtime invariant, not a new schema
version, an access-rule change or a Room migration.

Targeted isolated V8 checks confirm >1 MiB ASCII and multibyte Unicode
payloads are rejected while a small paper remains valid; the prior code
accepted a 1,159,280-byte public paper. Native Node test cases have been
added but not yet executed. SDK installation/lockfile, Emulator Suite,
Auth/App Check, Vertex/IAM/TTL, monitoring, deployment and E2E sign-off
remain open; GitHub Actions intentionally omitted.

### WP-07: strict blueprint boundary before writer (2026-10-24, PARTIAL)

The core generator now validates a planner's output **before** handing it to the
writer model. The blueprint must contain exactly `slots`; each slot contains
only `skill`, `mechanism`, `formatId`, and `difficulty`. Counts, allowlisted
profile formats, 1-5 difficulty, bounded non-control labels, and canonical
skill/mechanism duplicates are checked. Unknown keys (including source and
owner metadata) are rejected, not forwarded. A validated blueprint is rebuilt
from these four fields. Malformed blueprints may cause at most the existing
two planner attempts; they cannot trigger writer/verifier calls, store an answer
key, or silently downgrade to local client generation.

Regression tests: `node --test backend/test/generation-core.test.mjs` (native
execution still required). Candidate verification in an isolated V8 evaluator:
24/24 generator-core callbacks passed (including two new tests covering ten
malformed plans), with substituted Node crypto/assert/test/clone. The previous
main was demonstrated to pass an extra `source_text` planner field to the
writer port and accept the paper. This is **not** Firebase Emulator, native
Node, real GenAI SDK, or live Auth/App Check evidence. Backend lockfile,
installed dependencies, TTL, IAM/billing, monitoring, deployment and Android/WWW
acceptance remain outstanding. GitHub Actions intentionally not run.

### Student-visible control-character preflight (WP-07 PARTIAL, 2026-10-25)

The shared generation-time C0/C1/DEL/bidi guard now covers approved policy
titles/instructions, blueprint skill/mechanism labels, prompts and subskills.
Both Gemini and the trusted core validate the fields so an alternate
writer cannot bypass the rule. Verification rejects malformed public
prompts before model billing. TAB/LF/CR, Polish text and emoji remain valid.
No stored PublicTest v1 migration or dependency change was made.

Node.js 22.16.0 focused helper: 12/12 PASS, syntax checks PASS. Integrated
regression tests were added but full native backend/SDK and Firestore
Emulator were not run; the verified backend lockfile, live Auth/App Check,
Vertex IAM/billing, TTL, deployment and Android/WWW evidence remain open.
Actions intentionally skipped (quota).

### WP-07 — backendowe klucze dla wielokrotnego wyboru i T/N (PARTIAL, 2026-10-25)

Dla **nowo generowanych** arkuszy generator i adapter Gemini korzystają z jednej
bramki hasValidStructuredAnswer (backend/src/single-choice-answer-guard.mjs).
Multiple_choice wymaga co najmniej jednego, niepowtórzonego identyfikatora
ASCII A–E z widocznych opcji, w zapisie A,C (kolejność nie ma znaczenia).
Zapis NONE oznacza brak prawidłowych opcji **wyłącznie** przy
scoringModel=olimpus i dokładnie czterech wariantach A–D.
True_false_statements wymaga trzech stwierdzeń o ID a,b,c, każdego
ocenionego dokładnie raz (a:T,b:N,c:T), zgodnie z bieżącym
Androidowym scorerem OMJ. Niepewny klucz nie może trafić do kosztownego
niezależnego weryfikatora ani zostać zapisany jako PrivateAnswerKey.

Brak migracji historycznych kluczy i zmiany JSON Schema v1, Room, Firestore
Rules, zależności npm, Sources/PDF oraz sekretów. Test bez SDK:
node --test backend/test/structured-answer-guard.test.mjs.
Dodatkowe regresje generatora i Gemini są w ich testach integracyjnych;
wymagają uruchomienia na pełnym checkout. Przy dostępie do npm:
npm --prefix shared test, npm --prefix backend run check,
npm --prefix backend test, a następnie bezpieczny Firebase Admin Emulator
z EMULATOR_WP07.md. Skuteczność prawdziwego Gemini, Auth/App Check,
klientów Android/WWW i wdrożenia nadal wymaga oddzielnej weryfikacji.


**Dodatkowa weryfikacja natywna:** lokalnie odtworzono dokladnie dwa
zmienione pliki o Git blob SHA `c1f6935045ab0e1462817b33db344a2c05247978`
i `dd7308930b2b5c98c7462d0c240ac7ba58eae8d2`.
Node.js 22.16.0: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` **2/2 PASS**. Testy korzystaly z
syntetycznych fixture'ow, nie z pelnego checkoutu projektu, SDK ani
Firebase Emulator.



---

# Archiwum wpisów WP-07 z `docs/DEVELOPMENT.md` (172 sekcji, przeniesione 2026-11-02)

### WP-07 — kumulacyjny budżet tekstu przy dual-read (2026-11-02)

Na pełnym checkoutcie uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-snapshot-total-budget.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowy test weryfikuje przekroczenie 32 Mi jednostek UTF-16 dopiero przez sumę stron obu źródeł, przekroczenie przez wiele stron jednego źródła oraz prawidłowe działanie poniżej limitu. Limit liczy tekst wszystkich zagnieżdżonych pól podczas tworzenia kopii danych SDK; nie resetuje się między kolekcjami.

Wykonane w tym pakiecie: Node.js 22.16.0, lokalny izolowany podzbiór źródła i testu z GitHub potwierdzony przez identyczne Git blob SHA; przed poprawką 2/3 nowych regresji FAIL, po poprawce **20/20 natywnych testów PASS** (17 dotychczasowych + 3 nowe), `node --check` zmienionego modułu PASS. To nie jest pełny checkout, test żywego SDK ani emulator. Cała macierz offline, `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, E2E, deploy i Actions (limit) nie były uruchomione. Mechanizm dual-read pozostaje przygotowany, nieaktywny. Brak zmian Android, Room, Rules, kontraktów, zależności i danych; nadal wymagane manualne bramki WP-07.

---

### WP-07 — spójny w pamięci obraz dwóch źródeł Attempt (2026-11-02)

Pełny checkout, Node >=22: `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-dual-read.test.js`, następnie `node tools/run-offline-tests.mjs`. Koordynator dual-read odłącza od adaptera każdą zwróconą stronę przed następnym await. Testy weryfikują mutację danych legacy przez callback odczytu v2, mutację po zwróceniu v2, gettery, indeksy tablicy, dziury i cykle. Zmiany w tym WP nie uruchamiają jeszcze dual-read w aktywnej WWW. Rzeczywisty Node, Firebase Emulator, npm ci i manualne testy są niewykonane; tylko izolowane scenariusze V8. Nie uruchamiaj Actions do czasu przywrócenia limitu.

---

### WP-07 — regresje deskryptorów odpowiedzi jobs.claim (2026-11-02)

Na pełnym repo z Node >=22 uruchom:
```sh
node --test backend/test/lease-probe.test.mjs backend/test/claim-state.test.mjs backend/test/lease-port-descriptor.test.mjs backend/test/claim-envelope-own-data.test.mjs
node tools/run-offline-tests.mjs
```
Nowe przypadki sprawdzają zwykły/null-prototype/frozen claim, odmowę bez uruchomienia getterów/pułapek Proxy, revoked Proxy, ukryte deskryptory i klasy oraz konserwatywny retry hint. Dwa stare testy, które wcześniej dopuszczały getter zwracający poprawne dane, teraz wymagają odmowy. Faktycznie uruchomiono tylko **29/29 natywnych testów** na zweryfikowanym izolowanym podzbiorze GitHub i pięć `node --check` (PASS). Brak pełnego checkoutu/DNS, npm lock/ci, emulatora, Android/WWW, manualnego evidence, Actions i deployu.

---

### WP-07 — testowanie częściowych wyników w PDF (2026-11-02)

W kompletnym checkoutcie z Node >=22 uruchom: node --test web/src/print.test.js web/src/answer-review.test.js, a następnie node tools/run-offline-tests.mjs. Sprawdź w realnej WWW aktywne podejście, częściowo poprawną odpowiedź opisową, wynik błędny, wynik pełny, pominięcie i PDF. W sesji opisowej partialCount nie jest częścią wrongCount, inaczej niż przy starszych wynikach bez tego pola.

W bieżącym pakiecie wykonano 12/12 izolowanych kontroli V8 na przekształconym źródle print.js z atrapą renderVisual. Nie jest to natywne node --test ani prawdziwa przeglądarka. Natywne testy zostały dodane, ale nie wykonane. Brak pełnego checkoutu, ośmioetapowej macierzy, backendowego lockfile/npm ci, Firebase Emulator, Gradle, manualnego PDF/deployu i Actions (limit). WP-07 PARTIAL.

---

### WP-07 — lokalna regresja własnego portu lease (2026-11-02)

W backendzie `jobs.isActive` musi być własną metodą danych zwykłego, zaufanego portu Admin SDK, a nie getterem/Proxy. Testy Node >=22:

```sh
node --test backend/test/lease-probe.test.mjs backend/test/claim-state.test.mjs backend/test/lease-port-descriptor.test.mjs
node tools/run-offline-tests.mjs
```

Faktycznie uruchomiono jedynie pierwszą komendę w **izolowanym zestawie bajtowo zgodnym z GitHub**: 23/23 PASS; `node --check` modułu i nowego testu 2/2 PASS. Stary kod oblał 3/5 nowych testów. Nie uruchomiono całej macierzy, `npm ci`, Firebase Emulator, Gradle, przeglądarki, live Firebase/Gemini ani Actions (limit). Przed wdrożeniem obowiązują nadal przegląd `backend/package-lock.json`, ręczne bramki i osobny audyt historycznych dostępów Firestore; WP-07 PARTIAL.

---

### WP-07 — regresja kanonicznych pseudonimów NFC w WWW/PWA (2026-11-02)

Na pełnym checkoutcie z Node >=22 uruchom:
```bash
node --test web/src/student-display-name.test.js web/src/student-display-name-invisible.test.js web/src/student-display-name-nfc.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js
node tools/run-offline-tests.mjs
```
Nowa suita sprawdza równoważność kanoniczną `Zo\u0301sia` / `Zósia`, brak niepożądanej normalizacji kompatybilnościowej, zachowanie poprzedniego limitu 80 UTF-16, emoji i dotychczasowych odmów oraz identyczną wartość zapisu przy tworzeniu i zmianie pseudonimu.

**Uruchomiono faktycznie:** Node.js 22.16.0 na izolowanym lokalnym podzbiorze `student-display-name.js`, `student-profile-write.js` i czterech plików testowych: **22/22 PASS**; `node --check` nowego testu i zmienionego helpera **2/2 PASS**. Niezmienione źródła i stare testy odtworzono bajtowo zgodnie z SHA blobów `main`, a zmieniony helper (`2aaa8b56b24c4f942b142aadd4364f28c9959618`) i nowy test (`65f7e7052ec549997522d1cc60fa31c7b669b0f3`) odpowiadają SHA opublikowanym na gałęzi. **Nie uruchomiono** `student-profile-wiring.test.js`, całego checkoutu, ośmiu etapów offline, `npm ci`, emulatorów, Gradle, browser E2E ani Actions (limit). Ręczne evidence Androida/starszych WWW, istniejących pseudonimów, dwóch kont i UX offline nadal wymagane. WP-07 PARTIAL.

---

### WP-07 — regresje niewidocznych Unicode w pseudonimach (2026-11-02)

Na pełnym repo i Node.js >= 22 uruchom `node --test web/src/student-display-name.test.js web/src/student-display-name-invisible.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js`, potem `node tools/run-offline-tests.mjs`. Nowy test obejmuje soft hyphen, grapheme joiner, znaczniki kierunkowe/annotacje Unicode, BOM przed `trim`, źle osadzone ZWJ/variation selectors i dozwolone emoji z tonacją skóry oraz polskimi znakami. Osobno sprawdź realną przeglądarkę, starsze profile i Androida.

Do tej zmiany wykonano wyłącznie izolowane natywne testy nowego helpera (4/4 PASS) i dwie kontrole składni (PASS) w Node 22.16.0; pełna macierz, `backend/package-lock.json`, `npm ci`, Firebase Emulator, Android/Gradle, browser i Actions nie zostały uruchomione. Żaden test nie stanowi zgody na produkcyjną migrację lub zmianę Rules.

---

### WP-07 — regresje czytelnego pseudonimu Student WWW (2026-11-02)

Przy tworzeniu i edycji `students/{studentId}` w WWW używaj wspólnego `validatedStudentDisplayName` (`web/src/student-display-name.js`) przez `persistStudentProfile`. Nowe pseudonimy nie mogą zawierać niewidocznych kierunkowych znaczników, kontrolnych znaków ani samotnych jednostek zastępczych UTF-16. Zwykłe polskie znaki, akcenty i poprawne sekwencje emoji pozostają dozwolone. Nie modyfikuj przy odczycie starych dokumentów ani nie zmieniaj Student v1 lub Firestore Rules bez osobnego planu kompatybilności Android/WWW.

Na kompletnym checkoutcie z Node >=22 uruchom:

```sh
node --check web/src/student-display-name.js
node --check web/src/student-display-name.test.js
node --check web/src/student-profile-write.js
node --test web/src/student-display-name.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js
node tools/run-offline-tests.mjs
```

Faktycznie lokalnie uruchomiono trzy pierwsze kontrole składni (3/3 PASS) i dwa pierwsze z testowanych modułów (łącznie **13/13 PASS**, 5 nowych + 8 istniejących). Pliki testowane lokalnie odpowiadają blob SHA na gałęzi; również istniejąca suite `student-profile-write.test.js` miała identyczną zawartość. Testu okablowania `student-profile-wiring.test.js`, ośmiu etapów pełnego runnera, rzeczywistego Firebase SDK/Rules Emulator, przeglądarki, Android/Gradle oraz `npm ci` nie wykonywano. Manualnie sprawdzić starsze pseudonimy, kopiowanie/wklejanie ukrytych znaków, dwa konta i offline. GitHub Actions pominięto ze względu na limit; brak deployu. WP-07 PARTIAL.

---

### WP-07 — bezpieczna edycja profilu ucznia WWW/PWA (2026-11-02)

`web/src/student-profile-write.js` wydziela rozróżnienie operacji: nowy profil → `setDoc`, istniejący profil → `updateDoc` z **tylko** `displayName` i `updatedAt`. Nie wywołuj `setDoc` dla edycji z historycznego obiektu UI; może odtworzyć dokument po usunięciu. SDK odmawia edycji usuniętego profilu, a Firestore Rules autoryzują właściciela przy zapisie. `runInAccountSession` nadal ogrodza obie operacje, bez przypisywania zmienionej sesji do wyniku. `studentId`, `ownerUserId` i opcjonalna metadana starszego profilu nie są nadpisywane podczas zmiany pseudonimu.

Na pełnym checkoutcie Node >=22 uruchom:

```sh
node --check web/src/student-profile-write.js
node --check web/src/student-profile-write.test.js
node --check web/src/student-profile-wiring.test.js
node --check web/src/firebase.js
node --test web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js
node tools/run-offline-tests.mjs
```

W tym cyklu natywnie uruchomiono **8/8** testów logiki helpera i **2/2** kontrole składni na izolowanym podzbiorze, identycznym z Git blob SHA. Statyczne odczytanie wersji `firebase.js` na gałęzi potwierdza rozdzielenie SDK, ale **nie** uruchomiono nowego testu `student-profile-wiring.test.js` na pełnym checkoutcie, Firestore Web SDK/Rules Emulator, przeglądarki, ośmiu etapów offline ani `npm ci`. Ręcznie sprawdzić rename podczas braku sieci, usunięcie/przeniesienie profilu i starych klientów. Produkcyjny deploy/migracja nadal wymaga osobnego odbioru i zgody operatora; GitHub Actions pominięte (limit).

---

### WP-07 — aktualna lista uczniów WWW z serwera (2026-11-02)

`web/src/firebase.js:listStudents()` wymaga teraz świeżego `getDocsFromServer` zamiast potencjalnie przestarzałej listy z `getDocs`. `web/src/owned-student-list.js` weryfikuje dokumenty `students/{studentId}`, metadane serwera, identyfikatory/obecnego właściciela, kompletność listy (maksymalnie 200 rekordów) i tworzy odłączone pola UI. Nie wykonuje getterów `displayName`/`createdAt`/`updatedAt`. Rzeczywista ochrona uprawnień pozostaje po stronie Firestore Rules. Nie przełączono backendu ani źródła danych Android/Room.

Na **pełnym** checkoutcie z Node >=22:

```sh
node --check web/src/owned-student-list.js
node --check web/src/owned-student-list.test.js
node --test web/src/owned-student-list.test.js web/src/student-roster-identity.test.js web/src/legacy-history-owner-guard.test.js
node tools/run-offline-tests.mjs
```

W tym podpakiecie uruchomiono **7/7** natywnych testów projekcji na izolowanym podzbiorze, **2/2** kontrole składni; ósmy test integracji źródła jest dodany, lecz nie został uruchomiony natywnie z pełnym `firebase.js`. Odrębne statyczne sprawdzenie bieżącego kodu gałęzi potwierdziło użycie `getDocsFromServer`, limit 201, filtr właściciela i istniejący guard sesji. Nie uruchomiono Firebase SDK ani emulatora.

Manualnie zweryfikować WWW/PWA przy: dwóch kontach, przeniesieniu/usunięciu ucznia, słabej sieci i całkowitym offline, 200 i 201 profilach, starszych danych oraz powrocie do online. Lista profili na zalogowanym koncie nie jest już dostępna wyłącznie z cache; jeżeli produkt ma wspierać taki scenariusz, wymaga osobnej, jawnie zaprojektowanej warstwy offline i testu praw dostępu. Bez deployu, danych live i zmian Firestore Rules. `backend/package-lock.json`/`npm ci`, ośmiostopniowa macierz, Admin/Rules Emulator, Gradle/browser oraz manualne bramki WP-07 pozostają otwarte. Actions celowo nie uruchamiano.

---

### WP-07 — natywne regresje odczytu legacy Admin Attempt (2026-11-02)

Odczytowy `inspectLegacyAttemptAdminInventory` weryfikuje przez deskryptory własnych, enumerowalnych pól dane `count()`, `attempts.data()`, `payload` i `students.data()`. Obiekt Proxy jest odrzucany przed introspekcją; obce gettery nie są wywoływane. Po scaleniu uruchom na pełnym checkoutcie z Node >=22:

```sh
node --check tools/attempt-backfill/admin-legacy-inventory.mjs
node --check tools/attempt-backfill/admin-legacy-inventory-proxy.test.mjs
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs tools/attempt-backfill/admin-legacy-inventory-proxy.test.mjs
node tools/run-offline-tests.mjs
```

Wykonane na izolowanym podzbiorze, którego trzy istniejące pliki były bajtowo zgodne z GitHub: nowe testy przed poprawką 1/7 PASS, po zmianie 17/17 natywnych PASS razem z 10 istniejącymi, dwie kontrole składni PASS. Nie uruchomiono pełnego checkoutu (DNS GitHub), ośmiu etapów runnera, `npm ci` bez `backend/package-lock.json`, rzeczywistego Firebase Admin/Rules Emulator, Gradle, testów WWW/browser ani Actions (limit). Brak operacji na danych live, regułach i wdrożeniu. Kontrola syntetycznych obiektów **nie** zastępuje zabezpieczeń sieci ani transakcyjnego snapshotu. WP-07 PARTIAL.

---

### WP-07 — regresja Proxy środowiska offline (2026-11-02)

`offlineChildEnvironment` odrzuca obiekty Proxy przed `Object.getOwnPropertyDescriptors`; pułapki refleksji nie mogą zostać uruchomione podczas filtrowania zmiennych procesu potomnego. Zwykłe `process.env` oraz plain/null-prototype environment są nadal akceptowane. Na pełnym checkoutcie (Node >=22) uruchom:

```sh
node --check tools/offline-environment.mjs
node --check tools/offline-environment-proxy.test.mjs
node --test tools/offline-environment.test.mjs tools/offline-environment-proxy.test.mjs tools/run-offline-tests.test.mjs
node tools/run-offline-tests.mjs
```

Zrealizowano wyłącznie izolowany native Node 22.16.0: nowe 4/4 PASS, łącznie z oryginalną suitą 14/14 PASS i 2/2 check PASS, przed zmianą nowe testy 1/4 PASS. Bazowy helper ma SHA identyczny z `main`. Pełna macierz, `npm ci`, zatwierdzony backend lockfile, rzeczywiste SDK/Emulatory, Android i przeglądarka nie zostały uruchomione; GitHub Actions pominięto (limit). Ta kontrola nie zastępuje ochrony danych ani ręcznych bramek WP-07.

---

### WP-07 — testy Proxy w operatorskim skanie skillStats (2026-11-02)

Na pełnym checkoutcie Node >=22 (bez poświadczeń produkcyjnych):

```sh
node --check tools/attempt-backfill/admin-skillstats-inventory.mjs
node --check tools/attempt-backfill/admin-skillstats-proxy.test.mjs
node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs tools/attempt-backfill/admin-skillstats-proxy.test.mjs
node tools/run-offline-tests.mjs
```

Dodatkowa regresja sprawdza brak wykonania pułapek Proxy w `count().get().data()`, `skillStats.data()`, `payload` i `students.data()`, przy zachowaniu prawidłowego zwykłego i null-prototype rekordu. Po stronie agenta wykonano natywnie **14/14 PASS** (9 wcześniejszych + 5 nowych testów) na izolowanym podzbiorze Node 22 (przed poprawką nowe testy 1/5 PASS) oraz **3/3** kontrole składni. Zgodność plików z GitHub potwierdzono blob SHA. Nie są to testy Admin SDK ani emulatora. Brak pełnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i ręcznych bramek WP-07; Actions nie uruchamiać (limit). Żadnego audytu rzeczywistych danych ani migracji.

---

### WP-07 — natywne regresje granicy zbiorczego preflight (2026-11-02)

Na pełnym checkoutcie Node >=22 uruchom:

```sh
node --check tools/attempt-backfill/admin-preflight-summary.mjs
node --check tools/attempt-backfill/admin-preflight-proxy.test.mjs
node --test tools/attempt-backfill/admin-preflight-proxy.test.mjs tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Nowa regresja odrzuca Proxy raportu głównego i czterech inwentarzy bez uruchamiania ich pułapek, a także nieenumerowalne liczniki; zachowuje prawidłowy raport i wymuszony przegląd skillStats. W tym podpakiecie uruchomiono **wyłącznie** izolowany natywny Node 22: 5/5 testów nowej regresji i 2/2 kontrole składni, z SHA obu plików zgodnym z GitHub (poprzedni kod: 1/4 testów PASS). Nie uruchamiano trzech suit naraz, pełnej macierzy, `npm ci`, prawdziwego emulatora, klientów ani usług live. `backend/package-lock.json` nadal nie istnieje; nie wygenerowano go bez zaufanego rozstrzygnięcia zależności. GitHub Actions pominięto (limit). Zmiana nie aktywuje migracji ani nie zamyka manualnych bramek WP-07.

---

### WP-07 — pełny test łącznego audytu historii i skillStats (2026-11-02)

W zaufanym środowisku z Node >=22, na **pełnym** checkoutcie bez produkcyjnych poświadczeń uruchom:

```sh
node --check tools/attempt-backfill/admin-preflight-summary.mjs
node --check tools/attempt-backfill/admin-migration-preflight.mjs
node --test tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs tools/attempt-backfill/admin-skillstats-inventory.test.mjs
node tools/run-offline-tests.mjs
```

Zbiorczy raport operatora wymaga czterech źródeł: v1, v2, mirror, skillStats. Cztery nowe liczniki `*SkillStats` są agregatami, nie ujawniają identyfikatorów. Każda niezgodność lub niepełny skan odmawia uznania wyniku za kompletny. Nie wywołuj preflight automatycznie na produkcyjnym Firebase: koszt pełnych skanów, brak izolacji transakcyjnej i osobna zgoda operatora. Nie używaj `reviewRequired:false` zamiast dowodów backupu i ręcznej akceptacji.

Faktycznie w tym podpakiecie: odtworzony podzbiór o SHA zgodnym z GitHub, Node.js 22.16.0 `admin-preflight-summary.test.mjs` **14/14 PASS** i 2 kontrole składni PASS; 14/14 integracyjnych scenariuszy w adaptacji V8 z realnymi modułami i zastępczym `node:util`/walidatorem ścieżek. To nie jest natywne wykonanie zintegrowanej suite, pełna macierz, Firestore Emulator ani test usług live. Checkout GitHub nadal blokuje DNS, a brak `backend/package-lock.json` nie pozwala zadeklarować `npm ci`. Bez Gradle/WWW i Actions (limit). WP-07 PARTIAL.

---

### WP-07 — lokalna weryfikacja prywatnego audytu skillStats (2026-11-02)

Nowy moduł operatorowy `tools/attempt-backfill/admin-skillstats-inventory.mjs` nie uruchamia połączenia samodzielnie: `inspectLegacySkillStatsAdminInventory({db})` wymaga wcześniej zaufanego Firebase Admin Firestore. Odczyt jest pełny, bez filtrowania po historycznym właścicielu. Nie uruchamiaj go automatycznie przeciwko produkcji; wymaga osobnej zgody operatora, odseparowanego kontekstu i oceny kosztów skanowania. Wynik zawiera jedynie zbiorcze liczniki aktualnych, przeniesionych i osieroconych statystyk, nie jest kopią zapasową ani spójnym snapshotem.

Na pełnym checkoutcie Node >=22 sprawdź `node --check tools/attempt-backfill/admin-skillstats-inventory.mjs`, `node --check tools/attempt-backfill/admin-skillstats-inventory.test.mjs`, `node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs` oraz `node tools/run-offline-tests.mjs`. Testy atrap nie łączą się z Firestore i są wykrywane przez `tools/offline-tool-tests.mjs`. W tym podpakiecie uruchomiono tylko 9/9 nowych testów i 2/2 kontroli składni w izolowanym podzbiorze (oba nowe pliki zweryfikowane przez SHA); **nie** uruchomiono pełnej macierzy, Firebase Admin/Rules Emulator, `npm ci`, ani produkcyjnego audytu. Przy braku backend lockfile nie udawać instalacji zależności.

Uruchomienie realnego audytu w środowisku zatwierdzonym przez operatora wymaga uprawnionego Admin SDK, aktualnego backupu i kontroli zmian w czasie skanowania. `reviewRequired:false` nie potwierdza pełnej migracji lub skuteczności Firestore Rules. Stare reguły nadal dopuszczają bezpośredni legacy odczyt przez dawnego właściciela. Przed produkcyjnym przełączeniem obowiązują też testy starszych klientów, App Check/IAM, monitoring, rollback i ręczna zgoda.

---

### WP-07 — test granicy tożsamości listy uczniów (2026-11-02)

Aktywny czytnik historii WWW oraz przygotowany adapter SDK korzystają z `web/src/student-roster-identity.js` do sprawdzenia **własnych, enumerowalnych** pól `studentId` i `ownerUserId` otrzymanych z `DocumentSnapshot.data()`. Odrzucają accessors, pola odziedziczone, ukryte i obcy prototyp. Zwykłe dokumenty Student v1 z dodatkowymi polami, w tym z prototypem null, pozostają obsługiwane. Dla kompletnego repozytorium (Node >=22) uruchom:

```sh
node --check web/src/student-roster-identity.js
node --check web/src/student-roster-identity.test.js
node --test web/src/student-roster-identity.test.js web/src/legacy-history-owner-guard.test.js web/src/attempt-firestore-pages.test.js
node tools/run-offline-tests.mjs
```

Faktycznie wykonano tylko natywny nowy helper `7/7 PASS`, dwie kontrole składni i dwa celowane testy integracyjne V8 na odczytanym z GitHub kodzie (reprodukcja przed zmianą, odmowa po zmianie). Pięć dodanych przypadków w istniejących suitach nie zostało uruchomionych natywnie. DNS uniemożliwia pełny checkout, a brak audytowanego `backend/package-lock.json` nadal blokuje zaufane `npm ci` i Admin Emulator. Nie uruchamiano Rules Emulator, Android/Gradle, Vite/browser ani Actions (limit). Brak zmian w Firebase Rules, danych, prywatnych Sources i produkcji; WP-07 PARTIAL.

---

### WP-07 — ponowne potwierdzenie strony SDK po data() (2026-11-02)

Przygotowany, nieaktywny czytnik `attempt-firestore-pages.js` ponownie sprawdza `QuerySnapshot` i całą przypiętą stronę dokumentów po wywołaniach `data()`, także przy drugim odczycie listy uczniów. Odrzuca nowe `hasPendingWrites`, `fromCache`, zamianę obiektu dokumentu i zmianę tożsamości. Nie porównuje referencji `QuerySnapshot.docs` pomiędzy wywołaniami getterów. Regresje: `web/src/attempt-firestore-pages.test.js` — pięć odmów po zmianie metadanych/tożsamości i pozytywna kontrola świeżej tablicy `docs`.

Do wykonania na pełnym checkoutcie: `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js` i `node tools/run-offline-tests.mjs`. W tym przebiegu **27/27 PASS wyłącznie w izolowanej adaptacji V8**, z podstawionym walidatorem ścieżki; nie uruchomiono natywnego Node ani Firestore SDK/Emulator, `npm ci`, Android/WWW E2E lub GitHub Actions (wyczerpany limit). Bez migracji, zmian reguł i wdrożenia; WP-07 PARTIAL.

---

### WP-07 — regresja chronologii zastępczej historii (2026-11-02)

Zwykły odczyt oraz index-error fallback używają tego samego `web/src/legacy-history-chronology.js`. Chronologia respektuje offsety i ułamki sekund RFC3339; brak `completedAt` w starych rekordach nie ukrywa wpisu. Sprawdzenia na pełnym checkoutcie: `node --test web/src/legacy-history-chronology.test.js web/src/cloud-utils.test.js web/src/cloud-utils-account-switch.test.js web/src/legacy-history-complete-query.test.js` i `node tools/run-offline-tests.mjs`. Na izolowanym podzbiorze **5/5** natywnych regresji helpera i **2/2** kontrole składni PASS (Node 22), ale integracyjne testy i pełna macierz nieuruchomione (DNS). Backend lockfile/npm ci, realny Emulator, Android/browser, Actions (limit) i manualne bramki WP-07 nadal oczekują.

---

### WP-07 — kompletna historia WWW ze starszymi wynikami bez daty (2026-11-02)

Firestore `orderBy('payload.completedAt')` wyklucza rekordy bez tego pola. Aktywny `loadHistory()` stosuje zapytanie z samym `where('ownerUserId','==', uid)` i limitem 501, sprawdza serwerowe metadane oraz sortuje zatwierdzone wyniki lokalnie; brak daty nie usuwa historii. Uruchom na pełnym checkoutcie Node >=22:

```sh
node --check web/src/legacy-history-complete-query.js
node --check web/src/legacy-history-complete-query.test.js
node --test web/src/legacy-history-complete-query.test.js web/src/legacy-history-owner-guard.test.js
node tools/run-offline-tests.mjs
```

W tym przebiegu wykonano tylko 5/5 natywnych testów Node na izolowanym podzbiorze i 2/2 kontrole składni; zależne walidatory snapshotu i daty były zastępnikami, więc nie jest to pełny zestaw repo. Nie uruchomiono Firebase SDK/Emulator, `npm ci`, Gradle, przeglądarki ani Actions (limit). Stary klient i historyczne Rules wymagają osobnego odbioru; nie zmieniać reguł ani nie wykonywać produkcyjnej migracji bez zgody operatora. WP-07 PARTIAL.

---

### WP-07 — test filtrowania getterów środowiska offline (2026-11-02)

`tools/offline-environment.mjs` nie wywołuje już `Object.entries` na niezaufanym obiekcie środowiska; korzysta z deskryptorów pól. Własne, enumerowalne stringi z zatwierdzonych nazw są kopiowane, nieznane klucze i niewłasne/nieenumerowalne pola pomijane bez wykonania getterów, a dozwolone accessory powodują odmowę. Wykonaj na pełnym checkoutcie `node --test tools/offline-environment.test.mjs` i `node tools/run-offline-tests.mjs`. W tym cyklu: natywny Node 22.16.0, 10/10 testów oraz 2/2 kontroli składni na izolowanym podzbiorze z plików GitHub o zweryfikowanym SHA bazowym. Pełna macierz, npm ci i emulator nie zostały wykonane. Testy nie są dowodem wdrożenia ani kompatybilności produkcyjnej; Actions pominięto (limit).

---

### WP-07 — testy budżetu stron przygotowanej historii (2026-11-02)

Dla nieaktywnego skomponowanego czytnika v1/v2 sprawdź na pełnym checkoutcie z Node >=22:

```sh
node --check web/src/attempt-firestore-pages.js
node --check web/src/attempt-snapshot-pages.js
node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-validated-read.test.js
node tools/run-offline-tests.mjs
```

Nowy test ponad 100 stron sprawdza **101 obecnych uczniów** z osobnymi kopiami v1 i v2; limit 10 000 rekordów na źródło i 100 stron dla samodzielnego koordynatora pozostają obowiązujące. Odrzucenie błędnego budżetu musi nastąpić przed callbackiem SDK. W izolowanym JavaScript V8 (nie natywnym Node) sprawdzono reprodukcję błędu i naprawę 101/101 oraz uruchomiono adaptację dwóch rzeczywistych plików testowych z GitHub: **26/26 PASS** z uproszczonymi zamiennikami `node:test`/`assert`. Pełne natywne `node --test` nie było uruchomione. Nie traktować tego jako dowodu zapytań Firebase: przed włączeniem klienta wymagane są prawdziwe Rules/Admin Emulator, audyt indeksów, zaufany `backend/package-lock.json` i `npm ci`, backup, audyt własności, zgodność starszych klientów, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Nie zmieniono reguł ani danych. **WP-07 PARTIAL.**

---

### WP-07 — weryfikacja opcjonalnego odczytu per-uczeń (2026-11-01)

Po pobraniu pełnego checkoutu na Node >=22 uruchom `node --test web/src/attempt-validated-read.test.js web/src/attempt-current-student-scope.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowe testy skomponowanego odczytu sprawdzają filtr `payload.studentId` w atrapie SDK, ale **nie** są testami rzeczywistego Firebase Rules. Przed jakąkolwiek aktywacją wykonaj niezależnie testy zapytań właściciela i obecnego ucznia w lokalnym demo Rules Emulator oraz audyt starych klientów. Ten podpakiet nie uruchamia `firebase.js`, nie wdraża indeksów, nie tworzy ani nie usuwa dokumentów i nie zastępuje pełnych testów backendu, wymagającego audytowanego `backend/package-lock.json` i `npm ci`. GitHub Actions pozostają pominięte z powodu wyczerpanego limitu. **WP-07 PARTIAL.**

---

### WP-07 — regresje tożsamości stron Firestore SDK (2026-11-01)

Na pełnym zaufanym checkoutcie (Node >=22) uruchom:

```sh
node --check web/src/attempt-firestore-pages.js
node --check web/src/attempt-firestore-pages.test.js
node --check web/src/attempt-current-student-scope.test.js
node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js
node tools/run-offline-tests.mjs
```

Nowe regresje: v2 z obcym `payload.studentId`, niezgodnym `payload.attemptId`, z getterem identyfikatora albo dziedziczonym `ownerUserId`; przyszły per-student legacy z obcym ID i getterem. Dotychczasowe prawidłowe strony i domyślny `all-owner` pozostają obsługiwane. W tej zmianie **33/33 PASS wyłącznie w adaptacji JavaScript V8** z dokładnych blobów GitHub; adaptery `node:test`/`assert` były zastępcze, więc **nie jest to wynik natywnego Node**. Pełny checkout nadal niedostępny przez DNS, nie wykonano ośmiu etapów offline, `npm ci`, realnego Firebase SDK/Rules/Admin Emulator, testów Android/WWW ani GitHub Actions (limit). Zmiany biblioteczne nie są aktywowane. Legacy odczyt byłego opiekuna pozostaje otwarty; produkcyjny rollout wymaga oddzielnej autoryzacji i dowodów manualnych.

---

### WP-07 — testy przygotowanego odczytu legacy według ucznia (2026-11-01)

Na pełnym checkoutcie z Node.js >=22 uruchom `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js` i następnie `node tools/run-offline-tests.mjs`. Nowy drugi test obejmuje przyszły tryb `legacyReadScope:'current-students'`, filtry `ownerUserId` + `payload.studentId`, kursory, dziecko przeniesione/usunięte, zmianę sesji, ignorowanie filtra przez atrapę SDK i indeks Firestore. Uruchomienie na odtworzonym zestawie dokładnych plików GitHub: **28/28 natywnych Node PASS**, 2 kontrole składni. Nie zastępuje to testów prawdziwego Firebase Rules Emulator ani uruchomienia całego projektu.

Dopóki lokalny Emulator nie potwierdzi działania nowych zapytań przy docelowej regule `ownsStudent`, dotychczasowych klientów i indeksów, **nie** aktywować opcji w `web/src/firebase.js` i nie zmieniać produkcyjnego `allow read`. Bez aktywacji stary problem byłego właściciela nadal istnieje. Wymagane osobno: prywatny backup, audyt własności/orphanów, zaufany backend lockfile + `npm ci`, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Żadnych wdrożeń w tym pakiecie. **WP-07 PARTIAL.**

---

### WP-07 — test niemutowalnej tożsamości skillStats (2026-11-01)

Nowa regresja `legacy skill stats cannot be silently reassigned to a second owned pupil` w `tests/firestore.rules.test.cjs` tworzy dwa fikcyjne profile jednego właściciela i sprawdza odmowę `update` oraz `set` zmieniających `payload.studentId`, bez blokowania korekty `payload.attempts` dla tego samego ucznia. Odpowiedni test statyczny obejmuje także istniejące `attempts`.

Na pełnym, zaufanym checkoutcie wykonaj `node --test tests/security-model.static.test.cjs` i `node tools/run-offline-tests.mjs`; następnie uruchom Rules Emulator w odseparowanym lokalnym projekcie `demo-matkonkurs-rules` według `docs/FIREBASE_REFERENCE_LIBRARY.md`. Nie kieruj testu na rzeczywisty projekt: suite używa `clearFirestore()` i wymaga prawidłowego loopback hosta. Dopiero po teście rzeczywistych reguł, zgodności klientów oraz ręcznej zgodzie można planować deploy.

W tym przebiegu przeprowadzono **izolowaną adaptację 11 testów statycznych V8** z aktualnych plików GitHub: przed zmianą 10/11, po 11/11 PASS; składnię dwóch edytowanych plików testowych sparsowano. Nie uruchomiono natywnego Node suite ani Firebase Emulator z powodu braku pełnego checkoutu, zależności i potwierdzonego lockfile; brak GitHub Actions (limit). WP-07 PARTIAL.

---

### WP-07 — lokalny test jawnych kategorii LC_* (2026-11-01)

Offline runner przekazuje do procesów tylko podstawowe zmienne hosta i standardowe kategorie locale POSIX/glibc. Niestandardowe LC_API_TOKEN i LC_FIREBASE_KEY są pomijane tak samo jak NPM_TOKEN i NODE_OPTIONS.

Na pełnym checkoutcie Node >=22 należy uruchomić osobno: node --check tools/offline-environment.mjs; node --check tools/offline-environment.test.mjs; node --test tools/offline-environment.test.mjs; node tools/run-offline-tests.mjs.

W tym przebiegu faktycznie wykonano tylko dwa sprawdzenia składni oraz sześć testów pomocniczego modułu na izolowanym, zgodnym z Git SHA podzbiorze: 6/6 PASS, dwa nowe FAIL przed poprawką. Ośmiu etapów na pełnym checkoutcie, npm ci, emulatorów Firebase, Gradle, WWW/browser i usług live nie uruchomiono. Actions pominięto (limit). Filtr nie jest sandboxem. WP-07 PARTIAL.

---

### WP-07 — kontrola projektu i adresu przed Rules Emulator (2026-11-01)

`tests/firestore.rules.test.cjs` uruchamia czyszczenie danych **całego lokalnego emulatora** między przypadkami. Nie uruchamiaj tego testu przeciwko zdalnemu serwerowi ani właściwemu projektowi Firebase. Nowy `tests/firestore-rules-environment.cjs` wymaga `demo-matkonkurs-rules`, zgodności ustawionych `GCLOUD_PROJECT`/`GOOGLE_CLOUD_PROJECT`/`GCP_PROJECT`/`FIREBASE_PROJECT` i `FIRESTORE_EMULATOR_HOST` wskazującego loopback z portem 1–65535. Sprawdzenie następuje przed importem `@firebase/rules-unit-testing`.

Bez instalacji SDK: `node --test tests/firestore-rules-environment.test.cjs`; pełna macierz: `node tools/run-offline-tests.mjs`. Rzeczywista akceptacja Rules wymaga osobno `GCLOUD_PROJECT=demo-matkonkurs-rules npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'` po instalacji zatwierdzonych zależności. Sam test preflight nie uruchamia Rules Emulator i nie potwierdza uprawnień klienta. Zakres uruchomiony w tej zmianie: 2/2 natywne testy helpera i izolowanego nagłówka entrypointu (nie całej suite), 3/3 kontrole składni, Node 22.16.0. WP-07 PARTIAL; brak `npm ci`, pełnego offline runnera i testów Firebase SDK/Rules.

---

### WP-07 — walidacja enumerowalności eksportu Attempt (2026-11-01)

Przygotowany operatorowy backfill wymaga, by każde obowiązkowe pole eksportu legacy/v2 było własnym, enumerowalnym polem danych: `structuredClone` pomija `enumerable:false`. Bramka `tools/attempt-backfill/exact-enumerable-record.mjs` jest niezależna od Firebase SDK. Test pomocniczy można uruchomić bez npm: `node --test tools/attempt-backfill/exact-enumerable-record.test.mjs`. Na pełnym checkoutcie obowiązkowo wykonać też `node --test tools/attempt-backfill/create-only.test.mjs` oraz `node tools/run-offline-tests.mjs`. Dopisane scenariusze integracyjne sprawdzają pola ukryte w wierszach legacy i v2 przed odczytami Admin oraz przy zapisie; nie zostały wykonane w izolowanym środowisku. Wykonano 6/6 testów helpera i 2/2 kontrole składni (Node 22.16.0), bez pełnego checkoutu, npm ci, emulatorów i GitHub Actions. Migracja produkcyjna nie została uruchomiona; WP-07 PARTIAL.

---

### WP-07 — bezpieczne porównanie źródłowego snapshotu Admin (2026-11-01)

**WP-07 PARTIAL.** Nieaktywny transakcyjny writer migracji Attempt v1 → v2 porównywał surowy obiekt zwrócony przez adapter `transaction.get(...).data()` z walidowaną kopią za pomocą `isDeepStrictEqual`. W Node.js takie porównanie **wywołuje gettery**, a getter zwracający prawidłową wartość może przejść porównanie. Przy podmienionym / syntetycznym adapterze możliwy był niepożądany efekt uboczny lub akceptacja źródła z akcesorem. Teraz snapshot jest porównywany z zaufanym szablonem wyłącznie poprzez własne, enumerowalne deskryptory danych; zagnieżdżone Proxy, gettery, pola dodatkowe i brakujące są odrzucane bez wykonywania pułapek. Zgodne zwykłe obiekty i null-prototype pozostają akceptowane. Nie zmieniono Firestore Rules, schematów, Room, klientów, uprawnień ani zależności; nie wykonywano migracji.

**Faktycznie wykonano:** Node.js 22.16.0 — 7/7 natywnych regresji nowego helpera PASS oraz 2/2 kontrole `node --check` PASS na izolowanym podzbiorze. Reprodukcja w Node potwierdza, że stary `isDeepStrictEqual` wywoływał getter i uznawał taki obiekt za równy. Dwa nowe testy integracyjne writera dopisano, **ale nie uruchomiono** bez pełnego checkoutu. Brak `node tools/run-offline-tests.mjs`, zweryfikowanego `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator, Gradle i testów WWW/przeglądarkowych. Actions pominięto (limit).

**NEXT:** na pełnym checkoutcie wykonać `node --test tools/attempt-backfill/*.test.mjs`, całą ośmioetapową macierz offline i rzeczywiste testy Admin/Rules Emulator na fikcyjnych kontach po audycie lockfile/npm. Nadal otwarty bezpośredni odczyt legacy przez dawnego właściciela. Przed migracją produkcyjną konieczne są backup, audyt własności i orphanów, IAM/Auth/App Check, starsze klienty, monitoring, rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

### WP-07 — serializacja konfliktów w testach Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Poprawiono przygotowane, ale jeszcze niewykonane testy konkurencyjnej zmiany właściciela ucznia i edycji legacy. Poprzedni test wykonywał i oczekiwał na zewnętrzny zapis **wewnątrz** transakcji po `tx.get()`, co przy pesymistycznej blokadzie odczytu Firestore mogło zakleszczyć suite. Nowe scenariusze rozpoczynają pisanie równolegle **poza** transakcją i sprawdzają dwa legalne porządki serializacji: odmowę stworzenia kopii po zmianie źródła/właściciela albo utworzenie niezmiennej kopii **przed** zmianą. Używają precyzji nanosekund `createTime/updateTime`, wymagają neutralnej odmowy przy braku kopii, zachowują fikcyjne dane, ograniczone sprzątanie i bramkę demo projektu. Nie deklarują deterministycznej liczby retry; to nie jest dowód testu emulatorowego.

**Wykonane:** Node.js 22.16.0, 9/9 natywnych testów nowego helpera serializacji PASS, 2/2 kontrole składni helpera i testów PASS na odtworzonym lokalnie podzbiorze. Pełne testy `backend/emulator-tests/*.test.mjs` **nieuruchomione**: brak kompletnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i Firebase Emulator. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, Rules Emulator, Android/WWW, usług live, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** pełny checkout, audyt lockfile i `npm ci`, lokalna macierz offline oraz rzeczywiste testy Admin/Rules Emulator, w tym obserwacja obu możliwych kolejności zapisu. Bezpośredni odczyt legacy przez dawnego właściciela nadal nie jest rozwiązany. Przed wdrożeniem wymagane: backup, audyt bieżącej własności/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

### WP-07 — jak uruchomić nową regresję Admin SDK Emulator (2026-11-01)

Zależności i kontrola bezpieczeństwa środowiska: najpierw sprawdzony `backend/package-lock.json`, root/backend `npm ci`, a następnie pełny checkout z Node >=22 i Firebase CLI. Do kontroli niewymagających Firebase SDK:

```sh
node --check backend/emulator-tests/attempt-backfill-admin.test.mjs
node --check backend/test/attempt-backfill-emulator-gate.test.mjs
node --test backend/test/attempt-backfill-emulator-gate.test.mjs
node tools/run-offline-tests.mjs
```

Prawdziwe testy transakcyjne uruchamiaj **wyłącznie** na demo Firestore Emulator (bez poświadczeń i realnych uczniów), dotychczasową komendą `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-backend 'npm --prefix backend run test:firestore-emulator'`. Skrypt backendu automatycznie uwzględnia nowy plik `emulator-tests/*.test.mjs`; istniejącego skryptu i zależności nie zmieniono. Nie jest to test reguł klienta, który wymaga osobnego Rules Emulator.

**Wykonano teraz tylko** Node.js 22.16.0: 2/2 testy fail-closed środowiska PASS i 2/2 kontrole składni PASS na lokalnych kopiach kodu zgodnych z GitHub blob SHA. Pięć testów wymagających rzeczywistego Admin SDK dodano, **nie uruchomiono** (brak audytowanego `backend/package-lock.json`, `npm ci` i emulatora); pełnego checkoutu i osiem etapów offline również nie wykonano. GitHub Actions pominięto z powodu limitu. Przed pracą z danymi produkcyjnymi nadal obowiązują ręczne bramki WP-07. **WP-07 PARTIAL.**

---

### WP-07 — regresja enumerowalności pól przed atomowym backfill (2026-11-01)

Wymagane na pełnym checkoutcie z Node >= 22:

```sh
node --check tools/attempt-backfill/atomic-owner-fenced-create.mjs
node --check tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/*.test.mjs
node tools/run-offline-tests.mjs
```

Regresja sprawdza 9 wariantów nieenumerowalnych wymaganych pól envelope, Attempt i rankingKey, które `structuredClone` pominąłby podczas tworzenia `attemptsV2`. Przed zmianą test przyjmował niekompletne rekordy, po zmianie writer odmawia przed jakimkolwiek SDK I/O. Faktycznie wykonano izolowaną adaptację testów JavaScript V8 na kodzie pobranym z GitHub: przed zmianą 10/11 PASS, po 11/11 PASS, parsowanie kodu/testów PASS. Jest to emulacja części `node:test`, `structuredClone` i utili Node, **nie** natywny `node --test` ani test prawdziwego SDK. Brak pełnego checkoutu (DNS), `npm ci`, potwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite, testów live. GitHub Actions nie uruchamiano z powodu limitu. Nie uruchamiać backfill bez osobnych manualnych dowodów i autoryzacji operatora. **WP-07 PARTIAL.**

---

### WP-07 — regresja wartosci skalarnych transakcyjnego writer (2026-11-01)

Na pelnym checkoutcie (Node >=22) uruchom:

```sh
node --check tools/attempt-backfill/atomic-owner-fenced-create.mjs
node --check tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/*.test.mjs
node tools/run-offline-tests.mjs
```

W tym przebiegu wykonano jedynie dwie kontrole skladni i natywne regresje writer: przed poprawka 7/9 PASS, po zmianie 10/10 PASS, na odtworzonym podzbiorze plikow Node 22.16.0. Nie wykonano pelnego checkoutu, pozostałych etapow offline, `backend/package-lock.json` / `npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/przegladarki ani live. GitHub Actions pominieto z powodu limitu. Przed migracja wymagane sa niezalezne manualne dowody backupu, audytu obecnych wlascicieli, IAM/Auth/App Check, kompatybilnosci i rollbacku oraz autoryzacja operatora. **WP-07 PARTIAL.**

---

### WP-07 — regresje transakcyjnej tozsamosci ucznia (2026-11-01)

Na pelnym checkoutcie uruchom:
```sh
node --check tools/attempt-backfill/atomic-owner-fenced-create.mjs
node --check tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --check tools/attempt-backfill/transaction-current-student.test.mjs
node --test tools/attempt-backfill/atomic-owner-fenced-create.test.mjs tools/attempt-backfill/transaction-current-student.test.mjs
node --test tools/attempt-backfill/*.test.mjs
node tools/run-offline-tests.mjs
```
W przebiegu wykonano Node.js 22.16.0: 13/13 natywnych testow PASS i 3 kontrole skladni PASS, lecz tylko na rekonstruowanym podzbiorze z uproszczonym `versionedAttemptDocumentSegments`. Zestaw bazowy 7 testow otrzymal pelny Student v1 w atrapach, nowe 6 testow obejmuje brak i rozbieznosc studentId, getter, Proxy oraz prawidlowy null-prototype. Przed zmiana 3/4 podstawowych nowych regresji nie przechodzily. Nie ma dowodu testu pelnego repo ani Admin/Rules Emulator, `npm ci` i backend lockfile, Gradle/Vite, live Firebase lub GitHub Actions (limit). Nie uruchamiaj migracji bez wymaganych dowodow operatorskich i zgody. **WP-07 PARTIAL.**

---

### WP-07 — test nieaktywnego adaptera Admin backfill (2026-11-01)

Na zaufanym pelnym checkoutcie z Node >=22 uruchom:
- node --check tools/attempt-backfill/admin-backfill-adapter.mjs
- node --check tools/attempt-backfill/admin-backfill-adapter.test.mjs
- node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs
- node --test tools/attempt-backfill/*.test.mjs
- node tools/run-offline-tests.mjs

W tym przebiegu: Node.js 22.16.0, node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs: 10/10 PASS w odtworzonym lokalnie podzbiorze; node --check nowych 2 plikow: 2/2 PASS. Git blob SHA obu nowych plikow zgodny z lokalnie testowanym kodem. Istniejace moduly zalezne zostaly odtworzone jako podzbior, nie jest to dowod testu na pelnym checkoutcie ani test rzeczywistego SDK/emulatora. Nie uruchomiono pelnego node tools/run-offline-tests.mjs (DNS github.com blokuje checkout), zaufanego backend/package-lock.json i npm ci, rzeczywistego Firebase Admin/Rules Emulator, Android/Gradle, WWW/Vite/browser ani uslug live. GitHub Actions pominieto (limit). Nastepny krok to test adaptera z rzeczywistym SDK i emulatorem, w tym transakcyjne retry i zmiana wlasciciela pomiedzy odczytami oraz czesciowo przerwana partia. Przed wlaczeniem write operator musi potwierdzic backup, raport obecnych wlascicieli i orphanow, IAM/Auth/App Check, stare klienty, monitoring, rollback i zgode. **WP-07 PARTIAL.**

---

### WP-07 — test nieaktywnego transakcyjnego adaptera backfill (2026-11-01)

Na zaufanym checkoutcie z Node >=22:

```sh
node --check tools/attempt-backfill/atomic-owner-fenced-create.mjs
node --check tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/atomic-owner-fenced-create.test.mjs
node --test tools/attempt-backfill/*.test.mjs
node tools/run-offline-tests.mjs
```

W przebiegu przygotowującym zmianę wykonano **7/7 nowych testów PASS** i **2/2 kontrole składni PASS** w Node 22.16.0 na izolowanym podzbiorze. Dwa wykorzystane istniejące moduły WWW zostały porównane z `main` przez Git blob SHA. Testy używają atrap Firestore `runTransaction/get/create`, **nie** prawdziwego Firebase Admin SDK ani Rules Emulator; pełnego checkoutu i ośmiu etapów offline nie wykonano. Nie wykonywano `npm ci` (wymagany zaufany `backend/package-lock.json`), Gradle, Vite/browser, usług produkcyjnych ani GitHub Actions (limit). W Emulatorze należy sprawdzić konflikt, równoległą zmianę właściciela, zmianę dokumentu źródłowego, istnienie celu i zachowanie `transaction.create` przy ponowieniu transakcji. Sama flaga approval nie jest dowodem ręcznego odbioru. WP-07 PARTIAL.

---

### WP-07 — sprawdzenie prywatnych tablic eksportu (2026-11-01)

`readBackfillEntryOptions` wymaga `legacyDocuments` i `existingV2Documents` jako zwykłych, gęstych tablic do 10 000 elementów, bez getterów indeksów, nadpisanego iteratora, pól dodatkowych, symboli i obcego prototypu. Natywnie uruchomiono Node.js 22.16.0 na odtworzonym podzbiorze o zgodnych Git blob SHA: `node --test backfill-entry-options.test.mjs backfill-collection-shape.test.mjs` **16/16 PASS** (nowe regresje przed poprawką 2/8 PASS) i `node --check` trzech plików **3/3 PASS**. Dwa testy integracyjne dopisane do `create-only.test.mjs` **nie były uruchomione** z uwagi na brak kompletnego checkoutu/DNS.

Na pełnym checkoutcie: `node --test tools/attempt-backfill/*.test.mjs` i `node tools/run-offline-tests.mjs`. Osobne etapy: sprawdzony `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator na fikcyjnych kontach, Android/Gradle, WWW/Vite i ręczny odbiór. Nic z tych etapów nie zostało tu wykonane; GitHub Actions pominięto (limit). Bez operatorowego backupu, audytu własności, IAM/Auth/App Check, kompatybilności klientów, monitoringu/rollback i zgody nie uruchamiać produkcyjnego backfill. **WP-07 PARTIAL.**

---

### WP-07 — kontrola opcji operatorskiego create-only (2026-11-01)

Natywnie uruchomiono `node --test tools/attempt-backfill/backfill-entry-options.test.mjs` (**8/8 PASS**) oraz dwie kontrole `node --check` na lokalnie utworzonym, odizolowanym helperze/testach (Node 22.16.0). Pełny checkout nadal blokuje DNS github.com. Nowe trzy testy integracyjne zostały dopisane do `create-only.test.mjs`, ale nie zostały wykonane natywnie; po odzyskaniu repo uruchomić `node --test tools/attempt-backfill/*.test.mjs` i `node tools/run-offline-tests.mjs`. Nie wykonano `npm ci` (brak zatwierdzonego backend lockfile), Firebase Admin/Rules Emulator, Gradle, Vite/browser ani produkcyjnej migracji. GitHub Actions pominięto z uwagi na limit. Manualne potwierdzenie backupu, właścicieli, IAM/Auth/App Check, zgodności starych klientów, monitoringu i rollbacku pozostaje wymagane. WP-07 PARTIAL.

---

### WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01): kontrole lokalne

Po pełnym zaufanym checkoutcie na Node >= 22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs` oraz `node tools/run-offline-tests.mjs`. Nowe przypadki pilnują błędnego rozbicia punktów przy dry-run i przed zapisem, ponownego odczytu zmienionych danych oraz poprawnego IEEE-754. W tym przebiegu wykonano **32/32 adaptowanych przypadków V8 PASS** (31/32 na wersji poprzedniej), **nie** natywny Node. Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit. Pozostają niezależne bramki backupu, własności, IAM/Auth/App Check, zgodności starych klientów, monitoringu/rollback i zgody operatora. WP-07 PARTIAL.

---

### WP-07 — lokalne regresje deskryptorów danych historii (2026-11-01)

Na pełnym checkoutcie Node >=22 uruchomić:

    node --test web/src/history-merge-accessor-boundary.test.js web/src/history-merge-regression.test.js web/src/history-completion-provenance.test.js
    node tools/run-offline-tests.mjs

W tej iteracji: Node 22.16.0 na zrekonstruowanym podzbiorze zgodnym z Git blob SHA. Nowe regresje 3/13 PASS przed zmianą, 15/15 PASS po; wraz z dwoma zaktualizowanymi testami historycznymi 30/30 PASS. Sześć node --check PASS. Nie był to pełny checkout, więc nie wykonano całej ośmioetapowej macierzy, npm ci, zweryfikowanego backend/package-lock.json (brak), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani usług produkcyjnych. GitHub Actions pominięte ze względu na limit. Pozostają manualne bramki backupu, własności danych, IAM/Auth/App Check, starszych klientów, monitoringu/rollback i zgody operatora. WP-07 PARTIAL.

---

### WP-07 — testy czasu zakończenia przy zbieżnych kopiach historii (2026-11-01)

Na pełnym checkoutcie Node >= 22 uruchom:

```sh
node --test web/src/history-completion-provenance.test.js web/src/history-provenance-merge.test.js web/src/history-merge-score-provenance.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js web/src/history-point-breakdown-parity.test.js web/src/history-answer-count-parity.test.js
node tools/run-offline-tests.mjs
```

W tej iteracji na odtworzonym, zweryfikowanym Git blob SHA podzbiorze uruchomiono natywnie siedem wymienionych zestawów w Node.js 22.16.0: **59/59 PASS** po zmianie (nowe regresje 3/8 przed); dodatkowo **11/11 `node --check` PASS**. Odtwarzany zestaw nie jest pełnym checkoutem: ośmiu etapów runnera nie uruchomiono; brak `backend/package-lock.json` i zaufanego `npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/browser i produkcyjnego IAM/Auth/App Check. GitHub Actions nie uruchamiano z powodu limitu. Przed migracją zachować odrębne manualne bramki backupu, audytu właścicieli, zgodności dawnych klientów, monitoringu, rollback i decyzji operatora. WP-07 PARTIAL.

---

### WP-07 — regresje argumentów przygotowanego dual-read (2026-10-31)

Na kompletnym zaufanym checkoutcie (Node >=22) uruchom:

```sh
node --check web/src/attempt-dual-read.js
node --check web/src/attempt-dual-read.test.js
node --test web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```

Cztery dodane testy obejmują odrzucenie getterów trzech parametrów bez ich wykonania, nieoczekiwane i symboliczne klucze, niepełny argument, poprawny obiekt z prototypem null oraz neutralny błąd null/odwołanego Proxy. Na rzeczywistych modułach i 24 testach z GitHub wykonano wyłącznie izolowaną adaptację V8 (**21/24 PASS przed, 24/24 PASS po**); **nie** uruchomiono natywnej suity ani całej macierzy z powodu DNS blokującego checkout. Nie wykonano `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/browser, live lub Actions (limit). Odbiór bezpieczeństwa v2 i ręczne backup/audyt/IAM/Auth/App Check/zgodność starych klientów/monitoring/rollback pozostają otwarte. WP-07 PARTIAL.

---

### WP-07 — regresja składowych punktacji w nieaktywnym dual-read (2026-10-31)

Na pełnym checkoutcie z Node.js >=22 uruchom `node --test web/src/attempt-dual-read.test.js`, następnie `node tools/run-offline-tests.mjs`. Nowe przypadki dla legacy i `attemptsV2` odrzucają pozornie poprawne procenty przy sprzecznych `earnedPoints` lub `startPoints`; testy poprawnego zaokrąglenia i ujemnej kary mają zgodne rozbicie, osobna próbka `0.1 + 0.2 ≈ 0.3` jest dozwolona. W bieżącym przebiegu wykonano **tylko adaptowane 20/20 przypadków V8 PASS** na rzeczywistym kodzie/testach pobranych z GitHub (przed zmianą 19/20 PASS), **nie natywny Node `--test`**. Brak pełnego checkoutu przez DNS; nie wykonywano macierzy offline, `npm ci`, audytu `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/przeglądarki ani manualnego odbioru. GitHub Actions pominięto zgodnie z limitem. WP-07 PARTIAL; migrację produkcyjną i zmianę Rules nadal blokują ręczne bramki.

---

### WP-07 — regresje kolizji spójnych wyników historii (2026-10-31)

Na kompletnym checkoutcie Node >= 22 uruchom:
```sh
node --test web/src/history-merge-score-provenance.test.js web/src/history-provenance-merge.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js
node tools/run-offline-tests.mjs
```
Nowe regresje wymagają pierwszeństwa wyniku serwerowego przy innej, ale spójnej punktacji, innym rozbiciu punktów, licznikach, czasie lub brakujących polach lokalnego archiwum; chronią też zgodne kopie i odzysk po uszkodzonym wyniku serwerowym. Lokalnie wykonano **38/38 natywnych testów PASS** w odtworzonym podzbiorze (przed poprawką nowy zestaw **2/7 PASS**), plus **2/2 `node --check` PASS**. SHA dotychczasowych modułów i testów zgadzały się z bazą GitHub, SHA nowego modułu i testu z gałęzi zgadzały się z lokalnymi plikami. **Nie** wykonywano pełnego checkoutu ani całego runnera offline z powodu DNS do GitHub; nie ma dowodu `npm ci`, lockfile backendu (nie istnieje), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki, live lub ręcznej migracji. GitHub Actions pominięto ze względu na limit. Własność legacy Firestore i bramki WP-07 pozostają otwarte.

---

### WP-07 — lokalne/serwerowe scalenie historii: proweniencja identyfikatora (2026-10-31)

Na pełnym zaufanym checkoutcie z Node >=22 uruchom:

```sh
node --test web/src/history-provenance-merge.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js
node tools/run-offline-tests.mjs
```

Nowe regresje sprawdzają kolizje tej samej pary `studentId/attemptId` przy różnych `rankingKey`, `testId`, źródłach i flagach rankingu, brakujących metadanych, błędnych getterach, odmiennym porządku kluczy JSON oraz odzysk historii z uszkodzonego rekordu serwerowego. Wynik lokalny nie jest kasowany, lecz nie zastępuje poprawnego serwerowego przy konflikcie proweniencji. Natywne testy na izolowanym podzbiorze o zweryfikowanych bazowych Git blob SHA: nowe 3/8 PASS przed poprawką i 8/8 PASS po, razem z dwoma odtworzonymi zestawami 31/31 PASS. Dwie kontrole `node --check` PASS. Testowane nowe i zmienione bloby odpowiadają GitHub SHA; to nie jest kompletny checkout ani test Firebase SDK.

Nie wykonano pełnej macierzy offline, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/przeglądarki, testów live i wdrożenia. GitHub Actions nie uruchamiano (limit). Nadal wymagane są serwerowa migracja historii, Rules/Admin Emulator na fikcyjnych kontach, backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczne zatwierdzenie. WP-07 PARTIAL.

---

### WP-07 — natywne regresje spójności odpowiedzi w przywróconej historii (2026-10-31)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/history-answer-count-parity.test.js web/src/archived-point-breakdown.test.js web/src/history-merge-regression.test.js`, następnie `node tools/run-offline-tests.mjs`. Nowe regresje obejmują nadliczbowe i niepełne liczniki, niepoprawne typy, zgodne pominięcia, odmowę zastąpienia rekordu serwerowego oraz getter z prywatnym błędem.

Na izolowanym podzbiorze zgodnym z bazowymi SHA GitHub wykonano Node 22.16.0: **2/7 PASS przed poprawką**, po poprawce **20/20 PASS** w trzech wymienionych plikach; `node --check` trzech zmienionych modułów PASS. Nie wykonano pełnego checkoutu i ośmioetapowej macierzy, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/browser ani produkcji. GitHub Actions celowo pominięte (limit). Test klientowy nie zastępuje reguł Firestore; historyczny owner legacy pozostaje bramką migracji v2 i wymaga backupu, audytu, Auth/App Check, kompatybilności starszych klientów, rollbacku oraz zgody operatora. WP-07 PARTIAL.

---

### WP-07 — test lokalnej punktacji i scalenia historii (2026-10-31)

Na pełnym checkoutcie Node.js >=22 uruchom `node --test web/src/history-point-breakdown-parity.test.js web/src/history-score-text.test.js web/src/history-merge-regression.test.js`, potem `node tools/run-offline-tests.mjs`. Nowy test obejmuje fałszywą poprawność rozbicia, agregaty, precedencję kopii zdalnej, częściowe archiwum, ujemne kary, IEEE-754 i getter z prywatnym błędem.

Przed PR w lokalnie odtworzonym podzbiorze Node.js 22.16.0: **2/6 PASS przed, 6/6 PASS po**, `node --check` modułu i testu **2/2 PASS**; na oryginalnych modułach odczytanych z GitHub w V8 **2/5 przed, 5/5 po**. Nie uruchamiano pełnych suite'ów repo ani Firebase SDK/Emulator, `npm ci`, `backend/package-lock.json`, Gradle, Vite/browser, produkcji czy Actions (limit). Przed serwerowym odcięciem dawnych właścicieli nadal wymagane są zaufany pełny checkout, backup/audyt właścicieli, IAM/Auth/App Check, starsze klienty, monitoring/rollback i ręczna zgoda operatora. WP-07 PARTIAL.

---

### WP-07 — test spójności rozbicia punktów historii (2026-10-31)

Na kompletnym checkoutcie z Node >=22 uruchom `node --test web/src/archived-point-breakdown.test.js web/src/legacy-unversioned-consistency.test.js`, a następnie `node tools/run-offline-tests.mjs`. Walidacja klienta odrzuca `startPoints + earnedPoints != totalPoints` w pełnym Attempt v1 i częściowych dokumentach legacy, przy tolerancji błędu dodawania liczb zmiennoprzecinkowych. Brak składnika nie oznacza automatycznej utraty archiwum. Nowy test obejmuje także kary, zaokrąglenia, overflow, gettery i brak modyfikacji rekordu.

**Faktyczna kontrola przed PR:** Node.js 22.16.0 na lokalnie odtworzonych modułach o sprawdzonych bazowych SHA GitHub: nowe regresje wykazały 2/4 PASS przed poprawką; po poprawce **11/11 PASS** (6 nowych + 5 istniejących). Kontrola składni zmienionych dwóch modułów i nowego testu **3/3 PASS**. Nie wykonywano pełnego checkoutu, ośmiu etapów offline, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Rules/Admin Emulator, Gradle, Vite/przeglądarki ani live (DNS kontenera nie rozwiązuje GitHub). GitHub Actions pominięto z powodu limitu. Przed migracją Firestore v2 wymagane są backup, audyt własności, IAM/Auth/App Check, testy starych klientów, monitoring/rollback i ręczna zgoda. **WP-07 PARTIAL.**

---

### WP-07 — regresje niesprzecznej częściowej historii WWW (2026-10-31)

Na zaufanym, kompletnym checkoutcie z Node.js >=22 uruchom `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-unversioned-consistency.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe testy sprawdzają, że rekord bez `schemaVersion` nie może twierdzić jednocześnie `2/10 punktów` i `99%`, nie może przekraczać maksimum ani deklarować więcej odpowiedzi niż pytań; poprawne częściowe dane oraz ujemne kary pozostają zgodne. Na lokalnie odtworzonym, bajtowo zgodnym podzbiorze Node 22.16.0: **11/11 PASS**, trzy kontrole składni **3/3 PASS**; na poprzedniej implementacji nowe regresje dawały **2 PASS / 3 FAIL**. Nie twierdzimy, że uruchomiono wszystkie testy repozytorium.

Nie uruchomiono `node tools/run-offline-tests.mjs` dla pełnego repo, `npm ci`, zweryfikowanego backend lockfile, Firebase Emulator, Gradle, Vite/browser ani testów produkcyjnych (DNS kontenera nadal nie rozwiązuje GitHub/npm). Nie uruchamiano GitHub Actions z powodu wyczerpanego limitu. Bramka serwerowej własności historii, backup, audyt orphanów/IAM/Auth/App Check, kompatybilność starszych klientów, monitoring/rollback i manualna akceptacja pozostają otwarte. WP-07 PARTIAL.

---

### WP-07 — sprawdzenie proweniencji rankingu WWW v0 (2026-10-31)

Na kompletnym checkoutcie Node >=22 uruchom `node --test web/src/source-ranking-regression.test.js web/src/legacy-public-attempt-shape.test.js`, a następnie `node tools/run-offline-tests.mjs`. Regresje potwierdzają, że `source:'web-history-v0'` nie może mieć `rankingEligible:true` nawet przy `isDemoOffline:false`, podczas gdy prawidłowe wpisy i inne wersjonowane źródła pozostają obsługiwane. Wykonano natywnie 5/5 skoncentrowanych testów Node 22.16.0 na odtworzonych modułach o sprawdzonym Git blob SHA, a przed poprawką odtworzono obie fałszywe akceptacje. Kontrola składni modułu i nowego testu PASS. **Nie wykonano** całej istniejącej suity ani pełnej macierzy offline (DNS blokuje checkout), `npm ci`, zatwierdzonego lockfile backendu, Firebase Rules/Admin Emulator, Gradle, Vite/browser ani testów produkcyjnych. GitHub Actions pominięte z powodu limitu. Ręczne dowody WP-07 pozostają do wykonania; WP-07 PARTIAL.

---

### WP-07 — zgodność demo i rankingEligible w historii WWW (2026-10-31)

Po pobraniu kompletnego checkoutu na Node >=22 uruchom `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-history-server-snapshot.test.js` i `node tools/run-offline-tests.mjs`. Filtr aktywnej historii odrzuca demo/offline z `rankingEligible:true`; regresje obejmują pełny Attempt v1 i częściowe legacy. Przed PR sprawdzono na faktycznych blobach GitHub **20/20 adaptowanych przypadków V8 PASS**, nie natywne Node ani SDK. Pełny checkout nadal blokuje DNS; brak `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, przeglądarki i manualnego odbioru. GitHub Actions pominięte (limit). WP-07 PARTIAL.

### WP-07 — parsowanie jednostkowych testów backendu i importera (2026-10-31)

Etap składni `node tools/run-offline-tests.mjs` obejmuje teraz także pliki `.mjs/.js/.cjs` bezpośrednio w `backend/test/` i `tools/source-importer/test/`. Brak katalogu albo wymaganego `generation-core.test.mjs` / `indexer.test.mjs` uniemożliwia pozytywny wynik. To tylko `node --check` bez importowania bibliotek i nie zastępuje `node --test` ani Firebase Emulator. Lokalnie na odtworzonym podzbiorze sprawdzono 10/10 testów Node oraz 2/2 kontrole składni; całej macierzy nie wykonano z powodu DNS. Nadal brak zweryfikowanego `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator, Gradle, przeglądarki i manualnego odbioru. GitHub Actions pominięte (limit). WP-07 PARTIAL.

### WP-07 — test certyfikatu podpisującego APK w offline runnerze (2026-10-31)

Szósty etap `node tools/run-offline-tests.mjs` wymaga teraz **obu** testów Node: `tests/security-model.static.test.cjs` i `tests/certificate-parser.test.cjs`. Dotychczas testy prawidłowego odcisku SHA-1/SHA-256, rotacji podpisu i odrzucania Source Stamp nie były uruchamiane przez macierz, mimo że plik istniał w repo. Brak pliku blokuje rozpoczęcie macierzy; negatywne `node:test` zatrzymuje wynik 8/8. To test parsera certyfikatu **bez** faktycznego podpisania APK, bez keystore i bez urządzenia.

Na lokalnie odtworzonych plikach o zgodnych Git SHA, Node 22.16.0: `node --test tests/certificate-parser.test.cjs` **14/14 PASS**, `node --test` izolowanego testu integracji z rzeczywistym modułem runnera **4/4 PASS**, razem **18/18 PASS**; `node --check tools/run-offline-tests.mjs` PASS. Przed zmianą test integracji wykazał 3 FAIL / 1 PASS. Dodano odpowiednie regresje do `tools/run-offline-tests.test.mjs`, lecz **nie uruchomiono repozytoryjnego testu ani pełnej macierzy na całym checkoutcie**, bo kontener nie rozwiązuje DNS GitHub. Nie wykonywano `npm ci`, Firebase Admin/Rules Emulator, testów Android/Gradle, Vite/przeglądarki, publikacji ani GitHub Actions (limit). `backend/package-lock.json` nadal wymaga zaufanego wygenerowania i weryfikacji.

Kiedy dostępny jest pełny checkout, uruchom `node --test tools/run-offline-tests.test.mjs tests/certificate-parser.test.cjs`, następnie `node tools/run-offline-tests.mjs`. Ta zmiana nie zamyka WP-07: migracje historii Firestore v1/v2 i ochrona serwerowa poprzedniego właściciela nadal wymagają SDK/Rules Emulator, audytu, backupu, App Check, kompatybilności starszych klientów, monitoringu i zgody operatora.

---

### WP-07 — naprawa testu discovery i rozszerzenie wykrywania regresji Node (2026-10-31)

W ośmiopakietowej macierzy offline `tools/run-offline-tests.test.mjs` miał błędną atrapę `put()`: zapisywał plik, ale nie zwracał jego ścieżki. Test integracji nowego autodiscovery z poprzedniego PR porównywał zatem plan z `undefined` i nie mógł przejść na pełnym repo. Atrapa zwraca teraz rzeczywistą ścieżkę pliku. Jednocześnie `discoverOfflineToolTests` zbiera pliki `*.test.mjs`, `*.test.cjs` i `*.test.js` bezpośrednio z `tools/` i `tools/attempt-backfill/`, żeby regresje CommonJS nie były po cichu pomijane. Dotychczasowe testy obowiązkowe nadal są wymagane, a Firebase SDK/Rules Emulator nie jest uruchamiany przez tę automatyczną selekcję.

Faktyczne lokalne kontrole Node 22.16.0 na odtworzonym podzbiorze: testy odkrywania 4/4 PASS (nowy test wcześniej FAIL), 2/2 syntaktyczne `node --check` PASS. Dodatkowo 2/2 izolowane testy reprodukujące błąd `undefined`/poprawną ścieżkę PASS; w natywnym procesie Node trzy odkryte pliki MJS/JS/CJS: celowa awaria CJS daje 2 PASS/1 FAIL i status 1, po poprawieniu fixture 3/3 PASS/status 0. Nowy test integracyjny pełnego runnera jest dodany do repozytorium, lecz **nie został uruchomiony** bez pełnego checkoutu (DNS github.com). Na zaufanym checkoutcie wykonać `node --test tools/offline-tool-tests.test.mjs tools/run-offline-tests.test.mjs`, następnie `node tools/run-offline-tests.mjs`.

Nie wykonano `npm ci`, audytu `backend/package-lock.json` (pliku nadal nie ma), Firebase Admin/Rules Emulator, Gradle, WWW/przeglądarki ani wdrożenia. GitHub Actions celowo pominięto. Nie zmieniono kontraktów, reguł, danych, uprawnień ani Source PDF. Manualne evidence WP-07 i serwerowy odczyt legacy historii przez byłego właściciela pozostają otwarte. **WP-07 PARTIAL.**

---

### WP-07 — automatyczne włączanie testów operatora do macierzy offline (2026-10-31)

`node tools/run-offline-tests.mjs` zbiera teraz dodatkowe testy `*.test.mjs` bezpośrednio z katalogów `tools/` i `tools/attempt-backfill/`. Wymagane historyczne testy pozostają jawnie sprawdzane, żeby przypadkowe usunięcie nie obniżyło pokrycia. Nowe pliki w tych dwóch katalogach nie wymagają edycji ręcznej listy; testy SDK/emulatorowe z innych katalogów pozostają odrębne.

Na pełnym checkoutcie uruchom `node --test tools/offline-tool-tests.test.mjs tools/run-offline-tests.test.mjs` oraz `node tools/run-offline-tests.mjs`. W izolowanym podzbiorze uruchomiono natywnie **3/3** testy nowego helpera i **2/2** kontrole `node --check`; testów integracji z pełnym runnerem ani całego zestawu repo nie wykonano (DNS GitHub). Nie potwierdza to `npm ci`, lockfile backendu, Firebase Emulator, Rules, Auth/App Check, Androida lub działania WWW. GitHub Actions pominięto ze względu na limit; WP-07 PARTIAL.

---

### WP-07 — kompletna lokalna kontrola składni narzędzi historii (2026-10-31)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/check-offline-syntax.test.mjs`, a następnie `node tools/run-offline-tests.mjs`. Kontrola składni obejmuje teraz także `tools/attempt-backfill`, w tym narzędzia operatorskie nieimportowane przez istniejące testy. Brak katalogu lub `create-only.mjs` jest błędem przed wykonaniem kontroli; uszkodzony dodatkowy moduł jest wykrywany przez `node --check`.

Lokalnie na odtworzonym podzbiorze: **8/8 natywnych testów PASS**, **1/1 osobna reprodukcja PASS**, **3/3 składnia PASS**; wcześniejsze pominięcie potwierdzone błędem testu przed poprawką. **Nie** uruchomiono pełnej macierzy, npm ci, Emulatorów, Gradle, WWW E2E ani CI (limit Actions). WP-07 pozostaje PARTIAL; wymagany jest zweryfikowany lockfile backendu i ręczne odbiory.

---

### WP-07 — kolejność archiwalnej historii wg chwil UTC (2026-10-31)

`web/src/history-score-text.js` używa teraz współdzielonego `compareAttemptCompletedAt` podczas sortowania wyniku `mergeArchivedHistory`. Prawidłowe daty RFC3339 z różnymi offsetami lub precyzją ułamków sekund są porównywane jako rzeczywiste chwile, malejąco. Niepoprawne, stare znaczniki czasu pozostają w prywatnej historii do ręcznej naprawy, lecz znajdują się za poprawnymi; nie zmieniono deduplikacji według `(studentId, attemptId)`, preferencji spójnej punktacji ani lokalnego pierwszeństwa przy równoważnych kopiach.

**Wykonane:** odtworzono z aktualnego `main` trzy błędne scenariusze sortowania (pierwotnie 13/16 testów PASS), następnie w lokalnym podzbiorze z Node.js 22.16.0 wykonano natywnie **27/27 PASS** dla `history-score-text.test.js` (12 istniejących i 4 nowe przypadki), `history-merge-regression.test.js` (7) oraz `attempt-completed-at.test.js` (4). Testowane moduły produkcyjne `history-score-text.js` i `attempt-completed-at.js` odpowiadają zapisanym Git blob SHA. Testy jednostkowe z rozszerzonego pliku zostały lokalnie odtworzone; nie przeprowadzono całego `node tools/run-offline-tests.mjs` z powodu braku DNS do pobrania pełnego checkoutu. `node --check` zmienionego modułu i testu: **2/2 PASS**.

Brak `npm ci`, potwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, testów przeglądarkowych, produkcyjnych danych i wdrożenia; GitHub Actions celowo pominięto (limit). To poprawka kolejności wyświetlania i lokalnego scalenia, nie ochrona serwerowego odczytu historii dawnego właściciela. WP-07 pozostaje PARTIAL, a operacje na Firestore i migracja v2 nadal wymagają ręcznych bramek.

---

### WP-07 — lokalna walidacja publicznej historii bez Firebase (2026-10-31)

Natywne `node --test web/src/legacy-public-attempt-shape.test.js` (Node >=22) sprawdza kompletność zadeklarowanego Attempt v1, zakresy, daty, zgodność punktów i zachowanie starszych częściowych dokumentów. Regresje wywołania aktywnego adaptera są też w `web/src/legacy-history-server-snapshot.test.js`; uruchom je wraz z `web/src/legacy-history-owner-guard.test.js` oraz `node tools/run-offline-tests.mjs` na **pełnym checkoutcie**. W odtworzonym lokalnie podzbiorze z sześcioma plikami identycznymi z GitHub (sprawdzone blob SHA): natywny Node 22 **18/18 PASS** dla helpera i aktywnej strony historii oraz **6/6 `node --check` PASS**. Całej macierzy repo nie wykonano. Testy te nie zastępują `npm ci`, Firebase Admin/Rules Emulator, kontroli uprawnień kont ani uruchomienia w przeglądarce. GitHub Actions wstrzymano z powodu limitu; WP-07 PARTIAL.

---

### WP-07 — test integralności aktywnego rosteru uczniów (2026-10-31)

Po pełnym zaufanym checkoutcie uruchom `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe regresje odrzucają niezatwierdzony **późniejszy** dokument zanim odczytano pierwszy `data()`, zmianę query/previous-document metadata po odczycie oraz podmianę ucznia pomiędzy preflightem a użyciem. Izolowane testy helpera w Node 22.16.0: **6/6 PASS**, dwie kontrole składni: PASS. Trzy odtworzone błędne scenariusze w pierwotnym helperze oraz poprawione 5/5 sond V8. Cały test pliku WWW i macierz offline nie zostały uruchomione: `git ls-remote` kończy się błędem DNS. Brak Firebase SDK/Emulator, backend lockfile/`npm ci`, Android/Gradle i testu przeglądarkowego. Nie uruchamiano GitHub Actions.

---

### WP-07 — weryfikacja niezmienności strony Firestore legacy (2026-10-31)

Pełny zaufany checkout, Node >=22:
```sh
node --test web/src/legacy-history-server-snapshot.test.js web/src/legacy-history-owner-guard.test.js
node tools/run-offline-tests.mjs
```
Regresja wymaga odrzucenia całej strony, gdy callback `data()` zmienia `metadata.hasPendingWrites` kolejnego dokumentu, podmienia element `docs` lub zmienia flagi metadanych całej strony po pierwszej walidacji. Poprawna zatwierdzona strona musi nadal zwracać odłączony publiczny payload. W obecnym przebiegu **12/12 testów PASS wyłącznie w adaptowanym harnessie V8**; natywne polecenia powyżej nie zostały uruchomione (DNS GitHub). Brak instalacji npm, Firebase SDK/Emulator, Gradle, Vite i live. GitHub Actions pominięte celowo; brak manualnego evidence. Kontrola klienta nie potwierdza izolacji danych w regułach legacy.

---

### WP-07 — odłączony snapshot przed drugą listą uczniów (2026-10-31)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe przypadki testują zmianę `studentId`, prywatnego `solution` i zagnieżdżonego `rankingKey` przez callback końcowej listy uczniów, a także niedozwolone pola, gettery i sparse tablice. Koordynator kopiuje wyłącznie własne publiczne pola do nowego wyniku **przed** drugim odczytem listy. Testy dowodzą tylko granicy aplikacji, nie bezpieczeństwa serwerowych Rules.

W ograniczonym wykonaniu odtworzono błąd na starym kodzie i sprawdzono **3/3 sondy V8 PASS** po poprawce oraz **25/25 adaptowanych regresji V8 PASS** z dwóch istniejących plików testowych (prosty zamiennik node:test i asercji). Nowych testów natywnych nie wykonano na pełnym checkoutcie; brak Firebase SDK/Rules Emulator, `npm ci`, Gradle/Vite, środowiska produkcyjnego i manualnych akceptacji. Nie uruchamiano GitHub Actions (limit).

---

### WP-07 — natywna regresja opcji aktywnego odczytu WWW (2026-10-31)

Na **pełnym checkoutcie** (Node >=22) uruchom `node --test web/src/legacy-history-owner-guard.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowe testy odrzucają gettery opcji bez ich wykonania, prototypy z odziedziczonymi getterami, dodatkowe/symboliczne/ukryte klucze i sprawdzają poprawne wejście. Test istniejącego połączenia z `firebase.js` wymaga prawdziwego pliku WWW. W tej iteracji na **odtworzonym podzbiorze** uruchomiono natywnie 11 wybranych testów (PASS) oraz dwa `node --check` (PASS); testu odczytu `firebase.js` i pełnej macierzy **nie wykonano** lokalnie (checkout blokuje DNS). Testy nie są dowodem wykonania Firebase Emulator, `npm ci`, builda Vite/Android ani produkcyjnej autoryzacji. GitHub Actions pominięte z powodu limitu.

---

### WP-07 — test publicznych pól aktywnej historii WWW (2026-10-31)

Na pełnym checkoutcie z Node >= 22 uruchomić `node --test web/src/legacy-history-server-snapshot.test.js` i `node tools/run-offline-tests.mjs`, następnie na lokalnym Firebase Rules Emulator sprawdzić zachowanie historii usuniętych/przeniesionych uczniów. Testy jednostkowe obejmują brak pól spoza Attempt v1 i RankingCompatibilityKey v1, odrzucenie prywatnych kluczy i getterów w późniejszej stronie, zachowanie poprawnych pól oraz niezależne kopie. Zmiana nie wymusza migrowania dokumentów: niezgodne rekordy pozostają na serwerze i wymagają manualnego audytu, nie wolno ich automatycznie kasować.

**Wykonano:** w izolowanym katalogu Node.js 22.16.0, przed poprawką dwa testy regresyjne FAIL (ujawnianie `correctAnswer` i `rubric`), po poprawce natywne **11/11 PASS** oraz `node --check` **2/2 PASS**. Testowane bajty obu plików zostały porównane z blob SHA gałęzi GitHub. **Nie wykonano** pełnego checkoutu przez błąd DNS, `node tools/run-offline-tests.mjs`, Vite, Firebase Rules/Admin Emulator, `npm ci` / zweryfikowanego `backend/package-lock.json`, Gradle, produkcji ani wdrożenia. GitHub Actions pominięte (limit). Żadna bramka manualna nie jest zaliczona; WP-07 PARTIAL.

---

### WP-07 — regresja kasowania historii przez byłego właściciela (2026-10-31)

Na pełnym checkoutcie uruchomić `node --test tests/security-model.static.test.cjs`, następnie z `@firebase/rules-unit-testing` i uruchomionym **lokalnym** Firestore Rules Emulator `node --test tests/firestore.rules.test.cjs` oraz `node tools/run-offline-tests.mjs`. Nowy test Rules sprawdza odmowę usunięcia `attempts` i `skillStats` po przeniesieniu lub usunięciu ucznia, zachowanie obu dokumentów oraz pozytywny przypadek obecnego właściciela. Zwykły odczyt legacy pozostał bez zmian ze względu na zgodność zapytań i wciąż ma znane ryzyko historycznego właściciela. Wykonano tylko izolowane sprawdzenia statyczne i parsowanie testów, **bez Firestore Emulator** (nie ma pełnego checkoutu przez DNS), bez `npm ci`/potwierdzonego lockfile, Gradle/WWW E2E, deployu i operacji live. GitHub Actions pominięte (limit). WP-07 PARTIAL; backup, audyt, IAM, Auth/App Check, starsi klienci, rollback i zgoda operatora pozostają manualne.

---

### WP-07 — exact combined preflight options regression (2026-10-31)

On a complete trusted checkout with Node >= 22, run:

```sh
node --test tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

This adds coverage that `{db, unexpectedFlag}`, a null-prototype options object with extra fields, and a symbol-keyed options object are all rejected **before** querying Firestore. The existing normal `{db}` path remains valid. The exact production entrypoint and helper were SHA-matched to GitHub and checked with `node --check` (**2/2 PASS**); **5/5 native isolated Node tests PASS** using stub scanners and a stub summarizer. The repository's expanded real adapter suite and full runner were **not run**, because GitHub checkout DNS is unavailable. No Firebase Admin/Rules Emulator, `npm ci`, verified `backend/package-lock.json`, Android Gradle, Vite/browser or production check. Actions skipped due quota. This remains WP-07 PARTIAL; manual release gates still apply.

---

### WP-07 — wejścia bez getterów w czterech audytach operatorskich (2026-10-31)

Na zaufanym, kompletnym checkoutcie z Node >= 22:
```sh
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/admin-mirror-coverage.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs
node tools/run-offline-tests.mjs
```
Każdy z czterech zestawów ma nową regresję: getter parametru nie może się wykonać, niestandardowy prototyp i nieoczekiwane pola muszą zakończyć się neutralną odmową. W tej iteracji **nie uruchomiono** tych rozszerzonych testów na całym repo (DNS). Faktycznie uruchomiono tylko izolowany, natywny test `readAdminEntryOptions` w Node.js 22.16.0 (**6/6 PASS**) i `node --check` helpera (PASS); statycznie porównano podłączenie czterech eksportów. To nie potwierdza Firebase SDK ani pełnej zgodności integracyjnej. Brak `npm ci`, `backend/package-lock.json`, Emulatorów, Gradle/Vite oraz operacji live. Actions pominięte (limit). WP-07 PARTIAL.

---

### WP-07 — regresje getterów argumentów preflight (2026-10-30)

Nowe przypadki w `tools/attempt-backfill/admin-preflight-summary.test.mjs` oraz `admin-migration-preflight.test.mjs` wymagają neutralnej odmowy dla getterów własnych i odziedziczonych, bez ich uruchomienia i bez ujawnienia surowego wyjątku. Na pełnym zaufanym checkoutcie (Node >=22):

```sh
node --test tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Faktycznie wykonano lokalnie Node.js 22.16.0: **1/5 PASS przed poprawką, 5/5 PASS po poprawce** w skoncentrowanej suicie odtworzonej z dwóch plików produkcyjnych o identycznych SHA blob jak `main` przed zmianą, z atrapami tylko trzech importowanych skanerów (nie były wywoływane); **2/2 `node --check` PASS**. Testów repozytorium rozszerzonych o regresje **nie uruchomiono natywnie** — checkout blokuje DNS. Nie wykonano pełnego runnera, `npm ci`, zaufanego `backend/package-lock.json`, Firebase SDK/Emulator, Gradle/Vite ani live. GitHub Actions pominięto (limit). Żaden manualny gate nie został zaliczony; WP-07 PARTIAL.

---

### WP-07 — natywny test integracji preflight do wykonania na pełnym checkoutcie (2026-10-30)

```sh
node --check tools/attempt-backfill/admin-migration-preflight.test.mjs
node --test tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Ósmy testowy scenariusz obejmuje także odmowę przy nieprawidłowym obiekcie `db`; pozostałe sprawdzają działanie trzech rzeczywistych adapterów z fikcyjnymi `DocumentSnapshot`. Rejestracja w siódmym pakiecie offline runnera oraz jego fikcyjnym checkoutcie została zaktualizowana. **Uruchomiono tylko pierwszy `node --check` (PASS) i osobny harness V8 8/8 PASS**, nie powyższe dwa polecenia testowe Node na pełnym repozytorium (DNS). Wymagane pozostają Firebase Admin/Rules Emulator na fikcyjnych kontach, lockfile z zaufanego `npm ci` i manualne bramki WP-07. Actions nie uruchamiano.

---

### WP-07 — łączny read-only preflight właścicieli i kopii v1/v2 (2026-10-30)

Na pełnym checkoutcie z Node >=22 wykonaj:
```sh
node --test tools/attempt-backfill/admin-preflight-summary.test.mjs
node --check tools/attempt-backfill/admin-preflight-summary.mjs
node --check tools/attempt-backfill/admin-migration-preflight.mjs
node tools/run-offline-tests.mjs
```
`inspectAttemptMigrationAdminPreflight({db})` nie ma CLI, inicjalizacji Firebase, obsługi kluczy ani zapisów. Zaufany operator musi sam wstrzyknąć uwierzytelniony Firestore Admin SDK po zatwierdzeniu uprawnień. Wspólny raport sumuje audyty właściciela legacy/v2 i pokrycia lustrzanych kopii; rozbieżne liczniki odrzuca neutralnie. Nie jest dowodem snapshotu ani zatwierdzeniem migracji. W izolowanym podzbiorze wykonano 9/9 testów Node sumatora i 3/3 kontrole składni. Nie wykonano pełnego checkoutu/runnera, SDK/Emulator, `npm ci` ani wdrożenia. Actions pominięte, WP-07 PARTIAL.

---

### WP-07 — sprawdzenie lustrzanych kopii historii bez instalacji SDK (2026-10-30)

Na pełnym checkoutcie z Node >=22 wykonaj:
```sh
node --check tools/attempt-backfill/admin-mirror-coverage.mjs
node --check tools/attempt-backfill/admin-mirror-coverage.test.mjs
node --test tools/attempt-backfill/admin-mirror-coverage.test.mjs
node --test tools/run-offline-tests.test.mjs
node tools/run-offline-tests.mjs
```
Nowe testy są w siódmym etapie offline runnera. Zaktualizowano również jego sztuczny checkout: brakujący od poprzedniego PR `admin-legacy-inventory.test.mjs` i nowy `admin-mirror-coverage.test.mjs` są obowiązkowe. `inspectAttemptMirrorCoverage({db})` przyjmuje zaufaną instancję Admin SDK i nie ma automatycznego CLI. Testy korzystają z fikcyjnych `DocumentSnapshot`, weryfikują oba skany, liczniki, konflikty, tożsamość ucznia oraz odmowę przy nieprawidłowych danych.

**Rzeczywiście uruchomione:** dwa `node --check` i dziewięć natywnych testów Node 22.16.0 na dwóch nowych plikach, PASS. Pełny checkout pozostaje niedostępny przez DNS; nie wykonano natywnego testu zaktualizowanego offline runnera, całej macierzy, `npm ci`, Firebase Admin/Rules Emulator, Gradle, przeglądarki ani live. `backend/package-lock.json` nadal nie istnieje na `main`; nie generuj go z niezweryfikowanych metadanych. Actions nie uruchamiano. **WP-07 PARTIAL.**

---

### WP-07 — lokalne testy audytu historii legacy (2026-10-30)

`tools/attempt-backfill/admin-legacy-inventory.mjs` jest biblioteką do **operator-only / read-only** weryfikacji pełnej kolekcji `attempts`, w tym rekordów dawnych właścicieli lub usuniętych uczniów. Nie inicjalizuje żadnego SDK i nie zawiera sekretów. Na pełnym checkoutcie z Node >=22 wykonaj:

```sh
node --check tools/attempt-backfill/admin-legacy-inventory.mjs
node --check tools/attempt-backfill/admin-legacy-inventory.test.mjs
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs
node tools/run-offline-tests.mjs
```

Nowy test dołączono do offline runnera. W tym przebiegu natywnie na izolowanych, nowych plikach wykonano **9/9 PASS** i obie kontrole składni **PASS**; pełnego runnera nie uruchomiono (brak checkoutu z GitHub wskutek DNS). **Nie** uruchomiono Firebase Admin/Rules Emulator, prawdziwych usług, `npm ci`, sprawdzenia lockfile backendu, Gradle/Vite ani Actions (limit). W Emulator testy z fikcyjnymi studentami muszą obejmować usunięcie/przeniesienie właściciela, błąd strumienia, zmienione `updateTime`, podmianę dokumentów i odmowę udostępnienia danych dziecka. Żadnego skanowania produkcji bez osobnej zgody operatora i backupu. WP-07 PARTIAL.

---

### WP-07 — regresje zatwierdzonych stron historii legacy (2026-10-30)

Pełny checkout z Node >=22: `node --test web/src/legacy-history-server-snapshot.test.js web/src/legacy-history-owner-guard.test.js`, a następnie `node tools/run-offline-tests.mjs`. W Firebase Emulator (fikcyjne konto/uczniowie): odczyt indeksowany i fallback `getDocsFromServer`, oczekujące zapisy lokalne na poziomie `QuerySnapshot` i `DocumentSnapshot`, brak sieci/cache, błędna koperta, zmiana konta i indeks w budowie. Oczekujący lokalny zapis musi odmówić udostępnienia całej zdalnej historii bez wymazania lokalnych wyników.

W tym przebiegu natywnie uruchomiono **tylko** 7/7 testów nowego czystego modułu (Node 22.16.0) w odtworzonym podzbiorze oraz 2/2 `node --check`; zgodność ich Git blob SHA z gałęzią potwierdzona. Dodatkowo statycznie sprawdzono wszystkie punkty połączenia w prawdziwym `firebase.js` z GitHub. Nie wykonano istniejącej suity integracji, pełnego checkoutu/`run-offline-tests`, zweryfikowanego `backend/package-lock.json`/`npm ci`, Firebase Rules/Admin Emulator, Gradle, Vite/przeglądarki, live ani deployu. GitHub Actions świadomie pominięto (wyczerpany limit). **WP-07 PARTIAL.**

---

### WP-07 — testy aktywnej historii legacy i bieżącego właściciela (2026-10-30)

Aktywny `web/src/firebase.js` wywołuje teraz niezależny od SDK koordynator `web/src/legacy-history-owner-guard.js` przed publikacją wyników ze starego magazynu. Najpierw pobiera owner-scoped, serwerowo potwierdzoną listę uczniów, następnie starą historię (indeks lub fallback), a na końcu ponawia listę uczniów. Odrzuca zdalne wyniki dla usuniętego/przeniesionego ucznia, zmianę składu listy w trakcie odczytu, pending writes/cache i zmianę obiektu sesji. Nie czyści `localStorage` i nie migruje rekordów.

Na kompletnym checkoutcie Node >=22 wykonaj `node --test web/src/legacy-history-owner-guard.test.js`, następnie `node tools/run-offline-tests.mjs` (8 zestawów), a po zatwierdzeniu zależności testy w prawdziwym Firebase Rules/Admin Emulator z dwiema fikcyjnymi rodzinami. Sprawdź serwerowy `getDocsFromServer`, zapytanie `students where ownerUserId == uid`, przypadek przeniesienia profilu przed i podczas odczytu, usunięcie profilu z pozostawionym `attempts`, pending writes, utratę indeksu i powrót konta z tym samym UID. Osobno trzeba rozwiązać niezamkniętą serwerową regułę legacy: zmiana `allow read` może wymagać zmiany sposobu zapytania klienta, emulatora i planu zgodności starych wersji.

**W tym przebiegu wykonano faktycznie:** Node 22.16.0 `node --test` dla 8 testów czystego helpera na odtworzonym podzbiorze **8/8 PASS**; `node --check` modułu i testu **2/2 PASS**. Test statycznego połączenia z prawdziwym `firebase.js` nie był uruchomiony natywnie na kompletnym checkoutcie (pojedyncza próba w izolowanym katalogu zakończyła się ENOENT; rozdzielono ją od 8 testów helpera). Nie wykonano `node tools/run-offline-tests.mjs`, zaufanego `backend/package-lock.json`/`npm ci`, SDK/Rules Emulator, Gradle, Vite/przeglądarki, usługi live ani deployu. GitHub Actions nie uruchamiano (limit). Przed pełną ochroną: backup, audyt aktualnych i osieroconych wyników, IAM/Auth/App Check, reguły i indeksy, kompatybilność starszych klientów, billing/monitoring, rollback, ręczna zgoda operatora. **WP-07 PARTIAL.**

---

### WP-07 — testy przypisania historycznego wyniku do aktualnego właściciela (2026-10-30)

Przygotowany czytnik v1/v2 odrzuca teraz wyniki historyczne, których `studentId` nie należy do potwierdzonej listy uczniów aktualnego właściciela, nawet gdy `ownerUserId` archiwum wskazuje stare konto. Zanim włączysz go do WWW, uruchom natywnie na pełnym checkoutcie:

```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js
node tools/run-offline-tests.mjs
```

Następnie na fikcyjnych danych w Rules/Admin Emulator przetestuj przeniesienie i usunięcie dziecka **przed** pierwszym odczytem, zmianę pomiędzy stronami, brakujące podkolekcje, zgodność starych klientów i ewentualne retry. W tym przebiegu wykonano tylko 35/35 adaptowanych callbacków V8 (poprzedni kod 33/35); natywnych Node, pełnego checkoutu, SDK/Emulator, `npm ci`, Gradle/Vite ani live nie uruchomiono. `backend/package-lock.json` pozostaje nieobecny. Nie traktować przygotowanego adaptera jako produkcyjnego bez backupu, IAM/Auth/App Check, audytu danych i ręcznej zgody. Actions pominięte celowo (limit).

---

### WP-07 — test końcowej listy uczniów przy złożonym odczycie historii (2026-10-30)

Przygotowany odczyt Attempt v1/v2 przed zwróceniem wyniku ponownie sprawdza owner-scoped listę uczniów po pobraniu wszystkich stron. Regresje w `web/src/attempt-validated-read.test.js` symulują usunięcie/zmianę właściciela ucznia, nowego ucznia i podmianę o tej samej liczbie dokumentów, wylogowanie podczas końcowego zapytania oraz lokalne `hasPendingWrites:true`. Czytnik ma odmówić całej historii, nie zwrócić częściowego wyniku. Zapytanie potwierdzające również musi być wyłącznie serwerowe.

Po odzyskaniu pełnego checkoutu z Node >=22 uruchom:
```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```
Dopiero po osobnym przeglądzie zaufanych zależności i lockfile przeprowadź Firebase Rules/Admin Emulator na fikcyjnych właścicielach, studentach i wynikach; sprawdź dwa konta, usuniętego rodzica, zmianę właściciela podczas stron, nowe dziecko między zapytaniami, brak indeksu, zmianę sesji oraz niezatwierdzone zapisy. W tej iteracji faktycznie wykonano **64/64 adaptowanych przypadków V8** na kodzie gałęzi (nie natywne `node --test`) i 4 sondy przed/po. Pełnego checkoutu, real SDK, Emulator, `npm ci`, Gradle ani testów przeglądarkowych nie wykonano. Nie używaj tych wyników jako podstawy do włączenia czytnika w `firebase.js`. GitHub Actions pominięte (limit); manualne bramki z `docs/ATTEMPT_STORAGE_V2_WP07.md` pozostają obowiązkowe.

---

### WP-07 — test złożonego odczytu po weryfikacji pending writes (2026-10-30)

Na pełnym checkoutcie Node >=22 wykonaj `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js`, a potem `node tools/run-offline-tests.mjs`. Po zmianie adaptera wymuszającej `hasPendingWrites:false` stara atrapa composed-read nie podawała metadanych zapytania ani dokumentu: w adaptowanym V8 5/9 przypadków przechodziło, a poprawne odczyty były błędnie odrzucane. Naprawiono fixture, dodano trzy regresje odmowy dla pending legacy, pending v2 oraz brakujących metadanych; na kodzie i testach gałęzi 12/12 PASS w **adaptowanym V8**, nie w Node na pełnym checkoutcie. Testów Firebase Emulator, `npm ci`, Vite, Android/Gradle i live nie uruchomiono. GitHub Actions pominięto z powodu limitu. Przed aktywacją obowiązują wszystkie dotychczasowe ręczne bramki WP-07.

---

### WP-07 — niepotwierdzone zapisy w odczycie historii (2026-10-30)

Po pełnym checkoutcie z Node >= 22 uruchom:
```sh
node --test web/src/attempt-firestore-pages.test.js web/src/attempt-validated-read.test.js
node tools/run-offline-tests.mjs
```
Testy obejmują `getDocsFromServer` z `fromCache:false`, ale `hasPendingWrites:true` na odpowiedzi zapytania lub dokumencie, brak pola `hasPendingWrites`, odczyt legacy przerwany po wcześniejszej stronie oraz dotychczasową paginację i izolację kont. Przed aktywacją odczytu wykonaj na **fikcyjnych kontach w Firebase Rules Emulator** test pending writes i scenariuszy wylogowania, po zatwierdzeniu prawdziwego SDK i obu lockfile; testy lokalne nie potwierdzają zachowania live.

W tej iteracji wykonano 17/17 adaptowanych testów V8 na rzeczywistych źródłach z GitHub; nowe regresje na poprzednim kodzie: 13/17. **Nie uruchomiono** pełnej natywnej suity Node, offline runnera, `npm ci`, Firebase Emulator, Androida/Gradle, Vite/przeglądarki ani live (git/clone blokuje DNS). Brakuje zaufanego `backend/package-lock.json`; GitHub Actions świadomie pominięto z powodu limitu. WP-07 nadal PARTIAL.

---

### WP-07 — testy walidacji czasu Attempt (2026-10-30)

Na Node >=22 i pełnym checkoutcie: node --test web/src/attempt-completed-at.test.js web/src/attempt-dual-read.test.js tools/attempt-backfill/create-only.test.mjs, następnie node tools/run-offline-tests.mjs. Nowa niezależna suita sprawdza daty przestępne, odrzucenie kalendarzowych normalizacji Date, jawny offset, chronologię przesuniętych stref i precyzję podmilisekundową. Regresje na obu integracjach sprawdzają odrzucenie nieważnej daty przed migracją oraz kolejność sortowania. Wykonano natywnie jedynie 4/4 testów nowego helpera na lokalnym podzbiorze, plus node --check; pełny checkout blokuje DNS GitHub. Nie twierdzić, że wykonano pełny Node test, npm ci, lockfile backendu, Admin/Rules Emulator, Gradle/Vite lub live. Actions pominięte z powodu limitu.

---

### WP-07 — regresje descriptor-safe dual-read wrapper (2026-10-30)

Na pełnym checkoutcie (Node >=22) uruchom `node --test web/src/attempt-dual-read.test.js`, `node --check web/src/attempt-dual-read.js` oraz `node tools/run-offline-tests.mjs`. Dodano trzy testy: getter w `legacy.data`, gettery `versioned.path/data`, poprawne opakowania o prototypie `null`. **Wykonano** 17/17 adaptowanych testów w izolowanym V8 na źródłach GitHub; na poprzednim kodzie 15/17, w tym dwa nowe FAIL. Nie była to natywna suita Node: `node:test` i asercje zamieniono na uproszczony harness. `git ls-remote` kończy się błędem DNS; brak pełnego checkoutu, ośmioetapowego runnera, zaufanego `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle/Vite i wdrożenia. GitHub Actions nie uruchamiano (limit). Manualne bramki WP-07 pozostają obowiązkowe.

---

### WP-07 — test deskryptorów wejścia uprzywilejowanego backfillu (2026-10-30)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs` i `node tools/run-offline-tests.mjs`. Dopiero potem Firestore Rules/Admin Emulator na sztucznych właścicielach i wynikach; nie używaj live. Cztery nowe przypadki testowe obejmują: odmowę bez wykonania getterów legacy, getter istniejącego v2, świeży snapshot z accessor w fazie `write:true` i zgodność źródła o prototypie `null`.

**Wykonano:** 28/28 PASS w adaptowanym JavaScript V8 na pięciu dokładnych plikach GitHub; lekki substytut `node:test` oraz kopia/porównanie JSON, nie Node.js na pełnym checkoutcie. Na kodzie starego `main` 25/28 PASS; 3 nowe regresje FAIL. DNS blokuje pełny checkout; brak natywnego `node --test`, offline runnera, `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Emulator, Gradle, WWW oraz manualnego dowodu. GitHub Actions świadomie niewykonywane z powodu limitu. WP-07 nadal PARTIAL.

---

### WP-07 — test wejścia niezależnego od referencji (2026-10-30)

Po pełnym checkoutcie Node >=22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs`, `node tools/run-offline-tests.mjs`; następnie Firebase Admin/Rules Emulator na fikcyjnych danych. Nowe przypadki weryfikują, że zmiana przekazanej tablicy rekordów między `await` nie modyfikuje bazowego eksportu, a mutacja obiektu `getLegacy` po sprawdzeniu nie trafia do `doc.create`. Trzeci przypadek zachowuje dozwolony obiekt bez prototypu. W tej iteracji rzeczywiście uruchomiono 24/24 adaptowanych testów JavaScript V8 (21 istniejących i 3 nowe; dwie regresje FAIL przed poprawką), bez natywnego Node i bez emulatora. Brak pełnego checkoutu przez DNS, zależności backend/lockfile i manualne evidence niezweryfikowane. Actions nie uruchamiano.

---

### WP-07 — testy pełnego preflight create-only (2026-10-30)

Na pełnym checkoutcie z Node >= 22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs` i `node tools/run-offline-tests.mjs`. Pięć nowych regresji sprawdza: wadliwy późniejszy rekord, późniejszy konflikt właściciela/celu, kolejność dwóch odczytów wszystkich kandydatów, zmianę między preflight a zapisem oraz jawną możliwość częściowego zapisu przy awarii w fazie drugiej. Emulator Admin/Rules z prawdziwym SDK musi osobno sprawdzić transakcyjną semantykę `doc.create`, właściciela i zachowanie częściowego wsadu; nie używać produkcyjnej bazy ani rzeczywistych danych dzieci.

W tym przebiegu wykonano 7/7 lokalnych testów izolowanego algorytmu ze stubami zależności i 2/2 kontrole składni (Node 22.16.0), a jedną regresję potwierdzono przez FAIL na starszym algorytmie. Pięć dopisanych testów repozytorium nie zostało jeszcze uruchomionych w pełnym środowisku. Git clone blokowany DNS; bez `npm ci`, backend lockfile, Firestore Emulator, Gradle, Vite, live i Actions (limit). Nie deklarować WP-07 DONE.

---

### WP-07 — regresja zmieniającego się profilu rodzica (2026-10-30)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, `node --check tools/attempt-backfill/admin-v2-inventory.mjs` i `node tools/run-offline-tests.mjs`. Atrapa rodzica ma teraz `updateTime` dla istniejących dokumentów; każdy unikalny rodzic jest odczytywany dwa razy. Testy obejmują także usunięcie/odtworzenie profilu, zmianę rewizji i właściciela przy niezmienionych danych `attemptsV2`. W tej zmianie 15/15 testów Node PASS oraz 5/5 kontroli składni na ręcznie odtworzonym podzbiorze zależności, bez pełnego checkoutu. Obowiązkowy kolejny etap: prawdziwe Firebase Admin/Rules Emulator na danych fikcyjnych oraz pełna macierz offline, lockfile backendu i manualne bramki bezpieczeństwa. Bez Actions (limit). WP-07 PARTIAL.

---

### WP-07 — testy podwojnego skanowania Admin v2 (2026-10-30)

Po uzyskaniu pelnego checkoutu z Node >=22 uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, `node --check tools/attempt-backfill/admin-v2-inventory.mjs` i `node tools/run-offline-tests.mjs`. Atrapy Admin SDK wymagaja teraz `updateTime:{seconds,nanoseconds}`; testy sprawdzaja dwa `stream()`, dwa `count()`, edycje, podmiane przy stalym count, duplikat, uciecie i nieprawidlowa rewizje. W Firebase Admin/Rules Emulator z prawdziwym SDK konieczne sa fikcyjne profile i jednoczesny zapis/usuniecie pomiedzy skanami.

Wykonano 12/12 adaptowanych przypadkow testowych w izolowanym JS V8 oraz 10/10 dodatkowych prob, a nie natywny Node na pelnym repo (DNS GitHub). Nie wykonano Firebase Emulator, backendowego lockfile/`npm ci`, Gradle/Vite ani wdrozenia. Actions pominieto (limit). WP-07 PARTIAL.

---

### WP-07 — testy read-only adaptera Admin inwentaryzacji (2026-10-30)

Na pelnym checkoutcie (Node >= 22) uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, nastepnie `node tools/run-offline-tests.mjs`. Nowy test jest ujety w siodmej z osmiu suit. Wymaga tylko wstrzyknietej atrapy Firestore Admin, bez sieci i poswiadczen. Kod biblioteczny `inspectAttemptV2AdminInventory({db})` wymaga osobno zatwierdzonej, zaufanej instancji Admin SDK; nie dodawaj kluczy do repo ani nie uruchamiaj na produkcji w ramach automatycznych testow. Dla emulatora sprawdz count/stream/count, brak rodzica, utrate pelnosci skanu, zmiane rekordow miedzy odczytami i owner mismatch; pozostaw dane testowe prywatne.

Faktycznie wykonano izolowane 9/9 testow Node.js 22.16.0 oraz 2/2 kontrole skladni nowych plikow. Pelnego checkoutu, osmiu suit, Firebase Admin/Rules Emulator, npm ci/lockfile, Android/Gradle, WWW/Vite, produkcji i deployu nie wykonano; brak DNS GitHub. GitHub Actions nie uruchamiano. **WP-07 PARTIAL**.

---

### WP-07 — kontrola osieroconych dokumentów v2 (2026-10-30)

Po pełnym checkoutcie Node >=22 uruchom `node --test tools/attempt-backfill/audit-v2-parents.test.mjs`, następnie `node tools/run-offline-tests.mjs`. Test tworzy wyłącznie fikcyjne koperty i atrapę asynchronicznej enumeracji. **Wykonano 8/8 natywnych testów PASS i 2/2 kontroli składni** w izolowanym podzbiorze, nie w pełnym checkoutcie. Audyt live nie jest tu włączony: zaufany operator Admin SDK musi osobno zapewnić kompletny, niefiltrowany `collectionGroup('attemptsV2')` (w tym osierocone podkolekcje), odczyty `getStudent` i prywatną kontrolę spójności. Nie uruchamiano rzeczywistych danych, emulatorów, `npm ci`, Gradle, Vite ani Actions. Manualne bramki WP-07 pozostają w mocy.

---

### WP-07 — lokalna regresja integralności przed backfill (2026-10-30)

Na pełnym checkoutcie (Node >= 22) uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, a następnie `node tools/run-offline-tests.mjs`. Testy obejmują odmowę dla procentu niezgodnego z punktami, zerowego maksimum, przekroczenia maksimum, tolerancję historycznych procentów i ujemne punkty po karach. Import bez-zależnościowego `web/src/attempt-score-integrity.js` nie dodaje pakietu npm.

W tym podpakiecie faktycznie przeprowadzono lokalnie 16/16 testów Node 22.16.0 oraz kontrole składni na odtworzonym zestawie źródeł (SHA modułów zgodne z GitHub), a dwie regresje na poprzednim kodzie poprawnie wykazały brak zabezpieczenia. **Nie** był to kompletny checkout, Firebase Rules/Admin Emulator, test realnego SDK, `npm ci`, Gradle ani test żywej usługi. GitHub Actions pominięto z powodu limitu. Biblioteka nadal nie jest narzędziem do automatycznej migracji: wymagane pozostają backup, Rules deploy, audyt uprawnień i ręczna zgoda operatora.

---

### WP-07 — testy złożonego odczytu v1/v2 (2026-10-30)

W repo znajduje się nowy, **nieaktywny** moduł `web/src/attempt-validated-read.js` i `web/src/attempt-validated-read.test.js`. Na pełnym checkoutcie Node >=22 uruchom:

```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```

Dopiero po zweryfikowaniu zaufanych zależności i lockfile testuj Firebase Rules/Admin Emulator z fikcyjnymi rodzicami oraz dwiema historiami o tym samym `attemptId`. Uwzględnij stronicowanie ponad limit, współbieżne zmiany między stronami, cache/serwer, wylogowanie i ponowne logowanie na to samo UID, indeks, usunięte dokumenty uczniów i osierocone v2. Bez testów i manualnych bramek nie importuj helpera do `firebase.js`.

**W tym cyklu rzeczywiście wykonano tylko:** 8/8 regresji na dokładnych plikach branch GitHub po adaptacji z `node:test` do JavaScript V8, z kompilacją składni modułów w pamięci. To nie jest natywny Node i nie zastępuje emulatora. Pełny checkout zablokowany DNS `github.com`; nie wykonano `npm ci`, backend lockfile, pełnego offline runnera, Vite/browser, Gradle, SDK/Rules/Admin Emulator, produkcji ani deployu. GitHub Actions celowo pominięto (limit), brak nowej zależności npm. **WP-07 PARTIAL.**

---

### WP-07 — nieaktywny SDK page reader Attempt v1/v2 (2026-10-30)

Przygotowano `web/src/attempt-firestore-pages.js`, **niepodłączony** do `firebase.js`. Wariant z wstrzykniętym modularnym Firebase SDK używa wyłącznie `getDocsFromServer`, `where('ownerUserId','==',uid)`, `orderBy(documentId())`, stronicowania po snapshotach i dodatkowego dokumentu-sentinela. Czyta v2 tylko spod zweryfikowanych dokumentów uczniów; nie używa kolekcji zbiorczej. Przed użyciem klient musi posiadać zatwierdzone Rules, backup, testy emulatorowe oraz przygotowany rollback i przekazać wynik przez istniejący `collectCompleteOwnerAttemptSnapshots` i `reconcileAttemptHistoryDualRead`.

Uruchom na pełnym checkoutcie: `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js`, `node tools/run-offline-tests.mjs` i testy Firestore Rules/Admin Emulator na nieprodukcyjnych pseudonimach. W tym cyklu faktycznie wykonano **24/24 PASS** w natywnym Node 22.16.0 na odtworzonym podzbiorze (13 nowego adaptera, 11 istniejącego koordynatora), **2/2** kontrole składni; Git SHA nowego kodu i kopii zależnych helperów są zgodne. Nie wykonano pełnego checkoutu z uwagi na DNS GitHub, `npm ci`, pełnej macierzy, emulatorów, prawdziwego SDK, Vite, Gradle ani live. `backend/package-lock.json` nieobecny; GitHub Actions celowo pominięte z powodu limitu. WP-07 PARTIAL.

---

### WP-07 — kompletność limitowanej historii WWW (2026-10-29)

Dla legacy Firestore odczyt indeksowany pobiera maksymalnie 501 dokumentów, żeby wykryć wynik ponad 500 przed odfiltrowaniem wadliwych kopert; właścicielski fallback również odmawia przekazania 501. wyniku. Zamiast dotychczasowego niejawnego `.slice(0,500)` rzucany jest `history/too-large` i zachowywany cache/pending. Nie jest to nowy dual-read ani zmiana schematów. Sprawdź `node --test web/src/cloud-utils.test.js`, `node tools/run-offline-tests.mjs`, następnie na zatwierdzonych zależnościach Firebase Emulator i realną integrację sesji/indeksu z >500 próbami testowymi. Osobno przetestuj brak `payload.completedAt`, równoległe zapisy i zgodność starych klientów.

Na dokładnej wersji gałęzi przeprowadzono 12/12 prób V8, ale cztery dopisane testy Node **nie zostały wykonane** (brak pełnego checkoutu przez DNS). `npm ci`, Firebase Emulator, Vite, Gradle, live Firebase i deployment również nie zostały wykonane; Actions pominięto z powodu limitu. WP-07 nadal PARTIAL.

---

### WP-07 — testy nieaktywnego koordynatora stronicowania Attempt (2026-10-29)

Nowy `web/src/attempt-snapshot-pages.js` nie korzysta z Firebase SDK ani nie modyfikuje bieżącego klienta WWW. Na pełnym checkoutcie uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js`, `node --check web/src/attempt-snapshot-pages.js` i `node tools/run-offline-tests.mjs` (ósma grupa obejmie nowy test). Potem, po zatwierdzeniu zależności, wykonaj Firebase Rules/Admin Emulator i przegląd rzeczywistego stronicowania wyłącznie po właścicielu. Nie używaj niepełnej historii ani zastępczego `slice(0,500)` jako potwierdzenia pełnego snapshotu.

W tym podpakiecie rzeczywiście wykonano w Node.js 22.16.0 test nowego koordynatora `11/11 PASS` i dwie kontrole składni na odtworzonym podzbiorze. SHA obu nowych plików odpowiadają GitHub; pełnego checkoutu, macierzy offline, `npm ci`, emulatorów, builda WWW, Gradle i live Firebase nie wykonano (DNS github.com). GitHub Actions celowo pominięto (limit). Żadnego v2-read/write, backfillu ani deployu nie wykonano. **WP-07 PARTIAL.**

---

### WP-07 — regresje przygotowanego dual-read Attempt (2026-10-29)

Na pełnym checkoutcie z Node >= 22 wykonaj `node --test web/src/attempt-dual-read.test.js web/src/attempt-storage-v2.test.js web/src/attempt-identity.test.js`, następnie `node tools/run-offline-tests.mjs` (nowy test trafia automatycznie do ósmej suity `web/src/*.test.js`). Po instalacji zaufanych zależności obowiązkowo uruchom Rules/Admin Emulator na syntetycznych kontach rodziców i dwóch profilach z tym samym attemptId. Przed integracją Firestore SDK sprawdź też pełność obu snapshotów, indeksy, zmianę sesji, konflikt nieidentycznych kopii, zachowanie lokalnego cache i zgodność starych klientów.

W tym podpakiecie uruchomiono lokalnie Node.js 22.16.0: `node --test web/src/attempt-dual-read.test.js` **13/13 PASS** i `node --check` dwóch nowych plików **2/2 PASS**. Zależne helpery odtworzono z `main`; Git blob SHA nowych i istniejących plików zweryfikowano z repo. Nie wykonano pełnego checkoutu (DNS GitHub), macierzy offline, `npm ci`, Firebase Emulator/SDK, Android/Gradle, przeglądarki, usług live ani wdrożenia. Actions celowo pominięto (wyczerpany limit). Moduł nie jest aktywny w WWW; **WP-07 PARTIAL**.

---

### WP-07 — testy biblioteki create-only backfill Attempt v2 (2026-10-29)

Nowa biblioteka `tools/attempt-backfill/create-only.mjs` jest domyślnie dry-run i nie importuje Firebase Admin SDK. Przed użyciem operator musi zapoznać się z `docs/ATTEMPT_STORAGE_V2_WP07.md`, przygotować backup i uzyskać osobne manualne evidence dla Rules Emulator, deployu Rules, autoryzacji oraz zgodności klientów. Żadnego backfillu w tym podpakiecie nie uruchamiano.

Sprawdź na pełnym checkoutcie: `node --test tools/attempt-backfill/create-only.test.mjs`, `node --test tools/run-offline-tests.test.mjs` oraz `node tools/run-offline-tests.mjs`. Zestaw nowego podpakietu jest włączony do siódmej suity `offline runner regression tests`, więc liczba etapów pozostaje **osiem**. Po zatwierdzeniu zależności przeprowadź Firebase Admin/Rules Emulator; dopiero potem rozważ prawdziwy adapter używający wyłącznie atomowego `doc.create`.

**Wykonano lokalnie** w izolowanym podzbiorze o niezmienionych blobach istniejących helperów: Node 22.16.0, `node --test tools/attempt-backfill/create-only.test.mjs` **13/13 PASS**, `node --check` modułu i testu PASS. Pełnego checkoutu, całego offline runnera, Firebase Emulator, `npm ci`, Android/Gradle, Vite i wdrożenia nie wykonano (DNS GitHub). GitHub Actions celowo pominięto.

---

### WP-07 — testy przygotowanego magazynu historii v2 (2026-10-29)

Na pełnym checkoutcie (Node >=22) wykonaj `node --test web/src/attempt-identity.test.js web/src/attempt-storage-v2.test.js`, `node --test tests/security-model.static.test.cjs`, `node tools/run-offline-tests.mjs`, a po kontrolowanym zainstalowaniu zaufanych zależności: `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'`. Emulator powinien potwierdzić dwa fikcyjne profile z tym samym `attemptId`, osobne dokumenty v2, niezmienność legacy, owner isolation, brak klientowego rankingu, odmowę zmiany ucznia i zakaz ujawnienia answer key. Nie wykonuj eksportu dzieci do publicznego repo.

W tym podpakiecie wykonano **8/8** izolowanych testów natywnego Node 22.16.0 i **2/2** kontrole składni, ale **nie** pełny checkout, reguły w emulatorze, instalacje npm ani deploy. Actions pominięto (limit). Ten kod nie przełącza WWW na v2 i nie migruje danych. Procedura i manualne bramki: `docs/ATTEMPT_STORAGE_V2_WP07.md`. WP-07 PARTIAL.

---

### WP-07 — regresja kolizji historii WWW/Firestore (2026-10-29)

Przed publikacją zmian Firestore Rules uruchom na pełnym checkoutcie Node >=22:

```sh
node --test web/src/attempt-identity.test.js web/src/cloud-utils.test.js
node --test tests/security-model.static.test.cjs
node tools/run-offline-tests.mjs
npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'
```

Sprawdź dwa różne profile na jednym koncie z tym samym attemptId: zachowanie pierwszego dokumentu, odmowę nadpisania przez drugi, zachowanie jego pending i działanie usuwania wyłącznie właściwego ucznia. Przetestuj równoległe usunięcie/zapis oraz ponowne zalogowanie. Rules Emulator musi być uruchomiony przed deployem. Po usunięciu kolizji nadal nie będą możliwe równoległe dwa różne dokumenty pod jednym legacy ID; potrzeba osobnej migracji.

**W tym przebiegu** wykonano jedynie odtworzony `attempt-identity.test.js` w natywnym Node 22.16.0: **7/7 PASS** i 2 kontrole składni. Powyższej pełnej macierzy, `npm ci`, emulatora, testu przeglądarki i Gradle nie wykonano (DNS github.com). Actions celowo pominięto; `backend/package-lock.json` i ręczny odbiór WP-07 pozostają otwarte. Nie opisuj tej zmiany jako kompletnego rozwiązania migracji historii.

---

### WP-07 — regresja lokalnego łączenia historii WWW (2026-10-29)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/history-merge-regression.test.js web/src/history-score-text.test.js web/src/regression.test.js` oraz `node tools/run-offline-tests.mjs`. Ręcznie sprawdź na nieprodukcyjnym koncie z dwoma pseudonimowymi profilami, że odtworzone wpisy z takim samym `attemptId` nie znikają między profilami. Sprawdź też konflikt prawidłowego rekordu Firestore i uszkodzonej lokalnej kopii, bez prawdziwych danych dzieci. To nie dowodzi bezpieczeństwa kolizji identyfikatora `attempts/{attemptId}` przy zapisie do Firestore.

W tym cyklu natywnie wykonano tylko **7/7** skoncentrowanych testów Node 22.16.0 na lokalnie odtworzonym helperze i **2/2** sprawdzenia składni. Pełnego checkoutu, suite WWW, ośmiu etapów offline, `npm ci`, Gradle, emulatorów i usług live nie wykonano (DNS GitHub/npm). Actions nie uruchamiano ze względu na limit. WP-07 nadal PARTIAL.

---

### WP-07 — odczyt punktacji starej historii WWW (2026-10-29)

Po pełnym checkoutcie (Node >=22) wykonaj `node --test web/src/history-score-text.test.js`, `node --check web/src/main.js` i `node tools/run-offline-tests.mjs`. W ręcznym teście przeglądarkowym sprawdź poprawny wynik ułamkowy i ujemną karę, a następnie w odizolowanym profilu z nieprodukcyjnymi danymi wprowadź błędne tekstowe `totalPoints` lub `maxPoints` w lokalnej historii. Widok nie może interpretować tych wartości jako HTML, wyświetli neutralny opis i nie skasuje historii. Nie używaj rzeczywistych danych dzieci w testach.

W tym przebiegu wykonano 7/7 natywnych testów Node 22 na niezależnym helperze i 2/2 kontrole składni jego plików; głównego UI, macierzy offline, emulatorów, `npm ci` i Gradle nie uruchomiono. Actions pominięto ze względu na limit. Cały WP-07 pozostaje PARTIAL.

---

### WP-07 — regresje prywatnej diagnostyki konta WWW (2026-10-29)

Po pełnym checkoutcie (Node >=22) uruchom:

```sh
node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js web/src/cloud-utils-account-switch.test.js web/src/cloud-utils-diagnostics.test.js
node --check web/src/cloud-utils.js
node --check web/src/firebase.js
node tools/run-offline-tests.mjs
```

Nowe testy obejmują niejawne ujawnienie surowego `error.code`, rzucające gettery i Proxy, zmianę konta w czasie odczytu App Check, profili ucznia i historii oraz prawidłową prezentację statycznych kategorii błędów. Wykonano **8/8 przypadków w adaptowanym V8 na plikach GitHub**, a nie natywne `node --test`; dodatkowo 16/16 prób funkcjonalnych V8 na kandydacie. Pełny checkout blokuje DNS; root/backend `npm ci`, Firebase Emulator, Vite/browser, Gradle i testy produkcyjne nie zostały wykonane. W przeglądarce z prawdziwym kontem należy sprawdzić diagnostykę, opóźniony App Check i przełączenie konta, upewniając się, że widok nie pokazuje starych danych. Nie osłabiaj zasad Firebase.

---

### WP-07 — wylogowanie podczas odczytu historii WWW (2026-10-29)

Odczyt historii indeksowanej musi używać tego samego `stillCurrent` co stronicowanie owner-only. Gdy logowanie zmieni się w trakcie `getDocs`, nie wolno wyświetlić spóźnionego wyniku ani zmienić trybu pobierania po błędzie indeksu. Testy: `node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js web/src/cloud-utils-account-switch.test.js`. Zapisane pięć nowych przypadków uwzględnia oczekujące Promise, zmianę właściciela, błąd indeksu i zachowanie bez regresji dla aktywnego użytkownika. W środowisku bez działającego DNS GitHub wykonano wyłącznie **24/24 callbacków w adaptowanym V8** (w tym pięć nowych), nie natywny Node, pełny offline runner, emulator ani produkcyjną autoryzację. Bez nowych zależności.

---

### WP-07 — regresje dostępu do diagnostyki błędów WWW (2026-10-29)

Przy zmianach `web/src/cloud-utils.js` uruchom na pełnym checkoutcie:

```sh
node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js
node --check web/src/cloud-utils.js
node tools/run-offline-tests.mjs
```

Regresje obejmują błędne/niestabilne gettery SDK, odwołany Proxy, niebezpieczną konwersję `code.toString()`, niezawężanie odczytu historii bez prawdziwego sygnału brakującego indeksu i zachowanie statycznych informacji Auth/App Check. W tym cyklu potwierdzono **19/19** callbacków dwóch testów w dostosowanym JavaScript V8 oraz **15/15** ukierunkowanych prób na odczytanym z GitHub module. To **nie** był natywny Node test runner. Pełny checkout blokuje DNS; instalacja, Vite, emulatory, Android oraz ręczny odbiór pozostają niewykonane. GitHub Actions pominięto ze względu na limit, WP-07 nadal PARTIAL.

---

### WP-07 — pełne etykiety diagramów bez truncation (2026-10-29)

Regresje sprawdzają, czy przekroczenie limitu tytułu/etykiety/komórki tabeli kończy się błędem zamiast utratą części danych oraz czy dokładny limit i brak opcjonalnego tytułu zachowują poprzednie działanie.

Na pełnym checkoutcie uruchom `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Testy z zaszytymi JSON w Android wymagają prawdziwego `org.json` i Gradle; lokalny smoke `kotlinc` samego helpera nie zastępuje tych testów. Dalej obowiązują backend `package-lock.json`, kontrolowane `npm ci`, Firebase Emulator i ręczny odbiór funkcji live. GitHub Actions są pominięte z uwagi na limit.

---

### WP-07 — walidacja opisów diagramów w Androidzie i WWW (2026-10-29)

Uruchom na kompletnym checkoutcie `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Nowe przypadki sprawdzają, czy `null`, obiekt i boolean nie stają się etykietą, nieobsługiwany klucz wielokąta nie znika, a `__proto__` nie usuwa punktu osi. Kontrole pozytywne obejmują etykiety tekstowe, skończone numeryczne komórki tabeli oraz puste, opcjonalne etykiety siatki sześcianu.

W tym podpakiecie faktycznie odtworzono błąd, uruchomiono **9/9 adaptowanych testów V8** na kodzie zgodnym z blobami GitHub i skompilowano/uruchomiono sam helper Kotlin na atrapach. Nie wykonano pełnego natywnego Node/JUnit, Gradle ani Firebase Emulator; nie ma zatwierdzonego `backend/package-lock.json`. GitHub Actions celowo pominięte. WP-07 PARTIAL.

---

### WP-07 — regresja parsowania grafik Android/WWW (2026-10-29)

Poprawny brak opcjonalnych `filledCells`, `points`, `labels` lub `faceLabels` nadal oznacza domyślny pusty zbiór, lecz pole **obecne z błędnym typem** ma kończyć normalizację błędem. Nie wolno zamieniać takiego payloadu na pusty diagram. Dotyczy Android `GeneratedVisualParser`, WWW `normalizeVisual` i falsy nienullowych wejść `renderVisual`. W pełnym repo uruchom `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Kotlinowy fragment guardów przeszedł `kotlinc` na atrapach, V8 wykonał próby jednostkowe, ale testów Node i Androida w pełnym projekcie nie wykonano (DNS). GitHub Actions pominięte (limit). WP-07 pozostaje PARTIAL.

---

### WP-07 — regresje ukończenia i lokalnego eksportu WWW (2026-10-29)

Po pełnym checkoutcie uruchom:

```sh
node --test web/src/completed-attempt-guard.test.js web/src/regression.test.js web/src/print.test.js
node tools/run-offline-tests.mjs
```

Nowa niezależna od npm bramka `completed-attempt-guard.js`
powinna odrzucać wadliwe daty i niezgodność zapisanego wyniku
z aktualnymi odpowiedziami, ale zachowywać legalne ujemne
kary oraz próbę aktywną przy błędnym zegarze. `session.js`
stosuje ją przed zamknięciem i przed eksportem historii.
W bieżącym przebiegu **wykonano** 6/6 natywnych testów guarda,
2/2 syntetycznych testów pełnego modułu `session.js`
z atrapami innych plików WWW oraz 3/3 kontrole składni.
Kod modułu, guarda i testu guarda odpowiada blobom GitHub.
**Nie uruchomiono** pełnego `regression.test.js`, całej
ośmioetapowej macierzy, instalacji npm, emulacji Firebase,
builda WWW ani browser E2E — checkout blokuje DNS GitHub.
Nie powołuj się na te syntetyczne testy jako na dowód
serwerowej autoryzacji lub gotowości wdrożenia.
GitHub Actions pominięto (limit); WP-07 nadal PARTIAL.

---

### WP-07 — spójność szczegółów scoringu w wydruku WWW (2026-10-29)

`web/src/print.js` dopuszcza arkusz z rozwiązaniami tylko przy
wewnętrznie zgodnym wyniku `evaluateExam`: unikalne ID,
zgodne sumy `startPoints/earnedPoints/totalPoints/maxPoints`,
procent i liczniki oraz flagi każdej pozycji. Równanie maksimum
uwzględnia wszystkie punkty z arkusza; legalne ujemne kary
i punktacja częściowa pozostają możliwe. Dla błędnych metadanych
zwykły wydruk bez odpowiedzi nadal działa. Ograniczenie dotyczy
lokalnego legacy WWW, nie jest dowodem autoryzacji zakończenia
ani zabezpieczeniem przed modyfikacją klienta.

Faktycznie: Node.js 22.16.0, `node --test web/src/print.test.js`
**7/7 PASS**, `node --check` obu plików **2/2 PASS**
na dokładnych plikach GitHub z atrapą nieużywanego renderera
(`visual:null`). Po pełnym checkoutcie uruchom również
`node --test web/src/regression.test.js` oraz
`node tools/run-offline-tests.mjs`.
Nie wykonano całej macierzy, Vite/Chromium, `npm ci`, Firebase
Emulator, Gradle ani usług live. GitHub Actions pominięto (limit).
Brak `backend/package-lock.json`; WP-07 PARTIAL.

---

### WP-07 — spójność zakończenia sesji i wydruku WWW (2026-10-29)

`web/src/session.js` odrzuca nieprawidłowe czasy zakończenia (NaN, Infinity,
tekst lub czas przed startem) **przed** zapisaniem wyniku, dzięki czemu
lokalna próba i odpowiedzi pozostają aktywne zamiast utrwalać
nieodtwarzalny stan. `web/src/print.js` dopuszcza rozwiązania wyłącznie
przy kompletnym wyniku `evaluateExam`: poprawne metadane czasu,
sumy/liczniki, długość i identyfikatory szczegółów muszą odpowiadać
bieżącemu arkuszowi. Druk bez rozwiązań pozostaje możliwy także dla
niekompletnych danych. Jest to kontrola jakości lokalnego klienta, a nie
dowód serwerowego zakończenia lub zabezpieczenie przed modyfikacją JS.

Regresje do wykonania w pełnym checkoutcie:
`node --test web/src/print.test.js web/src/regression.test.js`,
`node tools/run-offline-tests.mjs`.
W tej iteracji wykonano 17/17 bezpośrednich scenariuszy w izolowanym V8
na źródłach kandydackich oraz 18/18 natywnych testów Node 22.16.0
wyizolowanych bramek i 2/2 `node --check`; nie wykonano powyższych
testów rzeczywistego checkoutu, `npm ci`, Vite/Chromium, emulatorów
Firebase, Gradle, usług live ani deploymentu. GitHub Actions pominięto
z powodu limitu. `backend/package-lock.json` nadal brak; WP-07 PARTIAL.

---

### WP-07 — regresja metadanych wydruku/PDF WWW (2026-10-29)

Przy zmianach `web/src/print.js` uruchom `node --test web/src/print.test.js` oraz `node --check web/src/print.js`. Test dodatkowo sprawdza, czy spreparowane `grade` i `points` nie tworzą aktywnych znaczników w arkuszu bez odpowiedzi ani w ukończonym arkuszu z rozwiązaniami. W tym cyklu: natywny Node 22.16.0, **4/4 PASS**, składnia **2/2 PASS** na plikach o Git blob SHA zgodnym z branch; zastępczy `renderVisual` obsługiwał wyłącznie `visual:null`. Testowanie prawdziwych diagramów, `window.open`, `document.write` i PDF w przeglądarce pozostaje niewykonane. Brak pełnego checkoutu i `npm ci` (DNS GitHub), emulatorów i live evidence. Nie oznaczać WP-07 jako DONE.

---

### WP-07 — testy logiki WWW/PWA w lokalnej macierzy (2026-10-29)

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

### WP-07 — składnia JavaScript WWW i CommonJS w macierzy offline (2026-10-28)

Etap `node tools/check-offline-syntax.mjs` (uruchamiany przez
`node tools/run-offline-tests.mjs`) obejmuje teraz `.js` i `.cjs`,
a także wcześniejsze `.mjs`. Sprawdza `web/src`, `web/vite.config.js`,
`tools/firebase` i `tests`; wymagane wejścia zgłaszają błąd, jeśli
brakuje pliku. Używa `node --check`, bez importowania lub wykonywania
aplikacji, z minimalnym środowiskiem podprocesu. To nie zastępuje
`npm ci`, testów Node WWW, Vite build, Firebase Emulator ani Gradle.

Wykonano natywnie w Node 22.16.0 na odtworzonym podzbiorze o blob SHA
zgodnych z GitHub: **6/6** testów i **2/2** kontrole składni; celowe
błędy JS/CJS zostały wykryte. Pełnego checkoutu i całej macierzy nie
wykonano. Po pobraniu repo uruchom:

```sh
node --test tools/check-offline-syntax.test.mjs
node tools/run-offline-tests.mjs
```

Brakuje zatwierdzonego `backend/package-lock.json`, instalacji,
emulatorów, live i ręcznych bramek WP-07; Actions pominięto. WP-07 PARTIAL.

---

### WP-07 — składnia backendu i modułów wspólnych bez SDK (2026-10-28)

Lokalna macierz `node tools/run-offline-tests.mjs` ma teraz **siedem**
grup. Nowy etap `node tools/check-offline-syntax.mjs` uruchamia
`node --check` osobno dla wszystkich plików `.mjs` w
`backend/src`, `backend/scripts`, `backend/emulator-tests`,
`shared`, `tools` oraz `tools/source-importer/src`.
Weryfikuje obecność wymaganych katalogów i kluczowych plików.
Importy Firebase/GenAI nie są uruchamiane, więc ten etap nie wymaga
`npm ci`, kont usługowych ani połączenia z chmurą. Podprocesy nie
dziedziczą `NODE_*`, tokenów czy konfiguracji npm. Pomyślne parsowanie
**nie** dowodzi poprawności działania modułów lub emulatora.

Wykonano natywnie Node.js 22.16.0 na plikach o identycznych SHA z GitHub:
**15/15 PASS** (5 testów guardu i 10 testów runnera),
`node --check` **4/4 PASS**. Syntetyczna kompletna macierz:
**7/7 PASS**, a po wprowadzeniu błędu składni **6/7** z poprawnym
raportem FAIL. W tym dowodzie użyto tymczasowych fikstur
ze sztucznym błędem składni i atrap modułów; nie wykonano kompletnej
macierzy na pełnym checkoutcie. Po pobraniu repo uruchom:

```sh
node --test tools/check-offline-syntax.test.mjs tools/run-offline-tests.test.mjs
node tools/run-offline-tests.mjs
```

Wciąż brak zweryfikowanego `backend/package-lock.json`, root/backend
`npm ci`, Firebase Admin/Rules Emulator, pełnego Gradle i manualnego
IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex/Android/WWW/PWA
oraz wdrożenia. GitHub Actions nie uruchamiano (wyczerpany limit).
**WP-07 pozostaje PARTIAL.**

---

### WP-07 — bezpieczeństwo kluczy `distractorReasons` (2026-10-28)

Prywatne mapy uzasadnień na nowych arkuszach mają jawnie sprawdzane
nazwy pól (bez metadanych prywatnych/prototypu, znaków niewidocznych
i zduplikowanych identyfikatorów). Po checkoutcie uruchom
`node --test shared/generator-protocol.test.mjs backend/test/private-answer-text-guard.test.mjs backend/test/gemini-model-ports.test.mjs`
oraz `node tools/run-offline-tests.mjs`. W tym cyklu wykonano
18/18 izolowanych prób V8, nie pełną suitę natywną.
Zależności, ręczny odbiór: `backend/PRIVATE_REASON_KEYS_WP07.md`.

---

### WP-07 — odmowa sprzecznego sukcesu modelu (2026-10-28)

`backend/src/verifier-quality-gate.mjs` wymaga, aby wszystkie
zadania miały `mathChecked: true` i `visualGrounded: true`
w partii oznaczonej przez Gemini jako `qualityPassed: true`.
Inaczej adapter odrzuca partię bez płatnego sprawdzania kolejnych.
Negatywny werdykt pozostaje dozwolony przy niezaliczonych kontrolach.
Po zmianie uruchom na pełnym checkoutcie:
`node --test backend/test/verifier-quality-gate.test.mjs
backend/test/gemini-model-ports.test.mjs`, następnie
`node tools/run-offline-tests.mjs`.

W obecnym izolowanym środowisku zrealizowano 4/4 natywne testy helpera,
2/2 kontrole składni i trzy sondy zmienionego adaptera w V8.
Nie wykonano pełnej macierzy, npm ci ani emulatorów; backendowy lockfile
nadal nieobecny. GitHub Actions pominięto (limit). WP-07 PARTIAL.
Szczegóły: `backend/VERIFIER_CHECK_CONSISTENCY_WP07.md`.

---

### WP-07 — zgodność matematycznych tekstów opcji shared/backend (2026-10-28)

Wspólny guard PublicTest porównuje teksty opcji przy użyciu NFC i
wąskiego foldingu pełnoszerokiego ASCII. Nie stosuje NFKC do treści
wyświetlanych uczniowi: inaczej `x²` i `x2` byłyby uznane za duplikat
mimo akceptacji przez backend. ID odpowiedzi zachowują NFKC.
To korekta zgodności istniejącego v1, bez migracji danych.

Weryfikacja w tym podpakiecie: natywne Node.js 22.16.0 na
zrekonstruowanych, identycznych z GitHub blobach helpera i dwóch zestawów
testów: **7/7 PASS**; `node --check` **3/3 PASS**. Wcześniejsza
wersja odrzucała pięć poprawnych par (sonda JS). Regresję pełnego
`assertGeneratorResponse` / `makeGeneratorSuccess` zapisano,
ale **nie wykonano** na pełnym checkoutcie. Dalsze lokalne kroki:

`node --test shared/public-visible-text-guard.test.mjs shared/public-math-parity.test.mjs shared/generator-protocol.test.mjs backend/test/visible-choice-guard.test.mjs`
`node tools/run-offline-tests.mjs`

Nie wykonano `npm ci`, Firebase Emulator, Gradle, live Auth/App Check,
Gemini/Vertex ani manualnego odbioru. Brakuje zatwierdzonego
`backend/package-lock.json`. GitHub Actions pominięto (limit).
WP-07 pozostaje **PARTIAL**.

---

### WP-07 — wagi jednego formatu odpowiedzi na pytanie (2026-10-28)

Na pełnym checkoutcie uruchom: node --test backend/test/reference-answer-format-mass.test.mjs backend/test/reference-features.test.mjs backend/test/reference-feature-controls.test.mjs; następnie node tools/run-offline-tests.mjs. Jeśli featureDistributions jest obecne, answerFormats musi zawierać co najmniej jedną etykietę, a suma jego wag musi wynosić 1 z tolerancją zaokrąglenia do sześciu miejsc. Pozostałe rodziny mogą być wieloetykietowe. Nie naprawiaj danych zatwierdzonych automatycznie.

W tym podpakiecie wykonano tylko nowy test natywny Node 22 (3/3 PASS, poprzednio 1/3 PASS) i dwie kontrole składni; starszych testów backendu ani pełnej macierzy nie uruchomiono. backend/package-lock.json i pełny odbiór pozostają otwarte. GitHub Actions pominięto.

---

### WP-07 — kontrola nowych numerycznych odpowiedzi (2026-10-28)

Podczas lokalnego odbioru na pełnym checkoutcie uruchom także `node --test backend/test/numeric-markup-boundary.test.mjs backend/test/numeric-answer-content.test.mjs backend/test/answer-equivalence.test.mjs`. Nowy preflight odrzuca HTML-like/code-like payload i piktogramy po prefiksie liczbowym; nie zastępuje niezależnego sprawdzenia matematyki, Firebase Emulator ani weryfikacji klienta. W tym podpakiecie wykonano jedynie ukierunkowane **2/2** testy natywne Node i **2/2** kontrole składni na odtworzonym podzbiorze. Wymagania lockfile, zależności i manualne bramki pozostają bez zmian; WP-07 PARTIAL.

---

### WP-07 — jawne środowisko Node dla npm ci (2026-10-28)

W pełnej sekwencji `node tools/verify-wp07-local.mjs --full
--reviewed-lockfiles` uruchomienie root/backend `npm ci` poprzedza
`tools/npm-execution-guard.mjs`. Kontrola odrzuca niepuste
`NODE_ENV` i `NODE_PATH` z dowolną wielkością liter. Pierwsza
zmienna przy wartości `production` powoduje, że npm pomija pakiety
dev (w root są m.in. narzędzia testów Firebase); druga modyfikuje
wyszukiwanie modułów Node. Przed uruchomieniem usuń te odziedziczone
zmienne lub ustaw je na pusty ciąg, zamiast obchodzić preflight.
Dotychczasowe blokady npm config, Node loader i TLS są utrzymane.

W Node.js 22.16.0 dwa nowe testy zawiodły na poprzednim guardzie
(9/11 PASS), a po poprawce **11/11 PASS**; 2/2 node --check PASS.
Osobno `NODE_ENV=production npm config get omit` zwrócił `dev`.
Nie wykonywano npm ci, macierzy na pełnym checkoutcie, emulatorów,
Gradle ani manualnego odbioru. `backend/package-lock.json` nadal
wymaga zaufanego utworzenia i weryfikacji. Actions pominięto (limit).

---

### WP-07 — bez sekretów środowiska w podprocesach testów offline (2026-10-28)

`node tools/run-offline-tests.mjs` uruchamia wszystkie sześć grup przez
`tools/offline-environment.mjs`: przekazuje tylko podstawowe klucze
hosta, locale, Java i terminala. Nie przekazuje dowolnych tokenów,
`npm_config_*`, proxy, `NODE_*`, HOME ani USERPROFILE; odrzuca
kolizje nazw hosta różniące się wielkością liter. Nie jest to
izolacja sieci/plików ani zastępstwo przeglądu skryptów testowych.
Wykonano tylko natywne testy nowego modułu (Node 22.16.0, 4/4 PASS)
i 2/2 kontrole składni. Zmieniony runner oraz pełna macierz
na checkoutcie nie zostały wykonane. Nadal otwarte: zaufany
backend/package-lock.json, npm ci, oba emulatory i manualne bramki.
WP-07 PARTIAL.

---

### WP-07 — lokalna macierz Node bez odziedziczonych NODE_* (2026-10-28)

`tools/run-offline-tests.mjs` usuwa z **procesów potomnych** wszystkie
nazwy zmiennych zaczynające się od `NODE_`, w tym `NODE_OPTIONS`,
`NODE_TEST_CONTEXT`, `NODE_PATH` i `NODE_ENV`. Test regresyjny
uruchamia prawdziwy proces Node z kontrolowanym testowym `--require`
i potwierdza, że hook nie uruchamia się w potomku. Nie zmienia to
procesu nadrzędnego: uruchamiaj runner ze sprawdzonego środowiska.
Wykonano 2/2 natywne testy na odtworzonym module i nowym podzbiorze
regresji, 2/2 kontroli składni. Pełnego checkoutu, pełnej macierzy,
npm ci i Firebase Emulator nie sprawdzono. WP-07 PARTIAL.

---

### WP-07 — proste pierwiastki i stałe symboliczne (2026-10-28)

Weryfikacja na pełnym checkoutcie Node >=22:
```sh
node --test backend/test/numeric-answer-content.test.mjs backend/test/numeric-internal-operator.test.mjs backend/test/numeric-symbolic-notation.test.mjs
node --test backend/test/single-choice-answer-guard.test.mjs backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```
Na odtworzonym podzbiorze źródeł lokalnie uruchomiono jedynie trzy
pierwsze pliki testów: 13/13 PASS w Node.js 22.16.0. Pozostałych
testów integracyjnych ani pełnej macierzy nie wykonano. Przed
`npm ci` wymagany jest zaufany, sprawdzony backendowy lockfile.
Bez zmian zależności, Firebase Rules ani klientowego scoringu;
nie uruchamiano GitHub Actions, usług live i testów urządzeń.

---

### WP-07 — numeryczne odpowiedzi z błędną składnią wewnętrzną (2026-10-28)

Nowy generator i blind verifier odrzucają `5*/2`, `5==2`,
`5+owoc`, zachowując jednostki i dopuszczalne wyrażenia
(`5+-2`, `5+x`, `2+sin(1)`). Na pełnym checkoutcie:
`node --test backend/test/numeric-answer-content.test.mjs backend/test/numeric-trailing-operator.test.mjs backend/test/numeric-internal-operator.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs`,
następnie `node tools/run-offline-tests.mjs`.
W tym przebiegu natywnie testowano tylko izolowany zestaw helpera
(12/12 PASS, składnia 4/4 PASS); testy integracyjne i pełna macierz
pozostają nieuruchomione. `npm ci`, SDK/Emulator, manualne odbiory
nadal wymagane. WP-07 PARTIAL.

---

### WP-07 — minimalne środowisko Firebase Emulator (2026-10-28)

Na pełnym checkoutcie uruchom `node --test
tools/demo-emulator-environment.test.mjs tools/verify-wp07-local.test.mjs`,
a następnie `node tools/run-offline-tests.mjs`. Procesy emulacji
nie dziedziczą dowolnych wartości użytkownika (w tym proxy i
npm/Node overrides), tylko PATH, ustawienia systemowe, JAVA_HOME,
locale i terminal. Emulatory i Java mogą wymagać uprzedniego
przygotowania w środowisku z dostępem do sieci.

W tym podpakiecie wykonano natywnie tylko **5/5** nowych testów
helpera i **2/2** kontrole składni; pełna macierz, SDK, npm ci,
oba emulatory oraz testy urządzeń pozostają niewykonane.
Patrz `backend/LOCAL_ACCEPTANCE_WP07.md`. WP-07 PARTIAL.

---

### WP-07 — niedokończony operator odpowiedzi numeric (2026-10-28)

Nowy generator odrzuca klucz `numeric`, jeżeli wyrażenie
kończy się operatorem arytmetycznym (np. `5+`, `x=5/`).
Nie jest to parser matematyczny ani zmiana historycznego scoringu.
Natywnie uruchomiono Node 22.16.0: 9/9 testów helpera PASS i
2/2 kontroli składni PASS na odtworzonym podzbiorze.
Dodatkowo w repo zapisano nieuruchomione regresje
`answer-equivalence` i `single-choice-answer-guard`.
Pełny odbiór na checkoutcie wymaga:

```sh
node --test backend/test/numeric-answer-content.test.mjs backend/test/numeric-trailing-operator.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs
node tools/run-offline-tests.mjs
```

Nadal brak zatwierdzonego `backend/package-lock.json`, `npm ci`,
Firebase Emulator i manualnych dowodów IAM/Vertex/klientów. WP-07 PARTIAL.

---

### WP-07 — niedomknięte nawiasy w nowych odpowiedziach numeric (2026-10-28)

hasNumericAnswerContent odrzuca niedomknięte / źle sparowane
nawiasy w odpowiedziach nowych pytań numeric. Na pełnym
checkoutcie uruchomić testy backend/test/numeric-answer-content.test.mjs,
backend/test/answer-equivalence.test.mjs,
backend/test/single-choice-answer-guard.test.mjs, następnie
node tools/run-offline-tests.mjs.

W tym przebiegu uruchomiono natywnie wyłącznie pierwszy test helpera
(7/7 PASS) i kontrole składni dwóch plików (2/2 PASS), na ich
identycznych kopiach. Pozostałe testy i Firebase Emulator nie były
wykonywane. Wymagany audyt lockfile i manualny odbiór WP-07;
nie deklarować DONE. Patrz backend/NUMERIC_CONTENT_WP07.md.

---

### WP-07 — kontrola zawartości odpowiedzi numeric (2026-10-28)

Nowy backend sprawdza występowanie wartości liczbowej lub stałej
symbolicznej w kluczu `numeric` i odpowiedzi blind verifiera.
Wartości czysto tekstowe (`owoc`, `prawda`) są odrzucane.
Bez zmiany klientowej punktacji, schematów i prywatności.
Na pełnym checkoutcie uruchomić testy `numeric-answer-content`,
`answer-equivalence` i `single-choice-answer-guard`, a następnie
`node tools/run-offline-tests.mjs`. Obecnie wykonano tylko 3/3
natywne testy nowego helpera oraz 2/2 kontrole składni; nie
testowano pełnego Firebase/SDK/npm. WP-07 PARTIAL.
Patrz `backend/NUMERIC_CONTENT_WP07.md`.

---

### WP-07 — kontrola jednostek w nowej odpowiedzi (2026-10-28)

`backend/src/scalar-unit-presence.mjs` jest sprawdzany przez writer
single_choice i blind verifier numeric/single_choice. Brak jednostki
nie jest uznawany za zgodny ze skalarem z jednostką.
Bez migracji istniejącej punktacji i danych. Na pełnym checkoutcie:

```sh
node --check backend/src/scalar-unit-presence.mjs
node --test backend/test/scalar-unit-presence.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs backend/test/numeric-answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

Tych komend na pełnym checkoutcie nie wykonano. Natywnie przeszły
3/3 testy nowego helpera i 2/2 kontrole składni, a 34/34 callbacki
połączonych modułów przeszły w izolowanym V8 z własnym harness.
Zależności i Firebase Emulator nadal niezweryfikowane, WP-07 PARTIAL.
Dokumentacja: `backend/UNIT_PRESENCE_WP07.md`.

---

### WP-07 — brakujące i nieobsługiwane formaty w blind verifier (2026-10-28)

`independentAnswersAgree` porównuje odpowiedzi opisowe tylko dla
`short_text` i `open_reasoning`; nieznane lub brakujące `formatId`
zawsze powoduje odmowę, nawet jeśli oba ciągi są identyczne.
Regresja: `backend/test/answer-equivalence.test.mjs`.
Komendy odbioru: `node --check backend/src/answer-equivalence.mjs`,
`node --test backend/test/answer-equivalence.test.mjs`,
`node tools/run-offline-tests.mjs`. W tym podpakiecie wykonano tylko
15/15 prób V8 na zmianie (stary kod 6/15); pełne Node/npm/Firestore
nie zostały wykonane. Szczegóły i manualne bramki:
`backend/UNSUPPORTED_VERIFIER_FORMAT_WP07.md`. WP-07 PARTIAL.

---

### WP-07 — testy separatorów werdyktu OMJ (2026-10-27)

`backend/src/omj-statement-answer.mjs` rozpoznaje trzy jawne decyzje
T/N (z istniejącymi polskimi aliasami), rozdzielone również spacjami.
Weryfikator nadal nie widzi prywatnego klucza. Przed scaleniem
odtworzono błąd na starym parserze, natywny Node 22.16.0 wykonał
5/5 testów odtworzonej implementacji PASS, składnia PASS; testy zapisane
w pełnym repo nie były uruchomione. Na kompletnym checkoutcie uruchom:

```sh
node --check backend/src/omj-statement-answer.mjs
node --test backend/test/omj-statement-answer.test.mjs backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

To nie zastępuje npm ci, Firebase Emulator ani manualnego evidence.
Szczegóły: `backend/OMJ_WHITESPACE_VERIFIER_WP07.md`.

---

### WP-07 — procent i brak jednostki w nowym kluczu (2026-10-27)

W nowym generatorze `5%` nie oznacza `5` mimo zgodności w starszym
skorerze Android. Testy helpera: `backend/test/percentage-scalar-guard.test.mjs`.
Na kompletnym checkoutcie wykonaj:

```sh
node --check backend/src/percentage-scalar-guard.mjs
node --check backend/src/answer-equivalence.mjs
node --check backend/src/single-choice-answer-guard.mjs
node --test backend/test/percentage-scalar-guard.test.mjs backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs
node tools/run-offline-tests.mjs
```

W tym podpakiecie wykonano tylko 3/3 testy helpera i 2/2 jego kontrole
składni lokalnie oraz izolowane próby V8 rzeczywistych modułów; pełna
macierz backend/shared, npm ci, Firebase Emulator i testy na urządzeniu
pozostają niewykonane. Zachowano helper zgodności historycznej, bez
migracji Room i zmiany wersji scorerów. Brak backendowego lockfile
uniemożliwia zaakceptowanie pełnej ścieżki. GitHub Actions nie uruchamiano.
Szczegóły: `backend/PERCENTAGE_SCALAR_GUARD_WP07.md`.

---

### WP-07 — silnia i numeryczny wykrzyknik w nowym generatorze (2026-10-27)

Androidowy scorer wciąż uznaje końcowy wykrzyknik w liczbie za
opcjonalną interpunkcję. Zaufany backend odrzuca w **nowych**
`numeric` i `single_choice` niejednoznaczne `5!` / `5`,
a niezależny weryfikator nie może uznać takiego dopasowania.
Nie zmienia to historycznych wyników, kontraktów ani punktacji klientów;
osobna, wersjonowana poprawa Android/WWW nadal jest potrzebna.
Na pełnym checkoutcie uruchom:

```sh
node --check backend/src/factorial-scalar-guard.mjs
node --check backend/src/single-choice-answer-guard.mjs
node --check backend/src/answer-equivalence.mjs
node --test backend/test/factorial-scalar-guard.test.mjs backend/test/single-choice-answer-guard.test.mjs backend/test/numeric-answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

W tym podpakiecie wykonano tylko 3/3 natywne testy Node 22.16.0
nowego helpera i 2/2 kontrole składni na identycznych Git blobach;
62/62 celowane sondy V8 na rzeczywistych modułach nowej gałęzi
przeszły. **Nie wykonano** wszystkich powyższych poleceń na
pełnym checkoutcie, `npm ci`, emulatora ani testów usług live.
GitHub Actions pominięto (limit). Odbiór WP-07 nadal wymaga
audytu backendowego lockfile, manualnych bramek Firebase/Vertex
i parytetu punktacji Android/WWW. Patrz
`backend/FACTORIAL_SCALAR_GUARD_WP07.md`.

---

### WP-07 — matematyczne symbole w nowych wariantach odpowiedzi (2026-10-27)

Do wykrywania duplikatów `studentVisibleTextSignature` zachowuje znaczenie indeksów i ułamków: `x²` nie jest `x2`, `H₂O` nie jest `H2O`; pełnoszerokie znaki ASCII (`５` i `5`) wciąż są tą samą widoczną etykietą. Regresje: `backend/test/visible-choice-guard.test.mjs`. W środowisku pełnego checkoutu uruchom:

```sh
node --check backend/src/visible-choice-guard.mjs
node --check backend/test/visible-choice-guard.test.mjs
node --test backend/test/visible-choice-guard.test.mjs
node tools/run-offline-tests.mjs
```

W tym cyklu Node.js 22.16.0: 17/17 testów PASS na lokalnie odtworzonej suicie i 2/2 `node --check` PASS. Kod produkcyjny był zgodny z Git blob SHA; odtworzony plik testów różnił się bajtowo od GitHub. Nie wykonano pełnego checkoutu, `npm ci`, Firebase Emulator, Gradle ani usług live; Actions pominięto (limit). Przed odbiorem nadal potrzebne są zaufane lockfile, emulatory i ręczne bramki WP-07. Więcej: `backend/MATH_NOTATION_VISIBLE_CHOICES_WP07.md`.

---

### WP-07 — test kanonicznych identyfikatorów zatwierdzonych profili (2026-10-27)

Serwerowy `hasSafeApprovedIdentifier` sprawdza obecnie stabilność NFKC oraz jednoznaczne odstępy; te ograniczenia dotyczą tylko kluczy wersji/profilu/punktacji i nie wolno przenosić ich na matematyczne odpowiedzi uczniów. Na autoryzowanym pełnym checkoutcie uruchom:

```sh
node --check backend/src/approved-identifier-guard.mjs
node --check backend/test/approved-identifier-guard.test.mjs
node --test backend/test/approved-identifier-guard.test.mjs
node tools/run-offline-tests.mjs
```

W tym podpakiecie wykonano wyłącznie pierwsze trzy kontrole na odtworzonych plikach: 2/2 składnia PASS, 4/4 natywne testy Node 22.16.0 PASS; regresja wykazała wcześniej błąd (3/4 PASS). Ich Git blob SHA odpowiadają przetestowanym bajtom. **Nie wykonano** pełnego checkoutu, ostatniej komendy, `npm ci` ani emulatora. Przed wydaniem wymagany jest zatwierdzony backendowy lockfile oraz osobny audyt istniejących kohort i pozostałe manualne bramki WP-07. Actions pominięto ze względu na limit.

---

### WP-07 — valid claim lease token before paid stages (2026-10-27)

For an authorized full checkout run node --test
backend/test/lease-probe.test.mjs backend/test/generation-core.test.mjs
and node tools/run-offline-tests.mjs. Each claimed generation must carry
a nonempty bounded ASCII leaseId, captured once and checked by the
authoritative jobs.isActive before any paid model call.
Only the locally reconstructed lease-probe unit suite was run this cycle:
9/9 PASS under Node.js 22.16.0, syntax PASS. Full core tests,
Firebase Emulator, dependency installs and live clients remain untested.
GitHub Actions not used (quota). See backend/LEASE_CLAIM_WP07.md.

---

### WP-07 — OMJ: weryfikator rozpoznaje odpowiedzi TAK/NIE (2026-10-27)

Serwerowy blind verifier dopuszcza przy porównaniu niezależnego rozwiązania
jednoznaczne aliasy T/P/1/TRUE/TAK i N/F/0/FALSE/NIE z etykietami a/b/c.
Nie zmienia to zapisu prywatnego klucza (kanoniczne T/N) ani scoringu
Android/WWW. Szczegóły i ograniczenia:
`backend/OMJ_BLIND_VERIFIER_ALIASES_WP07.md`.

Uruchom na pełnym checkoutcie:
```sh
node --check backend/src/omj-statement-answer.mjs
node --test backend/test/omj-statement-answer.test.mjs backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```
W bieżącym podpakiecie wykonano 4/4 natywne testy parsera, 2/2 kontrole
składni oraz 80/80 asercji w izolowanym V8 na dokładnych modułach GitHub.
Pełny checkout, `npm ci`, emulatory i testy usług live nadal NIE zostały
uruchomione. GitHub Actions pominięto zgodnie z limitem; WP-07 PARTIAL.

---

### WP-07 — niezależna weryfikacja: nie scalać wykładników z cyframi (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier dla `short_text` i
`open_reasoning` używał Unicode NFKC, przez co uznawał `x²` za `x2`,
`m²` za `m2`, a `５` za `5`. Takie odpowiedzi matematycznie nie muszą
być równoważne. Usunięto NFKC z tekstowego porównania używanego wyłącznie
do przyjęcia nowych wygenerowanych arkuszy. Zachowano tolerancję wielkości
liter i odstępów. Format `numeric` korzysta nadal z odrębnego,
konserwatywnego porównania liczbowego. Scoring Android/WWW, istniejące
PrivateAnswerKey, schemat v1, Firestore, Room, Sources/PDF i zależności bez zmian.
To bramka zgodności tekstu, **nie** dowód matematyczny ani produkcyjne
potwierdzenie ocen AI.

**Rzeczywiste kontrole:** 18/18 ukierunkowanych asercji w izolowanym
JavaScript V8 na pełnym kodzie modułu z naniesioną zmianą; na poprzednim
`main` 12/12 przypadków rozbieżności z NFKC dawało niebezpieczną
akceptację. Do repo dodano regresję Node, ale pełnej natywnej suity
na checkoutcie nie wykonano. GitHub Actions celowo pominięto (limit).

**Niewykonane / manual:** natywna pełna macierz Node, zweryfikowany
`backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator,
realne Vertex/Gemini, IAM/billing/TTL/monitoring/Auth/App Check,
audyt wcześniejszych danych, Android/WWW/PWA oraz wdrożenie.
**NEXT:** pełny checkout + offline suite, zatwierdzone lockfile i
instalacja, emulatory i ręczny odbiór. WP-07 nadal **PARTIAL**.

---

### WP-07 — parytet opakowanych identyfikatorów odpowiedzi (2026-10-27)

Backend i shared korzystają ze wspólnego ograniczonego parsera
`shared/option-letter-alias.mjs` odpowiadającego Android
`DeterministicScorer.extractOptionLetter`. Zapis `Odpowiedź A`
nie jest powodem regeneracji, jeśli jednoznacznie wskazuje jedną
widoczną opcję. Nie ma zmian w multi-select i prywatnym protokole.

Pełna kontrola offline na rzeczywistym checkoutcie:
```sh
node --test shared/option-letter-alias.test.mjs shared/private-answer-shape-guard.test.mjs backend/test/single-choice-answer-guard.test.mjs backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```
W tym cyklu wykonano tylko 2/2 natywne testy helpera i 39/39
asercji V8 na zmodyfikowanych modułach; pełne testy Node,
`npm ci`, Firebase Emulator, Gradle, live SDK i urządzenia
pozostają niewykonane. Actions pominięto.

---

### WP-07 — shared/backend single_choice scorer parity (2026-10-27)

Bez instalowania npm można uruchomić:
```sh
node --test shared/private-answer-shape-guard.test.mjs
node --test backend/test/numeric-answer-equivalence.test.mjs
node --check shared/numeric-answer-equivalence.mjs
node --check shared/private-answer-shape-guard.mjs
node --check backend/src/numeric-answer-equivalence.mjs
```
Wspólny `shared/numeric-answer-equivalence.mjs` jest implementacją JS
semantyki porównywania liczb i jednostek zgodnej z Androidem.
`backend/src/numeric-answer-equivalence.mjs` zachowuje stary import
przez re-export, aby backend i shared nie rozchodziły się w przyszłości.
Kontrola `PrivateAnswerKey` dotyczy nowo tworzonych testów
single_choice; sprawdza jednoznaczność klucza również względem
numerycznie równoważnych opcji. Nie migruje istniejących odpowiedzi.
Na lokalnym podzbiorze uruchomiono tylko 6/6 testów shared,
5/5 asercji mostka i 4/4 kontrole składni; **nie** uruchomiono
powyższej pełnej backendowej suity, pełnego checkoutu,
`npm ci`, Gradle ani Firebase Emulator.
Actions celowo pominięto (wyczerpany limit).

---

### WP-07 — lokalny test prywatności publikacji legacy Android (2026-10-27)

`SharedReferenceLibraryService.toFirestorePayload` normalizuje oba
publiczne pola JSON przez whitelistę `ReferenceArchiveService.parseAnalysis`.
Dodane testy:
`app/src/test/java/com/example/data/generator/SharedReferencePublicationPrivacyTest.kt`
(3 scenariusze: brak prywatnych pól, odmowa złego JSON i zachowanie ręcznej
korekty konkursu/klasy). Statyczna regresja znajduje się w
`tests/security-model.static.test.cjs`.

Na pełnym checkoutcie, po zatwierdzeniu zależności i dostępności SDK,
wykonaj `gradle --no-daemon testDebugUnitTest`, a niezależnie
`node --test tests/security-model.static.test.cjs`. Dla realnej
publikacji wymagane są także manualny audyt istniejących
`reference_library_v1`, Firebase Emulator/Rules oraz potwierdzenie
braku niedozwolonej treści w **dozwolonych opisach**.
Brak APK/Gradle/SDK i emulatora w tym przebiegu nie jest PASS.
Nie zmieniać ustawień Actions ani sekretnych konfiguracji.

---

### WP-07 — test wymaganej autorytatywnej sondy lease (2026-10-27)

Przed kosztownym etapem AI backend wymaga `jobs.isActive` potwierdzającego
owner/request/fingerprint/leaseId. Brak funkcji nie jest trybem offline
ani pozytywnym wynikiem; po odmowie pozostawia zlecenie do odzyskania.
Test bez pakietów zewnętrznych:
```sh
node --test backend/test/lease-probe.test.mjs
node --check backend/src/lease-probe.mjs
```
W tym podpakiecie na lokalnie odtworzonych identycznych plikach wykonano
8/8 przypadków PASS oraz 2/2 kontrole składni. W kodzie rdzenia i jego
nowej regresji wykonano parsowanie V8; nie uruchomiono jeszcze
`npm --prefix backend test` na pełnym checkoutcie, emulatora ani
produkcyjnych usług. Nadal wymagane zatwierdzenie lockfile i manualne
bramki Firebase/Android/WWW; nie używać limitowanych Actions.

---

### WP-07 — lokalny preflight konfiguracji npm (2026-10-27)

Przed `npm ci` root i backendu pełny runner wykonuje
`node tools/npm-execution-guard.mjs`. Kontroluje zmienne
`npm_config_*` niezależnie od wielkości liter, `NODE_OPTIONS`,
`NODE_EXTRA_CA_CERTS`, `NODE_TLS_REJECT_UNAUTHORIZED` oraz domyślne
user/global `.npmrc` poza repo. Zatrzymuje wykonanie bez odczytu lub
logowania wartości konfiguracji. Ustawienia firmowej sieci i zaufania TLS
muszą być zatwierdzone przez operatora; uruchomienie Node z nieznanym
własnym certyfikatem nie jest samo w sobie dowodem bezpieczeństwa.
Ta bramka nie obejmuje wszystkich systemowych profili npm, zmiennych
proxy, skryptów pakietów ani pochodzenia binarki `npm`.
Nie zastępuje przeglądu obu lockfile i faktycznego `npm ci`.

Sprawdzono Node.js 22.16.0: 24/24 natywnych testów nowych i zmienionych
narzędzi, 6/6 `node --check` PASS na lokalnej rekonstrukcji odpowiadającej
blobom GitHub. Pełny checkout, rzeczywisty `npm ci`, emulatory i
ręczne bramki Firebase nadal niewykonane; Actions pominięto.

### WP-07 — kontrola backend .npmrc (2026-10-26)

Przed zaakceptowaniem zależności backendu sprawdź brak
`backend/.npmrc`: lokalna konfiguracja npm może przekierować
instalację mimo poprawnego lockfile. `backend/scripts/check-lockfile.mjs`
odrzuca taki plik oraz `backend/npm-shrinkwrap.json`.
Regresja bez instalacji pakietów:
`node --test backend/test/lockfile-resolution-policy.test.mjs`.
Wykonano lokalnie na dwóch plikach zgodnych z Git blob SHA:
Node 22.16.0 **6/6 PASS**, składnia **2/2 PASS**.
Konfiguracja globalna/środowiskowa npm, pełny checkout,
zaufany `backend/package-lock.json`, `npm ci`, Firebase Emulator
i manualne IAM/TTL/App Check/Vertex/klienci pozostają poza zakresem.
GitHub Actions celowo pominięte. WP-07 nadal PARTIAL.

---

### WP-07 — provenance wszystkich root npm tarballi (2026-10-26)

**Dodatkowa weryfikacja natywna:** Node.js 22.16.0 na lokalnie
odtworzonych dwoch zmienionych plikach o blob SHA identycznych
z GitHub: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` obu plikow **2/2 PASS**.
Nie jest to pelny checkout ani test zainstalowanych SDK.

`node tools/check-root-install-surface.mjs` waliduje teraz nie tylko
bezposrednie wersje, ale 762 wpisy root lockfile z kanonicznym URL tarballa,
`sha512`, zagniezdzonymi sciezkami i deklaracjami aliasow npm.
Na biezacym root lockfile i siedmiu mutacjach: 7/7 PASS w izolowanym V8;
brak natywnego uruchomienia pelnego checkoutu. Nie potwierdza to pobrania
paczek ani `npm ci`. Pozostaja backend lockfile, testy SDK/emulatora,
odbior live/manual i kontrolowany deploy. Actions pominiete.

---

### WP-07 — kontrola root npm ci przed instalacją (2026-10-26)

Na pełnym checkoutcie najpierw uruchom
`node tools/check-root-install-surface.mjs` oraz
`node tools/verify-wp07-local.mjs --offline`.
Przegląd root `package-lock.json` nie wystarczy, jeśli w root
pojawi się `npm-shrinkwrap.json` lub `.npmrc` zmieniający pobieranie.
Nowa bramka odrzuca również niezrecenzowane pola resolution,
skrypty lifecycle i rozbieżności przypiętych devDependencies.
`--full --reviewed-lockfiles` pozostaje zabroniony bez rzeczywistej
recenzji obu lockfile (backendowego nadal brakuje w `main`).
Na syntetycznych fixture'ach sześciu zgodnych SHA plików testy
Node.js 22.16.0 zakończyły się 19/19 PASS, kontrole składni 6/6
PASS. Pełny checkout, npm ci, emulator i testy live nie zostały wykonane.
Więcej: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md` i
`backend/LOCAL_ACCEPTANCE_WP07.md`. WP-07 pozostaje PARTIAL.

---

### WP-07 — lokalna kolejność walidacji backendu (2026-10-26)

Przed produkcyjnym odbiorem generatora użyj
[`backend/LOCAL_ACCEPTANCE_WP07.md`](../backend/LOCAL_ACCEPTANCE_WP07.md):
`node tools/verify-wp07-local.mjs --offline` uruchamia testy bez registry
npm na pełnym checkoutcie. Tryb `--full --reviewed-lockfiles`
wymaga ręcznej recenzji obu lockfile; następnie fail-fast wykonuje
preflight struktury zależności, oba `npm ci`, testy backend/shared oraz
lokalne emulatory Admin Firestore i klientowych reguł. Projekty emulacyjne
są na stałe ustawione jako demo i nie wykonują wdrożenia.
Samo 6/6 PASS na syntetycznych testach tego narzędzia i 2/2
`node --check` nie potwierdza pełnego testu aplikacji.
Do odbioru produkcyjnego nadal potrzeba live IAM/billing, Auth/App Check,
Vertex, TTL, monitoringu, ręcznej kontroli Android/WWW i kosztów.
GitHub Actions celowo nie uruchamiaj przy obecnym limicie.

---

### WP-07 — zależności tranzytywne w lockfile backendu (2026-10-26)

Dotychczas strukturalny audyt `backend/package-lock.json` sprawdzał
kanoniczne URL tarballi, ale nie kontrolował specyfikatorów zapisanych
w `dependencies`, `optionalDependencies` i `peerDependencies`
poszczególnych pakietów. Sekwencja `file:`, `git+ssh:`,
`workspace:`, `npm:` lub zewnętrzny URL mogły przejść audyt
metadanych, mimo że wychodzą poza założony model registry-only.
Walidator odrzuca teraz te ścieżki i niepoprawny typ metadanych.
Zwykłe zakresy semver, złożone zakresy `||` i tagi pozostają dozwolone.
To filtr leksykalny, nie pełny parser npm semver: uzasadniona nietypowa
specyfikacja wymaga przeglądu polityki, a nie pominięcia walidacji.

Przed `npm ci` wykonaj `npm --prefix backend run check:lockfile`,
a regresje bez zewnętrznych pakietów:
```sh
node --test backend/test/check-lockfile.test.mjs
node --check backend/scripts/check-lockfile.mjs
node --check backend/test/check-lockfile.test.mjs
```
W cyklu 2026-10-26 sprawdzono dziesięć scenariuszy starej/nowej
walidacji w izolowanym silniku JS V8, w tym niepoprawne źródła
tranzytywne. Natywnych testów Node całego pliku nie uruchomiono;
pełnego checkoutu, `npm ci`, SDK i Firebase Emulator nie wykonano.
Brak zweryfikowanego `backend/package-lock.json` (DNS npm niedostępny).
Przed wydaniem wymagany jest rzeczywisty przegląd całego lockfile,
`npm ci`, testy backend/shared i bramki Firebase/Vertex/klientów.
GitHub Actions nie uruchamiano ze względu na limit.

---

### WP-07 — zgodność blind-verifier `single_choice` z oceną Androida (2026-10-26)

Zaufany `backend/src/answer-equivalence.mjs` rozpoznaje teraz
jedną widoczną opcję także wtedy, gdy niezależny weryfikator zwróci
numerycznie równoważny zapis jednostki (`5 cm` / `5cm`,
`5 zł` / `5 PLN`). Ponad jedno dopasowanie — także w starszym,
niejednoznacznym pytaniu — oznacza FAIL, a `privateAnswerKey`
nie jest przekazywany modelowi. Używamy istniejącej implementacji
`equivalentClientNumericAnswers`, bez nowych zależności.

Natywny Node 22.16.0 na odtworzonym, zweryfikowanym SHA podzbiorze:
pierwotne 4/4 PASS, regresja na starym kodzie 5/6 PASS (oczekiwany
FAIL), po poprawce 10/10 PASS i 3/3 kontrole składni PASS.
Pełnego checkoutu ani `node tools/run-offline-tests.mjs`, `npm ci`,
emulatora i integracji urządzeń nie uruchomiono. Brakuje
`backend/package-lock.json` (DNS npm `EAI_AGAIN`).
Komendy i szczegóły: `backend/SINGLE_CHOICE_VERIFIER_SCORER_PARITY_WP07.md`.
Actions świadomie pominięto. WP-07 nadal PARTIAL.

---

### WP-07 — dowód rzeczywistego wykonania macierzy Node offline (2026-10-26)

`node tools/run-offline-tests.mjs` zachowuje sześć dotychczasowych
zestawów, ale nie uznaje samego kodu wyjścia 0 za wykonanie testów.
Dla `node --test` wymusza TAP i odrzuca brak/niejednoznaczność podsumowania,
zerową liczbę testów, niezaliczone, anulowane, pominięte (skip) lub TODO
przypadki, a także syntetyczny sukces pliku `.test.mjs`/`.test.cjs`
bez zarejestrowanego `node:test`. Logi procesu są nadal wypisywane.
Walidator kontraktów shared, uruchamiany jako skrypt (nie `node --test`),
nadal jest oceniany po rzeczywistym kodzie wyjścia.

Natywnie na Node.js 22.16.0 wykonano
`node --test tools/run-offline-tests.test.mjs` — **8/8 PASS**
na syntetycznych drzewach oraz dwa `node --check` — **PASS**.
Testowany kod i test mają Git blob SHA zgodne z gałęzią.
Nie uruchomiono całej macierzy na pełnym checkoutcie, `npm ci`,
Firebase Admin Emulator ani rzeczywistych usług. Brakuje
zweryfikowanego `backend/package-lock.json`; GitHub Actions nie
uruchamiano z powodu limitu. Żadnych zmian kontraktów, zależności,
Room/Firestore, bezpieczeństwa danych i prywatnych Sources.

---

### WP-07 — testy regresyjne bez pobierania pakietów npm (2026-10-26)

W środowisku z Node.js >= 22, nawet bez dostępu do registry, uruchom
`node tools/run-offline-tests.mjs` (lub `npm run test:offline`).
Skrypt jawnie uruchamia osobno: walidację kontraktów shared, testy jednostkowe
shared, backend/test, source-importer oraz statyczny model bezpieczeństwa
Firestore i własne testy runnera. Wykrywa pliki testowe na podstawie nazw,
a brak wymaganego pliku/pusty zestaw jest błędem. Każdy proces ma limit
120 sekund; błędny status jednej suity nie jest ukrywany przez wyniki innych.
Nie wykonuje `npm ci`, Firebase Admin Emulator, testów reguł w emulatorze,
prawdziwych Firebase SDK/Vertex, Androida ani WWW. Błąd importu SDK w nowym
teście jest raportowany jako FAIL, nigdy jako ciche pominięcie.

W tym podpakiecie natywnie przetestowano **wyłącznie runner**
na syntetycznym repo: Node.js 22.16.0, 5/5 testów PASS, dwa
`node --check` PASS. Skrypt i test porównano z GitHub blob SHA.
**Pełny zestaw testów rzeczywistego checkoutu nie został wykonany w
tym przebiegu.** Wciąż obowiązują: zaufany backend/package-lock.json,
`npm ci`, `npm --prefix backend test`, `npm --prefix shared test`,
Firebase Admin Emulator i pozostałe manualne bramki.

---

### WP-07 — preflight instalacji backendu npm (2026-10-26)

`npm --prefix backend run check:lockfile` musi poprzedzać `npm ci`.
Kontrola odrzuca alternatywny `backend/npm-shrinkwrap.json`, który może
przesłonić sprawdzany `package-lock.json`, oraz niezrecenzowane pola
`overrides`, `workspaces` i `packageExtensions` w root manifeście
lub metadanych lockfile. Nie próbuj naprawiać konfliktu przez wyłączenie
walidacji; zmiana polityki wymaga przeglądu.

Lokalne testy bez instalacji zależności:
```sh
node --test backend/test/lockfile-resolution-policy.test.mjs
node --check backend/scripts/lockfile-install-surface.mjs
node --check backend/test/lockfile-resolution-policy.test.mjs
```
W przebiegu 2026-10-26 wykonano 4/4 PASS i 2/2 syntax PASS.
To nie jest pełny audyt łańcucha zależności ani integralności paczek.
Dalej konieczne są autentyczny lockfile z zaufanego registry, `npm ci`,
pełne testy backend/shared, Firebase Admin Emulator i manualny odbiór
Firebase/Vertex/klientów. GitHub Actions pominięto ze względu na limit.

---

### WP-07 — granice odczytanego Firestore lease (2026-10-26)

Po zapisaniu joba kontrola nie może ufać każdemu dodatniemu `leaseUntil`.
`isRepresentableFirestoreLease` dopuszcza tylko całkowite milisekundy
w zakresie `Date`, a `isActiveFirestoreLease` dodatkowo wymaga przyszłego
terminu nie dalszego niż 300 s. Jest to maksymalny dozwolony czas lease
portu, niezależny od ewentualnej starszej konfiguracji krótszego workera.
Zaufany port stosuje te granice przy `claim`, `renew`, `isActive` i `finish`.
Nienaturalnie daleki termin oznacza uszkodzony rekord, nie wieczne `pending`;
nie modyfikuj takich danych automatycznie.

Bez zewnętrznych pakietów uruchom:
```sh
node --test backend/test/firestore-clock.test.mjs
node --check backend/src/firestore-clock.mjs
node --check backend/test/firestore-clock.test.mjs
```

Kontrola tej zmiany: Node 22.16.0 **10/10 PASS**, 2/2 składnia PASS;
Git blob SHA obu plików identyczny z lokalnie testowanymi bajtami.
Dodatkowo w izolowanym V8 wykonano rzeczywisty kod portu z atrapami
transakcji i protokołu: poprzedni kod dopuścił daleki termin i zapisał
test oraz privateAnswerKey; nowy odmówił odczytu aktywnego lease, renew,
finish oraz uznał uszkodzony claim za błąd. To **nie jest** Firebase
Admin SDK, pełna suita Node ani emulator. Regresje w
`backend/test/firestore-ports.test.mjs` są zapisane, ale nieuruchomione
natywnie. Bez zaufanego npm/lockfile i `npm ci` nie wykonano pozostałych
testów. GitHub Actions pominięto z powodu limitu.

---

### WP-07 — walidacja terminu zakończenia Firestore lease (2026-10-26)

`backend/src/firestore-clock.mjs` eksportuje `boundedLeaseUntil(now, leaseMs)`.
Oprócz kontroli czasu źródłowego oblicza zakres po dodaniu dodatniego
`leaseMs`. Port używa tego ograniczenia przy nowym claim, ponownym
claim oraz przy renew. Nie podwyższa limitu `Date` i nie zmienia
czasów dzierżawy.

Bez npm można uruchomić:

```sh
node --test backend/test/firestore-clock.test.mjs
node --check backend/src/firestore-clock.mjs
node --check backend/test/firestore-clock.test.mjs
```

Lokalnie: Node 22.16.0 — **7/7 PASS** i dwie kontrole składni PASS.
Kod rzeczywistego portu dodatkowo sprawdzono w izolowanym V8 na
transakcji zastępczej (odmowa claim/renew po przepełnieniu i prawidłowe
normalne renew). Test `backend/test/firestore-ports.test.mjs` uzupełniono,
ale nie uruchomiono natywnie w tym przebiegu. Po przywróceniu npm
obowiązują pełne testy backend/shared, `npm ci` i prawdziwy emulator.
Nie oznacza to produkcyjnego odbioru Firebase, IAM, App Check ani Gemini.

---

### WP-07 — kontrola root skryptów i grup zależności przed `npm ci` (2026-10-26)

Przed instalacją uruchom `npm --prefix backend run check:lockfile`.
Offline check wymaga teraz nie tylko kanonicznych artefaktów registry,
ale też braku niezaplanowanych root grup dev/optional/peer/bundle w
backend manifest oraz w root lockfile i braku root lifecycle hooks
(`preinstall`, `install`, `postinstall`, `prepare` itd.). Legalną
zmianę takiej polityki trzeba rozpatrzyć osobno, a nie wyłączać walidatora.
To zabezpiecza tylko root backendu: zależności przechodnie mogą zawierać
skrypty; samo sprawdzenie metadanych nie weryfikuje tarballi ani ich
rzeczywistej integralności.

Test bez SDK: `node --test backend/test/check-lockfile.test.mjs backend/test/lockfile-install-surface.test.mjs`.
Dodatkowa kontrola składni w `npm --prefix backend run check` obejmuje
oba skrypty kontroli lockfile. W tej zmianie natywnie wykonano 15/15 testów
i 4/4 `node --check` na zweryfikowanym lokalnym kandydacie.
Wciąż brak rzeczywistego backend lockfile, `npm ci`, pełnej suity
backend/shared i Firebase Admin Emulator; brak DNS npm.
GitHub Actions nie uruchamiano z powodu limitu.

---

### WP-07 — test ochrony rdzenia przed niebezpiecznym odczytem code (2026-10-25)

Do wykonania bez pakietów npm:

```sh
node --test backend/test/core-error-code.test.mjs backend/test/provider-error-classifier.test.mjs
node --check backend/src/provider-error-classifier.mjs
node --check backend/test/core-error-code.test.mjs
node --check backend/test/provider-error-classifier.test.mjs
```

W tym przebiegu: Node 22.16.0, **10/10 PASS** (3 nowe + 7 istniejących)
oraz **3/3 syntax PASS**. SHA testowanych plików zgodne z GitHub.
Dodatkowe sześć regresji `backend/test/generation-core.test.mjs` nie
zostało uruchomionych natywnie. Po odtworzeniu zależności nadal konieczne
`npm --prefix backend run check`, `npm --prefix backend test`,
`npm --prefix shared test` i Firestore Admin Emulator. Wdrożenie wymaga
ręcznego IAM/billing/TTL/monitoring/Auth/App Check/Vertex oraz odbioru klientów.
Brak zweryfikowanego backend lockfile; rejestr npm zwraca `EAI_AGAIN`.
GitHub Actions pominięto ze względu na limit.

### WP-07 — defensywna obsługa metadanych wyjątków Callable (2026-10-25)

Nowy `backend/src/callable-error-code.mjs` odczytuje tylko
`error.code` w `try/catch` i bezpiecznie rozpoznaje
`invalid-argument`. Rzucający getter lub revoked Proxy zawsze
kończy jako `internal`, bez oryginalnego błędu dostawcy.
Do lokalnego odtworzenia bez paczek npm:

```sh
node --test backend/test/callable-error-code.test.mjs
node --check backend/src/callable-error-code.mjs
node --check backend/test/callable-error-code.test.mjs
```

Wykonane natywnie Node 22.16.0: 6/6 PASS, 2/2 syntax PASS.
`backend/test/firebase-v2-telemetry.test.mjs` ma dodatkowe regresje
syntetycznego Callable, których natywnie **nie wykonano**.
Przed wdrożeniem wymagane: zweryfikowany backend lockfile, `npm ci`,
`npm --prefix backend run check`, pełne backend/shared testy,
Firebase Emulator oraz manualny odbiór IAM/billing, Auth/App Check,
Vertex, TTL, monitoringu i Android/WWW. Actions pominięto (limit).

### WP-07: Admin SDK integration tests on a local demo Firestore emulator

The isolated `backend/emulator-tests/firestore-admin.test.mjs` suite is NOT part of the default backend `npm test`. It runs against the real Firebase Admin SDK and the Firestore emulator, with a hard guard for loopback `FIRESTORE_EMULATOR_HOST` and project ID `demo-matkonkurs-backend`. See [backend/EMULATOR_WP07.md](../backend/EMULATOR_WP07.md) for prerequisites, commands and cleanup. This is not a Firebase Auth/App Check, Functions emulator or client-rules test. At the 2026-10-23 checkpoint, only `node --check` of the new test has been performed; SDK installation, lockfile, real emulator execution and project evidence remain outstanding. Keep GitHub Actions disabled while the quota is exhausted.

### WP-07: classification of recoverable Gemini failures

The backend GenAI adapter recognizes HTTP 408/429/500/502/503/504, selected
gRPC status labels and safe Node transport codes as transient; permanent
authentication and malformed-request statuses stay nonretryable. This allows
the existing Firestore idempotency lease to recover after provider outages
without persisting a transient error as a terminal result. The focused
provider test is `node --test backend/test/gemini-model-ports.test.mjs`.
Full native Node testing, installed SDK verification and the Firebase emulator
are still required before deployment; V8 simulations do not satisfy them.

### WP-07 — niewidoczne znaki w opcjach generatora (2026-10-24)

Wspólny walidator `backend/src/visible-choice-guard.mjs` odrzuca
duplikaty widocznego tekstu odpowiedzi po odfiltrowaniu znaków Unicode
`Default_Ignorable_Code_Point`; nie zmienia istniejących PublicTest.
Dedykowany test bez zewnętrznych SDK:
`node --test backend/test/visible-choice-guard.test.mjs`.
W tym podpakiecie wykonano go natywnie (8/8 PASS) na dwóch plikach
z identycznymi SHA jak GitHub oraz wykonano dwa `node --check`.
Pełne `npm --prefix backend test`, zweryfikowany lockfile i Firestore
Emulator nadal wymagają zaufanego środowiska z dostępnym npm.
GitHub Actions pozostaje pominięte z powodu wyczerpanego limitu.

### WP-07 — niedrukowalne znaki sterujące w opcjach (2026-10-25)

Regresja walidatora `backend/src/visible-choice-guard.mjs` obejmuje
niedrukowalne C0/C1/DEL i znaki sterujące kierunkiem pisma w pojedynczej
opcji odpowiedzi, niezależnie od deduplikacji. Na dwóch plikach odtworzonych
bajtowo z GitHub (`src/visible-choice-guard.mjs` i jego teście) natywny
Node.js 22.16.0 wykonał **10/10 PASS** i `node --check` obu plików PASS.
Pełny checkout należy nadal zweryfikować komendami:

```bash
npm --prefix shared test
npm --prefix backend run check
npm --prefix backend test
```

Najpierw wygeneruj i przejrzyj `backend/package-lock.json` z zaufanego
rejestru npm; następnie `npm ci` w środowisku z działającą siecią.
Osobno wykonaj test Firebase Admin SDK/Firestore Emulator zgodnie z
`backend/EMULATOR_WP07.md`. Rzeczywiste Auth/App Check, Vertex,
Firestore TTL, monitoring, IAM i wdrożenie nadal wymagają odbioru.
GitHub Actions nie były uruchamiane z powodu limitu.

### WP-07 — deduplikacja promptów i slotów po Unicode (2026-10-25)

Regresje dla niewidocznych aliasów znajdują się w
`backend/test/blueprint-slot-signature.test.mjs`,
`backend/test/visible-choice-guard.test.mjs`,
`backend/test/generation-core.test.mjs` i
`backend/test/gemini-model-ports.test.mjs`.
Mechanizm normalizacji działa wyłącznie przy deduplikacji nowych zadań;
nie wolno automatycznie zmieniać zapisanych pytań i odpowiedzi.
Docelowa pełna weryfikacja po odzyskaniu npm:
`npm --prefix backend run check`, `npm --prefix backend test`,
`npm --prefix shared test` i osobny Firestore Emulator.
W cyklu 2026-10-25 wykonano tylko 8 natywnych kontroli pomocniczych
na dwóch modułach ze sprawdzonymi SHA oraz izolowany test logiki rdzenia
z zastępczymi portami; pełnych testów nie uruchomiono.

### WP-07 — opakowane błędy transportu Gemini (2026-10-25)

Klasyfikator `backend/src/provider-error-classifier.mjs` odróżnia
znane chwilowe HTTP/gRPC i błędy `cause.code` typu `ETIMEDOUT`,
`EAI_AGAIN`, `ECONNRESET` od trwałych odpowiedzi 400/401/403/422.
Zwracane są wyłącznie stałe komunikaty bez diagnostyki operatora.
Test bez zewnętrznych zależności:
`node --test backend/test/provider-error-classifier.test.mjs`.
Na zweryfikowanych plikach wykonano 5/5 PASS i dwa `node --check`.
Nowy test adaptera Gemini nie był uruchomiony w natywnym Node.

W dalszym ciągu wymagany jest zweryfikowany
`backend/package-lock.json`, `npm --prefix backend run check`,
`npm --prefix backend test`, `npm --prefix shared test` oraz
testy SDK/Firestore Emulator. Niezbędna pozostaje osobna weryfikacja
produkcyjnego IAM, App Check, Vertex, TTL, monitoringu i klientów.

### WP-07 — poprawność odpowiedzi jednokrotnego wyboru (2026-10-25)

Nowo generowane zadania `single_choice` muszą mieć prywatny `correctAnswer`
jednoznacznie odpowiadający jednemu ID opcji albo jej widocznej treści.
Adapter Gemini i rdzeń generatora sprawdzają tę zasadę przed niezależną
płatną weryfikacją; nie zmienia ona istniejących kluczy v1, innych
formatów ani zapisanej historii. Test jednostkowy bez SDK:

```bash
node --test backend/test/single-choice-answer-guard.test.mjs
```

Testy integracyjne adaptera i rdzenia należy uruchomić razem z
`npm --prefix backend run check`, `npm --prefix backend test` oraz
`npm --prefix shared test` po instalacji zweryfikowanych zależności.
Osobno wymagany jest Firebase Admin Emulator i manualny odbiór
Auth/App Check, Vertex/Gemini oraz klientów.

### WP-07 — spójność klucza odpowiedzi wielokrotnego wyboru / OMJ (2026-10-25)

Dla nowego serwerowego generatora backend/src/single-choice-answer-guard.mjs
sprawdza teraz również multiple_choice i true_false_statements.
Wielo-wybór dopuszcza pojedyncze, rozłączne litery opcji A–E rozdzielone
przecinkami (A,C); NONE jest wyjątkiem Olimpus dla dokładnie A–D.
Tryb OMJ akceptuje pełny klucz a:T,b:N,c:T. Obie warstwy — Gemini
i niezależny rdzeń — odrzucają niedopasowane klucze przed weryfikacją
przez model. Nie zmienia to kontraktu ani starszych wyników.

Komendy kontrolne:
  node --test backend/test/structured-answer-guard.test.mjs
  npm --prefix backend run check
  npm --prefix backend test

Pierwszy test nie wymaga zewnętrznych pakietów. Pozostałe komendy oraz
Firebase Emulator należy rzeczywiście uruchomić po instalacji zależności;
nie wolno traktować dodania testów lub kontroli składni jako wykonania
pełnego testu integracyjnego.

### WP-07 — private answer readability guard (2026-10-25)

For newly generated papers, both the Gemini writer adapter and trusted core
reject an invisible-only correct answer, solution, rubric, or distractor
explanation before any independent verifier call. This does not migrate
PrivateAnswerKey v1 or change the public test schema.

Focused SDK-free regression:

```bash
node --test backend/test/private-answer-text-guard.test.mjs
```

The regression checks visible Unicode/Polish/emoji text and rejects
nonrendering/control-marked private explanations. Run full
`npm --prefix backend run check`, `npm --prefix backend test`,
`npm --prefix shared test` and the separate Firestore Admin Emulator
after verified dependency installation; newly committed Gemini/core
integration cases are not a substitute for executed tests.

### WP-07 — nazwy pól grafik generowanych przez AI (2026-10-25)

Uruchom node --test backend/test/visual-key-guard.test.mjs oraz
node --check backend/src/visual-key-guard.mjs.
Generator dopuszcza Unicode w wartościach/etykietach grafiki, lecz
w nazwach pól wymaga drukowalnego ASCII — także w obiektach
zagnieżdżonych. To bramka dla **nowych** testów, nie migracja
historycznych PublicTest v1. Osobno uruchom pełne testy Gemini/core
i Firebase Emulator po instalacji zweryfikowanych zależności;
dopisana regresja integracyjna nie jest dowodem jej wykonania.

### WP-07 — shared visual-key boundary (2026-10-25)

Nowe regresje `shared/generator-protocol.test.mjs` sprawdzają
nie-ASCII/homoglify w kluczach zagnieżdżonych grafik aktywnego testu oraz
zachowanie Unicode w etykietach i opisach. Zakres sprawdzenia:

```bash
node --check shared/generator-protocol.mjs
node --check shared/generator-protocol.test.mjs
npm --prefix shared test
```

W tym podpakiecie wykonano 8/8 izolowanych kontroli na rzeczywistym
kodzie kandydackim w V8. Powyższych natywnych komend Node oraz Firebase
Emulator nie uznano za wykonane. Nadal potrzebne są zweryfikowane
zależności backendu, rzeczywisty Auth/App Check, Vertex, odbiór klientów
i wdrożenie.

### WP-07 — kontrola zgodności nowego klucza z typem pytania (2026-10-25)

Helper `shared/private-answer-shape-guard.mjs` jest niezależny od SDK.
Regresje lokalne można wykonać bez instalowania npm:

```bash
node --check shared/private-answer-shape-guard.mjs
node --check shared/private-answer-shape-guard.test.mjs
node --test shared/private-answer-shape-guard.test.mjs
```

W tym podpakiecie wykonano natywnie 4/4 PASS i obie kontrole składni;
16/16 dodatkowych kontroli granicy `assertPrivateAnswerKey` wykonano w
izolowanym V8 z zastępczym `TextEncoder`. Dopisany test
`shared/generator-protocol.test.mjs` wymaga jeszcze natywnego
`npm --prefix shared test` na pełnym checkout. Backend z Firestore Admin
SDK wymaga weryfikacji zależności/lockfile i osobnego emulatora.
Nie uruchomiono Actions ani live usług Firebase/Vertex.

### WP-07 — wielopartiowe generowanie pytań przez backendowy Gemini writer (2026-10-25)

Zaufany adapter dzieli writer na partie po najwyżej 5 pytań, łącznie do 10
wywołań na jedną próbę (przy maksymalnie 50 pytaniach). Najpierw waliduje
rozmiar **wszystkich** wejść, następnie sprawdza autorytatywny Firestore
lease przed każdą płatną partią. Nie zwraca częściowego arkusza;
niezależny weryfikator nadal sprawdza całe publiczne zadania, bez
otrzymania prywatnego klucza. Taki podział może zwiększyć koszt i czas
działania. Limit Firebase Callable 120 sekund oraz koszty wielu wywołań
wymagają osobnego realnego testu i zgody operatora.

Kontrole po pobraniu repo (Node.js 22+):

```bash
node --test backend/test/writer-batches.test.mjs
node --test backend/test/gemini-model-ports.test.mjs backend/test/generation-core.test.mjs
npm --prefix shared test
npm --prefix backend run check
npm --prefix backend test
```

Nowe testy integracyjne są zapisane, ale ich natywny przebieg **nie jest
potwierdzony**. Nie traktuj testów z podstawionym transportem AI jako testów
prawdziwego Gemini, Firestore Admin SDK ani App Check. Przed wdrożeniem
odtwórz zweryfikowany `backend/package-lock.json` w zaufanej sieci,
wykonaj Firebase Emulator zgodnie z `backend/EMULATOR_WP07.md`,
przegląd kosztów/IAM i realne testy end-to-end. Nie używaj wyczerpanego
GitHub Actions.

### WP-07 — zgodność liczb dziesiętnych w blind verifier (2026-10-25)

`backend/src/numeric-answer-equivalence.mjs` porównuje zwykłe liczby
dziesiętne zapisane przecinkiem lub kropką oraz ze zbędnymi zerami,
bez arytmetyki zmiennoprzecinkowej. Działa tylko dla `numeric`; nie
przyrównuje automatycznie zapisów z jednostkami, wyrażeń, ułamków ani
odpowiedzi otwartych. Korekta służy odrzucaniu fałszywych rozbieżności
między writerem i niezależnym solverem; nie ujawnia klucza solverowi.

Uruchomienie ukierunkowanej regresji w pełnym checkout:

```sh
node --check backend/src/numeric-answer-equivalence.mjs
node --check backend/src/answer-equivalence.mjs
node --test backend/test/answer-equivalence.test.mjs backend/test/numeric-answer-equivalence.test.mjs
```

W odizolowanym lokalnym odtworzeniu powyższe testy: 8/8 PASS
(Node.js 22.16.0). Pełna suite `npm --prefix backend test`,
Firestore Emulator i realne Google/Firebase nie były uruchamiane.

### WP-07 — preflight lockfile z zaufanego npm (2026-10-25)

Backend ma dokładnie przypięte zależności `@google/genai@2.30.0`,
`firebase-admin@14.5.0` i `firebase-functions@7.4.0`.
Niezależny od SDK walidator sprawdza **strukturę** przyszłego
`backend/package-lock.json` bez dostępu do Internetu:

```bash
node --test backend/test/check-lockfile.test.mjs
npm --prefix backend run check:lockfile
```

Druga komenda słusznie kończy się błędem, dopóki lockfile nie powstanie.
W środowisku z zaufanym rejestrem npm wykonaj kolejno:
```bash
npm --prefix backend install --package-lock-only --ignore-scripts
npm --prefix backend run check:lockfile
npm --prefix backend ci
npm --prefix shared test
npm --prefix backend run check
npm --prefix backend test
```

Przejrzyj `backend/package-lock.json` przed PR. Wbudowane sprawdzenie
tylko porównuje nazwy, wersje i format metadanych SHA-512/URL; realną
integralność pobranych pakietów sprawdza `npm ci`, a ocena podatności,
licencji i konfiguracji wdrożenia pozostaje oddzielna. Po instalacji
uruchom Firebase Admin Emulator zgodnie z `backend/EMULATOR_WP07.md`.
Nie publikuj sekretów ani danych uczniów.

### WP-07 — regresja Firestore Rules dla rankingEligible (2026-10-27)

Na zaufanym pełnym checkoutcie, po instalacji zależności według
`backend/LOCAL_ACCEPTANCE_WP07.md`, uruchom:
`node --test tests/security-model.static.test.cjs` oraz
`npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'`.
Testy wymagają lokalnego emulatora i demo projektu, nie dostępu do
produkcyjnych Firebase. Pokrywają odmowę samo-poświadczenia
`rankingEligible:true` przez klienta oraz zakaz aktualizacji
istniejącego wpisu o tym statusie. Sama statyczna kontrola nie zastępuje
kompilacji i uruchomienia Firestore Rules w emulatorze.
Przed produkcyjnym wdrożeniem sprawdź kompatybilność Android/WWW,
istniejące niezweryfikowane wpisy z dawnym `rankingEligible:true`,
uprawnienia Admin SDK oraz procedurę migracji bez utraty danych.
Zmienionych reguł nie wdrażaj automatycznie.

### WP-07 — numeryczne odpowiedzi bez niewidocznych znaczników (2026-10-28)

Dla **nowo generowanych** pytań typu `numeric` serwer odrzuca
Unicode default-ignorable i niedrukowalne znaczniki C0/C1/DEL
w treści klucza (zachowując TAB/LF/CR). Ten sam helper weryfikuje
klucz writera i odpowiedź niezależnego solvera. Nie modyfikuje
zapisanych kluczy ani punktacji Android/WWW.

Regresje bez SDK:
```sh
node --test backend/test/numeric-answer-content.test.mjs backend/test/numeric-hidden-marks.test.mjs
node --test backend/test/answer-equivalence.test.mjs backend/test/single-choice-answer-guard.test.mjs
```
W tym podpakiecie natywnie uruchomiono **tylko pierwszą komendę**
na lokalnie odtworzonym podzbiorze kodu (9/9 PASS). Drugą zapisano
na GitHub, ale **nie wykonano** na pełnym checkoutcie. Obie wymagają
powtórzenia w pełnej macierzy offline; nadal brak zweryfikowanego
backendowego lockfile, `npm ci` i emulatorowego evidence.
Nie uruchamiano GitHub Actions (limit).

### WP-07 — regresja eksportu rozwiązań WWW (2026-10-29)

Na pełnym checkoutcie Node >=22 uruchom:
```sh
node --check web/src/print.js
node --check web/src/print.test.js
node --test web/src/print.test.js
node tools/run-offline-tests.mjs
```

Izolowane testy nowego `print.test.js` można wykonać z atrapą
`renderVisual`, gdy w scenariuszach `visual: null`; nie oznacza to
odbioru rzeczywistego renderera ani działającej przeglądarki. Nie
uruchamiano pełnego checkoutu, Vite/Chromium, Android, `npm ci`,
Firebase Emulator ani live Auth/App Check/Vertex/Gemini.
Zaufany `backend/package-lock.json` i manualne bramki nadal blokują
pełny odbiór WP-07; Actions pominięte z powodu limitu.



---

# Archiwum wpisów WP-07 z `web/README.md` (6 sekcji, przeniesione 2026-11-02)

### WP-07 — bezstratna granica historii WWW (2026-10-29)

Odczyt indeksowany i fallback nie zwracają już częściowej historii jako pełnej: powyżej 500 rekordów zwracają neutralny błąd, zachowując lokalne wyniki i pending. Indeks ma dodatkowy 501. dokument jako sentinel. To nie jest jeszcze pełna synchronizacja v1/v2 ani migracja. Regresje dodane do `cloud-utils.test.js`; skoncentrowane próby V8 12/12 PASS, pełne testy Node/SDK/Emulator nadal do wykonania. WP-07 PARTIAL.

### WP-07 — diagnostyka Firebase bez surowych kodów SDK (2026-10-29)

Ustawienia WWW pokazują tylko publiczne, rozpoznane kody błędów (lub neutralne `unknown`/`app-check`/`ai`), nie surowy tekst `error.code` mogący zawierać ścieżki lub dane konta. Gdy użytkownik wyloguje się lub zmieni konto podczas sprawdzania App Check, profili lub historii, spóźniony raport jest odrzucany, a nie przypisywany nowej sesji. Weryfikacja: 8/8 zapisanych regresji w dostosowanym V8, nie pełne natywne testy Node i nie rzeczywiste Firebase. Na pełnym checkoutcie uruchom `node --test web/src/cloud-utils-diagnostics.test.js` i pełną macierz offline. Bez zmian schematów, uprawnień, klucza odpowiedzi i zależności; WP-07 nadal PARTIAL.

### WP-07 — prawidłowe liczby w diagramach (2026-10-29)

Diagramy zegara, osi i wykresów nie przyjmują już `null`, booleanów ani pustych tekstów jako zera. Jawnie nieprawidłowa skala wykresu jest błędem, a nie cichą korektą. Prawidłowe wartości liczbowe i tekstowe liczby dziesiętne nadal działają. Testy `node --test src/visual.test.js` dodano, lecz nie uruchomiono jeszcze na pełnym checkoutcie. To kontrola jakości lokalnego WWW, nie zastępstwo serwerowej walidacji generatora.

### WP-07 — spójność lokalnej sesji i wydruku (2026-10-29)

Wersja WWW zachowuje aktywne odpowiedzi, gdy zegar urządzenia
nie pozwala poprawnie zakończyć testu, oraz wymaga kompletnego wyniku
przed udostępnieniem wydruku rozwiązań. Arkusz bez odpowiedzi nadal
można drukować. To nie jest serwerowa izolacja klucza odpowiedzi.
Pełna weryfikacja przeglądarkowa i integracja z backendem są nadal otwarte.

### WP-07 — blokada wydruku rozwiązań dla nieukończonej sesji (2026-10-29)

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

### WP-07 — bezpieczne metadane w wydruku/PDF (2026-10-29)

W `web/src/print.js` zarówno `profile.grade`, jak i `question.points` są teraz kodowane przez `escapeHtml` przed wstawieniem do dokumentu drukowania. Wcześniej te dwa pola były jedynymi tekstowymi wartościami profilu/pytania interpolowanymi bez kodowania; spreparowane wartości mogły utworzyć aktywne elementy HTML w nowym oknie `document.write`. Pozostałe widoczne teksty nadal podlegają dotychczasowemu kodowaniu, a grafika ma własną walidację.

Wykonano `node --test web/src/print.test.js` (**4/4 PASS**) i `node --check` (**2/2 PASS**) w Node.js 22.16.0 na dokładnych blobach GitHub, z atrapą `visual.js` (wszystkie testy używają `visual: null`). W izolowanym V8 nowa regresja nie przechodziła na poprzednim kodzie (pozostałe trzy przechodziły). Pełny checkout, `npm ci`, Vite/Chromium E2E i Firebase nie były wykonywane. Bramka ukończenia sesji pozostaje, ale lokalny klient nadal posiada legacy answer key; nie jest to serwerowa izolacja odpowiedzi.

## 2026-11-03 — FIX-0: spójność regresji i klucza LEON
- Stan bazowy `main`: `0e637a045a4e2cdfbd3a494dbbd10101fa879587`; FIX-0 TODO; WP-07 MANUAL.
- Backend: oczekiwania czterech testów claim/retry dostosowano do istniejącej ochrony przed getterami (bez osłabiania odmowy).
- Numeric: zachowano zgodność skalarów Android, ale nowy verifier nie akceptuje brakującej jednostki ani procentów jako liczby.
- WWW: porównanie wyniku weryfikacji AI po wartości; Puchacz jest jedynym nieaudytowanym przypadkiem delegacji do generic.
- LEON: `commitLeon` przelicza indeks odpowiedzi po rezerwacji i zachowuje jednoelementowy klucz typu `multi`; nowy test sesji.
- Kontrole: składnia edytowanych plików JS V8 PASS; izolowana funkcja LEON przed zmianą oddawała skalar 20, po zmianie `[1]`.
- Nie przeprowadzono pełnego `node tools/run-offline-tests.mjs` (brak checkoutu: DNS github.com); nie wykonano Node repo, npm, Emulator, Gradle, E2E ani Actions.
- Brak dowodów LIVE/MANUAL. FIX-0 pozostaje PARTIAL do 8/8 suit PASS; następnie WP-08.

### 2026-11-03 — FIX-0: naprawa regresji fixture offline runnera
- Po PR #305: kontrola `tools/run-offline-tests.test.mjs` wykazała brak fixture `tests/firestore-rules-environment.test.cjs` oraz przestarzałe liczniki odkrywanych testów (17/19 zamiast 18/20, security 3 zamiast 4).
- Zmiana testów: poprawny syntetyczny CommonJS fixture dla wymaganej suity Rules; sprawdzenie obecności i deduplikacji testów, liczniki przyrostowe dla nowych plików.
- STATIC: wykonano prawdziwą funkcję `collectOfflineSuites` z aktualnego kodu GitHub w V8 na fixture w pamięci; 4/4 asercje PASS, 8 suit odkrytych; nie jest to uruchomienie testów Node w repo.
- OFFLINE 8/8 nadal nieweryfikowane: pełny checkout blokuje DNS GitHub; bez `npm ci`, emulatorów Firebase, Gradle, browser/E2E i Actions. FIX-0 pozostaje PARTIAL.
- NEXT: pełny checkout, `node tools/run-offline-tests.mjs`, poprawa ewentualnych pozostałych błędów; dopiero potem WP-08.
### 2026-11-03 — FIX-0: przejściowa blokada pełnego testu offline
- `main` c337b69c6bef5e7522d338a0d707f46fac9ce5a2; WP-04 PR #17 jest w historii; FIX-0 PR #305 i #306 są scalone; otwarte PR: 0.
- Odczytano aktualne AGENTS/ROADMAP i dokumenty wymagane; 2 pozostawione gałęzie FIX-0 to już scalone PR, nie powtórzono zmian.
- Test środowiska: Node.js v22.16.0; DNS `github.com` nie działa, a bezpośrednie HTTPS po IP jest odrzucone. Nie ma pełnego checkoutu.
- Nie uruchomiono `node tools/run-offline-tests.mjs` (8/8 NIEPOTWIERDZONE), `npm ci`, emulatorów Firebase, Gradle ani Actions.
- ROADMAP: FIX-0 przejściowo BLOCKED (nie DONE); automatyczny preflight połączenia w kolejnych cyklach, potem pełne 8/8 i naprawy.
- Do tego czasu kolejny niezależny agentowy zakres: WP-09; WP-08 czeka na FIX-0. WP-07 wymaga manualnego lockfile, Rules Emulator, IAM/Auth/App Check i live evidence.

2026-11-03 — WP-09 (Android konta/profile, PR runnera).
Zakres: Firebase Auth e-mail/hasło, ekran Ustawienia, własne profile Student v1: lista server-only, UUIDv4 set z istniejącymi Rules, rename update-only.
Zależności: WP-02 DONE; FIX-0 przejściowo BLOCKED, WP-08 wstrzymany; WP-09 niezależny.
Kontrakt: uid wyłącznie z Auth, losowy studentId, owner fence i ochrona zmiany sesji, bez sekretów i danych dzieci poza pseudonimem.
Testy: kotlinc/JVM smoke alias 10/10 PASS; statyczny preflight 12/12 PASS; test JUnit dodany, lecz Gradle nieuruchomiony.
Brak dowodów: Firebase Rules Emulator, Auth live, App Check, Android build/urządzenie, npm ci, pełne 8/8 offline.
Niedostępność checkoutu: git ls-remote -> Could not resolve host: github.com; GitHub Actions celowo pominięte.
ROADMAP: WP-09 PARTIAL; następne agentowe: bezpieczne kasowanie kont i profili z danymi potomnymi + trwałe studentId.

### 2026-11-03 — WP-09: tożsamość ucznia w nowych lokalnych wynikach
- Przyrost: ręczny wybór profilu Student v1 w Android Settings i powiązanie nowych prób z studentId w Room v4.
- Migracja 3→4: ALTER TABLE attempts ADD COLUMN studentId TEXT; starsze próby pozostają NULL (bez przypisania po pseudonimie).
- Powiązanie tylko dla zgodnego bieżącego Auth UID i pseudonimu zamrożonego na starcie arkusza; zmiana konta zeruje link.
- Testy dopisane: StudentAttemptIdentityTest (zbieżne pseudonimy/zmiana właściciela), StudentIdentityMigrationTest (SQLite/Robolectric).
- Faktycznie: przegląd diff i statyczne kontrole transformacji 10/10 PASS; brak uruchomionego Kotlin/JUnit/Gradle.
- Kontener niedostępny (redis.exceptions.ConnectionError); GitHub Actions celowo pominięte; Emulator/Firebase live nieuruchomione.
- Bez deployu, bez usuwania danych, bez zmian Rules; FIX-0 8/8 OFFLINE nadal bez dowodu.
- PR/merge SHA do uzupełnienia na podstawie GitHub po scaleniu; WP-09 PARTIAL, NEXT bezpieczny backendowy proces usuwania.

### 2026-11-03 — WP-09: bezpieczny podgląd serwerowego kasowania
- Zakres: tylko-odczytowy adapter onCall preflight z reautoryzacją <= 5 min, sprawdzonym App Check, limitem 200 rekordów na kolekcję i bezpiecznym liczeniem historii.
- Bezpiecznik: każde inne action niż preview odrzucone; brak delete/commit/export runtime; wynik nigdy nie zawiera danych ucznia ani kluczy.
- Rules: zabronione klientowe delete users/students, żeby nie osieracać historii; test odmowy dla właściciela i obcego konta.
- Testy: dopisano backend Node i przypadki Rules Emulator; szczegółowy wynik rzeczywistego wykonania w PR.
- Niewykonane: zaufane npm ci/pełna suita, Emulator, Gradle/Room, LIVE Auth/App Check, odbiór retencji i urządzenie; Actions celowo pominięte.
- Zero deployu, zero rzeczywistych usunięć, bez migracji Room i bez przeniesienia danych.
- WP-09 PARTIAL; NEXT agent: wznowialny backendowy executor z blokadą zapisów i kompletnym cleanupem po manualnej akceptacji.


### 2026-11-03 — WP-09, stronicowanie inwentarza (runner)
- Read-only Admin preflight: owner-scoped query po 100 rekordów przez __name__/startAfter, do 2000 na kolekcję/podkolekcję.
- Odmowa przy >2000 i niezgodności ownership/duplikacie; callable wyłącznie liczniki, inventoryComplete:false, deletionEnabled:false.
- Testy: aktualne scenariusze preflight i nowe przypadki wielostronicowe w izolowanym V8; nie natywny Node, Emulator ani 8/8 offline.
- Nie wykonano: pełny checkout, npm ci, Rules Emulator, Gradle, Storage/Auth LIVE; Actions pominięte (limit).
- Zero kasowania, migracji, wdrożeń czy zmian Rules. WP-09 PARTIAL.
- NEXT: write-fence, wznowialny executor, pełny inventory collectionGroup/Storage/Auth, retencja i ręczny odbiór.

### 2026-11-03 — WP-09: operator-only write fence (cykl)
- Baza: main cfd8cad2520bf42b1677faba4464c50d01adee47; branch feature/wp-09-write-fence-checkpoint-20261103.
- Zakres: backend-only accountDeletionJobs v1.0 (idempotentna transakcyjna inicjalizacja), bez endpointu i bez kasowania danych.
- Generator: read fence w claim/renew/finish (transakcja) i isActive (read-only).
- Firestore Rules: deny owner-scoped writes po markerze, odczyty pozostają; testy Rules Emulator przygotowane.
- Rzeczywiste testy: Node 22.16.0, izolowany nowy moduł 5/5 PASS; node --check 2/2 PASS.
- STATYCZNIE: zrewidowano 8 zmian i aktualny diff przed PR; pełnych testów checkoutu brak (DNS github.com).
- NIEWYKONANE: npm ci, pełna macierz offline, Firebase Rules/Admin Emulator, Gradle/Room, Actions i live.
- MANUAL: audyt aktualnych writerów, wyścigów, backupu, retencji, reguł i operatorowej autoryzacji przed uruchomieniem.
- NEXT: pełny wznawialny wykonawca kasowania, z kontrolą orphanów, kursora, Storage i Auth na końcu.


## 2026-11-03 — WP-09: trwały ledger inwentarza (zakres agentowy)
- Wersjonowane wewnętrzne inventoryPages: wyłącznie ścieżki owner-scoped, transakcyjny checkpoint i wznowienie.
- Testy na lokalnym module Node 22: 10/10 PASS; składnia nowego modułu i testu: 2/2 PASS.
- Testy z atrapą Firestore, bez Admin SDK/Rules Emulator; nie wykonano npm ci, Gradle ani 8/8 macierzy offline.
- Brak deployu, Storage/Auth cleanup, zatwierdzenia retencji i wywołania usuwania; inventoryComplete:false.
- GitHub Actions celowo nie uruchamiano; FIX-0 BLOCKED nadal nie ma 8/8 PASS.

### 2026-11-03 — WP-09: audit owner-coverage (przyrost 7)
- Base main: 435b0a5c0ba52c8a9b71e30a45a6ad04434e015e; branch: feature/wp-09-owner-coverage-audit-20261103; jeden spójny przyrost.
- Backend-only read-only root collection audit + 100-row sampling of owner fields and student links; no deletion.
- V8 adaptation of new Node tests: 9/9 PASS; static no-writes and no-Callable PASS. Not native Node.
- Container returned redis.exceptions.ResponseError; no Node, full offline 8/8, Gradle, npm ci, Firebase Emulator, live, or GitHub Actions.
- Always ownershipAuditComplete:false/inventoryComplete:false/deletionEnabled:false; no production deploy.
- Manual: unowned data outside sample, unknown nested collections, rankings/Storage/Auth, backup, retention, two-account emulator and approval.
- NEXT: design inactive resumable executor behind manual release gate.

## 2026-11-03 — WP-09: nieaktywny przegląd ledgeru wykonania
- Baza: main 9d55e5ff31ef35d91a7e68459f3f476e26595d71; WP-09 nadal PARTIAL.
- Backend: execution-preview, jeden transakcyjny przegląd inventoryPages na wywołanie, prywatny checkpoint.
- Walidacja: owner/operation/approval, ciągłość stron, ścieżki, limit 50; po końcu wyłącznie manual-gates-required.
- Bez destrukcji: brak delete, Storage, Auth, Callable, deployu, backupu ani aktywacji retencji.
- Node v22.16.0 (izolowane 2 pliki, zgodność blob SHA): 10/10 testów PASS, składnia PASS.
- Nie uruchomiono: pełne 8/8 OFFLINE, npm ci, Firebase Emulator, Gradle, Actions, urządzenie.
- Manual: pełny audyt danych i osieroconych rekordów, zaufany backup, retencja, wszystkie writery, dwa konta, Firebase deploy.
- NEXT: nieaktywny etapowy executor Firestore → Storage → Auth z odpornym na restart postępem; nie uruchamiać kasowania.

### 2026-11-03 — WP-09: locked executor handoff (agent range -> MANUAL)
- Zakres: backend/src/account-deletion-executor-gate.mjs — transakcyjny, idempotentny plan bez uruchamiania kasowania.
- Kolejność etapów: Firestore -> Storage -> Firebase Auth; 9 jawnych, nadal niespełnionych manualnych bramek, status zawsze deletionEnabled:false.
- Testy lokalne Node.js 22.16.0: 9/9 PASS; node --check 2/2 PASS; pliki zgodne z blob SHA c96726b7 i 44ed7ca8.
- Bez pełnego checkoutu (DNS github.com niedostępny): nie uruchomiono pełnej suity 8/8, npm ci, Gradle ani Firebase Emulator.
- GitHub Actions pominięte celowo (limit wyczerpany). Brak deployu, migracji danych i operacji kasowania.
- Odblokowanie: audyt wszystkich właścicieli/Storage/Auth, spójny inwentarz, kontrola writerów, backup i retencja, Rules/Admin Emulator (2 konta), App Check i niezależna zgoda.
- WP-09 MANUAL po merge; następny zakres agentowy według zależności: WP-10.

### 2026-11-03 — WP-10, przyrost 1 (Android Room outbox)
- Zmiana: Room v5, pusta tabela `attempt_sync_outbox` z FK/indeksem i migracją 4→5; nowe próby z jawnym studentId otrzymują owner-bound intencję w transakcji wyniku.
- Bez uploadu Firestore, przepisania legacy, odpowiedzi/solution/rubric w outbox ani zmian Firestore Rules; WP-10 nadal PARTIAL.
- Test Kotlin/JVM na rzeczywistym blobie `AttemptSyncOutbox.kt` SHA `e284f52a3296c6afa3a18a8ef1684b284063fcd9`: 8/8 PASS (stubowane wyłącznie adnotacje Room i klasa AttemptEntity).
- SQLite/Python: 9/9 PASS dla równoważnego SQL migracji, zachowania danych, indeksu, izolacji UID, deduplikacji i kaskadowego usuwania; to nie był test Room.
- Przegląd diff przed PR: 10 plików, 1 commit względem main 62a671e5, behind 0; testy JUnit/Robolectric dodano, ale nie uruchomiono.
- Brak DNS do github.com w kontenerze: pełny checkout i `node tools/run-offline-tests.mjs` (FIX-0 8/8) nadal niedostępne; nie wykonano Gradle, Firebase Emulator, npm ci ani testu urządzenia.
- GitHub Actions celowo nie uruchamiano i nie oczekiwano na CI (limit wyczerpany).
- NEXT: idempotentny, owner-checked uploader Attempt v1 do attemptsV2, bezpieczny ACK, kolejka retry; potem dual-read/skillStats, migracja legacy osobno WP-20. Manual: migracje Room v1–v4, dwukontowe Rules Emulator, App Check, utrata sieci i urządzenie.

## 2026-11-04 — WP-10, przyrost 2 (uploader Android)
- Zakres: Attempt v1 bez danych prywatnych, właścicielski Firebase transaction -> students/{studentId}/attemptsV2/{attemptId}, idempotentny konflikt/ACK outbox.
- Wyzwalacze: auth, sieć, wybór profilu, zakończenie testu, Home/Settings; bez kolejkowania offline w Firebase SDK.
- LOCAL: `kotlinc` faktyczny AttemptUploadContract.kt (Git blob SHA zgodne) + stubs Room: 8/8 smoke PASS; faktyczne 4 metody testowe Kotlin PASS z zastępczym JUnit. AndroidAttemptUploader.kt skompilował się z atrapami Firebase/DAO i prawdziwą biblioteką coroutines. Nie są to testy Gradle, SDK ani Emulator.
- LOCAL: `git ls-remote` odmówił: Could not resolve host: github.com; brak pełnej macierzy `node tools/run-offline-tests.mjs`.
- MANUAL: Gradle/JUnit/Robolectric, Firebase Rules Emulator (2 konta), App Check, zaufany `npm ci`, rzeczywisty test bez sieci/retry, urządzenie.
- CI/Actions celowo pominięte z powodu limitu; nie było deploymentu ani operacji produkcyjnych.
- WP-10 PARTIAL; NEXT dual-read/odczyt historii z drugiego urządzenia.
### 2026-11-04 — WP-10 / Android cloud history pagination (runner)
- Start: `main` 27e9e311b983f2e89f219209b60cdb37e96040b0; PR #319 merged; no open PR; reused no stale WP-10 branch.
- Scope: pages of 50 / limit 51, DocumentSnapshot cursor for last visible result, per-page Student v1 owner/Auth revalidation, in-memory session invalidation, Compose load-more.
- Security: public Attempt v1 allowlist retained; no answer keys, Sources or secrets; no changes to Room, Rules, indexes or persistence.
- Tests: Kotlin 5/5 methods PASS (actual blobs CloudAttemptSummary and Test, blob SHA verified; lightweight JUnit API stub), reader Kotlin compilation with Firebase stubs PASS and 7/7 fake-SDK scenarios PASS (reader blob SHA verified).
- Validation missing: full Gradle/JUnit, real Firebase SDK / Rules Emulator two accounts, App Check, Room migration/Android device, deployed `attemptsV2` index.
- Node >=22 available, but `git ls-remote` cannot resolve github.com; full checkout and `node tools/run-offline-tests.mjs` not executed. GitHub Actions intentionally skipped (quota).
- Status: WP-10 PARTIAL; no deploy or production reads/writes; NEXT conflict policy and skillStats/tests sync. WP-20 owns legacy migration.

### 2026-11-04 — WP-10 / conflict-aware cloud history (agent cycle)
- Scope: owner/student-scoped cloud summary conflicts; identical overlaps deduplicated, divergent page copies quarantined in session, local Room detail wins with UI warning.
- Data: no Room schema/migration, Firestore Rules, shared contract or production data changes. No automatic cloud/local overwrite; no secrets or answer key in conflict diagnostics.
- Tests: kotlinc JVM with lightweight JUnit stand-ins, exact Git blob SHA of 4 code/test files: 11/11 Kotlin test methods PASS (6 new, 5 existing), compile PASS; this is not Gradle/JUnit on Android.
- STATIC: reviewed changed Android integration, cloud-only display and conflict preservation; tested helper/test blobs db8490df / 1e78e8af against repository.
- Not run: full Gradle/JUnit, Firebase SDK/Rules Emulator, App Check, device, npm ci, full OFFLINE 8/8 (checkout DNS inaccessible). GitHub Actions intentionally not triggered/awaited (quota).
- MANUAL: deploy/verify attemptsV2 index, two-account Rules/App Check, Room migration/device/offline+resume; FIX-0 still BLOCKED; WP-20 owns legacy import.
- ROADMAP: WP-10 PARTIAL; NEXT versioned skillStats/tests synchronization; no deploy or destructive operation.

### 2026-11-04 — WP-10 / przyrost 6: cloud skillStats read-only
- Zakres: SkillStat v1 allowlist/parser, dwukrotnie serwerowo potwierdzony Student v1, oddzielny od Room widok Statystyki; brak zapisu i przypisywania legacy po pseudonimie.
- Ścieżka: root skillStats z filtrami ownerUserId/studentId, maks. 200; błędne/duplikowane wpisy odrzucane całościowo, nie pokazujemy odpowiedzi i rozwiązań.
- Testy lokalne: kotlinc + 6/6 metod parsera PASS z zastępczym JUnit; kompilacja serwisu z atrapami Firebase SDK PASS (nie prawdziwy Gradle).
- SHA blobów Kotlin: parser 2d2b0480; reader 2faba128; test f102fca5; bez zmiany shared contract, Room/Rules i bez sekretów.
- Nie wykonano pełnych 8/8 offline (brak DNS checkoutu), Gradle/JUnit realnego, Firebase Rules Emulator z dwoma kontami, App Check, urządzenia, npm ci ani CI/Actions (limit).
- MANUAL: realny indeks skillStats/zapytanie, Firebase/Room odbiór; legacy read byłego właściciela pozostaje problemem do WP-20.
- WP-10 PARTIAL. NEXT: nowy per-attempt owner-checked zapis statystyk i później bezpieczny dostęp do publicznych testów bez answer key.

### 2026-11-04 — WP-10/7: immutable per-attempt SkillDelta v1
- Scope: Android uploader + owner-scoped Rules + private-free delta schema, one atomic attempt+delta transaction, conditional outbox ACK.
- Local Kotlin JVM actual delta/test code + JUnit shim: 3/3 methods PASS; schema JSON syntax PASS; source contract/static review.
- Not run: Android Gradle/JUnit, Firebase Emulator/Rules, App Check, FIX-0 8/8 offline, full checkout (git ls-remote DNS failure).
- GitHub Actions deliberately skipped (quota), no live deploy/data mutation.
- Manual: deploy rules, test two-owner emulator + offline/retry/device, App Check, audit child subcollections in WP-09 cleanup.
- Status: WP-10 PARTIAL; NEXT delta aggregation/read and public tests without answer key.

### 2026-11-04 — WP-10 / przyrost 8 (odczyt i agregacja delt)
- Branch: `feature/wp-10-cloud-skill-delta-summary-20261104`; PR: po utworzeniu; WP-10 pozostaje PARTIAL.
- Nowy AndroidCloudSkillDeltas: `Source.SERVER`, aktualny Student v1 przed/po, zapytanie maks. 20+1 prób i 100+1 delt każdej.
- Ścisła walidacja AttemptSkillDelta v1 i SHA-256 etykiety; suma delt = totalQuestions rodzica, spójność owner/attempt/grade/date.
- Bez delt w starszym podejściu = jawny brak pokrycia; odczyt nie modyfikuje Room, legacy SkillStat, testów ani rankingu.
- Lokalnie Kotlin 1.9/JDK21: model + testy z atrapą JUnit **5/5 PASS**, reader skompilowany z atrapami Firebase i parsera.
- Zweryfikowane blob SHA testowanych plików: model `7bad6fa71835c0d0e50912f630e3d5e0961c9d21`, test `f52a3672346118b30a9e56e7f5dd22f87ce1f80c`, czytnik `bf3e780a6cc74bb9f1517a413c07fe6578453371`.
- Brak dostępu git przez DNS; pełny FIX-0 8/8, Gradle, Firebase Emulator, App Check, urządzenie, indeks LIVE i npm ci **nie wykonane**.
- GitHub Actions pominięte zgodnie z ograniczeniem. Nie było deployu ani operacji na danych produkcyjnych.
- NEXT: publiczne testy przez backend bez answer key; wcześniejsze próby/migracja w WP-20.

## 2026-11-04 — WP-10 / przyrost 9: read-only PublicTest
- Backend: niewdrożona fabryka Firebase v2 onCall z Auth i App Check, transakcja fence -> Student -> Attempt v2 -> PublicTest; bez odczytu privateAnswerKeys.
- Granice: current owner, zgodne attemptId/testId/rankingKey/liczniki, wspólny generator-protocol i neutralne błędy.
- Testy: izolowany Node.js v22.16.0 z testowym zastępnikiem wspólnego walidatora: 8/8 PASS; kontrola składni nowego pliku PASS.
- Brak: prawdziwy Node z kompletnym shared guard, cały checkout / FIX-0 8/8, npm ci, Firebase SDK/Emulator, Gradle, urządzenia oraz wdrożenie.
- Bez GitHub Actions (wyczerpany limit), bez deployu i danych produkcyjnych. WP-10 PARTIAL, NEXT klient Android; FIX-0 BLOCKED (DNS).

## 2026-11-04 — WP-10 / Android PublicTest recovery (PR #326)
- Wejściowy main: `01349d1b34ef9a4073beaa26a5b45b73f83773ee`; branch: `feature/wp-10-android-public-test-recovery-20261104`.
- Android: klient Callable `recoverPublicTestV1`, tylko tekstowy podgląd w Historii i unieważnianie UID/profil/ekran.
- Parser: ścisła projekcja `PublicTest v1`, bez answer key/solution/rubric; brak zapisów Room, schematów i deployu.
- Kotlin 2.x: rzeczywisty parser i testy 4/4 metod PASS; zastępcza adnotacja JUnit.
- Klient Kotlin skompilowany z atrapami Auth/Functions; prawdziwego Firebase SDK/Gradle nie wykonano.
- Blob SHA lokalnie = GitHub: parser `69576a5`, klient `78e5685`, test `e290231`; kontrole statyczne 12/12 PASS.
- `git ls-remote` nie działa: DNS `github.com`; pełny checkout, FIX-0 8/8, `npm ci`, Firebase Emulator/Rules/App Check i urządzenie bez dowodu.
- GitHub Actions celowo pominięto; port backendowy jest niewdrożony, nazwa Callable wymaga ręcznego eksportu i zgody na deploy.
- ROADMAP: WP-10 -> MANUAL (nie DONE), do odbioru: Gradle, dwie sesje, integracja SDK, indeksy, migracje i offline. NEXT: WP-12.

## 2026-11-04 — WP-12 / typowany shell WWW
- Baza: `main` 43cb09d98e312020cec0509410fb7a2f7f9fdbcb; branch `feature/wp-12-typed-pwa-shell-20261104`.
- Typowane trasy/nawigacja TS; narzędzia importu i diagnostyki wyłącznie w Ustawieniach; zachowany trening i Vite.
- Manifest + SVG (bez service workera, bez offline cache); brak zmian danych dzieci, reguł i kluczy.
- OFFLINE ograniczony: Node 22.16.0 `node --experimental-strip-types --test` 5/5 PASS na odtworzonym module/testach; syntax TS/JS oraz JSON PASS.
- Nie uruchomiono npm ci, pełnego web npm test/build/lint, Android, Emulator ani GitHub Actions (limit).
- Checkout GitHub niedostępny przez DNS; FIX-0 wciąż BLOCKED, brak dowodu 8/8 suit.
- WP-12 PARTIAL; NEXT aktywne `shared/` contracts i typowany bootstrap Firebase; testy realnego UI i PWA manualne.

## 2026-11-04 — WP-12 / Attempt v1 + typed Firebase bootstrap
- Baza: `main` 80930982f8090a62e862e94db43eab6458fbe462; gałąź `feature/wp-12-shared-attempt-bootstrap-20261104`.
- Aktywny zapis historii WWW waliduje `shared/contracts/v1/attempt.schema.json` i RankingCompatibility v1 przed Firestore.
- Bootstrap Firebase publicznej konfiguracji przeniesiony do TypeScript; App Check i wybór bazy pozostają zgodne z wcześniejszą implementacją.
- OFFLINE ograniczony: Node 22.16.0, 8/8 testów (4 shared + 4 bootstrap) PASS na wiernie odtworzonych plikach i schematach; git blob SHA nowych plików zweryfikowano.
- Nie uruchomiono pełnego checkoutu, `npm ci`, całego `npm test`, Vite build/lint, przeglądarki, Firebase Emulator, Android ani 8/8 FIX-0; DNS GitHub nadal niedostępny.
- GitHub Actions celowo pominięte (limit). Bez wdrożenia produkcyjnego i zmian w danych produkcyjnych.
- ROADMAP: WP-12 pozostaje PARTIAL; NEXT kontrakty GeneratorRequest/Response WWW, pełne testy i build przy dostępności checkoutu.

## 2026-11-04 — WP-12: WWW generator contract bridge (agent cycle)
- Scope: typed Web profile -> GeneratorRequest v1, guarded GeneratorResponse v1 and dormant Callable port; existing browser Firebase AI generation unchanged.
- Branch baseline main c7676eb31f210d8570a2674e06b0592466f52194; implementation commit 50278704132ba168d985f942db8d03ac022a57a9.
- Checks: 17/17 isolated V8 assertions on GitHub branch adapter and actual shared public protocol (TS stripped, TextEncoder shim); request correlation, privacy, origin, session checks.
- Syntax: Node 22.16.0 checked locally authored test JS and TS draft; full repo/native suite NOT run (DNS github.com unavailable).
- Not run: npm ci, npm test, Vite build/lint, browser, backend Firebase Emulator, real Auth/App Check, Gradle, 8/8 FIX-0, GitHub Actions (quota).
- No private source/PDF, credentials, user data, production deployment or schema migration touched. Manual acceptance remains outstanding.
- WP-12 stays PARTIAL until build/type/lint and browser acceptance; WP-08 remains dependent on blocked FIX-0.

### 2026-11-04 — WP-12: web lint i lokalna bramka buildu
- Zakres: statyczny parser TS (JS/TS + vite config), AST no-debugger/no-eval/no-Function, kontrola markerów konfliktów, lint + typecheck przed Vite.
- Testy w repo: `web/scripts/lint.test.mjs` (5 przypadków; nie uruchomiono w Node z powodu niedostępnej warstwy wykonawczej).
- Kontrola w izolowanym V8: składnia dwóch nowych modułów po transformacji importów i `import.meta` oraz parsowanie `web/package.json` — PASS; nie jest to Node/npm.
- Kontrole wymagające ręcznego dowodu: pełny checkout, `npm ci`, `npm run check:local`, przeglądarki, Auth/App Check/Rules Emulator i zatwierdzony backend.
- GitHub Actions pominięte zgodnie z AGENTS; bez zmian Firebase/Room/sekretów/kontraktów v1, bez deployu.
- ROADMAP: WP-12 MANUAL (zamknięty zakres agentowy), NEXT WP-13; nie deklarowano wykonania środowiskowego ani manualnego evidence.

### 2026-11-04 — WP-13: serwerowe potwierdzenie profili WWW
- Zakres: po create/rename klient odczytuje listę Student v1 dla właściciela z serwera i porównuje id+alias, bez optymistycznego dodawania do UI.
- Podczas sign-out/switch, przerwania odczytu i braku potwierdzenia stan nie jest publikowany innemu kontu; brak kasowania rekordów.
- Testy natywne Node 22.16.0 w odtworzonym podzbiorze: 7/7 PASS (`student-roster-confirmation.test.js`), `node --check` obu plików PASS.
- Kontrola statyczna: parsowanie V8 zmodyfikowanego main.js i cloud-utils.js po usunięciu importów; prawdziwy Vite/SDK nie były uruchamiane.
- Brak pełnego checkoutu: `git ls-remote` kończy się DNS github.com; nie uruchomiono `npm ci`, pełnego `npm test`, `npm run check:local`, FIX-0 8/8 ani Firebase Emulator/Android.
- GitHub Actions pominięte celowo (limit), brak zmian w Firebase Rules/Room/Student v1, prywatnych Sources, sekretach i danych użytkowników; bez deployu.
- Status WP-13: MANUAL (bramki Auth/App Check/Rules dwa konta, Android/WWW i testy przeglądarkowe); NEXT WP-14.

### 2026-11-04 — WP-14 / konfiguracja WWW (po WP-13)
- Stan wejściowy `main`: `399d250216c853be669b7004eef784b7909506f9`; WP-04 w PR #17, WP-13 w PR #332; brak otwartych PR.
- Branch: `feature/wp-14-versioned-web-configuration-20261104`; implementacja przed logiem: `8956f4c9c69db598f1db3f24defb1c1b09e0189d`.
- Wybór konkursu, klasy, etapu, długości i trudności jest walidowany względem wersjonowanych lokalnych profili; Puchacz tylko `mixed`, OMJ nadal test.
- Profil wysyłany do kontraktu generatora to tylko jawna, kanoniczna projekcja (bez danych ucznia, PDF i rozwiązań).
- Cel trudności trafia do offline level oraz do prompta AI; brak pomiaru skuteczności kalibracji i zatwierdzonego profilu backendu.
- OFFLINE (izolowany podzbiór o Git blob SHA zgodnych z gałęzią): Node 22.16.0, 5/5 testów `test-configuration.test.js` PASS i 2/2 `node --check` PASS.
- STATIC: parser V8 przyjął `main.js`, `ai-core.js`, moduł konfiguracji i test; TypeScript, pełny Vite i integracje nieuruchomione.
- Pełny checkout, `npm ci`, `npm run check:local`, Firebase Emulator, Android i testy przeglądarkowe niewykonane (DNS do github.com niedostępny); Actions celowo pominięte.
- WP-14 pozostaje PARTIAL; NEXT: serwerowo zatwierdzone `referenceProfiles`/policy i jawna kalibracja; bez deployu i danych produkcyjnych.

### 2026-11-04 — WP-14: zatwierdzone profile Firestore (zakres agentowy zamknięty)
- Odczyt konkretnego `referenceProfiles/{SHA256([contestId, profileVersion])}` tylko przez `getDocFromServer`, z limitem 2 s; `approved:true` i zgodność schematu, edycji, klasy, scoringModel, polityki i wersji.
- Do UI trafia wyłącznie rozkład easy/medium/hard, liczba pytań, czas i wersja; brak surowego `payload`, sourceHashes, kluczy i rubryk. Brak/odmowa/offline/niezgodność → lokalny fallback.
- Trening WWW nadal używa lokalnego generatora/punktacji; żadnego deployu, migracji, danych produkcyjnych, zmian Firestore Rules ani zależności pakietów.
- OFFLINE (izolowany podzbiór): `node --test approved-practice-profile.test.js` — 5/5 PASS; blob SHA źródła `d1a4bf8d5db9c8ee5da6e6c3c642662f65209908`, testów `2c5783a4c574ccd48d29613b84e36c667efecb27` zgodny z repo.
- STATIC: `node --check` nowego modułu i testów PASS; ograniczone parsowanie V8 aktualizowanych modułów WWW PASS. Brak pełnego checkoutu (DNS github.com), więc `npm ci`, `npm run check:local`, Firebase Emulator i rzeczywiste przeglądarki niewykonane; Actions celowo pominięte.
- ROADMAP WP-14 → MANUAL (odbiór: npm/Vite, Rules/App Check, zatwierdzone dane, offline i UI). NEXT: WP-18A; FIX-0 nadal BLOCKED.

## 2026-11-04 — WP-18A / prywatny kontrakt przeglądu PDF
- Branch: `feature/wp-18a-private-import-review-20261104`; baza `main` `84b588dadfa5e664a7688f26c0ded36269d8c876`.
- Kod: `backend/src/source-import-review.mjs`, prywatny kontrakt `shared/contracts/v1/source-import-review.schema.json`, 7 testów i dokumentacja `docs/WP18A_IMPORT_REVIEW.md`.
- Izolowany Node.js 22.16.0 na zrekonstruowanym podzbiorze: `node --test backend/test/source-import-review.test.mjs` 7/7 PASS; `node --check` modułu i testu PASS; JSON schema parse PASS.
- Wynik to wyłącznie niepublikowalny szkic metadanych (`needs_confirmation`, `publishReady:false`), bez surowego URL, PDF ani kluczy odpowiedzi.
- Nie wykonano pełnego checkoutu (`github.com` DNS unavailable), `node tools/run-offline-tests.mjs`, npm ci, Firebase Emulator, Android/WWW, prawdziwego pliku/HTTPS intake, AI, Auth/App Check ani deployu.
- GitHub Actions celowo pominięto (limit), bez deklarowania ich przejścia. WP-18A pozostaje PARTIAL; NEXT: zabezpieczone wejście plik/HTTPS i serwerowe potwierdzenie.

### 2026-11-04 — WP-18A: prywatne wejście PDF z pliku/HTTPS (przyrost 2)
- Backend-only: `source-pdf-intake.mjs` sprawdza bajty PDF (20 MiB, magic, SHA-256), bez zapisu i bez endpointu.
- HTTPS: tylko 443, publiczne IPv4 DNS + pin TLS, bez przekierowań automatycznych; 3 ponownie weryfikowane redirecty, limit odpowiedzi i czasu, neutralne błędy.
- OFFLINE (izolowany podzbiór identyczny blob SHA): `node --test backend/test/source-pdf-intake.test.mjs` 11/11 PASS; `node --check` 2/2 PASS.
- Nie wykonano pełnego checkoutu (DNS GitHub), `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, prawdziwych połączeń HTTPS, AI ani testów Android/WWW; Actions świadomie pominięto.
- Brak zmian Firestore/Room/Storage Rules, kontraktów publicznych, sekretów, zależności i produkcyjnego deployu.
- WP-18A PARTIAL; NEXT: backendowa Auth/App Check + AI, prywatny szkic, potwierdzenie opiekuna; przed produkcją testy dwóch kont i manualne bramki.

### 2026-11-04 — WP-18A private draft / metadata confirmation (runner)
- Scope: Admin-only privateSourceImportDrafts v1; SHA+owner id, transaction create/idempotent, conflict rejection and explicit corrected metadata confirmation (publishReady=false).
- Rules: client read/write denied explicitly; no deployed Callable, AI, source bytes, URL or answers persisted; Auth/App Check/quota remain future gates.
- Tested: isolated Node 22.16.0 with blob-identical source-import-review.mjs; new 7/7 Node tests PASS; source+test node --check PASS; schema JSON parsed.
- NOT tested: full checkout/offline 8/8 (github.com DNS unavailable), npm ci, Firebase Rules/Admin Emulator, real PDF/HTTPS, Android/WWW, live AI or deploy.
- Branch: feature/wp-18a-private-draft-confirmation-20261104; PR/merge SHA recorded in GitHub; WP-18A remains PARTIAL.

### 2026-11-04 — WP-18A / verified Callable + quota (jeden przyrost)
- Kontynuowano istniejący branch `feature/wp-18a-authenticated-import-quota-20261104` z gotową fabryką Callable; baza `main` `1d33240324f95a384402e7377e869ae7029bafc7`, otwartych PR na starcie: 0.
- Wykonano: Firebase v2 onCall Auth/App Check, strict HTTPS URL + UUID v4, private draft-only payload; Admin quota 2/owner/godzina, request lease 180 s, owner-scoped idempotencja i neutralne błędy.
- Dodano runtime z wymaganym Google GenAI/ADC portem, testy Callable/kompozycji i jawne Rules deny dla jobs/quota; brak deployable exportu.
- Zabezpieczono transakcyjnie commit/create i confirm szkicu przed równoległym account deletion fence.
- STATIC: izolowany V8 na rzeczywistym blob `source-import-callable.mjs`, **10/10 kontroli PASS** z atrapami hash/URL/Firestore (to nie są testy Node).
- STATIC: parsowanie V8 5/5 zmienionych plików JS po usunięciu import/export PASS; JSON `backend/package.json` sparsowany.
- TESTY NIEWYKONANE: dodane natywne testy Node, kompletne `npm --prefix backend test`, `npm ci`, `node tools/run-offline-tests.mjs` 8/8 (GitHub DNS/checkout niedostępny), Rules/Admin Emulator, realny HTTPS, Vertex, Android/WWW.
- GitHub Actions pominięto świadomie (wyczerpany limit); brak produkcyjnego deployu, danych, prywatnych PDF i manualnego evidence.
- WP-18A `PARTIAL`; NEXT: prywatny file upload Storage + retencja, potwierdzana publikacja abstrakcyjnego profilu, UI ustawień; odbiór Firebase i zgoda właściciela.

## 2026-11-04 — FIX-0 / pełna macierz offline 8/8
- Pełny checkout dostępny (Node v22.23.4), baza `main` `265afa7`; warunek odblokowania FIX-0 spełniony.
- Start: `node tools/run-offline-tests.mjs` 6/8 (FAIL: Firestore security model static, web/PWA unit) — 3 asercje.
- `security-model.static`: test oczekiwał `rankingEligible == false` w `attemptsV2` (WP-10 ustawił `update/delete: if false`) i delete legacy bez `ownerCanWrite` (dodane w WP-09 #312). Zaktualizowano asercje do ostrzejszych reguł; reguły bez zmian.
- `web/src/leon-integration.test.js`: regex brzmienia instrukcji LEON; teraz wymaga „exactly one spring-2025 paper for this grade” i zastrzeżenia o reprezentatywności.
- Wynik: OFFLINE **8/8 PASS**. Niewykonane: `npm ci`, Firebase Emulator, LIVE, Gradle/Android, GitHub Actions (nie bramka).
- FIX-0 `DONE`; NEXT: WP-08.

## 2026-11-04 — WP-08 / submit/finish/evaluate core
- Baza `main` `fac184e` (po FIX-0 #340). Dodano `backend/src/attempt-evaluation.mjs` + `backend/test/attempt-evaluation.test.mjs` (9 testów).
- Automat start/submit/finish: answer key ładowany wyłącznie przy finish; audyt `assertNoAnswerKeyExposure` na każdej odpowiedzi aktywnej; expired po czasie + 60 s; not_found dla obcego właściciela.
- Punktacja zgodna z Android `DeterministicScorer` (kangur/alfik −¼, olimpus ±1/literę, omj_test 1/0,5/0, floor 0); niepoprawny multi-select odrzucany zamiast zgadywany.
- Otwarte odpowiedzi: brak string-match; wymagana recenzja z `rubricVersion` klucza i `modelId`/`modelVersion`, inaczej `awaiting_review` bez rozwiązań.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Emulator, `npm ci`, LIVE, Android/WWW, GitHub Actions.
- WP-08 `PARTIAL`; NEXT: adapter Firestore Admin + niezarejestrowany Callable v2.

## 2026-11-04 — WP-08 / Firestore ports + niezarejestrowany Callable
- Baza `main` `61461e6` (#341). Dodano `backend/src/attempt-evaluation-firestore.mjs` + test (4) i Rules deny `attemptSessions`.
- Naprawiono w serwisie: `start` nie serwował wcześniej kontroli właściciela testu (loadery dostają `ownerUid`, obcy test → not_found); Callable nie przyjmuje `openReviews` od klienta.
- Sesja: id `sha256([ownerUid,attemptId])`, transakcja z fence `accountDeletionJobs`; DATA_MODEL zaktualizowany (kolekcja poza inwentarzem WP-09 → audyt fail-closed).
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Emulator, `npm ci`, LIVE, deploy, GitHub Actions.
- WP-08 `PARTIAL`; NEXT: zaufany port oceny AI odpowiedzi otwartych.

## 2026-11-04 — WP-08 / zaufana ocena AI odpowiedzi otwartych (zamknięcie zakresu agentowego)
- Baza `main` `09ec5f8` (#342). Dodano `backend/src/open-answer-review.mjs` + test (5); `finish` używa wstrzykniętego portu poza transakcją z dzierżawą 120 s.
- Recenzja: `rubricVersion`, `modelId`, `modelVersion`; niska pewność / zły zakres / ułamek ≠ 0,5 / obcięta odpowiedź / brak rubryki → `needsHumanReview` (brak rubryki = brak wywołania AI).
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Emulator, `npm ci`, live Vertex, deploy, GitHub Actions.
- WP-08 → `MANUAL` (warunki w tabeli). NEXT: WP-11.

## 2026-11-04 — WP-11 / kontrakt generatora Android (Kotlin) + klient Callable
- Baza `main` `ecdc7b6` (#343). Dodano `SharedGeneratorContract.kt`, `AndroidSharedGenerator.kt`, `SharedGeneratorContractTest.kt` (5) i `shared/android-generator-parity.test.mjs` (2).
- JVM: `kotlinc` 2.1 (Maven Central) + JUnit 4.13.2 — 5/5 PASS dla czystego Kotlin. Brak Android SDK i Google Maven (403) → `gradle` niewykonany; klient Firebase niekompilowany lokalnie (ten sam API co `AndroidPublicTestRecovery`).
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Gradle/Android, urządzenie, Emulator, deploy, GitHub Actions.
- WP-11 `PARTIAL`; NEXT: podpięcie w ViewModel z fallbackiem offline.

## 2026-11-04 — WP-11 / kontrakt oceny próby (Kotlin) i mapowanie na ekran
- Baza `main` `731c16d` (#344). Dodano `SharedAttemptEvaluationContract.kt`, `SharedAttemptEvaluationContractTest.kt` (4) i test parytetu kluczy `finish` backend ↔ Kotlin.
- JVM: kotlinc 2.1 + moshi 1.15.2 + JUnit 4.13.2, z prawdziwymi `Question.kt`/`VisualSpec.kt` — **9/9 PASS**. Gradle/Android SDK niedostępne (Google Maven 403).
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Gradle, urządzenie, deploy, GitHub Actions.
- WP-11 `PARTIAL`; NEXT: podpięcie w ViewModel za wyłączoną flagą.

## 2026-11-04 — WP-11 / SharedOnlineExamFlow (zamknięcie zakresu czysto-Kotlinowego)
- Baza `main` `bd11af2` (#345). Dodano `SharedOnlineExamFlow.kt` + `SharedOnlineExamFlowTest.kt` (3): fallback offline dla każdego błędu przed egzaminem, idempotentny finish, brak `finish` po `expired` (bez fałszywego zera).
- JVM: kotlinc 2.1 + moshi + coroutines 1.6.4 + JUnit — **12/12 PASS**. ViewModel nieedytowany (brak Android SDK; Google Maven 403).
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Gradle, urządzenie, deploy, GitHub Actions.
- WP-11 → `BLOCKED (środowisko)`; NEXT: WP-15.

## 2026-11-04 — WP-15 / sesja WWW papieru backendu
- Baza `main` `3795222` (#346). Dodano `web/src/server-session.js` + test (4) z prawdziwym serwisem WP-08 jako Callable.
- Brak klucza w stanie/autosave, walidacja odpowiedzi per format, restore po odświeżeniu, finish tylko przez WP-08, `expired` bez finish, eksport rozwiązań tylko po `finished`.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: `npm ci`/`check:local`/Vite, UI, deploy, GitHub Actions.
- WP-15 `PARTIAL`; NEXT: podpięcie w `main.js` za flagą.

## 2026-11-04 — WP-08 / P0: częściowe odpowiedzi OMJ prawda/fałsz
- Wada (błędna ocena): backend wymagał wszystkich trzech decyzji; Android przyznaje 0,5 pkt za 2 trafienia przy pustej trzeciej. Odtwarzalny test w `backend/test/attempt-evaluation.test.mjs`.
- Poprawka: etykietowany parser decyzji ucznia (podzbiór a/b/c, aliasy jak Android); klucz nadal ściśle kanoniczny.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. WP-08 pozostaje `MANUAL`.

## 2026-11-04 — WP-15 / podpięcie arkusza serwerowego w WWW (zamknięcie zakresu agentowego)
- Baza `main` `47af39e` (#348). Dodano `server-quiz-view.js` + test (2), `callServer`/flaga w `firebase.js`, widoki/akcje/timer/druk w `main.js`; częściowe decyzje prawda/fałsz w `server-session.js`.
- `cd web && npm ci && npm run check:local`: lint AST + typecheck + **597/597** testów + build Vite PASS (npm registry dostępny w tym środowisku; to też dowód dla bramki WP-12 pkt 1 na tym commicie).
- Smoke Playwright/Chromium buildu: brak błędów JS, opcja serwerowa ukryta przy wyłączonej fladze, lokalny trening startuje. Ścieżka z flagą nie testowana na żywym Firebase.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: deploy, live Auth/App Check, UI mobile, GitHub Actions.
- WP-15 → `MANUAL`; NEXT: WP-16.

## 2026-11-04 — WP-16 / wynik serwerowy w domenie attemptsV2
- Baza `main` `1d5cd90` (#349). `buildServerAttemptV1` + zapis `students/{sid}/attemptsV2/{attemptId}` w transakcji `finish`; `start` wymaga posiadanego `studentId`; Kotlin/WWW przekazują `studentId`; historia WWW pokazuje profil/punktację.
- Testy: backend (właściciel ucznia, transfer przed finish → brak zapisu, idempotencja), JVM Kotlin **12/12**, `web npm run check:local` **597/597** + build, OFFLINE **8/8 PASS**.
- Niewykonane: Emulator, Gradle, deploy, GitHub Actions. WP-16 `PARTIAL`; NEXT: Mistrz Gry (backend).

## 2026-11-04 — WP-16 / backend „Mistrz Gry”
- Baza `main` `b39254b` (#350). Dodano `backend/src/game-master.mjs` + test (4) i `backend/GAME_MASTER_WP16.md`.
- Tylko `finished` próba właściciela; kontekst bez rubryk/identyfikatorów; walidacja odpowiedzi modelu; transakcyjny limit 20 tur z fence; Callable niezarejestrowany.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Emulator, live Vertex, deploy, GitHub Actions.
- WP-16 `PARTIAL`; NEXT: panel WWW.

## 2026-11-04 — WP-16 / panel „Mistrz Gry” WWW (zamknięcie zakresu agentowego)
- Baza `main` `35f0a6a` (#351). Dodano `web/src/game-master-client.js` + test (2); panel na ekranie wyniku serwerowego, `gameMasterV1` w `callServer`; czat tylko w pamięci, reset przy zmianie konta/profilu/arkusza.
- `cd web && npm run check:local`: **599/599** + build PASS. OFFLINE **8/8 PASS**. Niewykonane: live Vertex, Emulator, deploy, GitHub Actions.
- WP-16 → `MANUAL`; NEXT: WP-17.

## 2026-11-04 — WP-17 / zaufana publikacja rankingu (backend)
- Baza `main` `461f1b5` (#352). Dodano `backend/src/ranking-publication.mjs` + test (3), Rules deny `rankingPublications` + test statyczny, DATA_MODEL.
- Opt-in tylko dla zakończonej próby serwerowej właściciela; publiczny wpis bez identyfikatorów; idempotencja; wycofanie atomowe; fence konta.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: Emulator, deploy, GitHub Actions.
- WP-17 `PARTIAL`; NEXT: UI publikacji w WWW + skillStats.

## 2026-11-04 — WP-17 / delty umiejętności i publikacja w WWW (zamknięcie zakresu agentowego)
- Baza `main` `cf46c3a` (#353). `buildServerSkillDeltas` (reguła Androida) zapisywane w transakcji `finish`; `ranking-publication-client.js` + test (2) i przycisk z potwierdzeniem zgody w WWW.
- Testy: backend 21/21 dotkniętych suit, `web npm run check:local` **601/601** + build, OFFLINE **8/8 PASS**.
- WP-17 → `MANUAL`; odczyt delt/attemptsV2 w WWW przypisany do WP-20. NEXT: WP-18.

## 2026-11-04 — WP-18 / service worker i polityka offline (zamknięcie zakresu agentowego)
- Baza `main` `6f6697b` (#354). Dodano `web/public/sw.js`, `web/src/service-worker.test.js` (2), rejestrację i stan online/offline w `main.js`, `docs/WP18_OFFLINE_PWA.md`.
- `web npm run check:local`: **603/603** + build PASS; Playwright/Chromium: SW zarejestrowany, cache tylko `matkonkurs-shell-v1`, przeładowanie offline + lokalny trening działają, 0 błędów JS.
- OFFLINE **8/8 PASS**. Niewykonane: telefon/instalacja PWA, Hosting, GitHub Actions. WP-18 → `MANUAL`; NEXT: WP-18A.

## 2026-11-04 — WP-18A / prywatny upload PDF przez Storage
- Baza `main` `39fbe6c` (#355). Dodano `backend/src/source-upload.mjs` + test (3), `storage-lifecycle.json`, Rules deny `sourceUploads`/`sourceUploadQuotaHours` + test statyczny, `backend/SOURCE_UPLOAD_WP18A.md`, DATA_MODEL; `publicDraft` wyeksportowany do ponownego użycia.
- OFFLINE: `node tools/run-offline-tests.mjs` **8/8 PASS**. Niewykonane: prawdziwy Storage/signBlob, CORS, Emulator, deploy, GitHub Actions.
- WP-18A `PARTIAL`; NEXT: workflow publikacji abstrakcyjnych profili.

- Review PR #356: wykryto milczące ignorowanie błędu Storage delete; konsumowanie PDF kończy się teraz błędem po nieudanym sprzątaniu + test regresyjny; testów Node po zmianie nie uruchomiono (lokalne narzędzie wykonania niedostępne), sprawdzenie składni statycznej PASS.

## 2026-11-05 — WP-18A: weryfikowana publikacja profili (przyrost)
- `main` start: `b194d530f485599ede78f916220e6cf5d2c33faf`; PR #17 (WP-04) sprawdzony jako merged 2026-10-08; bez otwartych PR na początku cyklu.
- Zakres: prywatny port transakcyjnego Admin Firestore; zatwierdzony przez operatora abstrakcyjny ReferenceProfile v1, bez źródłowego SHA i PDF w publicznym payloadzie.
- Potwierdzenie publikacji zapisywane w prywatnym szkicu; ponowienie idempotentne, konflikt wersji/identyfikatora zatrzymuje zapis; konto w trakcie usuwania blokuje transakcję.
- Schemat PrivateSourceDraft v1 rozszerzony opcjonalnie; dokumentacja: `backend/SOURCE_PROFILE_PUBLICATION_WP18A.md`.
- OFFLINE lokalnie (Node v22.16.0, izolowane dwa pliki): `node --test backend/test/source-profile-publication.test.mjs` 5/5 PASS; `node --check` moduł+test PASS.
- Nie uruchomiono pełnego `node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, integracji/telefonu ani Actions; brak deployu.
- WP-18A nadal PARTIAL; następny zakres: zabezpieczony właścicielski API przeglądu/korekty szkicu, oddzielny operator gate publikacji, potem UI ustawień.


### 2026-11-05 — WP-18A: prywatne Callable review/operator
- Zakres: owner-only `getDraft`/`confirmDraft`, Auth + App Check, operator-only `publishProfile` z bieżącym Admin Auth i podpisanym claimem; bez eksportu/deployu.
- Dowód OFFLINE częściowy: Node 22.16.0, izolowany test `source-review-callables.test.mjs` **7/7 PASS** i `node --check` kodu/testu PASS; nie pełny checkout.
- Testowane pliki zgodne z blob SHA GitHub: kod `078cf9a391230b158f4b0ce56ea0b8d56450b796`, test `d889eac24676d5de7483fdaa80189c4936637435`.
- Brak: pełne 8/8 offline, npm ci, Rules/Admin/Functions Emulator dwa konta, live Auth/App Check/IAM i approval; Actions pominięto.
- Branch `feature/wp-18a-owner-review-operator-callables-20261105`; brak zmian Room, sekretów i źródłowych PDF. NEXT: UI ustawień WWW/PWA, potem Android.

### 2026-11-05 — WP-18A / WWW: prywatny import i recenzja (OFFLINE izolowany)
- Zakres: panel w Narzędziach opiekuna, PDF ≤20 MiB przez podpisany Storage PUT, URL HTTPS, korekta sześciu pól; tylko pamięć sesji, bez publikacji.
- Flaga `VITE_SOURCE_IMPORT_ENABLED` domyślnie wyłączona; backendowe Callable nadal bez eksportu, brak deployu.
- Test: Node 22.16.0, izolowane `node --test web/src/source-import-client.test.js` 8/8 PASS; `node --check` modułu i testów PASS.
- Zgodność nowych testowanych blobów z GitHub SHA: `fab0886f` i `df6956ea`; w izolacji `print.js` stub tylko `escapeHtml`.
- Nie wykonano pełnego checkoutu / `node tools/run-offline-tests.mjs`, `npm ci`, `npm run check:local`, Vite, prawdziwego Auth/App Check/Storage/Gemini, Emulatora i testów urządzeń.
- GitHub Actions pominięto z uwagi na limit. Dalszy odbiór CORS/TTL/IAM i zgoda na deploy są MANUAL.
- NEXT WP-18A: klient Android w ustawieniach; bez ingerencji w Room i bez eksportu Callable.

### 2026-11-05 — WP-18A Android private source UI (runner)
- Zakres: ustawienia opiekuna, izolowany Callable/Storage PDF/HTTPS, edycja i confirm metadata, bez publikacji z klienta.
- Zmiany: PrivateSourceImportProtocol, AndroidPrivateSourceImporter, AndroidPrivateSourceImportSection, SettingsScreen, test JUnit, docs.
- Dowód OFFLINE izolowany: kotlinc 1.9.0 + java (14/14 smoke PASS); testowany blob protokołu zgodny SHA z GitHub.
- Dodany JUnit (4 grupy) NIEURUCHOMIONY; brak Gradle/Android SDK, pełnego checkoutu i OFFLINE 8/8 w tym cyklu.
- Brak npm ci, Vite, Emulator, Gemini/Storage LIVE, testów dwóch kont i UI na urządzeniu. GitHub Actions celowo pominięte.
- Stała ENABLED=false; żaden Callable nie jest eksportowany ani wdrażany; legacy import/Room bez zmian.
- ROADMAP: WP-18A MANUAL — tylko bramki urządzenia, Firebase i zgoda właściciela; NEXT WP-19.
- Branch: feature/wp-18a-android-private-import-settings-20261105; SHA/PR/merge w historii GitHub.

## 2026-11-05 — WP-19/2: signed PUT create-only (STATIC)
- Main `44b4bd5aaf02dd6949ecadc497dedfb43f9cce0f`; WP-04 PR #17 scalony.
- GCS V4 podpisuje x-goog-if-generation-match:0; WWW/Android wymagają i wysyłają ten nagłówek.
- Regresje backend/WWW/Android/statyczne dodane; bez zmian Room, schematów i sekretów.
- Sondy V8 na zmienionym kodzie i parse JS (STATIC); natywne Node/JUnit nieuruchomione.
- Brak pełnego checkoutu, macierzy 8/8, npm ci, Gradle, Emulator i live 412/CORS/App Check.
- Actions pominięte; signed URL może być ponownie użyty po skasowaniu obiektu do TTL.
- NEXT WP-19: abuse/least privilege i manualne emulator/live evidence; bez deployu.

## 2026-11-05 — WP-19/3: limit odzyskiwania importu PDF (izolowany V8)
- Base main: `d2b10cfcbb8477ea501a731c91d1276f517234b1`; gałąź `feature/wp-19-bounded-source-import-reclaims-20261105`.
- Wspólne `sourceImportJobs` (URL + signed upload): max 3 próby = 1 początkowa + 2 odzyskania dzierżawy; po tym neutralne `resource-exhausted` bez kolejnego AI.
- Legacy bez `attemptCount` traktowane jako 1 próba; nieprawidłowy licznik fail-closed; licznik godzinowy pozostaje bez zmian, bez migracji danych.
- Dodane testy Node do repo, ale nie uruchomione na pełnym checkoutcie; 4/4 zmienione JS poprawnie sparsowane w V8, 10/10 izolowanych sond zachowania PASS (atrapy Firestore, URL i hash).
- Git przez DNS do github.com niedostępny, brak `node tools/run-offline-tests.mjs`/8-of-8, npm ci, Firebase Emulator, Android/WWW, live Storage/AI; Actions pominięte zgodnie z limitem.
- Bez wdrożenia i sekretów; scope nie dotyczy migracji Room, źródłowych arkuszy i answer key.
- Odbiór manualny: dwa konta, App Check, IAM, CORS, emulator, alerty billingowe i realny retry po awarii AI; NEXT: audyt pozostałych Callable w WP-19.

## 2026-11-05 — WP-19/4 audyt Callable i limity nadużyć prób (zamknięcie zakresu agentowego)
- Baza `main` `d9367f8` (#363). Pełny checkout: `node tools/run-offline-tests.mjs` **8/8 PASS** i `cd web && npm ci && npm run check:local` **612/612** + build PASS przed zmianą — pierwszy natywny dowód dla #357–#363.
- Znalezisko: jeden test mógł być rozpoczęty pod wieloma `attemptId` → nieograniczone płatne recenzje AI i tury Mistrza Gry. Poprawka: `attemptTestClaims` (1 próba/test/właściciel, w transakcji tworzenia sesji) i `submitCount` ≤ 300; Rules deny + test statyczny; testy regresji.
- `backend/CALLABLE_ABUSE_AUDIT_WP19.md`, DATA_MODEL. Po zmianie OFFLINE **8/8 PASS**. Niewykonane: Emulator, App Check LIVE, IAM, deploy, GitHub Actions.
- WP-19 → `MANUAL`. Kolejny wykonalny WP: brak (20 czeka na 11 BLOCKED środowiskowo).

## 2026-11-06 — OPS (polecenie właściciela): skrypty wydania WWW i APK
- Baza `main` `9fa25f6`. GitHub Actions: ostatnie uruchomienia `runner_id 0` (porażka w 2 s / anulowane po 24 h kolejki) — limit Actions; workflow release nie był uruchamiany. Lokalny build APK niemożliwy: brak Android SDK, Google Maven 403 (zmiana sieci odrzucona przez właściciela) i brak sekretów podpisu.
- Dodano `tools/deploy/deploy-web.sh` (tylko Hosting, preview/live), sekcję `hosting` w `firebase.json`, `tools/deploy/build-android-apk.sh` (ten sam klucz, monotoniczny versionCode, testy, weryfikacja podpisu), `docs/DEPLOY.md`.
- Naprawa: `web/manifest.webmanifest` → `web/public/` (wcześniej brak w buildzie, 404 manifestu PWA) + test; `.gitignore`: `*.jks`, `*.keystore`, `dist-android/`.
- Dowód: `check:local` 613/613 + build; próbny przebieg `deploy-web.sh --preview` w klonie z atrapą `npx` do kroku deploy; strażnicy skryptu APK sprawdzeni. Brak realnego deployu i APK.

## 2026-11-06 — OPS: pierwszy prawdziwy build Gradle i testowa APK
- Właściciel zatwierdził środowisko `MatKonkurs-` (dl.google.com, maven.google.com, Gradle). Android SDK cmdline-tools (SHA-1 zgodne z manifestem Google), platform 36.1, build-tools 36.0.0; Gradle 9.3.1 z oficjalnego wydania GitHub (sumy SHA-256 nie dało się pobrać).
- `main` `72e38da`: `gradle :app:testDebugUnitTest` — kompilacja aplikacji i testów OK; **149/150 PASS** (Robolectric/Room: `StudentIdentityMigrationTest`, `AttemptOutboxMigrationTest` PASS po ponowieniu pobrania artefaktu, 429 z Maven Central).
- Porażka: `SourceVisualCoverageTest` — offline LEON kl. 1 ma 2 zadania z grafiką, audyt wymaga ≥ 3 (luka treści, nie answer key/ocena; test nie był uruchamiany od czasu braku runnerów Actions).
- `:app:assembleDebug` OK, `versionCode 422797484`, `1.0.422797484-72e38da5`: **APK testowa** — nowy klucz debug i brak `google-services.json` (bez logowania/AI); nie aktualizuje zainstalowanej aplikacji. Wydanie dla użytkowników: `tools/deploy/build-android-apk.sh` z kluczem właściciela albo workflow release po przywróceniu Actions.
- WP-11 odblokowane środowiskowo → `PARTIAL`.

## 2026-11-07 — zgłoszenie właściciela: log z testowej APK (bez Firebase)
- Log v3 (Xiaomi, API 36, `1.0.422797484-72e38da5`): `FIREBASE_MISSING`; każde generowanie AI → `IllegalStateException` w `FirebaseApp.getInstance` i ogólny komunikat o AI Logic/App Check; synchronizacja biblioteki przy starcie → `SYNC_FAILED`. Trening offline działał.
- Przyczyna: testowa APK bez `google-services.json` (zgodnie z opisem wydania). Wada UX: mylący komunikat i zbędne wywołania.
- Poprawka: `GenerationEnvironment.firebaseConfigured` ustawiane przy starcie; AI kończy się przed jakimkolwiek żądaniem (`FirebaseNotConfiguredException`) z komunikatem „brak konfiguracji Firebase… trening offline”; synchronizacja biblioteki pomijana. Pozostałe ścieżki Firebase były już chronione `FirebaseApp.getApps`.
- Gradle: `testDebugUnitTest` 151/152 (nowe 2 PASS; znana luka LEON kl. 1), OFFLINE 8/8. Nowa testowa APK `1.0.422797486-58e17064` tym samym kluczem testowym (aktualizuje poprzednią).

## 2026-11-10 — audyt generatorów offline vs archiwa (polecenie właściciela)
- Raport: `docs/OFFLINE_GENERATOR_AUDIT_20261110.md`. Środowisko: dodano hosty stron konkursów (zgoda właściciela).
- SHA-256: 12/12 arkuszy Kangura 2023–2025, 16/16 PDF Alfika 2022–2025 i test OMJ 22 zgodne z archiwum w repo; regulamin Kangura zgodny.
- Parametry arkuszy (liczba zadań, opcje, czas, punktacja) zgodne na obu platformach; 386/387 szablonów poprawnych matematycznie, 23 623 działań przeliczonych.
- P0 naprawione: `olimpus:capacity-jars` (zły klucz) + testy WWW i Android. Pozostałe wady (poziom klas, OMJ TNT, Puchacz, odmiana, dystraktory) opisane do kolejnych prac.
- Testy: OFFLINE 8/8, `check:local` 615/615, Gradle 152/153 (znana luka grafik LEON kl. 1).

## 2026-11-10 — prywatne archiwum PDF właściciela (`MatKonkurs-sources`)
- Dołączono prywatne repo (445 PDF). SHA-256: Alfik 110, Kangur 22, LEON 8, OMJ 214 identyczne z katalogami; nowe tylko 88 arkuszy Puchacza kl. 1–3 (2016–2026); brak Olimpusa.
- Cechy Puchacza (60 min, 7–12 zadań, 2–12 pkt/zadanie, suma 33–68, bloki do uzupełnienia; kl. 3 ułamki i liczby rzymskie) dopisane do `docs/OFFLINE_GENERATOR_AUDIT_20261110.md` §5. Bez zmian kodu.

## 2026-11-10 — regulaminy 2026/27 i pełne archiwum Olimpusa
- `MatKonkurs-sources` (645 plików): 12 regulaminów, 129 PDF Olimpusa z kluczami, Logika 24, Olimpusek 6. Parametry aplikacji zgodne z regulaminami Kangura, Alfika, Olimpusa (jesień/wiosna) i OMJ; LEON 45 min potwierdzone, ale regulamin dopuszcza zadania za 2 pkt i otwarte; Olimpus zima = jednokrotny wybór (brak w aplikacji).
- Klucze Olimpusa: 1,72–1,77 poprawnej odpowiedzi/pytanie (detektor skalibrowany na zimie: 17/18 × 30); offline 1,83. Szczegóły: `docs/OFFLINE_GENERATOR_AUDIT_20261110.md` §6. Bez zmian kodu.

## 2026-11-10 — LEON kl. 4–8: zadania na poziomie klasy (zalecenie audytu 2)
- `leon.v1.json` (shared + Android, identyczne): +50 rodzin z minimalną klasą 4–8 (procenty, NWW, kąty, bryły, prędkość, skala, równania, liczby całkowite, pola, proporcje, Pitagoras); profile kl. 4–8 przebudowane, kl. 1–3 bez zmian.
- Udział rodzin z kl. ≥ 4 w arkuszu: kl. 4 ≈ 44%, kl. 5 ≈ 60%, kl. 6–8 ≈ 89–94%. Odpowiedzi zgodne z niezależnymi wzorami (217 tys. losowań), poprawna odmiana liczebników w nowych szablonach.
- Testy: `web/src/leon-grade-fit.test.js`, `LeonCatalogTest.olderGradesUseGradeAppropriateFamilies`; walidator Kotlin: 110 rodzin.

## 2026-11-10 — offline bez limitu arkuszy (polecenie właściciela)
- Koniec twardej odmowy po 2 arkuszach (OMJ 4): rotacja rodzin — nowy arkusz nigdy nie powtarza poprzedniego, wyklucza tyle wcześniejszych, ile pozwala bank; WWW `offline-rotation.js`, Android `OfflineRotation` (LEON, Kangur, Alfik, OMJ, Olimpus).
- Testy masowe: 43 kombinacje konkurs × klasa × etap, 25 (WWW) / 15 (Android) arkuszy z rzędu, kontrola kluczy, opcji, arytmetyki i powtórek. 9 starych testów „trzeci arkusz = odmowa” przepisano na rotację.
- LEON `elapsed-minutes` z godziną 9:MM — usunięta znana luka grafik kl. 1 na Androidzie. Testy: OFFLINE 8/8, `check:local` 618/618, Gradle 155/155.

## 2026-11-10 — Kangur Beniamin/Kadet: zadania na poziomie kategorii (zalecenie audytu 2)
- `kangur.v1.json` (shared + Android): +48 rodzin (24 kl. 5+, 24 kl. 7+, po 8 na każdy próg punktowy); Beniamin 60, Kadet 78 rodzin; Żaczek/Maluch bez zmian. `clock-drift` zastąpione `weighted-shares` (Android nie rysuje zegara bez godziny).
- Udział rodzin kl. ≥ 5 w arkuszu ≈ 70–73%; odpowiedzi zgodne z niezależnymi wzorami (129 600 losowań). Testy: OFFLINE 8/8, `check:local` 620/620, Gradle 155/155.

## 2026-11-10 — Alfik kl. 4–8: zadania na poziomie klasy (zalecenie audytu 2, koniec)
- `alfik.v1.json` (shared + Android): +48 rodzin (24 dla kl. 4–6, 24 dla kl. 7–8, po 8 na każdy blok punktowy); wspólne rodziny w kl. 4–8 ograniczone z 36 do 12.
- Odpowiedzi zgodne z niezależnymi wzorami (108 000 losowań). Testy: OFFLINE 8/8, `check:local` 622/622, Gradle 155/155.

## 2026-11-10 — OMJ: nieprzewidywalny klucz T/N (zalecenie audytu 3)
- `claims` (WWW `omj-core.js`, Android `OMJCore.kt`): wzór T/N losowany równomiernie z 8 możliwości, stwierdzenia z 10 rodzajów własności; wcześniej TNT 70%. `nt-remainder`: poprawne wyjaśnienie reszty.
- Testy: niezależny parser prawdziwości + rozkład wzorów (WWW i Android). OFFLINE 8/8, `check:local` 624/624, Gradle zielony.

## 2026-11-10 — odmiana liczebników w szablonach (zalecenie audytu 7)
- ~75 szablonów poprawionych (katalogi wspólne + Puchacz WWW/Android); znacznik `{~n|…}` w 5 silnikach WWW i 5 Android do uzgadniania czasowników.
- Test na wspólnym słowniku form dla obu platform; skan arkuszy wszystkich konkursów bez błędów. OFFLINE 8/8, `check:local` 627/627, Gradle zielony.

## 2026-11-10 — Puchacz w formacie archiwum (zalecenia audytu 4 i 5)
- `puchacz.v1.json` (shared + Android): punkty zadań 2–12 (sumy 36–67), 60 min, odpowiedzi liczbowe; WWW i Android oceniają offline bez AI; kl. 3 zawsze z ułamkami i liczbami rzymskimi.
- Android: koniec „odpowiedź = najmniejsza opcja” w trybie wyboru. Testy: OFFLINE 8/8, `check:local` 628/628, Gradle zielony.

## 2026-11-10 — Olimpus: sesja zimowa (audyt §6)
- WWW etap `zima` i Android „Sesja zimowa”: 30 pytań jednokrotnego wyboru A–D, 80 min, start 30, +1/−1/0; wybór sesji w UI obu platform; rotacja i historia jak w sesji jesiennej.
- Testy: OFFLINE 8/8, `check:local` 630/630, Gradle zielony (w tym testy masowe i odmiany dla zimy).

## 2026-11-10 — Olimpus Logika jako nowy konkurs (audyt §6)
- `logika` na WWW (`logika-core.js`, lista konkursów, sesja) i Androidzie (`ContestType.LOGIKA`, `LogikaCore.kt`, profil, punktacja jak Olimpus): 26 pytań, 45 min, 1–4 prawdziwe stwierdzenia, 104–208 pkt; 48 rodzin w 3 poziomach (kl. 1–3, 4–6, 7–8).
- Tylko tryb offline (bez zmian backendu). Testy: OFFLINE 8/8, `check:local` 633/633, Gradle 162/162.

## 2026-11-10 — LEON: zadania otwarte za 2 pkt (audyt §6)
- `leon.v1.json` → `openTasks` {3, 2 pkt, numeric}; WWW i Android: trzy ostatnie (najtrudniejsze) zadania pełnego arkusza otwarte po 2 pkt, ocena bez AI; maks. = liczba zadań + 3.
- Testy: OFFLINE 8/8, `check:local` 634/634, Gradle zielony.

## 2026-11-10 — deploy WWW z Termuxa + release APK (polecenie właściciela)
- `tools/deploy/termux-deploy-web.sh` (setup / --preview / --live): Node LTS, `firebase login --no-localhost`, wake-lock, opakowuje `deploy-web.sh` (te same kontrole). Instrukcja w `docs/DEPLOY.md`.
- Release APK: uruchomiono workflow „release - GitHub” na `main` (sekrety repozytorium, ten sam podpis co poprzednie wydania).

## 2026-11-11 — przegląd grafik zadań (zgłoszenie właściciela: „Liczby wymienione w treści” z −4)
- Usunięte wypełniacze (WWW `source-visual.js`, Android `SourceVisualFactory`): tabela liczb z treści, puste wielokąty, siatki sześcianu, tekst „zapałek”, wykresy z przypadkowych liczb, siatki o zgadywanych/przyciętych wymiarach, zegar bez godziny, osie obejmujące wynik.
- Alfik (`alfik-visual.js`, `AlfikVisualFactory`): dokładne wymiary albo brak rysunku; usunięte wycieki odpowiedzi (`three-equivalent-tokens`, `opposite-equal-sides`, krok pośredni graniastosłupa) i błędne dane (`gcd-tiling` 15×14 zamiast 210×30, łańcuch 9 zamiast 11 kwadratów).
- Testy: zamiast minimalnej liczby grafik — kontrola, że każda grafika jest wierna i nie zdradza wyniku. OFFLINE 8/8, `check:local` 634/634, Gradle zielony.

## 2026-11-11 — przegląd zrozumiałości treści (zgłoszenie właściciela: dziecko nie rozumiało poleceń)
- Przepisane prostym językiem: Kangur Żaczek/Maluch (35 szablonów, m.in. „Trzy linie…”, „współrzędna”, „pole w cm²” → kratki), Alfik kl. 1–3 (60 szablonów, koniec stylu „Liczba X wynosi N”), Puchacz Android (20, m.in. karty A–D i zaokrąglanie) i WWW (22), LEON kl. 1–2 (7), Olimpus (11, np. „dni po poniedziałku w cyklu”), OMJ (13; `nt-clock` daje 1–12 zamiast „0 jako 12”).
- Wszystkie nowe treści przechodzą testy odmiany i arytmetyki wyjaśnień. OFFLINE 8/8, `check:local` 634/634, Gradle zielony.

## 2026-11-11 — Android: LEON/OMJ/Olimpus/Logika offline (PatternSyntaxException)
- `render` w LeonCore/OMJCore/OlimpusCore/LogikaCore miał nieescapowane `}` — JVM w testach akceptuje, ICU na Androidzie nie; arkusze offline tych konkursów nie powstawały. Poprawione + `AndroidRegexCompatibilityTest`.
- WWW: `resolveTestConfiguration` odrzucał etap `zima` Olimpusa — poprawione z testem. `check:local` 635/635, Gradle zielony.

## 2026-11-11 — zadania na poziomie kl. 3 (zgłoszenie właściciela: „to nie był poziom 3 klasy”, konkursy podobne)
- +64 rodziny kl. 3 (LEON 16, Kangur Maluch 24, Alfik 24) + 8 szablonów kl. 3 Puchacza WWW: tabliczka mnożenia, dzielenie (z resztą), działania do 1000, zł/gr, godziny/minuty, kalendarz, m/cm, kg/dag, obwód, „o ile/ile razy”, zadania dwudziałaniowe, łamigłówki konkursowe. Odpowiedzi sprawdzone niezależnie.
- Selekcja preferuje rodziny dla wyższej klasy (LEON, Alfik); cele „obrazkowe” Kangur kl. 3–4: 4, Puchacz: 1 (po usunięciu wypełniaczy). Test: kl. 3 ≥ 45–60% nowych rodzin, różne konkursy bez wspólnych typów zadań.
- Testy: OFFLINE 8/8, `check:local` 638/638, Gradle zielony.

## 2026-12-04 — Fenek jako nowy konkurs (polecenie właściciela: „dodaj Fenka")
- `fenek` na WWW (`fenek-core.js`, lista konkursów, sesja, UI „Ø Żadna z A–D") i Androidzie (`ContestType.FENEK`, `FenekCore.kt`, profil, `DeterministicScorer` punktacja podzbiorowa): 24 zadania A–D, 45 min, 0–24 pkt; 48 autorskich konstrukcji, pula kumulatywna 24/32/40/48 (kl. 1–4).
- Jednolicie `multiple_choice`/`multi` niezależnie od liczby poprawnych opcji (konwencja LEON/Olimpus/Logika). Nowy token `{R:x}` (cyfry rzymskie) w obu silnikach render.
- Tylko tryb offline (bez zmian backendu). Testy: OFFLINE 8/8, `check:local` 638/638, Gradle zielony.

## 2026-12-04 — Fenek: pełne dopasowanie do prawdziwych arkuszy (polecenie właściciela)
- Pobrano 44 oficjalne arkusze Fenka (2022-2026, kl. I-IV) do `MatKonkurs-sources/Fenek/`; naprawiono błąd trailing-`%20` w `import_fenek.py` blokujący 1 plik.
- Audyt 4 arkuszy (po jednym z kl. I-IV) → nowy styl silnika `claims` (Kotlin+JS): „zweryfikuj podane działania", zawsze 2/4 prawdziwe. `mark-divisible-both` (podzielność przez dwa dzielniki, bez zmian silnika, ans=p*q względnie pierwszych). roman-sum/roman-diff: opcje również w zapisie rzymskim.
- Katalog wciąż 48 rodzin, pula 24/32/40/48; wersja fenek-2026-27-v2.
- Testy: 576 000 symulacji bez błędu, WWW 641/641, Android 51/51 klas (0 failures/errors) po dwóch przejściowych 429 z Maven Central (niezwiązane z kodem, potwierdzone retestem).

## 2026-12-28 — Fenek: naprawa pustego klucza odpowiedzi w zadaniach „zaznacz podzielne" (zgłoszenie właściciela, zdjęcia wydrukowanego arkusza)
- Przyczyna: `v0..v3` losowane niezależnie od `ans`; kandydat dzieli się przez `ans` z prawdopodobieństwem tylko 1/`ans` — dla `mark-divisible-both` (ans=4×q, 12-36) P(0 poprawnych z 4) sięgało ~90%. Potwierdzone niezależnym przeliczeniem 3 z 4 zadań ze zdjęć.
- Fix (Kotlin `FenekCore.instantiate` + JS `fenek-core.js`, identyczny algorytm): dla `kind=="div"` wymuszamy 1-3 z 4 slotów `v0..v3` na prawdziwe wielokrotności `ans` (mutacja `v` przed renderem promptu, żeby tekst i opcje A-D pozostały spójne), resztę odpychamy od przypadkowej wielokrotności. Bez zmian w `fenek.v1.json` (obie kopie nadal bajt w bajt identyczne).
- Nowy test regresyjny (Kotlin+JS) na 4 rodzinach `div` × 500 instancji: zawsze 1-3 poprawnych, nigdy 0 ani 4; potwierdzono, że bez fixu test faili. Stress-test 8000 instancji: 0 przypadków zero-correct.
- Testy: WWW 655/655 + lint/typecheck, Android 171/171 (0 failures/errors).

## 2026-12-28 — Fenek: brakująca strona przejrzystości źródeł (polecenie właściciela)
- Pozostałe 6 konkursów mają własną stronę `*-matrix.html` z SHA-256 i tematami analizowanego arkusza; Fenek nigdy jej nie dostał, mimo udokumentowanego audytu w `docs/CONTEST_MATRIX.md`.
- Nowe `web/fenek-matrix.html` + `web/src/fenek-matrix.js`: per-klasa (1-4) SHA-256 jednego z czterech bezpośrednio odczytanych arkuszy edycji 2026/27-jesień (z prywatnego `MatKonkurs-sources/Fenek/`) i lista realnie zaobserwowanych tematów, bez treści zadań. Wpięte do `vite.config.js` i nawigacji ustawień (`platform-shell.ts`).
- Testy: WWW 655/655 (zaktualizowano `platform-shell.test.js` z 7 na 8 linków narzędzi) + lint/typecheck czyste. Wizualnie zweryfikowano Playwrightem (0 błędów konsoli, poprawne przełączanie klas).

## 2026-12-29 — Firestore: `reference_library_v1` wymaga logowania (audyt bezpieczeństwa na żądanie właściciela)
- Jedyna kolekcja w `firestore.rules` bez `signedIn()` przy zapisie — niezalogowany klient mógł wrzucać dowolne (w granicach walidacji schematu) wpisy do współdzielonej biblioteki profili pobieranej przez innych użytkowników Androida.
- Sprawdzono do końca: `generationProfile`/`analysisJson` nie są dziś nigdzie czytane przez `GeminiExamService.kt` (prompt generatora) — brak ścieżki do wstrzyknięcia treści w generowane zadania. Ryzyko ograniczone do zaśmiecenia współdzielonej, niezmiennej po zapisie kolekcji.
- Fix: dodano `signedIn()` do `allow create`. Zaktualizowano 3 testy w `tests/firestore.rules.test.cjs`, które wcześniej świadomie zakładały sukces niezalogowanego zapisu (była to przetestowana, zamierzona "legacy do migracji WP" decyzja, nie przeoczenie) — teraz zapis wymaga uwierzytelnienia, odczyt pozostaje publiczny.
- Testy: `test:firestore` na emulatorze 18/19 (1 niepowiązany, przedistniejący fail w teście `attempt IDs for two owned pupils`, potwierdzony identyczny na `main` przed zmianą — nie dotyczy tego fixu).

## 2026-12-29 — WWW: statystyki odwiedzin (polecenie właściciela)
- Google Analytics po zgodzie rodzica/nauczyciela, w osobnej ramce `web/public/statystyki.html` (`web/src/statystyki.js`): tag nie widzi zadań, odpowiedzi, profili ani konta. Bez reklam, Google Signals i personalizacji. Zmiana decyzji: „Ustawienia statystyk” w stopce.
- `firebase.json`: `frame-ancestors 'self'` tylko dla tej ramki; pozostałe strony zachowują `X-Frame-Options: DENY`.
- Testy: WWW 655/655 + lint/typecheck i build. Przeglądarka z prawdziwym tagiem GA4 i nagłówkami jak na Hostingu: przed zgodą brak żądań do Google, po zgodzie tylko czysty adres strony. Bez wdrożenia.
