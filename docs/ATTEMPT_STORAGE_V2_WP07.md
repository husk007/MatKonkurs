## WP-07 — bezpieczna reprezentacja liczników zbiorczego preflight (2026-11-02)

Operatorowy `summarizeAttemptAdminPreflight` odrzuca teraz Proxy i nieenumerowalne wymagane pola kontenera oraz raportów legacy/v2/mirror/skillStats, zanim wykona refleksję własności. Prawidłowe dane nadal przechodzą, a ręczna akceptacja pozostaje konieczna nawet przy zerowym `reviewRequired`. Bez zmian schematów, zapisów, Rules, klientów i backfill. Natywne 5/5 nowych testów izolowanego podzbioru Node 22 oraz 2/2 składni PASS; pełny checkout, npm ci, emulator i produkcyjny audyt niewykonane. Bezpośredni dostęp byłego właściciela do legacy pozostaje otwarty. WP-07 PARTIAL.

---

## WP-07 — wymagany audyt historycznych skillStats w combined preflight (2026-11-02)

Przed ewentualnym backfill Attempt v1 → v2 należy odrębnie zweryfikować bieżącą własność `skillStats/{statId}`: nawet kompletne kopie `attemptsV2` nie dowodzą prawidłowego przypisania historycznych statystyk. `inspectAttemptMigrationAdminPreflight({db})` uruchamia teraz cztery skany read-only i włącza zagregowane liczniki skillStats do końcowego `reviewRequired`. `summarizeAttemptAdminPreflight` odrzuca wejście bez raportu skillStats; zgodny stary raport trzech audytów nie jest już wystarczający. Brak `reviewRequired` nie zastępuje `manualApprovalRequired:true`, prywatnego backupu ani audytu danych live.

Nie zmieniono modeli Attempt/SkillStat/Student, wersji schematów, Room, Rules, docelowych ścieżek ani uruchomionego klienta. Natywne testy czystego podsumowania Node 22: 14/14 PASS na SHA-identycznej kopii; testy integracyjne 14/14 PASS jedynie w adaptacji V8, nie w Firestore Admin SDK. Wdrożenia, migracji i odczytu produkcyjnego nie było. WP-07 PARTIAL.

---

## WP-07 — ponowne sprawdzenie serwerowych stron po callbackach (2026-11-02)

W przygotowanym, nieaktywnym adapterze odczytu `prepareOwnerAttemptSdkPageReaders` snapshot rosteru, legacy i v2 nie może utracić potwierdzenia serwerowego w trakcie synchronicznej materializacji `data()`. Po każdym odczycie adapter potwierdza ponownie `fromCache === false`, `hasPendingWrites === false`, rozmiar, kolejność i tożsamość przechwyconych dokumentów oraz ich metody `data`. Końcowy roster ma tę samą kontrolę. Getter `QuerySnapshot.docs` może tworzyć kolejne tablice, więc wiązanie dotyczy pierwszej pobranej tablicy, nie ponownego odczytu property. Nie włączono nowego SDK readera w `firebase.js`, nie zmieniono schematów/Rules ani nie przeniesiono historii.

Pięć regresji przed zmianą ujawniało akceptację podmienionej/niezatwierdzonej strony, po zmianie zestaw 27/27 PASS tylko w adaptacji V8. Natywne testy Node i lokalny Emulator, audyt `backend/package-lock.json`/`npm ci` oraz manualne bramki producenta przed wdrożeniem pozostają niewykonane. Bezpośrednia możliwość odczytu historii przez dawnego właściciela w legacy Firestore Rules pozostaje nierozwiązana — WP-07 PARTIAL.

---

## WP-07 — pełny zweryfikowany odczyt z opcjonalnym filtrem obecnego ucznia (2026-11-01)

`collectValidatedOwnerAttemptHistory({ ..., legacyReadScope:'current-students' })` przekazuje teraz wybrany, wcześniej przygotowany zakres do `prepareOwnerAttemptSdkPageReaders`. Bez tego argumentu pozostaje `all-owner` (stary odczyt legacy po właścicielu). Kompozycja nie zwraca częściowych danych: najpierw czyta obie kolekcje stronami, następnie waliduje i scala Attempt v1/v2, a przed zwróceniem wyniku ponownie sprawdza po stronie serwera kompletną listę aktualnych uczniów. Opcja `current-students` pomija wyniki dzieci przeniesionych lub usuniętych zamiast uznawać je za dostępne dawnej rodzinie. Ponieważ nie wykonuje uprzywilejowanej inwentaryzacji, **nie dowodzi** kompletności migracji i nie upoważnia do usuwania legacy.

Dodano pięć regresji do `web/src/attempt-validated-read.test.js` oraz obsługę filtrów po zagnieżdżonym `payload.studentId` w atrapowym SDK testów. Rzeczywisty Firestore SDK, Rules Emulator i zapytania klienta z nowym indeksem nie zostały wykonane. Aktywne `web/src/firebase.js` i Android nie korzystają z nowej opcji; żadnego deployu, migracji, aktualizacji reguł ani zapisów danych. Przed aktywacją nadal obowiązuje backup, aktualny audyt obecnej własności/orphanów, kompatybilność starych klientów, IAM/Auth/App Check, monitoring/rollback, testy emulatorowe i ręczna zgoda. **WP-07 PARTIAL.**

---

## WP-07 — przygotowany wariant odczytu legacy wyłącznie dla aktualnych uczniów (2026-11-01)

Przygotowany, **niewłączony** czytnik `prepareOwnerAttemptSdkPageReaders` ma opcję `legacyReadScope: 'current-students'`. Z serwerowo potwierdzonej listy `students` wybiera identyfikatory dzieci należących obecnie do użytkownika i stronicuje `attempts` osobno dla każdego ucznia z **dwoma filtrami równości**: `ownerUserId == uid` oraz `payload.studentId == studentId`, uporządkowane po ID dokumentu. Odrzuca wyniki o innym `studentId`, fałszywe/ponownie użyte kursory i zmianę sesji. Ostatnia kontrola listy uczniów w istniejącym `confirmStudentRoster` pozostaje wymagana. Nowy indeks `attempts(ownerUserId ASC, payload.studentId ASC)` jest tylko w repozytorium, nie został wdrożony.

Domyślny tryb `all-owner` pozostaje bez zmian dla przygotowanych odczytów i dawnej kompatybilności. Aktywny `web/src/firebase.js` nadal używa starego owner-wide zapytania. Wariant `current-students` **celowo pomija** wynik dziecka usuniętego/przeniesionego, więc nie zastępuje bezfiltrowej inwentaryzacji Admin legacy i nie dowodzi, że wszystkie rekordy zostały skopiowane. Nie wolno na tej podstawie usuwać ani przepisywać starej historii. Wspólne limity `MAX_STUDENTS=200`, `MAX_PAGES_PER_SOURCE=100` i `MAX_DOCUMENTS_PER_SOURCE=10000` mogą zatrzymać rozproszoną historię zamiast zwrócić niekompletną listę; przed aktywacją konieczne są testy wolumenowe i strategia stronicowania.

**Weryfikacja:** natywne Node.js 22.16.0 na odtworzonym podzbiorze plików zgodnym z Git blob SHA: istniejący zestaw SDK-page oraz 10 nowych testów, **28/28 PASS**, składnia dwóch zmienionych JS **2/2 PASS**. Testy korzystają z fikcyjnego SDK, nie Firestore Rules Emulator. Nie uruchomiono pełnego checkoutu, ośmioetapowej macierzy, prawdziwego Firebase SDK/Rules/Admin Emulator, instalacji zależności, Android/WWW w przeglądarce ani GitHub Actions (limit); brak `backend/package-lock.json` i `npm ci`.

**Nadal otwarte:** dotychczasowe `allow read: if isOwner(resource.data)` dla `attempts` i `skillStats` umożliwia byłemu właścicielowi bezpośredni odczyt po zmianie opiekuna. Przed jakąkolwiek zmianą serwerowych reguł lub aktywacją nowego czytnika przetestować **na rzeczywistym lokalnym Rules Emulator** query z dwoma filtrami oraz starszy owner-wide klient (Firestore Rules nie filtrują wyników), istnienie/stan indeksu, przeniesienie i usunięcie dziecka, brak uprawnień dawnego właściciela, odczyt aktualnego właściciela, obsługę pustych i licznych profili. Nadal wymagane pełny prywatny backup, aktualny audyt właścicieli i orphanów, IAM/Auth/App Check, zgodność historycznych klientów, monitoring, rollback i świadoma zgoda operatora. Bez tych bramek nie wdrażać reguł, nie przełączać aplikacji, nie migrować danych. **WP-07 PARTIAL.**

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

## WP-07 — testy rzeczywistych transakcji Firebase Admin Emulator (2026-11-01)

Przygotowano `backend/emulator-tests/attempt-backfill-admin.test.mjs` (pięć scenariuszy) do rzeczywistej walidacji nieaktywnego `createAtomicOwnerFencedV2Writer` i `createOwnerFencedAdminBackfillAdapter` na fikcyjnych dokumentach w lokalnym Firebase Firestore Emulator. Zakres: kopia create-only, przeniesienie właściciela, zmieniony/usunięty dokument legacy, współbieżne transakcje oraz operatorowe odczyty obecności v2. Weryfikacja bezpiecznego identyfikatora demo i loopback poprzedza import modułów i SDK. Testy usuwają tylko dokumenty o indywidualnych fikcyjnych identyfikatorach. Żadne funkcje nie uruchamiają migracji produkcyjnej ani nie stanowią zgody operatora.

Pełny przebieg po zatwierdzeniu `backend/package-lock.json` i `npm ci`: `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-backend 'npm --prefix backend run test:firestore-emulator'`. Osobno uruchomić Firestore Rules Emulator z dwiema fikcyjnymi rodzinami, przeniesionym uczniem i klientem legacy; sam Admin SDK omija Rules. W tej iteracji wykonano jedynie **2/2 natywne testy Node blokady środowiska PASS** i **2/2 kontrole składni PASS**. Nie wykonano prawdziwego emulatora, SDK, pełnego checkoutu, testów offline, migracji ani wdrożenia. Bez backupu, niezależnego audytu aktualnej własności, IAM/Auth/App Check, zgodności starszych klientów, monitoringu/rollback i ręcznej zgody żadnego realnego zapisu historii. Dotychczasowy bezpośredni dostęp dawnych właścicieli do legacy `attempts` pozostaje otwarty. **WP-07 PARTIAL.**

---

## WP-07 — typy pol Attempt v1 przed create-only (2026-11-01)

Nieaktywny transakcyjny writer weryfikuje nie tylko dozwolone nazwy pol, ale tez typy danych, date ukonczenia, zgodnosc punktacji i licznikow, wersje rankingu oraz zakaz `rankingEligible: true`. Bezposrednie wywolanie eksportowanego adaptera z zagniezdzonym obiektem zamiast skalarnego `testId` nie wywoluje juz gettera podczas `structuredClone`. Dane sa walidowane przed transakcja; zrodlo legacy, obecny wlasciciel i brak celu nadal sa sprawdzane w transakcji. Jest to dodatkowe zabezpieczenie operatorskie, a nie nowy schemat danych, zmiana Rules czy wlaczenie migracji. Legacy odczyt dawnych wlascicieli pozostaje nierozwiazany. Testy izolowane Node 22: 10/10 PASS po zmianie, nie rzeczywisty Emulator. **WP-07 PARTIAL.**

---

## WP-07 — weryfikacja Student v1 w transakcji backfill (2026-11-01)

Nieaktywny `createAtomicOwnerFencedV2Writer` wymaga teraz w transakcji `students/{studentId}.studentId === studentId` oraz niepustego `ownerUserId` zgodnego z prywatnym wynikiem; oba pola musza byc wlasnymi polami danych bez accessorow. Wczesniej sam pasujacy `ownerUserId` nie wykrywal obcego/brakujacego `studentId`. Dowolne dodatkowe pola zwyklego Student v1 pozostaja dozwolone; Proxy jest odrzucany przed refleksja. Brak zapisu przy odmowie. Kontrole odczytu legacy, celu i `transaction.create` zostaja bez zmian. Weryfikacja lokalna Node 22: 13/13 PASS i 3/3 check, z uproszczonym helperem sciezki w odtworzonym podzbiorze; nie Firebase Emulator ani pelny checkout. Bez zmiany danych, Rules, API klienta lub schematu. Bezpieczne odciecie historycznego dostepu dawnych wlascicieli nadal wymaga osobnego rozwiazania i bramek manualnych. **WP-07 PARTIAL.**

---

## WP-07 — pelny operatorowy adapter dla wstepnie zatwierdzonego backfill (2026-11-01)

tools/attempt-backfill/admin-backfill-adapter.mjs eksportuje createOwnerFencedAdminBackfillAdapter({db}) dla przekazanego przez operatora, zaufanego Firebase Admin Firestore. Wynikiem jest zamrozony zestaw getLegacy, getStudentOwner, getV2 i createV2 do podania w parametrze adapter biblioteki copyLegacyAttemptsCreateOnly. Jest to biblioteka bez automatycznej inicjalizacji SDK, konta uslugowego, odczytow, wpisow i wywolan na import. getLegacy sprawdza attempts/{attemptId}, getStudentOwner sprawdza obecny students/{studentId}, getV2 potwierdza jedynie istnienie scisle kanonicznego students/{studentId}/attemptsV2/{attemptId}; nie zwraca zawartosci docelowego wyniku. Metody sprawdzaja path, id i ref snapshotow, brak/zmiane danych oraz odrzucaja nieufne gettery wlasciciela. createV2 to poprzedni transakcyjny createAtomicOwnerFencedV2Writer(db): przed zapisem sprawdza wlasciciela, niezmienione zrodlo i pusty cel w jednej transakcji.

API: po osobnej autoryzacji i konfiguracji Admin SDK wywoluj createOwnerFencedAdminBackfillAdapter({db}) i przekaz wynik jako adapter do copyLegacyAttemptsCreateOnly; najpierw dry-run (write pominięte). Zadna flaga approvals nie jest dowodem backupu, przejscia emulatora czy zgody. Zapis pozostaje wylacznie reczna, pozniej zatwierdzona operacja, nigdy automatycznym startem aplikacji/runnera. W razie bledu SDK adapter odmawia neutralnie; nie loguje identyfikatorow ani answer key. Poszczegolne transakcje nie zapewniaja atomowosci calej partii, wiec przerwana migracja wymaga audytu i pogodzenia czesciowo zapisanych kopii. Utrzymane stare reguly legacy read nadal moga udostepniac dane bylym wlascicielom.

Kontrole: Node.js 22.16.0, node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs: 10/10 PASS w odtworzonym lokalnie podzbiorze; node --check nowych 2 plikow: 2/2 PASS. Git blob SHA obu nowych plikow zgodny z lokalnie testowanym kodem. Istniejace moduly zalezne zostaly odtworzone jako podzbior, nie jest to dowod testu na pelnym checkoutcie ani test rzeczywistego SDK/emulatora. Bez produkcyjnej migracji, Rules deployment i emulatorow. Brak zaufanego backend lockfile/npm ci i pelnej macierzy. Przed uzyciem: kompletne, zgodne snapshoty prywatnego eksportu, backup, aktualna lista wlascicieli, orphan audit, IAM/Auth/App Check, Rules/Admin Emulator, kompatybilnosc starych klientow, monitoring, rollback i reczna zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — owner-fenced Firestore transaction dla create-only (2026-11-01)

Nowa biblioteka `tools/attempt-backfill/atomic-owner-fenced-create.mjs` eksportuje `createAtomicOwnerFencedV2Writer(db)`. Tę funkcję należy podać jako `adapter.createV2` do **wcześniej zatwierdzonego** operatorskiego `copyLegacyAttemptsCreateOnly`. Nie instaluje SDK, nie pobiera danych i nie wykonuje migracji sama na imporcie. Wewnętrzna transakcja odczytuje `students/{studentId}`, `attempts/{attemptId}` i docelowy `students/{studentId}/attemptsV2/{attemptId}` w tej samej transakcji Firestore Admin, po czym wykonuje jedynie `transaction.create` przy aktualnym `ownerUserId`, niezmienionym źródle i braku celu. Wszystkie odczyty poprzedzają zapis; przy konflikcie Firestore transakcja ma zostać ponowiona zgodnie z mechanizmem Admin SDK. Błąd daje neutralny `attempt/backfill-review-required`, bez logowania prywatnych danych. Testowe adaptery z prostym `doc.create` nie chronią przed zmianą właściciela między ostatnim odczytem a zapisem, więc **nie używać ich do prawdziwego backfill**.

Przykład podłączenia (wyłącznie w zatwierdzonym narzędziu operatora): `adapter.createV2 = createAtomicOwnerFencedV2Writer(db)`. Pozostałe metody `getLegacy/getV2/getStudentOwner` oraz eksport/approvals są odrębnymi warunkami istniejącej biblioteki; samo podanie `db` nie spełnia ich ani bramek manualnych. Helper sprawdza dokładny publiczny format pól Attempt/ranking, bez prywatnego answer key; merytoryczna walidacja wyniku pozostaje w `copyLegacyAttemptsCreateOnly`. Nie wdrażać ani nie usuwać legacy bez backupu, audytu bieżącej własności, Rules/Admin Emulator na fikcyjnych kontach, IAM/Auth/App Check, testów starszych klientów, rollbacku i ręcznej zgody.

Weryfikacja faktyczna: Node.js 22.16.0, **7/7** syntetycznych transakcyjnych testów PASS i **2/2** kontrole składni PASS na izolowanym podzbiorze. Nie wykonywano pełnej macierzy, `npm ci`, Firebase Emulator ani produkcyjnego zapisu. Bezpośrednie odczyty dawnych właścicieli przez legacy Rules nadal mogą działać. **WP-07 PARTIAL.**

---

## WP-07 — odrzucanie Proxy w prywatnym eksporcie przed migracją (2026-11-01)

`copyLegacyAttemptsCreateOnly` odrzuca `Proxy` opcji, list, rekordów i zagnieżdżonych `payload/rankingKey`; `readAdminEntryOptions` dodatkowo odrzuca proksowane flagi i opcje audytu. Wbudowane `isProxy` działa przed refleksją własności — pułapki obiektu wejściowego nie są uruchamiane w tych ścieżkach. Dane nie zostały odczytane ani zmigrowane w Firestore. To granica danych w Node 22, nie sandbox adapterów lub SDK. Rzeczywiście uruchomiono 6/6 natywnych testów helperów i dwie kontrole składni; integracyjne regresje backfill i emulator pozostają do wykonania. Bez zmian Firestore Rules/Room/schematów/klientów. WP-07 PARTIAL.

---

## WP-07 — walidacja tablic eksportu przed create-only backfill (2026-11-01)

Operatorowy `copyLegacyAttemptsCreateOnly` wywołuje `readBackfillEntryOptions` przed planowaniem i dostępnymi zapisami. Obie listy prywatnego eksportu muszą być zwykłymi, gęstymi tablicami o długości <= 10 000, zawierającymi wyłącznie własne indeksy jako pola danych. Zabroniono indeksowych getterów, sparse arrays, własnych dodatkowych pól, symboli, iteratorów i obcych prototypów. Walidacja nie odczytuje wartości indeksów; pułapki Proxy nadal wymagają zaufanej granicy wejściowej. Neutralna odmowa `attempt/backfill-review-required` nie usuwa historii i nie zastępuje zatwierdzenia migracji. Testy Node 22 na podzbiorze o zgodnych SHA: 16/16 PASS (nowe 2/8 przed), składnia 3/3 PASS; nowe integracyjne testy `create-only.test.mjs` pozostają nieuruchomione, podobnie jak pełna macierz, SDK i emulator. Nie aktywowano v2, nie zmieniono Firestore/Room/schematów. Wymagane dalej backend lockfile/`npm ci`, fikcyjny Admin/Rules Emulator, manualny backup, aktualna własność uczniów, IAM/Auth/App Check, zgodność dawnych klientów, monitoring/rollback i ręczna zgoda. **WP-07 PARTIAL.**

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

Przygotowany, nieaktywny operatorowy import `attempts/{attemptId}` do `students/{studentId}/attemptsV2/{attemptId}` przed sporządzeniem planu oraz na obu odczytach poprzedzających `create` wymaga spójnej trójki `startPoints + earnedPoints ≈ totalPoints`. Sama zgodność `totalPoints/maxPoints/percentage` nie wystarcza. Błędny rekord otrzymuje wyłącznie neutralny błąd, bez zapisu i bez publikowania danych; poprawne kary ujemne i zaokrąglenia pozostają możliwe. Nie aktywowano backfill ani dual-read, nie zmieniono Attempt v1, Firestore Rules, Room czy prywatnych odpowiedzi. Izolowana adaptacja V8: 32/32 PASS po poprawce, 31/32 przed; nie jest to natywny Node, SDK ani emulator. Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit. Przed migracją wymagane: backup, audyt aktualnej własności uczniów i osieroconych dokumentów, IAM/Auth/App Check, Rules/Admin Emulator na fikcyjnych kontach, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. Bez zatwierdzenia nie włączać zapisu v2 ani nie usuwać legacy. **WP-07 PARTIAL.**

---

## WP-07 — koherencja punktów dla obu źródeł historii (2026-10-31)

Nieuaktywniony `reconcileAttemptHistoryDualRead` odrzuca obecnie niespójne `startPoints + earnedPoints != totalPoints` (poza tolerancją IEEE-754) w obu źródłach: `attempts` oraz `students/{studentId}/attemptsV2`. Wcześniejsza walidacja `totalPoints/maxPoints/percentage` pozostaje obowiązkowa, podobnie jak zgodność liczników i pól publicznych. To tylko odczytowe zabezpieczenie istniejącego kontraktu, bez nowego schematu, backfill, kasowania dokumentów, aktywacji v2 lub deployu Rules. Nowe regresje dodano w `web/src/attempt-dual-read.test.js`; sprawdzono adaptację V8 20/20 PASS na module i teście, a przed zmianą 19/20 PASS, nie uruchamiano natywnej suity Node. Przed włączeniem: pełny offline runner, zweryfikowany backend lockfile / `npm ci`, Firebase Admin/Rules Emulator, backup, skan osieroconych dokumentów i własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna decyzja operatora. Serwerowy dostęp dawnych właścicieli do legacy nie jest naprawiony. **WP-07 PARTIAL.**

---

## WP-07 — kompletność zadeklarowanych danych publicznego Attempt v1 (2026-10-31)

Aktywny czytnik `attempts` po odłączeniu publicznych pól wywołuje `isValidPublicLegacyAttemptShape`. Dla `schemaVersion:'1.0'` wymusza komplet pól Attempt v1 i RankingCompatibilityKey v1, poprawne typy, zakresy, datę RFC3339, sumę liczników oraz koherencję punktów/procentu. Dla dawnych nieoznaczonych wersją rekordów sprawdza każde obecne pole, ale nie wymusza kompletności; nie jest to ścieżka automatycznej migracji ani przyznanie uprawnień do rankingu. Wadliwe strony są odrzucane w całości, lokalnych wyników nie kasujemy. Natywny Node 22 w odtworzonym podzbiorze o zgodnych SHA wszystkich sześciu użytych plików: `legacy-public-attempt-shape.test.js` i `legacy-history-server-snapshot.test.js` **18/18 PASS**; `node --check` **6/6 PASS**. Pełny checkout i macierz offline nadal niewykonane. Rules i dostęp starszych klientów niezmienione; wymagany Emulator, backup, audyt właścicieli, IAM/Auth/App Check, monitoring, rollback i zgoda operatora przed zmianą produkcji. WP-07 PARTIAL.

---

## WP-07 — zatwierdzona lista uczniów przed i po callbackach (2026-10-31)

Aktywny `studentIds` pobiera raz tablicę dokumentów serwera, sprawdza metadane **wszystkich** dokumentów przed odczytem ich zawartości, zapamiętuje dokumenty/ID/metody i ponownie potwierdza tę samą stronę po wszystkich `data()`. Odrzucenie następuje bez zwrotu części historii, jeśli callback zmieni metadane całej strony, poprzedni dokument albo podmieni późniejszego ucznia. Nie wymaga zmian kontraktu Student/Attempt v1, starych kolekcji ani migracji danych. Dwukrotna lista uczniów nie jest transakcją; bezpośredni SDK starszych klientów nadal może czytać na podstawie historycznego owner UID. Natywna regresja całego modułu i Emulator jeszcze niewykonane; bramki operatorskie nadal obowiązują. WP-07 PARTIAL.

---

## WP-07 — stały snapshot aktywnej historii legacy przed drugą kontrolą właściciela (2026-10-31)

`readCurrentOwnerLegacyHistory` zwraca teraz odłączoną kopię własnych, publicznych pól Attempt v1/ranking, zamiast referencji do tablicy zwróconej przez asynchroniczny callback. Przed końcowym `fetchStudentRoster` wszystkie wiersze są walidowane przez wspólną projekcję `detachedPublicLegacyAttempt`; puste miejsca w tablicy, gettery, pola prywatne i niezgodny uczeń powodują neutralną odmowę. Końcowy callback nie może już podmienić przyjętych wierszy. Nie zmienia to odczytu przez stare klienty ani reguł Firestore; v2, backfill i deploy nadal wyłączone. Regresje dopisane do `legacy-history-owner-guard.test.js`; trzy izolowane sondy V8 po poprawce PASS oraz 25/25 adaptowanych regresji V8 PASS; pełny natywny Node/Emulator nieuruchomiony. Produkcyjny audyt i zgody operatora pozostają wymagane.

---

## WP-07 — granica opcji aktywnego, starego odczytu historii (2026-10-31)

Przy wywołaniu `readCurrentOwnerLegacyHistory` wszystkie cztery pola wejścia są sprawdzane jako własne deskryptory danych wewnątrz obsługi błędów, zanim zostaną uruchomione callbacki pobierające profil uczniów lub wyniki. Nie są wykonywane gettery argumentu; brak, nadmiar lub dziedziczenie opcji skutkują neutralnym błędem. Pozostawiono ten sam aktywny magazyn `attempts/{attemptId}` i dwa owner-scoped odczyty listy uczniów, bez uruchomienia `attemptsV2` czy migracji. Próby na fikcyjnych obiektach w Node (11 wybranych testów PASS) nie stanowią dowodu autoryzacji w Firestore.

Starsze klienty i bezpośredni SDK nadal wymagają serwerowej izolacji własności, testów Rules/Admin Emulator oraz oceny kompatybilności. Przed rzeczywistą migracją: backup, audyt, IAM/Auth/App Check, monitoring, rollback i zgoda operatora. WP-07 PARTIAL.

---

## WP-07 — combined Admin preflight rejects hidden operator options (2026-10-31)

`inspectAttemptMigrationAdminPreflight({db})` now requires **only** the own data property `db`. Extra fields or symbols are rejected before starting any of its three sequential read-only inventory scans; getters are not executed. A malformed argument yields only the neutral `attempt/admin-preflight-incomplete` code. This closes an inconsistency with the individual Admin adapters and avoids silently accepting unreviewed operator switches. The returned aggregate shape is unchanged. Node 22 isolated tests with stubbed adapters passed, but the complete real-adapter suite and Firebase Emulator are still outstanding. This does not authorize scanning production data, migration, or deletion. Manual backup, owner/IAM/Auth/App Check checks, Rules Emulator, legacy-client verification, monitoring/rollback and operator approval remain mandatory.

---

## WP-07 — argumenty operatora bez accessorów przed skanem (2026-10-31)

Przy bezpośrednim użyciu czterech bibliotek operatorskich wejście jest sprawdzane przez `readAdminEntryOptions` wewnątrz neutralnego `try/catch`. Dopuszczalne są zwykłe własne pola danych `{db}` (trzy skanery) oraz `{scanAllV2, getStudent}` (audyt rodziców); nie dopuszcza się getterów, odziedziczonych wartości i dodatkowych pól. Tylko zaufany administrator dostarcza prawdziwą instancję Firestore Admin. Nie zmieniono zakresu enumeracji, limitu 20 tys., neutralnych raportów, bramek manualnych ani ścieżek v1/v2. Testy regresji dodano do już istniejącej macierzy offline; w tej iteracji wykonano natywnie jedynie 6/6 testów samego helpera, nie pełnego repo, SDK ani emulatorów. WP-07 PARTIAL.

---

## WP-07 — test połączenia trzech audytów (2026-10-30)

Nowy test `tools/attempt-backfill/admin-migration-preflight.test.mjs` uruchamia rzeczywistą sekwencję skanerów legacy, v2 i lustrzanych kopii z fikcyjną, wyłącznie odczytową implementacją metod `collection`, `collectionGroup`, `doc`, `count`, `stream` i `get`. Sprawdza identyczne kopie, osieroconych uczniów, zmianę właściciela, konflikt oraz brak wydawania zgody przy `reviewRequired:false`; błędny/zmieniony snapshot daje neutralny błąd. Nie dotyka rzeczywistych danych ani schematów.

Po uzyskaniu pełnego checkoutu uruchom `node --test tools/attempt-backfill/admin-migration-preflight.test.mjs` i `node tools/run-offline-tests.mjs`; nowy plik jest obowiązkowy w siódmym pakiecie testów. Test ze sztucznym SDK **nie zastępuje** Firebase Admin/Rules Emulator, transakcyjnej spójności ani rzeczywistego odczytu operatora. WP-07 PARTIAL.

---

## WP-07 — trzy niezależne audyty w jednym, read-only preflight (2026-10-30)

`tools/attempt-backfill/admin-migration-preflight.mjs` kolejno uruchamia `inspectLegacyAttemptAdminInventory`, `inspectAttemptV2AdminInventory` i `inspectAttemptMirrorCoverage` na jednej, przekazanej przez uprawnionego operatora instancji `db`. Sumator `admin-preflight-summary.mjs` odrzuca niezgodne liczniki magazynów, niespójne sumy i fałszywe flagi; zwraca wyłącznie zbiorcze kategorie zgodności kopii i aktualnych rodziców. Nawet zero konfliktów daje `manualApprovalRequired: true`: skany są sekwencyjne, nie transakcyjne; wynik nie zatwierdza migracji, usuwania ani wdrożenia Rules.

W lokalnie odtworzonym podzbiorze wykonano natywne 9/9 testów Node 22.16.0 sumatora i trzy `node --check`. Pełny checkout, integracja z prawdziwym SDK/Emulator, macierz offline, zaufany lockfile backendu, `npm ci`, Android/WWW i live pozostają niezweryfikowane. Wymagane backup, IAM/Auth/App Check, fikcyjne konta w Emulator, zgodność starszych klientów, monitoring, rollback i zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — odczytowy audyt pokrycia migracji v1 → v2 (2026-10-30)

`inspectAttemptMirrorCoverage({db})` w `tools/attempt-backfill/admin-mirror-coverage.mjs` jest nieaktywną biblioteką **wyłącznie dla zaufanego operatora Admin SDK**. Nie inicjalizuje SDK, nie ładuje poświadczeń, nie pisze do Firestore i nie udostępnia danych dzieci klientom. Czyta bez filtrów `attempts` oraz `collectionGroup('attemptsV2')` (wraz z osieroconymi podkolekcjami), porównuje pełne, zwykłe koperty po parze `(studentId,attemptId)` i zwraca wyłącznie agregaty `scannedLegacy/scannedV2/mirrored/conflicting/legacyOnly/versionedOnly/reviewRequired`. Klucz z innego profilu z takim samym `attemptId` **nie** jest kopią tego samego wyniku. Prywatne pola odpowiedzi, gettery, wadliwe ścieżki i payloady powodują neutralną odmowę.

Przed i po skanach sprawdzane są `count()`, a każde źródło jest ponownie enumerowane i porównywane po ścieżce oraz `updateTime` (limit 20 tys. dokumentów na zbiór). To nie daje atomowego snapshotu, nie zapewnia kompletności przy niewidocznych zmianach między odczytami, nie bada aktualnego właściciela rodzica i nie potwierdza arytmetyki całej próby. Dodatni wynik nie upoważnia do kasowania legacy ani uruchomienia backfill. Wymagane osobne audyty rodziców, snapshot/backup, analiza różnic, IAM, Rules/Admin Emulator, zgodność starszych klientów, plan rollback i zgoda operatora.

**Wykonane:** Node 22.16.0 na dwóch nowych plikach — 9/9 testów oraz 2/2 `node --check` PASS. Niewykonane: cały checkout/offline runner, rzeczywisty SDK/Emulator, `npm ci`, `backend/package-lock.json`, Gradle/Vite, dane live, deploy i ręczny odbiór. GitHub Actions pominięto z powodu limitu. **WP-07 nadal PARTIAL.**

---

## WP-07 — read-only audyt aktualnego właściciela historii legacy (2026-10-30)

Nowa biblioteka operatorska `tools/attempt-backfill/admin-legacy-inventory.mjs` eksportuje `inspectLegacyAttemptAdminInventory({db})`; nie ma CLI, credential loadera, inicjalizacji Admin SDK ani operacji zapisu. Przekazany przez uprawnionego operatora `db` musi być zaufaną instancją Admin Firestore. Moduł czyta **bez filtrowania właściciela** `collection('attempts')` i dla każdego wpisu potwierdza `payload.attemptId`, `payload.studentId`, `ownerUserId` oraz bieżący dokument `students/{studentId}`. Zwraca jedynie pięć agregatów: `scanned`, `linked`, `missingStudent`, `ownerMismatch`, `reviewRequired`. Brak wydruku danych dzieci, ID, ścieżek i treści prób.

`count().get()` przed i po sprawdzeniu, dwukrotny `stream()` oraz `updateTime` dokumentów i rodziców wykrywają ucięte odczyty, wiele równoczesnych zmian i podmianę wyników o stałym count. Limit wynosi 20 000 dokumentów; błędy i niekompletne dowody kończą się neutralną odmową, a nie częściowym raportem. To **nie** jest atomowy snapshot, backup, audyt zgodności całego Attempt v1, dowód braku innych osieroconych podkolekcji ani test bezpieczeństwa Firestore Rules. Moduł nie może być uruchamiany na danych produkcyjnych bez niezależnego zatwierdzenia administratora, kopii zapasowej, polityki dostępu i kontroli kosztów. Niczego automatycznie nie przenosi ani nie kasuje.

Test lokalny: `node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs`. Następny etap: potwierdzony `backend/package-lock.json`, pełne testy Node, Firebase Rules/Admin Emulator na fikcyjnych kontach, weryfikacja zapytań starych klientów i plan bezstratnej migracji do `attemptsV2`. Zmiana reguł/rollout produkcyjny pozostają bramką MANUAL. **WP-07 PARTIAL.**

---

## WP-07 — aktywna historia legacy: wyłącznie zatwierdzone snapshoty (2026-10-30)

`web/src/firebase.js` dotąd pobierał właściwe próby przez `getDocs`, które może uwzględniać cache i oczekujące lokalne zapisy, choć lista uczniów była pobierana przez `getDocsFromServer`. Oba odczyty stron historii (`indexed` oraz owner-scoped `page`) korzystają teraz z `getDocsFromServer`; nowa granica `confirmedLegacyAttemptPage` najpierw sprawdza całą stronę i każdy dokument pod kątem `fromCache:false` i `hasPendingWrites:false`, a dopiero potem czyta koperty. Kontroluje też ścieżkę `attempts/{attemptId}`, spójność `payload.attemptId`, `studentId` i właściciela. W razie odmowy zwraca neutralny błąd przez istniejącą bramkę historii, bez publikacji części stron lub utraty lokalnej kopii.

Nie zmieniono Attempt v1, `attemptsV2`, Room, reguł Firestore, indeksów, zależności ani danych. Nie aktywowano dual-read, nie przeprowadzano backfill ani wdrożenia. Nowy klient nadal nie zamyka serwerowej luki reguł dla byłego właściciela. Ręczne bramki: backup, audyt osieroconych dokumentów, zaufany lockfile, emulator Rules/Admin na fikcyjnych danych, kompatybilność starych klientów, IAM/Auth/App Check, monitoring i rollback, autoryzacja operatora. **WP-07 PARTIAL.**

---

## Aktywny legacy read: ochrona widoku przed wynikami dawnego ucznia (2026-10-30)

Do czasu osobno zatwierdzonego przejścia na `attemptsV2` bieżący `web/src/firebase.js` nadal odczytuje `attempts/{attemptId}`. Dodał klientowy fail-closed guard `readCurrentOwnerLegacyHistory`, oparty na dwóch serwerowych owner-scoped listach `students`, bez lokalnych pending writes i cache. Każdy wynik musi należeć do potwierdzonego na początku ucznia, a końcowa lista musi mieć dokładnie te same identyfikatory. Przeniesienie/usunięcie ucznia lub zmiana sesji zatrzymuje całe pobranie i nie zastępuje historii lokalnej. Nie wykonywano migracji ani żadnych zapisów Firestore, zmian Room, schematu v1/v2 lub Rules.

**Pozostały problem serwerowy:** reguła odczytu legacy autoryzuje dawny `ownerUserId`, nie stan aktualnego właściciela ucznia. Ochrona JS dotyczy jedynie zaktualizowanego klienta, nie starszych wersji ani bezpośrednich zapytań. Nie zmieniaj pochopnie `allow read` na `ownsStudent`: dotychczasowe owner-wide query może stać się niewykonalne, ponieważ Firestore Rules nie działają jako filtr. Przed migracją trzeba najpierw opracować i przetestować w Rules Emulator bezpieczny plan izolacji i kompatybilności, a także audyt osieroconych wyników. Dwa zapytania nie gwarantują transakcyjnej spójności.

Lokalnie: 8/8 testów Node czystego helpera i 2/2 `node --check` PASS (rekonstrukcja części repo), lecz bez natywnego testu pełnej integracji i bez SDK/Rules Emulator. WP-07 nadal PARTIAL. Bramy: zaufany backend lockfile i zależności, pełna macierz offline, backup, audyt właścicieli, IAM/App Check, Rules deploy, zgodność starych klientów i rollback, monitoring oraz ręczna akceptacja operatora.

---

## WP-07 — sprawdzenie właściciela ucznia także dla historycznej próby v1 (2026-10-30)

Dotychczasowe dwukrotne odczytanie listy `students` wykrywało zmiany listy **podczas** odczytu, ale nie wykluczało starego wyniku `attempts/{attemptId}` z `ownerUserId` dawnego rodzica, kiedy `payload.studentId` był już usunięty albo przypisany innemu właścicielowi przed pierwszym odczytem. W przygotowanej kompozycji `reconcileAttemptHistoryDualRead` najpierw sprawdza kontrakt całej historii, następnie `confirmStudentRoster` wymaga listy `studentId` wszystkich zweryfikowanych rekordów i porównuje ją z początkowym zestawem uczniów. Na końcu ponawia owner-scoped serwerowe zapytanie i weryfikuje niezmienność rosteru, sesję i brak cache/pending writes. Wynik dla ucznia spoza zestawu jest całkowicie odrzucany (bez częściowego payloadu i bez logowania identyfikatorów); nie ma automatycznego usuwania ani przenoszenia historii.

Regresje obejmują historyczny wynik osieroconego i przeniesionego ucznia, wywołanie kontrolera bez listy lub z obcym identyfikatorem, i poprawne wywołanie z własnym uczniem. W adaptowanym V8: 35/35 PASS po zmianie, 33/35 przed (dwa nowe scenariusze FAIL). To nie jest natywny Node/Firebase SDK ani test Rules Emulator. Zmiana nie aktywuje dual-read, nie zmienia schematów i nie dowodzi atomowości zapytań. Osierocone wyniki wymagają operatorowego audytu i ręcznie uzgodnionej polityki retencji/odzyskiwania, bez utraty archiwum. Obowiązują backup, IAM, Auth/App Check, wdrożone Rules, kompatybilność klientów, rollback i manualny odbiór. WP-07 PARTIAL.

---

## WP-07 — potwierdzenie niezmienionej listy uczniów przed złożeniem historii (2026-10-30)

Nieaktywny czytnik `collectValidatedOwnerAttemptHistory` po kompletnych stronach Attempt v1 i Attempt v2 uruchamia `confirmStudentRoster`. Drugi, owner-scoped `getDocsFromServer` zapytuje `students` z tą samą granicą 201 pozycji. Przed zwróceniem historii żąda identycznego zbioru identyfikatorów, poprawnego `studentId`/`ownerUserId`, serwerowego `fromCache === false`, `hasPendingWrites === false` (również na dokumentach) i niezmienionej sesji użytkownika. Zmiana właściciela, usunięcie, dodanie albo podmiana ucznia z niezmienionym count przerywa odczyt z neutralnym kodem. Nie ujawnia prywatnych identyfikatorów i nie zmienia lokalnego cache.

**Ograniczenia:** dwie listy uczniów nie są transakcyjnym snapshotem Firestore; usunięcie i odtworzenie identycznego profilu między odczytami oraz zmiany samych dokumentów Attempt nadal wymagają osobnej ochrony. Zapytanie powoduje dodatkowy koszt, ale nie wywołuje zapisu ani nie aktywuje v2 w runtime. Dotychczasowy operatorski audyt osieroconych v2 pozostaje odrębną manualną bramką; klient nie używa `collectionGroup` do ujawniania osieroconych danych.

Kontrole kodu (nie na pełnym checkoutcie): **64/64 PASS** adaptowanych przypadków JavaScript V8 w 4 zestawach testów, z prawdziwymi źródłami 8 modułów GitHub, lecz zamienioną obsługą ESM/`node:test`. Cztery sondy regresji potwierdziły naruszenie w poprzednim kodzie i odmowę po zmianie. Brak natywnej macierzy Node, Firebase Rules/Admin Emulator, real SDK, `backend/package-lock.json`/`npm ci`, testów Android/WWW i wdrożenia. GitHub Actions celowo pominięte. Backup, IAM, Auth/App Check, Rules deployment, zgodność starszych klientów, obserwowalność, rollback i pisemny odbiór nadal wymagane. WP-07 **PARTIAL**.

---

## WP-07 — zgodna atrapa metadanych w złożonym odczycie (2026-10-30)

Po dodaniu weryfikacji `SnapshotMetadata.hasPendingWrites === false` przygotowana suita `web/src/attempt-validated-read.test.js` nadal zwracała stare atrapy Firestore, bez tego pola w QuerySnapshot i bez `metadata` w DocumentSnapshot. W efekcie pozytywne scenariusze kończyły się błędem przed kontrolą właściwej historii. Atrapa ma teraz jawne `fromCache:false` i `hasPendingWrites:false` na dokumentach oraz to samo pole w zapytaniu. Dodano trzy negatywne scenariusze złożonego odczytu: niezatwierdzone zapytanie legacy, niezatwierdzony dokument v2 i brak informacji o zatwierdzeniu. Wszystkie odmawiają ujawnienia historii.

To **naprawa testów i pokrycia regresji**, bez osłabiania produkcyjnego guardu, zmiany schematu, reguł, aktywacji dual-read lub migracji. W izolowanym V8 na źródłach GitHub odtworzono wynik starych fixture'ów 5/9 PASS, po zmianie 12/12 PASS. Nie są to natywne testy Node ani Emulator. Kolejny gate: `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js` i `node tools/run-offline-tests.mjs` na pełnym checkoutcie, następnie Admin/Rules Emulator na fikcyjnych danych. Wymagania ręczne (backup, IAM, Auth/App Check, Rules deploy, zgodność starych klientów, rollback i odbiór operatora) pozostają bez zmian; **WP-07 PARTIAL**.

---

## WP-07 — historia tylko z potwierdzonych serwerowo snapshotów (2026-10-30)

Przygotowany odczyt Attempt v1/v2 przez Firestore SDK `getDocsFromServer` wymaga teraz `SnapshotMetadata.fromCache === false` **oraz** `hasPendingWrites === false` dla odpowiedzi QuerySnapshot i każdego dokumentu. Lokalna operacja zapisu może być widoczna w snapshotach zanim zostanie zatwierdzona przez serwer; nie wolno takiego rezultatu przedstawiać jako kompletnej historii synchronizowanej. Brak lub wadliwa wartość metadanych oznacza neutralną odmowę, bez używania częściowego wyniku w UI. Kontrola nie zastępuje Firestore Rules, transakcyjnego snapshotu, zabezpieczenia przed jednoczesnymi zmianami ani weryfikacji ownera.

Dopisano cztery regresje do `web/src/attempt-firestore-pages.test.js`: pending w liście uczniów, pending w legacy po pierwszym odczycie, pending pojedynczego dokumentu oraz brak metadanych. W adaptowanym V8 17/17 PASS, poprzedni kod 13/17 PASS; pełny natywny Node, Firebase Emulator, prawdziwe SDK, wdrożenie i dane produkcyjne nie były uruchamiane. Odczyt pozostaje **niepodłączony** do aktywnej aplikacji. Test i manualne bramki przed przełączeniem opisano w dokumentacji rozwoju. **WP-07 PARTIAL.**

---

## WP-07 — poprawna chronologia przy dual-read i create-only (2026-10-30)

Wymaganie Attempt v1 completedAt date-time jest walidowane przez wspólny, zależnościowo lekki parser RFC3339. Akceptowane są poprawne daty z jawnym offsetem oraz ułamkami sekund; niepoprawne dni (np. 30 lutego), lokalne czasy bez offsetu i nie-ISO tekst są odrzucane, bez samodzielnej naprawy starych rekordów. Nieaktywny dual-read używa porównania chwil UTC (również dla różnych stref i dokładności ułamkowej) przy porządkowaniu historii; operatorski backfill wymaga tej samej walidacji przed etapem zapisu. Dokładne dane uczniów i źródłowe koperty nie trafiają do logów ani klienta.

Nie zmieniono schematu Firestore, Room, reguł, uprawnień i produkcyjnego odczytu. Przygotowanie nie uruchamia migracji ani nie rozwiązuje problemu atomowego snapshotu. Przed aktywacją nadal obowiązują backup, audyt właścicieli, Firebase Admin/Rules Emulator, IAM, Auth/App Check, kompatybilność starszych klientów, plan rollback i ręczny odbiór. WP-07 PARTIAL.

---

## WP-07 — walidacja opakowania dokumentu w odczycie v1/v2 (2026-10-30)

Nieaktywny `reconcileAttemptHistoryDualRead` zanim zacznie odczytywać `doc.data`, `doc.id` lub `doc.path`, wymaga dokładnie dwóch własnych pól danych odpowiedniego typu dokumentu. Akceptuje zwykłe i `null`-prototypowe obiekty, odrzuca gettery, symbole i nadmiarowe pola, nie wywołując getterów. Dotyczy tylko czystego połączenia historii, bez migracji, dopuszczenia rankingu, zapisu v2, Rules i zmian schematu. Izolowane 17/17 testów V8 PASS; poprzednia wersja 15/17 (dwa wykryte błędy). Pełna natywna macierz, Rules/Admin Emulator oraz manualne backup/IAM/Auth/App Check/rollback wciąż niepotwierdzone. Nie mylić inspekcji deskryptorów z ochroną przed pułapkami JS Proxy. WP-07 PARTIAL.

## WP-07 — bezpieczne deskryptory w rekordach operatorskiego backfillu (2026-10-30)

`copyLegacyAttemptsCreateOnly` odmawia przetwarzania eksportu legacy i istniejących celów v2 zawierających JS accessor na polach wykorzystywanych do ustalenia tożsamości. Przed czytaniem wartości sprawdza deskryptory zewnętrznego wiersza, koperty i pól tożsamości; ta sama bramka obowiązuje przy każdym `getLegacy` przed zapisem. Dla źródła legacy wymagany jest dokładny zestaw pól `{id,data}` i zweryfikowany `Attempt v1`; dla już istniejącego v2 nadal wystarczy sprawdzenie potrzebnych do preflight pól `studentId/attemptId`, bez czytania reszty rekordu. Dopuszczony pozostaje zwykły rekord o prototypie `null`. Błąd jest neutralny i nie zwraca ścieżek ani danych dzieci.

Regresje w `create-only.test.mjs` sprawdzają gettery na `row.data`, `envelope.payload`, `studentId`, `rankingKey`, `existingV2.path` i świeżym `getLegacy`: mają zostać odrzucone **bez wywołania gettera**, także przy `write:true`. W adaptowanym V8 28/28 PASS; identyczne testy na starym kodzie 25/28 PASS, a trzy nowe scenariusze ujawniły problem. Brak natywnej pełnej suity Node, Firebase Emulator i wdrożenia. Inspekcja własnych deskryptorów **nie** jest zabezpieczeniem przed skutkami ubocznymi pułapek złośliwego `Proxy`; używaj zaufanego operatora i danych SDK. Brak transakcji wsadu i możliwość częściowego `doc.create` nie zmieniły się; nie uruchamiano migracji, nadal wymagane manualne zgody oraz audyt, backup i rollback. **WP-07 PARTIAL.**

---

## WP-07 — stabilna kopia wejścia dla uprzywilejowanego backfillu (2026-10-30)

`copyLegacyAttemptsCreateOnly` po weryfikacji pól odłącza głęboką kopię wszystkich źródeł jeszcze **przed pierwszym asynchronicznym wywołaniem** adaptera. W dalszych kontrolach porównuje świeżo pobrane dokumenty do niezmiennego dla przebiegu punktu odniesienia. Do `createV2` trafia nowa kopia z tego punktu, a nie referencja do `getLegacy` mogąca zmienić się po walidacji. Chroni to przed dwoma konkretnymi błędami: podmianą wyeksportowanego obiektu przez kod wywołujący i modyfikacją świeżego obiektu po jego sprawdzeniu, lecz **nie** przed zmianami rzeczywistego dokumentu Firestore po ostatnim odczycie. Wynik błędnego wsadu pozostaje neutralny i nie zawiera danych dzieci.

Trzy nowe regresje dodano do testów create-only: mutacja wejścia podczas `getLegacy`, mutacja zwróconego obiektu podczas `getV2` oraz legalne obiekty z prototypem `null`. W adaptowanym V8 24/24 PASS, dwie pierwsze na poprzednim kodzie FAIL; nie wykonano natywnego Node z pełnego checkoutu, prawdziwego Admin SDK ani emulatora. Nadal istnieje możliwość częściowego zapisu po pierwszym `doc.create`, więc procedura operatora musi przewidywać niezależny audyt i ręczny restart bez upsertu. Brak migracji danych rzeczywistych, klienta i produkcyjnego wdrożenia. WP-07 PARTIAL.

---

## WP-07 — kontrola całego wsadu create-only przed pierwszym zapisem (2026-10-30)

Dotychczas operator-only `copyLegacyAttemptsCreateOnly` sprawdzał i od razu zapisywał kolejne rekordy. Gdy drugi rekord okazywał się zmieniony, niepoprawny lub należał już do innego właściciela, pierwszy mógł być skopiowany mimo negatywnego wyniku całego przebiegu. Teraz `write:true` wymaga najpierw poprawnego preflight **wszystkich** `toCreate`: świeży odczyt źródła i porównanie z eksportem, identyfikacja ucznia, właściciel, pełna walidacja danych i `getV2(path) === null`. Dopiero potem jest możliwe pierwsze `createV2`; przed każdą operacją kontrole są ponawiane, a adapter nadal musi używać atomowego Firestore `doc.create` bez `set/update/upsert`.

Dwufazowy preflight ogranicza przypadki częściowego zapisu na skutek znanych problemów w dalszych pozycjach, lecz **nie zapewnia transakcji, snapshotu ani rollbacku**. Awaria lub zmiana pomiędzy drugą kontrolą i create, albo w środku drugiej fazy, może pozostawić część dokumentów v2. Retry wymaga osobnej inwentaryzacji, bo istniejące cele trafiają do review-only. Odczyty źródła, właściciela i celu są wykonywane do dwóch razy dla każdego kandydata; operator musi uwzględnić koszty i limit. Dane dzieci, prywatne answer keys i Sources nie są zwracane ani logowane.

Lokalnie wykonano 7/7 izolowanych scenariuszy Node.js 22.16.0 na odtworzonym module i atrapach zależności; 2/2 kontrole składni. Jedna regresja FAIL na poprzednim jednoetapowym algorytmie i PASS na nowym. Pięć nowych testów repozytorium czeka na pełny checkout i natywne uruchomienie. Nie wykonano rzeczywistej migracji, instalacji pakietów, Firebase Admin/Rules Emulator ani manualnych zatwierdzeń. WP-07 PARTIAL.

---

## WP-07 — podwójny odczyt profili rodziców przy inwentaryzacji v2 (2026-10-30)

Po wstępnej walidacji każdego unikalnego `students/{studentId}` adapter Admin zapamiętuje `exists`, `updateTime.seconds/nanoseconds` istniejącego profilu oraz `ownerUserId`. Po drugim strumieniu `attemptsV2` ponownie sprawdza każdego rodzica: zniknięcie, pojawienie się, modyfikacja lub zmiana właściciela powoduje odmowę całego raportu. Dla usuniętego rodzica brak `updateTime` jest poprawny; dla istniejącego wymagany jest poprawny serwerowy znacznik. Dodatkowy odczyt obciąża Firestore; raport nadal zawiera tylko anonimowe liczniki. **Nie jest to snapshot transakcyjny**; nie usuwa wyścigów między ostatnią kontrolą a odczytem count i nie upoważnia do migracji.

W odtworzonym podzbiorze Node.js 22.16.0 testy na atrapach SDK 15/15 PASS oraz kontrole składni 5/5 PASS; bez pełnego checkoutu, rzeczywistego Admin SDK/Emulator, instalacji pakietów czy audytu danych. Brak zapisu i włączenia w runtime. **WP-07 PARTIAL.**

---

## WP-07 — drugi strumien rewizji dokumentow v2 (2026-10-30)

Nieaktywny adapter operatorski `inspectAttemptV2AdminInventory({db})` czyta `collectionGroup('attemptsV2')` dwa razy. Pierwszy skan sprawdza rodzicow i zapamietuje w pamieci prywatne sciezki oraz `DocumentSnapshot.updateTime.seconds/nanoseconds`. Drugi skan musi zwrocic dokladnie te same sciezki, bez duplikatow, z identycznymi rewizjami. `count().get()` przed i po musi byc zgodny z liczba rekordow. Podmiana dokumentu przy stalej liczbie, edycja, urwany drugi strumien, brak lub nieprawidlowy `updateTime` powoduja neutralna odmowe bez przekazania identyfikatorow dzieci. Nie ma zapisu, usuwania ani produkcyjnego uruchomienia.

To nie jest atomowy Firestore snapshot: przy rownoczesnych zmianach moga istniec niewykryte wyscigi, a dwa skany oznaczaja dodatkowe koszty odczytu maksymalnie 20 000 rekordow. Mapy prywatnych sciezek sa chwilowe i nie wolno ich logowac. W prawdziwym Admin Emulator nalezy sprawdzic zmiane `updateTime`, podmiane sciezki przy stalym count, osierocony dokument, rownolegla operacje i timeout. Warunki manualne migracji/backup/Rules pozostaja bez zmian.

Rzeczywiscie wykonano 12/12 adaptowanych testow w JavaScript V8 z 5 blobow GitHub i 10/10 dodatkowych prob; nie bylo natywnego pelnego Node, SDK, Firebase Emulator, `npm ci`, produkcji ani migracji. **WP-07 PARTIAL.**

---

## Przygotowany adapter odczytu Firestore Admin — bez aktywacji (2026-10-30)

`tools/attempt-backfill/admin-v2-inventory.mjs` udostepnia `inspectAttemptV2AdminInventory({db})`. `db` to **juz uwierzytelniona przez operatora** instancja Firestore Admin SDK; modul nie pobiera kluczy, nie tworzy aplikacji Firebase, nie wykonuje operacji przy imporcie, nie zawiera CLI ani migracji. Wolno go uzyc w przyszlym kontrolowanym srodowisku (po manualnych zgodach) i tylko do prywatnego raportu agregatow. Nie importowac do Android/WWW/PWA ani nie pakowac do klienta.

Adapter wykorzystuje niefiltrowane `db.collectionGroup('attemptsV2')`: `query.count().get()` przed odczytem, `query.stream()` do enumeracji **takze pod nieistniejacymi rodzicami** oraz powtorzone `query.count().get()` po walidacji. Dla kazdego profilu `db.doc('students/' + studentId).get()` jest pobierane i oceniane przez istniejacy audytor; brak rodzica lub zmiana wlasciciela trafia do anonimowych licznikow. Adapter odrzuca niepelny stream, brak strumienia async, blad rodzica, niespojne sciezki, nieprawidlowe dane, licznik niebedacy nieujemna liczba calkowita, roznice z liczba zeskanowanych rekordow oraz ponad 20 000 pozycji. Kazdy blad dostaje neutralny kod `attempt/v2-admin-inventory-incomplete`, bez wyjscia z ID/sekretami lub czesciowa historia. Nie ma wywolan `set/update/delete/create`.

**Count przed/po nie jest transakcyjnym snapshotem.** Zmiana dokumentu bez zmiany liczby wpisow albo jednoczesne usuniecie i dodanie moga przejsc niewykryte. Takze wynik `reviewRequired:false` nie jest dowodem zgody na migracje. Konieczne sa niezalezne kontrole operatora, backup i synchronizacja zmian, konfiguracja IAM, a przed wdrozeniem testy prawdziwego Admin SDK i obu emulatorow na fikcyjnych profilach (w tym usuniety rodzic i wspolny attemptId dwoch uczniow).

Wykonano 9/9 lokalnych testow Node 22 na atrapach i 2/2 kontrole skladni; nie wykonano rzeczywistego Admin SDK, Firebase Emulator, `npm ci`, testow calego repo, danych live, migracji ani deployu. Test jest dolaczony do siodmej suity offline runnera, ktorej nie uruchomiono. GitHub Actions pominieto z powodu limitu. **WP-07 PARTIAL.**

---

## Planowany audyt osieroconych dokumentów v2 — bez wykonywania migracji (2026-10-30)

`tools/attempt-backfill/audit-v2-parents.mjs` eksportuje `auditVersionedAttemptParents({scanAllV2,getStudent})`. To operator-only biblioteka **read-only**, nie CLI i nie element aplikacji WWW. `scanAllV2()` musi zwrócić asynchroniczny strumień wszystkich dokumentów `attemptsV2` uzyskany z prywatnego **Admin SDK collectionGroup**, także tych, których rodzic `students/{studentId}` został usunięty. Nie filtrować po istniejących uczniach ani właścicielu: to ukrywa osierocone lub nieprawidłowo przypisane dokumenty. Każda pozycja ma postać `{path,data:{ownerUserId,payload:{studentId,attemptId,...}}}`. `getStudent(studentId)` musi odczytać dokument `{id,data:{studentId,ownerUserId,...}}` albo potwierdzić brak przez `null`. Adapter Admin i poświadczenia **nie** są implementowane w tym podpakiecie.

Wynik to wyłącznie `{scanned,linked,missingStudent,ownerMismatch,reviewRequired}`. Nie udostępnia ID, ścieżek, surowej historii ani prywatnych danych dzieci. Powtórzone ścieżki, wadliwe ID, nieodczytywalne pola, wyjątek skanera lub lookup, nieprawidłowa koperta albo ponad 20 000 wyników odrzucają **całość**, bez raportu częściowego i bez zmian danych. Cache rodziców obowiązuje tylko podczas jednego wywołania. Obowiązuje ręczny przegląd dodatnich `missingStudent` i `ownerMismatch` oraz weryfikacja źródłowych dokumentów poza publiczną diagnostyką. Wyzerowane liczniki **nie dowodzą**, że SDK faktycznie wyliczył wszystkie dokumenty, ani że rodzice nie zmienili się podczas wielokrotnego odczytu. Trzeba osobno potwierdzić kompletność, stan backupu i spójność w czasie przed jakąkolwiek decyzją o migracji.

Test: `node --test tools/attempt-backfill/audit-v2-parents.test.mjs` (8 scenariuszy syntetycznych). Lokalny Node 22.16.0 na odtworzonych plikach: 8/8 PASS, kontrole składni modułu/testu 2/2 PASS. Nie wykonano Admin SDK, Rules Emulator, `npm ci`, pełnej macierzy offline, rzeczywistego backupu, wdrożenia, odczytu produkcyjnego, v2 write ani kasowania. Bez zatwierdzonych bramek manualnych nie korzystać z wyników do aktywacji v2. WP-07 PARTIAL.

---

## Walidacja punktacji przed create-only backfill (2026-10-30)

**WP-07 PARTIAL — biblioteka nadal nieaktywna produkcyjnie.** `tools/attempt-backfill/create-only.mjs` używa teraz tej samej funkcji `isCoherentAttemptScore` co przygotowany odczyt v1/v2. Przed zwróceniem wyniku dry-run i przed każdym ewentualnym `doc.create` odrzuca rekordy ze sprzecznym `totalPoints/maxPoints/percentage`, zerowym maksimum lub punktami większymi od maksimum. Dopuszcza archiwalne zaokrąglenie do całych procentów (tolerancja 0.500001 p.p.) i ujemne punkty po karach tylko przy 0%. Żadna próba nie jest automatycznie korygowana, usuwana ani nadpisywana; błąd pozostaje neutralny, bez identyfikatorów dzieci. Także niepoprawny pojedynczy rekord zatrzymuje preflight danego wsadu. Pozostałe wymagania `doc.create`, owner check i czterech zgód operatora nie zmieniły się.

**Faktycznie sprawdzono:** lokalnie odtworzone dokładne bloby istniejących helperów i nowego modułu (Git blob SHA zgodny z GitHub), Node.js 22.16.0: 16/16 testów `tools/attempt-backfill/create-only.test.mjs` PASS, w tym trzy nowe regresje. Na poprzedniej implementacji dwie nowe regresje FAIL, po poprawce PASS. Kontrola składni modułu i testu PASS. To odizolowany podzbiór repozytorium, **nie** pełny checkout ani Firebase Emulator; nie przeprowadzono backfillu, nie użyto produkcyjnych danych i nie uruchamiano GitHub Actions.

**Gate przed użyciem:** pełna macierz `node tools/run-offline-tests.mjs`, zaufany `backend/package-lock.json` i kontrolowane `npm ci`, Rules/Admin Emulator, prywatny backup, audyt właścicieli i osieroconych v2, wdrożenie reguł, autoryzacja operatora, zgodność starszych klientów, plan rollback oraz manualne Auth/App Check/IAM/billing/TTL/monitoring i odbiór Android/WWW. Żadnej migracji live przed tymi evidence.

---

## Integralność procentu przed przyszłym dual-read (2026-10-30)

Biblioteczny reconciler `web/src/attempt-dual-read.js` stosuje `isCoherentAttemptScore` do **każdego** rekordowego `Attempt v1` ze starego i wersjonowanego magazynu. Sprawdza skończone `totalPoints/maxPoints/percentage`, dodatnie maksimum, wynik nie większy od maksimum oraz procent odpowiadający `clamp(total/max * 100, 0..100)` z tolerancją 0.500001 dla zaokrąglonych starszych wpisów. Ujemny wynik po karach pozostaje dopuszczalny wyłącznie przy 0%. Zerowe maksimum nie daje weryfikowalnego procentu i wymaga ręcznego przeglądu. Nie wymuszamy `startPoints + earnedPoints = totalPoints`, ponieważ historyczne zasady punktacji konkursów mogą mieć odmienną semantykę.

Błąd integralności powoduje odmowę **całego** odczytu, bez używania częściowej historii, zapisu, korekty ani usuwania. `Attempt v1`, schemat Firestore, Room i aktywna ścieżka `web/src/firebase.js` nie zmieniają się. Pełna suita offline, SDK i Rules Emulator oraz manualne bramki uruchomienia nadal nie zostały wykonane; **WP-07 PARTIAL**.

---

## Skomponowany odczyt po walidacji — nadal wyłączony w runtime (2026-10-30)

`web/src/attempt-validated-read.js` udostępnia `collectValidatedOwnerAttemptHistory({db,sdk,ownerUid,sessionIsCurrent,pageSize})`. Ten moduł jest **wyłącznie bibliotecznym, nieaktywnym przygotowaniem**: nie jest importowany w `firebase.js`, nie wykonuje zapisów i nie uruchamia migracji. `ownerUid` musi pochodzić z aktualnie uwierzytelnionej sesji; `sessionIsCurrent` ma weryfikować ten sam przechwycony **obiekt** użytkownika Auth (także przy ponownym logowaniu na ten sam UID), nie tylko tekst UID. Funkcja wiąże istniejący adapter `prepareOwnerAttemptSdkPageReaders` z kompletnym odczytem `collectCompleteOwnerAttemptSnapshots` i walidacją `reconcileAttemptHistoryDualRead`. Surowe snapshoty nie są zwracane do callera; wynik zawiera wyłącznie zweryfikowane `Attempt v1` i liczniki `legacyOnly/versionedOnly/mirrored`. Odrzucenie danych, błędy SDK i konflikt v1/v2 są neutralne; wylogowanie/zamiana obiektu sesji zgłasza `session/changed`. Kod nie dotyka istniejącej lokalnej historii; przyszła integracja musi ją zachować przy niepowodzeniu.

Regresje: `web/src/attempt-validated-read.test.js` — 8 scenariuszy, w tym zgodny backfill, dwa profile z tym samym ID, sprzeczna punktacja, prywatne klucze, fałszywy ranking, stronicowanie, zmiana sesji, cache i błąd dostawcy. **8/8 PASS w adaptowanym V8 na blobach branch GitHub**, nie natywny Node ani Rules Emulator. Pełny checkout pozostaje niedostępny z powodu DNS; testy Node, `node tools/run-offline-tests.mjs`, SDK/Rules/Admin Emulator, `npm ci`, przeglądarka i Android nie zostały uruchomione. Bez nowych pakietów/lockfile.

**Zakaz aktywacji do czasu ręcznego odbioru:** snapshot backup i audyt osieroconych v2, sprawdzone Rules+App Check i ich deploy, pomiary indeksów/performance, współbieżność stron, IAM/billing/TTL/monitoring, Auth, zgodność starszych klientów oraz rollback. Odczyt z wielu zapytań nie jest transakcyjnym snapshotem: jednoczesne zapisy/usunięcia nadal wymagają strategii spójności. Produkcyjny v2-write i create-only backfill wymagają osobnego zatwierdzenia. **WP-07 PARTIAL.**

---

## Firestore SDK adapter stronicowania — tylko przygotowanie (2026-10-30)

`web/src/attempt-firestore-pages.js` udostępnia `prepareOwnerAttemptSdkPageReaders({db,sdk,ownerUid,sessionIsCurrent,pageSize=100})`. **Nie jest importowany przez runtime WWW** i nic nie wdraża. Parametr `sdk` to zestaw już istniejących funkcji `firebase/firestore`: `collection, where, query, documentId, orderBy, limit, startAfter, getDocsFromServer` (bez nowych zależności). `sessionIsCurrent` **musi** porównywać ten sam obiekt użytkownika Firebase Auth sprzed odczytu, nie tylko UID; `ownerUid` musi pochodzić z tej sesji, nie z formularza. Wynik to dwa callbacki `fetchLegacyPage` i `fetchVersionedPage` kompatybilne z `collectCompleteOwnerAttemptSnapshots`. Oba zwracają **surowe prywatne** koperty wyłącznie do następującego po nich `reconcileAttemptHistoryDualRead({ownerUid,legacyDocuments,versionedDocuments})`. Nie wolno przekazywać ich bezpośrednio do UI, eksportu, diagnostyki ani logów.

Przygotowanie czytników pobiera z **serwera** maksymalnie 201 właścicielskich profili `students` i odmawia przy >200; odrzuca niezgodny `studentId`, właściciela lub ścieżkę. Starszą historię czyta tylko po `ownerUserId == uid`, nowszą wyłącznie wewnątrz podkolekcji zweryfikowanych uczniów, również z filtrem właściciela. Każda strona jest uporządkowana po `documentId()`; `limit(pageSize+1)` (domyślnie 101, maksymalny `pageSize=200`) daje prawdziwy sentinel, a kursor jest jednorazowym nieodtwarzalnym tokenem tej sesji. Puste kolekcje uczniów są pomijane; limit 100 stron i 10 000 rekordów na źródło egzekwuje dotychczasowy koordynator. Każdy niepełny/nieprawidłowy wynik, dokument z obcego konta, błąd SDK, brak potwierdzenia serwera (`metadata.fromCache`) albo zmiana sesji kończy odczyt neutralnym błędem bez danych.

**Ograniczenia:** osierocone rekordy v2 pod usuniętym dokumentem ucznia nie będą odkryte przy wyliczaniu bieżących profili; przed aktywacją wymagany jest osobny audyt osieroconych danych i polityki kasowania. Także stronicowanie wielu zapytań nie jest jednym transakcyjnym snapshotem Firestore; zmiany podczas odczytu mogą powodować niepełność mimo poprawnych sentinelów. Limit 200 profili i limit 100 stron są celowo fail-closed, nie pretekstem do pominięcia wyników. Reguły, indeksy i rzeczywista wydajność zapytań muszą być sprawdzone w Rules/Admin Emulator, w tym przypadek równoległego dopisania i usunięcia. Bez zatwierdzonego backupu, wdrożonych reguł, pilotażu create-only, Auth/App Check i strategii obsługi starszych klientów nie podłączać do `firebase.js` ani nie uruchamiać v2-write.

Kontrola: `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js` oraz `node --check` dwóch nowych plików, potem pełna macierz `node tools/run-offline-tests.mjs` i Firebase Rules/Admin Emulator. **Wykonano 24/24 natywne testy Node 22 PASS (13 adapter, 11 koordynator) i 2/2 kontrole składni** w odtworzonym podzbiorze o SHA zgodnym z GitHub; nie wykonano pełnego checkoutu, emulatorów, live SDK, `npm ci`, Android/WWW, produkcji ani migracji danych. **WP-07 PARTIAL.**

---

## Przygotowany odczyt stronicowany obu magazynów, bez SDK i aktywacji (2026-10-29)

`web/src/attempt-snapshot-pages.js` udostępnia `collectCompleteOwnerAttemptSnapshots({ownerUid,sessionIsCurrent,fetchLegacyPage,fetchVersionedPage})`. To **tylko koordynator pobierania**, nie adapter Firestore, bez zapisu lub usuwania. Nie jest importowany przez `firebase.js` i NIE włącza odczytu v2. Każdy callback `fetch*Page({ownerUid,cursor})` musi zwracać zwykłą kopertę `{rows,hasMore,cursor?}`, przy czym `rows` dla legacy mają format `[{id,data}]`, a dla v2 `[{path,data}]`. Gdy `hasMore:true`, wymagane są niepusta strona i nowy kursor. Cursory mogą być obiektami DocumentSnapshot tylko w zaufanym adapterze SDK.

Limit bezpieczeństwa: maksymalnie 100 stron na źródło, 500 pozycji na stronę i 10 000 pozycji łącznie na źródło. Brak pozytywnego zakończenia **obu** źródeł, błąd sieci/indeksu/reguł, powtórzony kursor, niepoprawna koperta lub zmiana sesji odrzuca całe pobranie; częściowa historia nie jest zwracana. `sessionIsCurrent` musi porównywać aktualny obiekt użytkownika Firebase z tym uchwyconym na początku, **nie tylko UID**. Helper nie loguje identyfikatorów ani błędów SDK. `attempt/snapshot-incomplete` i `session/changed` nie powinny prowadzić do zastąpienia cache pustą listą.

**Obowiązki przyszłego adaptera:** każde zapytanie legacy musi zawężać `ownerUserId == ownerUid`; v2 należy pobierać tylko spod potwierdzonych dokumentów uczniów należących do tego samego rodzica, z regułami Firestore i App Check. Kompletność deklaruje adapter — sam helper nie może wykryć kłamliwego `hasMore:false`, podmienionego właściciela ani współbieżnej zmiany danych między stronami. Snapshoty są **niezaufanymi danymi wejściowymi**; przed jakimkolwiek wyświetleniem należy przekazać kompletne `legacyDocuments` i `versionedDocuments` do `reconcileAttemptHistoryDualRead({ownerUid,...})`. Jej błąd musi zachować lokalną historię. Nie wolno przekazywać surowych snapshotów do UI, logów ani publicznego eksportu.

Test: `node --test web/src/attempt-snapshot-pages.test.js`. W izolowanym podzbiorze Node 22.16.0 **11/11 PASS**, kontrole składni **2/2 PASS**; pliki zgodne z SHA GitHub. Pełne testy offline, Firebase SDK/Rules Emulator i Vite nie zostały wykonane. Przed podłączeniem adaptera obowiązuje manualny backup, wdrożenie reguł i autoryzacja pilotażu z poprzednich sekcji. Migracji danych i v2-write nadal nie uruchomiono. **WP-07 PARTIAL.**

---

## Biblioteczne scalenie dual-read bez aktywacji klientów (2026-10-29)

Nowy moduł `web/src/attempt-dual-read.js` udostępnia czystą funkcję `reconcileAttemptHistoryDualRead({ownerUid, legacyDocuments, versionedDocuments})`. **Nie wysyła zapytań, nie zapisuje dokumentów, nie usuwa rekordów i nie jest jeszcze wywoływany przez WWW/PWA.** Caller musi wcześniej autoryzować odczyt dla jednego konta i dostarczyć **kompletne** snapshoty z `attempts/{attemptId}` (format `[{id,data}]`) oraz `students/{studentId}/attemptsV2/{attemptId}` (format `[{path,data}]`). Nie wolno używać niepełnego stronicowania jako pełnej historii ani uruchamiać odczytu v2 przed zatwierdzeniem reguł i testem emulatorowym.

Helper wymaga dokładnej allowlisty `Attempt v1`, `RankingCompatibilityKey v1` i koperty `{ownerUserId,payload}`; odrzuca prywatne odpowiedzi, nadmiarowe pola, niezgodne właścicielstwo, niepoprawne ścieżki, getter/proxy, klientowe `rankingEligible:true` i duplikaty w pojedynczym magazynie. Rekordy identyfikuje parą `(studentId,attemptId)`: dwa różne profile mogą mieć to samo `attemptId`. Identyczna kopia legacy/v2 daje jeden rekord i licznik `mirrored`; jakakolwiek różnica w punktacji, metadanych lub rankingu kończy całą operację neutralnym błędem `attempt/dual-read-review-required`. Nic nie jest automatycznie wybierane, poprawiane ani kasowane; caller musi zachować lokalną historię. Zwracane poprawne rekordy są nowymi płaskimi obiektami bez dodatkowych pól; wejście pozostaje nietknięte. Limit wynosi 10 000 dokumentów na źródło — przekroczenie wymaga osobnej strategii pełnego odczytu, a nie ucięcia wyniku.

Testy regresyjne: `node --test web/src/attempt-dual-read.test.js`; wykonywane także przez istniejącą ósmą suitę offline (`web/src/*.test.js`) na **pełnym** checkoutcie. W tym podpakiecie 13/13 testów Node 22.16.0 PASS i 2 kontrole składni PASS w odtworzonym podzbiorze o blob SHA zgodnym z GitHub. Nie wykonano Firebase Emulator, SDK, pełnego offline runnera, npm, Gradle, prawdziwych kont ani deployu. **WP-07 PARTIAL.** Przed podłączeniem w `web/src/firebase.js` potrzebne są zatwierdzone reguły, działający indeks/odczyt v2, obsługa sesji użytkownika, rollback i zgodność starych klientów. Bez v2-write i bez produkcyjnego backfillu.

---

# WP-07 — przygotowanie bezkolizyjnego magazynu historii Attempt (v2)

**Status: PARTIAL / przygotowanie, nie migracja produkcyjna.** Bieżący klient WWW nadal zapisuje i odczytuje z `attempts/{attemptId}`. Android nadal korzysta z Room. Ani aplikacja, ani backend nie zostały automatycznie przełączone; nie ma deployu reguł.

## Niezmienny kontrakt i nowa ścieżka persystencji

- Legacy: `attempts/{attemptId}` — pozostaje w pełni czytelne dla uprawnionego właściciela; obecna blokada nie pozwala zmienić `payload.studentId` w istniejącym dokumencie.
- Przygotowany magazyn v2: `students/{studentId}/attemptsV2/{attemptId}`. Jedno `attemptId` może wystąpić u kilku uczniów tego samego rodzica, ponieważ ścieżki są rozłączne.
- Envelope pozostaje `{ownerUserId, payload: Attempt v1}`, a `payload.schemaVersion = '1.0'`. **Wersjonowana jest ścieżka składowania, nie kontrakt wyniku.** Przyszła niekompatybilna zmiana samego payloadu wymaga odrębnego schematu.
- Reguły dla v2 sprawdzają właściciela dokumentu rodzica, zgodność studentId z segmentem ścieżki, attemptId z identyfikatorem dokumentu i niezmienność ucznia przy aktualizacji. Klient nie może nadać `rankingEligible: true`, a wcześniej zatwierdzonego wyniku nie może przepisywać. Prywatny answer key i Sources/PDF pozostają niedostępne.

## Bezpieczny preflight bez zapisu

`web/src/attempt-storage-v2.js` dostarcza czystą funkcję `versionedAttemptDocumentSegments` i `planLegacyAttemptBackfill` dla przygotowania przyszłej migracji. Planner przyjmuje **wyłącznie prywatne, lokalne** snapshoty jednego właściciela:

- `legacyDocuments`: `[{ id, data: { ownerUserId, payload } }]`,
- `existingV2Documents`: `[{ path, data: { ownerUserId, payload } }]`,
- `ownerUid`: identyfikator właściciela z autoryzowanego kontekstu.

Wynik `{ toCreate, needsReview }` zawiera tylko identyfikator źródła i ścieżkę docelową. Istniejący v2 **zawsze** wymaga sprawdzenia, nawet jeśli ID pasuje: nie zakładamy równości punktacji lub wiarygodności. Mieszani właściciele, niezgodność ID, zduplikowane ID legacy, niebezpieczne segmenty, wadliwe gettery i niepewne dane zatrzymują preflight neutralnym błędem. Funkcja nie wykonuje zapytań, zapisów, kasowania ani logowania payloadów. Nie wolno wrzucać eksportu uczniów do repo ani do publicznych raportów.

## Kolejne etapy — wymagają osobnego WP i evidence

1. Na pełnym checkoutcie uruchomić natywne testy Node, statyczny model bezpieczeństwa i Firebase Rules Emulator z dwoma fikcyjnymi uczniami jednego konta, takim samym `attemptId`, kontem obcym, wylogowaniem, próbą rankingu, konfliktem zapisu i usunięcia. Zatwierdzić przegląd reguł; potem ręcznie wdrożyć nowe Rules **przed** włączeniem v2 w kliencie. Sam merge nie wdraża Rules.
2. Zrobić prywatny snapshot/backup i audyt rozmiaru historii, konfliktów i kont z pending. **Nie odzyskamy automatycznie drugiego rekordu, jeśli stary dokument został już nadpisany**; trzeba zachować lokalne pending i zbadać kopie.
3. Przygotować zaufany, idempotentny **create-only** backfill z legacy do v2, weryfikujący przynależność dokumentu i pozostawiający oba rekordy. Obcy lub istniejący target oznaczyć do przeglądu, nigdy cicho nadpisać. Udokumentować liczbę skopiowanych, pominiętych i niepewnych rekordów bez ich danych osobowych.
4. Następnie w osobnym, przetestowanym wdrożeniu WWW/Android uruchomić dual-read i deduplikację po `(studentId, attemptId)`, bez obniżenia punktacji. V2-write dopiero po deployu Rules, weryfikacji starych klientów i obsłudze lokalnych pending. Starsze klienty wciąż używają legacy; dopóki są obsługiwane, odczyt legacy musi pozostać dostępny.
5. Zweryfikować przywracanie, synchronizację dwóch urządzeń, migrację profili i idempotentne ponowienie w kontrolowanym projekcie Firebase. **Rollback:** wyłączyć przełącznik v2-write, utrzymać dual-read, zachować oba zbiory; żadnych automatycznych usunięć legacy.

## Kontrole

Na pełnym checkoutcie (Node >=22):

```sh
node --test web/src/attempt-identity.test.js web/src/attempt-storage-v2.test.js
node --test tests/security-model.static.test.cjs
node tools/run-offline-tests.mjs
npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'
```

W ograniczonym środowisku bez pełnego checkoutu uruchomiono jedynie izolowane testy nowego helpera w natywnym Node 22.16.0 (**8/8 PASS**) i sprawdzenie składni. **Nie wykonano** Firebase Emulator, całej macierzy offline, instalacji npm, Gradle, przeglądarki ani testów rzeczywistych kont. GitHub Actions celowo pominięto z powodu limitu. Brak potwierdzenia produkcyjnych reguł, autoryzacji/App Check i migracji danych. WP-07 pozostaje PARTIAL.

---

## Przygotowana biblioteka create-only (2026-10-29; bez migracji live)

`tools/attempt-backfill/create-only.mjs` eksportuje `copyLegacyAttemptsCreateOnly`. To **biblioteka dla uprawnionego operatora**, nie CLI ani kod klienta. Import nie uruchamia SDK, połączeń lub zapisów. Domyślnie `write=false`: przeprowadza prywatny preflight i zwraca tylko liczniki `planned`, `needsReview`, `created=0`, `dryRun=true`; nie zwraca danych dzieci ani treści prób.

Przed jakimkolwiek zapisem niezbędne są osobno rzeczywisty backup, testy Rules Emulator, wdrożenie zweryfikowanych Rules i autoryzacja operatora. Parametr `approvals` z polami `backupReviewed`, `rulesEmulatorPassed`, `rulesDeployed`, `operatorAuthorized` ustawionymi na `true` to **deklaracje wywołującego, a nie automatycznie zweryfikowane evidence**. Kod tego PR ich nie potwierdza. Jeśli istnieje choć jeden target v2 do ręcznego przeglądu, cały tryb zapisu zatrzymuje się.

Adapter zaufanego Firestore Admin musi oferować `getLegacy(id)` (wynik `{id,data}`), `getV2(path)` (`null` tylko przy potwierdzonym braku), `getStudentOwner(studentId)` (ownerUserId ze świeżo odczytanego dokumentu ucznia) i `createV2(path,data)` (wyłącznie atomowe `DocumentReference.create`, zwracające `true` po sukcesie). Nigdy `set`, `update`, `upsert` ani ścieżki klientowe. Konieczne jest ograniczenie operacji do jednego zweryfikowanego ownerUid. Admin SDK omija Security Rules — kontrola właściciela ucznia jest więc powtórzona po stronie operatora.

Każdy źródłowy rekord jest ponownie odczytywany i porównywany z preflightem przed zapisem. Niedozwolone dodatkowe pola (w tym prywatne odpowiedzi), zmiana źródła, nieistniejący lub obcy uczeń, podejrzana ścieżka, istniejący target, brak pewności adaptera i konflikt `create` kończą się neutralnym błędem bez ujawniania identyfikatorów. Po błędzie nie ma automatycznego retry. Może istnieć **częściowo ukończona kopia** wcześniejszych rekordów: przed wznowieniem obowiązkowy nowy snapshot i ręczny przegląd v2. Stare rekordy pozostają nietknięte. Ani backfillu, ani deployu w tym WP nie wykonano.

Kontrola: `node --test tools/attempt-backfill/create-only.test.mjs` (13 testów na syntetycznych danych) oraz, dopiero na pełnym checkoutcie, `node tools/run-offline-tests.mjs` i Firebase Rules/Admin Emulator. W całym tym podpakiecie nie było dostępu do produkcyjnych danych dzieci, Firebase SDK ani projektu live. Przed uruchomieniem adaptera na rzeczywistym projekcie wymagana jest osobna ręczna recenzja kontraktów, reguł i backupu.
