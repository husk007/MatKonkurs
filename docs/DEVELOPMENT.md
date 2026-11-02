## WP-07 — wejście koordynatora odczytu Attempt bez getterów (2026-11-02)

Na kompletnym checkoutcie (Node >= 22) uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-snapshot-total-budget.test.js web/src/attempt-snapshot-input.test.js` oraz `node tools/run-offline-tests.mjs`. Nowe regresje sprawdzają wstrzyknięcie getterów do argumentów `ownerUid`, `sessionIsCurrent`, callbacków SDK i limitu stron: nie wolno ich wykonać ani ujawnić ich wyjątków. Sprawdzają też własne deskryptory, zamrożone/null-prototype opcje, `undefined` przy opcjonalnym limicie i revoked Proxy. W tym cyklu wykonano 26/26 scenariuszy adaptowanych do V8 na pobranych źródłach; pełnego `node --test`, emulatora ani `npm ci` nie uruchomiono (DNS/lockfile). Browser Proxy nie daje ochrony przed samą refleksją. `attemptsV2` pozostaje nieaktywny.

---

## WP-07 — kumulacyjny budżet tekstu przy dual-read (2026-11-02)

Na pełnym checkoutcie uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-snapshot-total-budget.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowy test weryfikuje przekroczenie 32 Mi jednostek UTF-16 dopiero przez sumę stron obu źródeł, przekroczenie przez wiele stron jednego źródła oraz prawidłowe działanie poniżej limitu. Limit liczy tekst wszystkich zagnieżdżonych pól podczas tworzenia kopii danych SDK; nie resetuje się między kolekcjami.

Wykonane w tym pakiecie: Node.js 22.16.0, lokalny izolowany podzbiór źródła i testu z GitHub potwierdzony przez identyczne Git blob SHA; przed poprawką 2/3 nowych regresji FAIL, po poprawce **20/20 natywnych testów PASS** (17 dotychczasowych + 3 nowe), `node --check` zmienionego modułu PASS. To nie jest pełny checkout, test żywego SDK ani emulator. Cała macierz offline, `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle, E2E, deploy i Actions (limit) nie były uruchomione. Mechanizm dual-read pozostaje przygotowany, nieaktywny. Brak zmian Android, Room, Rules, kontraktów, zależności i danych; nadal wymagane manualne bramki WP-07.

---

## WP-07 — spójny w pamięci obraz dwóch źródeł Attempt (2026-11-02)

Pełny checkout, Node >=22: `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-dual-read.test.js`, następnie `node tools/run-offline-tests.mjs`. Koordynator dual-read odłącza od adaptera każdą zwróconą stronę przed następnym await. Testy weryfikują mutację danych legacy przez callback odczytu v2, mutację po zwróceniu v2, gettery, indeksy tablicy, dziury i cykle. Zmiany w tym WP nie uruchamiają jeszcze dual-read w aktywnej WWW. Rzeczywisty Node, Firebase Emulator, npm ci i manualne testy są niewykonane; tylko izolowane scenariusze V8. Nie uruchamiaj Actions do czasu przywrócenia limitu.

---

## WP-07 — regresje deskryptorów odpowiedzi jobs.claim (2026-11-02)

Na pełnym repo z Node >=22 uruchom:
```sh
node --test backend/test/lease-probe.test.mjs backend/test/claim-state.test.mjs backend/test/lease-port-descriptor.test.mjs backend/test/claim-envelope-own-data.test.mjs
node tools/run-offline-tests.mjs
```
Nowe przypadki sprawdzają zwykły/null-prototype/frozen claim, odmowę bez uruchomienia getterów/pułapek Proxy, revoked Proxy, ukryte deskryptory i klasy oraz konserwatywny retry hint. Dwa stare testy, które wcześniej dopuszczały getter zwracający poprawne dane, teraz wymagają odmowy. Faktycznie uruchomiono tylko **29/29 natywnych testów** na zweryfikowanym izolowanym podzbiorze GitHub i pięć `node --check` (PASS). Brak pełnego checkoutu/DNS, npm lock/ci, emulatora, Android/WWW, manualnego evidence, Actions i deployu.

---

## WP-07 — testowanie częściowych wyników w PDF (2026-11-02)

W kompletnym checkoutcie z Node >=22 uruchom: node --test web/src/print.test.js web/src/answer-review.test.js, a następnie node tools/run-offline-tests.mjs. Sprawdź w realnej WWW aktywne podejście, częściowo poprawną odpowiedź opisową, wynik błędny, wynik pełny, pominięcie i PDF. W sesji opisowej partialCount nie jest częścią wrongCount, inaczej niż przy starszych wynikach bez tego pola.

W bieżącym pakiecie wykonano 12/12 izolowanych kontroli V8 na przekształconym źródle print.js z atrapą renderVisual. Nie jest to natywne node --test ani prawdziwa przeglądarka. Natywne testy zostały dodane, ale nie wykonane. Brak pełnego checkoutu, ośmioetapowej macierzy, backendowego lockfile/npm ci, Firebase Emulator, Gradle, manualnego PDF/deployu i Actions (limit). WP-07 PARTIAL.

---

## WP-07 — lokalna regresja własnego portu lease (2026-11-02)

W backendzie `jobs.isActive` musi być własną metodą danych zwykłego, zaufanego portu Admin SDK, a nie getterem/Proxy. Testy Node >=22:

```sh
node --test backend/test/lease-probe.test.mjs backend/test/claim-state.test.mjs backend/test/lease-port-descriptor.test.mjs
node tools/run-offline-tests.mjs
```

Faktycznie uruchomiono jedynie pierwszą komendę w **izolowanym zestawie bajtowo zgodnym z GitHub**: 23/23 PASS; `node --check` modułu i nowego testu 2/2 PASS. Stary kod oblał 3/5 nowych testów. Nie uruchomiono całej macierzy, `npm ci`, Firebase Emulator, Gradle, przeglądarki, live Firebase/Gemini ani Actions (limit). Przed wdrożeniem obowiązują nadal przegląd `backend/package-lock.json`, ręczne bramki i osobny audyt historycznych dostępów Firestore; WP-07 PARTIAL.

---

## WP-07 — regresja kanonicznych pseudonimów NFC w WWW/PWA (2026-11-02)

Na pełnym checkoutcie z Node >=22 uruchom:
```bash
node --test web/src/student-display-name.test.js web/src/student-display-name-invisible.test.js web/src/student-display-name-nfc.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js
node tools/run-offline-tests.mjs
```
Nowa suita sprawdza równoważność kanoniczną `Zo\u0301sia` / `Zósia`, brak niepożądanej normalizacji kompatybilnościowej, zachowanie poprzedniego limitu 80 UTF-16, emoji i dotychczasowych odmów oraz identyczną wartość zapisu przy tworzeniu i zmianie pseudonimu.

**Uruchomiono faktycznie:** Node.js 22.16.0 na izolowanym lokalnym podzbiorze `student-display-name.js`, `student-profile-write.js` i czterech plików testowych: **22/22 PASS**; `node --check` nowego testu i zmienionego helpera **2/2 PASS**. Niezmienione źródła i stare testy odtworzono bajtowo zgodnie z SHA blobów `main`, a zmieniony helper (`2aaa8b56b24c4f942b142aadd4364f28c9959618`) i nowy test (`65f7e7052ec549997522d1cc60fa31c7b669b0f3`) odpowiadają SHA opublikowanym na gałęzi. **Nie uruchomiono** `student-profile-wiring.test.js`, całego checkoutu, ośmiu etapów offline, `npm ci`, emulatorów, Gradle, browser E2E ani Actions (limit). Ręczne evidence Androida/starszych WWW, istniejących pseudonimów, dwóch kont i UX offline nadal wymagane. WP-07 PARTIAL.

---
## WP-07 — regresje niewidocznych Unicode w pseudonimach (2026-11-02)

Na pełnym repo i Node.js >= 22 uruchom `node --test web/src/student-display-name.test.js web/src/student-display-name-invisible.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js`, potem `node tools/run-offline-tests.mjs`. Nowy test obejmuje soft hyphen, grapheme joiner, znaczniki kierunkowe/annotacje Unicode, BOM przed `trim`, źle osadzone ZWJ/variation selectors i dozwolone emoji z tonacją skóry oraz polskimi znakami. Osobno sprawdź realną przeglądarkę, starsze profile i Androida.

Do tej zmiany wykonano wyłącznie izolowane natywne testy nowego helpera (4/4 PASS) i dwie kontrole składni (PASS) w Node 22.16.0; pełna macierz, `backend/package-lock.json`, `npm ci`, Firebase Emulator, Android/Gradle, browser i Actions nie zostały uruchomione. Żaden test nie stanowi zgody na produkcyjną migrację lub zmianę Rules.

---

## WP-07 — regresje czytelnego pseudonimu Student WWW (2026-11-02)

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

## WP-07 — bezpieczna edycja profilu ucznia WWW/PWA (2026-11-02)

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

## WP-07 — aktualna lista uczniów WWW z serwera (2026-11-02)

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

## WP-07 — natywne regresje odczytu legacy Admin Attempt (2026-11-02)

Odczytowy `inspectLegacyAttemptAdminInventory` weryfikuje przez deskryptory własnych, enumerowalnych pól dane `count()`, `attempts.data()`, `payload` i `students.data()`. Obiekt Proxy jest odrzucany przed introspekcją; obce gettery nie są wywoływane. Po scaleniu uruchom na pełnym checkoutcie z Node >=22:

```sh
node --check tools/attempt-backfill/admin-legacy-inventory.mjs
node --check tools/attempt-backfill/admin-legacy-inventory-proxy.test.mjs
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs tools/attempt-backfill/admin-legacy-inventory-proxy.test.mjs
node tools/run-offline-tests.mjs
```

Wykonane na izolowanym podzbiorze, którego trzy istniejące pliki były bajtowo zgodne z GitHub: nowe testy przed poprawką 1/7 PASS, po zmianie 17/17 natywnych PASS razem z 10 istniejącymi, dwie kontrole składni PASS. Nie uruchomiono pełnego checkoutu (DNS GitHub), ośmiu etapów runnera, `npm ci` bez `backend/package-lock.json`, rzeczywistego Firebase Admin/Rules Emulator, Gradle, testów WWW/browser ani Actions (limit). Brak operacji na danych live, regułach i wdrożeniu. Kontrola syntetycznych obiektów **nie** zastępuje zabezpieczeń sieci ani transakcyjnego snapshotu. WP-07 PARTIAL.

---

## WP-07 — regresja Proxy środowiska offline (2026-11-02)

`offlineChildEnvironment` odrzuca obiekty Proxy przed `Object.getOwnPropertyDescriptors`; pułapki refleksji nie mogą zostać uruchomione podczas filtrowania zmiennych procesu potomnego. Zwykłe `process.env` oraz plain/null-prototype environment są nadal akceptowane. Na pełnym checkoutcie (Node >=22) uruchom:

```sh
node --check tools/offline-environment.mjs
node --check tools/offline-environment-proxy.test.mjs
node --test tools/offline-environment.test.mjs tools/offline-environment-proxy.test.mjs tools/run-offline-tests.test.mjs
node tools/run-offline-tests.mjs
```

Zrealizowano wyłącznie izolowany native Node 22.16.0: nowe 4/4 PASS, łącznie z oryginalną suitą 14/14 PASS i 2/2 check PASS, przed zmianą nowe testy 1/4 PASS. Bazowy helper ma SHA identyczny z `main`. Pełna macierz, `npm ci`, zatwierdzony backend lockfile, rzeczywiste SDK/Emulatory, Android i przeglądarka nie zostały uruchomione; GitHub Actions pominięto (limit). Ta kontrola nie zastępuje ochrony danych ani ręcznych bramek WP-07.

---

## WP-07 — testy Proxy w operatorskim skanie skillStats (2026-11-02)

Na pełnym checkoutcie Node >=22 (bez poświadczeń produkcyjnych):

```sh
node --check tools/attempt-backfill/admin-skillstats-inventory.mjs
node --check tools/attempt-backfill/admin-skillstats-proxy.test.mjs
node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs tools/attempt-backfill/admin-skillstats-proxy.test.mjs
node tools/run-offline-tests.mjs
```

Dodatkowa regresja sprawdza brak wykonania pułapek Proxy w `count().get().data()`, `skillStats.data()`, `payload` i `students.data()`, przy zachowaniu prawidłowego zwykłego i null-prototype rekordu. Po stronie agenta wykonano natywnie **14/14 PASS** (9 wcześniejszych + 5 nowych testów) na izolowanym podzbiorze Node 22 (przed poprawką nowe testy 1/5 PASS) oraz **3/3** kontrole składni. Zgodność plików z GitHub potwierdzono blob SHA. Nie są to testy Admin SDK ani emulatora. Brak pełnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i ręcznych bramek WP-07; Actions nie uruchamiać (limit). Żadnego audytu rzeczywistych danych ani migracji.

---

## WP-07 — natywne regresje granicy zbiorczego preflight (2026-11-02)

Na pełnym checkoutcie Node >=22 uruchom:

```sh
node --check tools/attempt-backfill/admin-preflight-summary.mjs
node --check tools/attempt-backfill/admin-preflight-proxy.test.mjs
node --test tools/attempt-backfill/admin-preflight-proxy.test.mjs tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Nowa regresja odrzuca Proxy raportu głównego i czterech inwentarzy bez uruchamiania ich pułapek, a także nieenumerowalne liczniki; zachowuje prawidłowy raport i wymuszony przegląd skillStats. W tym podpakiecie uruchomiono **wyłącznie** izolowany natywny Node 22: 5/5 testów nowej regresji i 2/2 kontrole składni, z SHA obu plików zgodnym z GitHub (poprzedni kod: 1/4 testów PASS). Nie uruchamiano trzech suit naraz, pełnej macierzy, `npm ci`, prawdziwego emulatora, klientów ani usług live. `backend/package-lock.json` nadal nie istnieje; nie wygenerowano go bez zaufanego rozstrzygnięcia zależności. GitHub Actions pominięto (limit). Zmiana nie aktywuje migracji ani nie zamyka manualnych bramek WP-07.

---

## WP-07 — pełny test łącznego audytu historii i skillStats (2026-11-02)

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

## WP-07 — lokalna weryfikacja prywatnego audytu skillStats (2026-11-02)

Nowy moduł operatorowy `tools/attempt-backfill/admin-skillstats-inventory.mjs` nie uruchamia połączenia samodzielnie: `inspectLegacySkillStatsAdminInventory({db})` wymaga wcześniej zaufanego Firebase Admin Firestore. Odczyt jest pełny, bez filtrowania po historycznym właścicielu. Nie uruchamiaj go automatycznie przeciwko produkcji; wymaga osobnej zgody operatora, odseparowanego kontekstu i oceny kosztów skanowania. Wynik zawiera jedynie zbiorcze liczniki aktualnych, przeniesionych i osieroconych statystyk, nie jest kopią zapasową ani spójnym snapshotem.

Na pełnym checkoutcie Node >=22 sprawdź `node --check tools/attempt-backfill/admin-skillstats-inventory.mjs`, `node --check tools/attempt-backfill/admin-skillstats-inventory.test.mjs`, `node --test tools/attempt-backfill/admin-skillstats-inventory.test.mjs` oraz `node tools/run-offline-tests.mjs`. Testy atrap nie łączą się z Firestore i są wykrywane przez `tools/offline-tool-tests.mjs`. W tym podpakiecie uruchomiono tylko 9/9 nowych testów i 2/2 kontroli składni w izolowanym podzbiorze (oba nowe pliki zweryfikowane przez SHA); **nie** uruchomiono pełnej macierzy, Firebase Admin/Rules Emulator, `npm ci`, ani produkcyjnego audytu. Przy braku backend lockfile nie udawać instalacji zależności.

Uruchomienie realnego audytu w środowisku zatwierdzonym przez operatora wymaga uprawnionego Admin SDK, aktualnego backupu i kontroli zmian w czasie skanowania. `reviewRequired:false` nie potwierdza pełnej migracji lub skuteczności Firestore Rules. Stare reguły nadal dopuszczają bezpośredni legacy odczyt przez dawnego właściciela. Przed produkcyjnym przełączeniem obowiązują też testy starszych klientów, App Check/IAM, monitoring, rollback i ręczna zgoda.

---
## WP-07 — test granicy tożsamości listy uczniów (2026-11-02)

Aktywny czytnik historii WWW oraz przygotowany adapter SDK korzystają z `web/src/student-roster-identity.js` do sprawdzenia **własnych, enumerowalnych** pól `studentId` i `ownerUserId` otrzymanych z `DocumentSnapshot.data()`. Odrzucają accessors, pola odziedziczone, ukryte i obcy prototyp. Zwykłe dokumenty Student v1 z dodatkowymi polami, w tym z prototypem null, pozostają obsługiwane. Dla kompletnego repozytorium (Node >=22) uruchom:

```sh
node --check web/src/student-roster-identity.js
node --check web/src/student-roster-identity.test.js
node --test web/src/student-roster-identity.test.js web/src/legacy-history-owner-guard.test.js web/src/attempt-firestore-pages.test.js
node tools/run-offline-tests.mjs
```

Faktycznie wykonano tylko natywny nowy helper `7/7 PASS`, dwie kontrole składni i dwa celowane testy integracyjne V8 na odczytanym z GitHub kodzie (reprodukcja przed zmianą, odmowa po zmianie). Pięć dodanych przypadków w istniejących suitach nie zostało uruchomionych natywnie. DNS uniemożliwia pełny checkout, a brak audytowanego `backend/package-lock.json` nadal blokuje zaufane `npm ci` i Admin Emulator. Nie uruchamiano Rules Emulator, Android/Gradle, Vite/browser ani Actions (limit). Brak zmian w Firebase Rules, danych, prywatnych Sources i produkcji; WP-07 PARTIAL.

---

## WP-07 — ponowne potwierdzenie strony SDK po data() (2026-11-02)

Przygotowany, nieaktywny czytnik `attempt-firestore-pages.js` ponownie sprawdza `QuerySnapshot` i całą przypiętą stronę dokumentów po wywołaniach `data()`, także przy drugim odczycie listy uczniów. Odrzuca nowe `hasPendingWrites`, `fromCache`, zamianę obiektu dokumentu i zmianę tożsamości. Nie porównuje referencji `QuerySnapshot.docs` pomiędzy wywołaniami getterów. Regresje: `web/src/attempt-firestore-pages.test.js` — pięć odmów po zmianie metadanych/tożsamości i pozytywna kontrola świeżej tablicy `docs`.

Do wykonania na pełnym checkoutcie: `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js` i `node tools/run-offline-tests.mjs`. W tym przebiegu **27/27 PASS wyłącznie w izolowanej adaptacji V8**, z podstawionym walidatorem ścieżki; nie uruchomiono natywnego Node ani Firestore SDK/Emulator, `npm ci`, Android/WWW E2E lub GitHub Actions (wyczerpany limit). Bez migracji, zmian reguł i wdrożenia; WP-07 PARTIAL.

---

## WP-07 — regresja chronologii zastępczej historii (2026-11-02)

Zwykły odczyt oraz index-error fallback używają tego samego `web/src/legacy-history-chronology.js`. Chronologia respektuje offsety i ułamki sekund RFC3339; brak `completedAt` w starych rekordach nie ukrywa wpisu. Sprawdzenia na pełnym checkoutcie: `node --test web/src/legacy-history-chronology.test.js web/src/cloud-utils.test.js web/src/cloud-utils-account-switch.test.js web/src/legacy-history-complete-query.test.js` i `node tools/run-offline-tests.mjs`. Na izolowanym podzbiorze **5/5** natywnych regresji helpera i **2/2** kontrole składni PASS (Node 22), ale integracyjne testy i pełna macierz nieuruchomione (DNS). Backend lockfile/npm ci, realny Emulator, Android/browser, Actions (limit) i manualne bramki WP-07 nadal oczekują.

---

## WP-07 — kompletna historia WWW ze starszymi wynikami bez daty (2026-11-02)

Firestore `orderBy('payload.completedAt')` wyklucza rekordy bez tego pola. Aktywny `loadHistory()` stosuje zapytanie z samym `where('ownerUserId','==', uid)` i limitem 501, sprawdza serwerowe metadane oraz sortuje zatwierdzone wyniki lokalnie; brak daty nie usuwa historii. Uruchom na pełnym checkoutcie Node >=22:

```sh
node --check web/src/legacy-history-complete-query.js
node --check web/src/legacy-history-complete-query.test.js
node --test web/src/legacy-history-complete-query.test.js web/src/legacy-history-owner-guard.test.js
node tools/run-offline-tests.mjs
```

W tym przebiegu wykonano tylko 5/5 natywnych testów Node na izolowanym podzbiorze i 2/2 kontrole składni; zależne walidatory snapshotu i daty były zastępnikami, więc nie jest to pełny zestaw repo. Nie uruchomiono Firebase SDK/Emulator, `npm ci`, Gradle, przeglądarki ani Actions (limit). Stary klient i historyczne Rules wymagają osobnego odbioru; nie zmieniać reguł ani nie wykonywać produkcyjnej migracji bez zgody operatora. WP-07 PARTIAL.

---

## WP-07 — test filtrowania getterów środowiska offline (2026-11-02)

`tools/offline-environment.mjs` nie wywołuje już `Object.entries` na niezaufanym obiekcie środowiska; korzysta z deskryptorów pól. Własne, enumerowalne stringi z zatwierdzonych nazw są kopiowane, nieznane klucze i niewłasne/nieenumerowalne pola pomijane bez wykonania getterów, a dozwolone accessory powodują odmowę. Wykonaj na pełnym checkoutcie `node --test tools/offline-environment.test.mjs` i `node tools/run-offline-tests.mjs`. W tym cyklu: natywny Node 22.16.0, 10/10 testów oraz 2/2 kontroli składni na izolowanym podzbiorze z plików GitHub o zweryfikowanym SHA bazowym. Pełna macierz, npm ci i emulator nie zostały wykonane. Testy nie są dowodem wdrożenia ani kompatybilności produkcyjnej; Actions pominięto (limit).

---

## WP-07 — testy budżetu stron przygotowanej historii (2026-11-02)

Dla nieaktywnego skomponowanego czytnika v1/v2 sprawdź na pełnym checkoutcie z Node >=22:

```sh
node --check web/src/attempt-firestore-pages.js
node --check web/src/attempt-snapshot-pages.js
node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-current-student-scope.test.js web/src/attempt-validated-read.test.js
node tools/run-offline-tests.mjs
```

Nowy test ponad 100 stron sprawdza **101 obecnych uczniów** z osobnymi kopiami v1 i v2; limit 10 000 rekordów na źródło i 100 stron dla samodzielnego koordynatora pozostają obowiązujące. Odrzucenie błędnego budżetu musi nastąpić przed callbackiem SDK. W izolowanym JavaScript V8 (nie natywnym Node) sprawdzono reprodukcję błędu i naprawę 101/101 oraz uruchomiono adaptację dwóch rzeczywistych plików testowych z GitHub: **26/26 PASS** z uproszczonymi zamiennikami `node:test`/`assert`. Pełne natywne `node --test` nie było uruchomione. Nie traktować tego jako dowodu zapytań Firebase: przed włączeniem klienta wymagane są prawdziwe Rules/Admin Emulator, audyt indeksów, zaufany `backend/package-lock.json` i `npm ci`, backup, audyt własności, zgodność starszych klientów, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Nie zmieniono reguł ani danych. **WP-07 PARTIAL.**

---

## WP-07 — weryfikacja opcjonalnego odczytu per-uczeń (2026-11-01)

Po pobraniu pełnego checkoutu na Node >=22 uruchom `node --test web/src/attempt-validated-read.test.js web/src/attempt-current-student-scope.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowe testy skomponowanego odczytu sprawdzają filtr `payload.studentId` w atrapie SDK, ale **nie** są testami rzeczywistego Firebase Rules. Przed jakąkolwiek aktywacją wykonaj niezależnie testy zapytań właściciela i obecnego ucznia w lokalnym demo Rules Emulator oraz audyt starych klientów. Ten podpakiet nie uruchamia `firebase.js`, nie wdraża indeksów, nie tworzy ani nie usuwa dokumentów i nie zastępuje pełnych testów backendu, wymagającego audytowanego `backend/package-lock.json` i `npm ci`. GitHub Actions pozostają pominięte z powodu wyczerpanego limitu. **WP-07 PARTIAL.**

---

## WP-07 — regresje tożsamości stron Firestore SDK (2026-11-01)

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

## WP-07 — testy przygotowanego odczytu legacy według ucznia (2026-11-01)

Na pełnym checkoutcie z Node.js >=22 uruchom `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-current-student-scope.test.js` i następnie `node tools/run-offline-tests.mjs`. Nowy drugi test obejmuje przyszły tryb `legacyReadScope:'current-students'`, filtry `ownerUserId` + `payload.studentId`, kursory, dziecko przeniesione/usunięte, zmianę sesji, ignorowanie filtra przez atrapę SDK i indeks Firestore. Uruchomienie na odtworzonym zestawie dokładnych plików GitHub: **28/28 natywnych Node PASS**, 2 kontrole składni. Nie zastępuje to testów prawdziwego Firebase Rules Emulator ani uruchomienia całego projektu.

Dopóki lokalny Emulator nie potwierdzi działania nowych zapytań przy docelowej regule `ownsStudent`, dotychczasowych klientów i indeksów, **nie** aktywować opcji w `web/src/firebase.js` i nie zmieniać produkcyjnego `allow read`. Bez aktywacji stary problem byłego właściciela nadal istnieje. Wymagane osobno: prywatny backup, audyt własności/orphanów, zaufany backend lockfile + `npm ci`, IAM/Auth/App Check, monitoring/rollback i zgoda operatora. Żadnych wdrożeń w tym pakiecie. **WP-07 PARTIAL.**

---

## WP-07 — test niemutowalnej tożsamości skillStats (2026-11-01)

Nowa regresja `legacy skill stats cannot be silently reassigned to a second owned pupil` w `tests/firestore.rules.test.cjs` tworzy dwa fikcyjne profile jednego właściciela i sprawdza odmowę `update` oraz `set` zmieniających `payload.studentId`, bez blokowania korekty `payload.attempts` dla tego samego ucznia. Odpowiedni test statyczny obejmuje także istniejące `attempts`.

Na pełnym, zaufanym checkoutcie wykonaj `node --test tests/security-model.static.test.cjs` i `node tools/run-offline-tests.mjs`; następnie uruchom Rules Emulator w odseparowanym lokalnym projekcie `demo-matkonkurs-rules` według `docs/FIREBASE_REFERENCE_LIBRARY.md`. Nie kieruj testu na rzeczywisty projekt: suite używa `clearFirestore()` i wymaga prawidłowego loopback hosta. Dopiero po teście rzeczywistych reguł, zgodności klientów oraz ręcznej zgodzie można planować deploy.

W tym przebiegu przeprowadzono **izolowaną adaptację 11 testów statycznych V8** z aktualnych plików GitHub: przed zmianą 10/11, po 11/11 PASS; składnię dwóch edytowanych plików testowych sparsowano. Nie uruchomiono natywnego Node suite ani Firebase Emulator z powodu braku pełnego checkoutu, zależności i potwierdzonego lockfile; brak GitHub Actions (limit). WP-07 PARTIAL.

---

## WP-07 — lokalny test jawnych kategorii LC_* (2026-11-01)

Offline runner przekazuje do procesów tylko podstawowe zmienne hosta i standardowe kategorie locale POSIX/glibc. Niestandardowe LC_API_TOKEN i LC_FIREBASE_KEY są pomijane tak samo jak NPM_TOKEN i NODE_OPTIONS.

Na pełnym checkoutcie Node >=22 należy uruchomić osobno: node --check tools/offline-environment.mjs; node --check tools/offline-environment.test.mjs; node --test tools/offline-environment.test.mjs; node tools/run-offline-tests.mjs.

W tym przebiegu faktycznie wykonano tylko dwa sprawdzenia składni oraz sześć testów pomocniczego modułu na izolowanym, zgodnym z Git SHA podzbiorze: 6/6 PASS, dwa nowe FAIL przed poprawką. Ośmiu etapów na pełnym checkoutcie, npm ci, emulatorów Firebase, Gradle, WWW/browser i usług live nie uruchomiono. Actions pominięto (limit). Filtr nie jest sandboxem. WP-07 PARTIAL.

---

## WP-07 — kontrola projektu i adresu przed Rules Emulator (2026-11-01)

`tests/firestore.rules.test.cjs` uruchamia czyszczenie danych **całego lokalnego emulatora** między przypadkami. Nie uruchamiaj tego testu przeciwko zdalnemu serwerowi ani właściwemu projektowi Firebase. Nowy `tests/firestore-rules-environment.cjs` wymaga `demo-matkonkurs-rules`, zgodności ustawionych `GCLOUD_PROJECT`/`GOOGLE_CLOUD_PROJECT`/`GCP_PROJECT`/`FIREBASE_PROJECT` i `FIRESTORE_EMULATOR_HOST` wskazującego loopback z portem 1–65535. Sprawdzenie następuje przed importem `@firebase/rules-unit-testing`.

Bez instalacji SDK: `node --test tests/firestore-rules-environment.test.cjs`; pełna macierz: `node tools/run-offline-tests.mjs`. Rzeczywista akceptacja Rules wymaga osobno `GCLOUD_PROJECT=demo-matkonkurs-rules npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'` po instalacji zatwierdzonych zależności. Sam test preflight nie uruchamia Rules Emulator i nie potwierdza uprawnień klienta. Zakres uruchomiony w tej zmianie: 2/2 natywne testy helpera i izolowanego nagłówka entrypointu (nie całej suite), 3/3 kontrole składni, Node 22.16.0. WP-07 PARTIAL; brak `npm ci`, pełnego offline runnera i testów Firebase SDK/Rules.

---

## WP-07 — walidacja enumerowalności eksportu Attempt (2026-11-01)

Przygotowany operatorowy backfill wymaga, by każde obowiązkowe pole eksportu legacy/v2 było własnym, enumerowalnym polem danych: `structuredClone` pomija `enumerable:false`. Bramka `tools/attempt-backfill/exact-enumerable-record.mjs` jest niezależna od Firebase SDK. Test pomocniczy można uruchomić bez npm: `node --test tools/attempt-backfill/exact-enumerable-record.test.mjs`. Na pełnym checkoutcie obowiązkowo wykonać też `node --test tools/attempt-backfill/create-only.test.mjs` oraz `node tools/run-offline-tests.mjs`. Dopisane scenariusze integracyjne sprawdzają pola ukryte w wierszach legacy i v2 przed odczytami Admin oraz przy zapisie; nie zostały wykonane w izolowanym środowisku. Wykonano 6/6 testów helpera i 2/2 kontrole składni (Node 22.16.0), bez pełnego checkoutu, npm ci, emulatorów i GitHub Actions. Migracja produkcyjna nie została uruchomiona; WP-07 PARTIAL.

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

## WP-07 — jak uruchomić nową regresję Admin SDK Emulator (2026-11-01)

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

## WP-07 — regresja enumerowalności pól przed atomowym backfill (2026-11-01)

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

## WP-07 — regresja wartosci skalarnych transakcyjnego writer (2026-11-01)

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

## WP-07 — regresje transakcyjnej tozsamosci ucznia (2026-11-01)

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

## WP-07 — test nieaktywnego adaptera Admin backfill (2026-11-01)

Na zaufanym pelnym checkoutcie z Node >=22 uruchom:
- node --check tools/attempt-backfill/admin-backfill-adapter.mjs
- node --check tools/attempt-backfill/admin-backfill-adapter.test.mjs
- node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs
- node --test tools/attempt-backfill/*.test.mjs
- node tools/run-offline-tests.mjs

W tym przebiegu: Node.js 22.16.0, node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs: 10/10 PASS w odtworzonym lokalnie podzbiorze; node --check nowych 2 plikow: 2/2 PASS. Git blob SHA obu nowych plikow zgodny z lokalnie testowanym kodem. Istniejace moduly zalezne zostaly odtworzone jako podzbior, nie jest to dowod testu na pelnym checkoutcie ani test rzeczywistego SDK/emulatora. Nie uruchomiono pelnego node tools/run-offline-tests.mjs (DNS github.com blokuje checkout), zaufanego backend/package-lock.json i npm ci, rzeczywistego Firebase Admin/Rules Emulator, Android/Gradle, WWW/Vite/browser ani uslug live. GitHub Actions pominieto (limit). Nastepny krok to test adaptera z rzeczywistym SDK i emulatorem, w tym transakcyjne retry i zmiana wlasciciela pomiedzy odczytami oraz czesciowo przerwana partia. Przed wlaczeniem write operator musi potwierdzic backup, raport obecnych wlascicieli i orphanow, IAM/Auth/App Check, stare klienty, monitoring, rollback i zgode. **WP-07 PARTIAL.**

---

## WP-07 — test nieaktywnego transakcyjnego adaptera backfill (2026-11-01)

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

## WP-07 — sprawdzenie prywatnych tablic eksportu (2026-11-01)

`readBackfillEntryOptions` wymaga `legacyDocuments` i `existingV2Documents` jako zwykłych, gęstych tablic do 10 000 elementów, bez getterów indeksów, nadpisanego iteratora, pól dodatkowych, symboli i obcego prototypu. Natywnie uruchomiono Node.js 22.16.0 na odtworzonym podzbiorze o zgodnych Git blob SHA: `node --test backfill-entry-options.test.mjs backfill-collection-shape.test.mjs` **16/16 PASS** (nowe regresje przed poprawką 2/8 PASS) i `node --check` trzech plików **3/3 PASS**. Dwa testy integracyjne dopisane do `create-only.test.mjs` **nie były uruchomione** z uwagi na brak kompletnego checkoutu/DNS.

Na pełnym checkoutcie: `node --test tools/attempt-backfill/*.test.mjs` i `node tools/run-offline-tests.mjs`. Osobne etapy: sprawdzony `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator na fikcyjnych kontach, Android/Gradle, WWW/Vite i ręczny odbiór. Nic z tych etapów nie zostało tu wykonane; GitHub Actions pominięto (limit). Bez operatorowego backupu, audytu własności, IAM/Auth/App Check, kompatybilności klientów, monitoringu/rollback i zgody nie uruchamiać produkcyjnego backfill. **WP-07 PARTIAL.**

---

## WP-07 — kontrola opcji operatorskiego create-only (2026-11-01)

Natywnie uruchomiono `node --test tools/attempt-backfill/backfill-entry-options.test.mjs` (**8/8 PASS**) oraz dwie kontrole `node --check` na lokalnie utworzonym, odizolowanym helperze/testach (Node 22.16.0). Pełny checkout nadal blokuje DNS github.com. Nowe trzy testy integracyjne zostały dopisane do `create-only.test.mjs`, ale nie zostały wykonane natywnie; po odzyskaniu repo uruchomić `node --test tools/attempt-backfill/*.test.mjs` i `node tools/run-offline-tests.mjs`. Nie wykonano `npm ci` (brak zatwierdzonego backend lockfile), Firebase Admin/Rules Emulator, Gradle, Vite/browser ani produkcyjnej migracji. GitHub Actions pominięto z uwagi na limit. Manualne potwierdzenie backupu, właścicieli, IAM/Auth/App Check, zgodności starych klientów, monitoringu i rollbacku pozostaje wymagane. WP-07 PARTIAL.

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01): kontrole lokalne

Po pełnym zaufanym checkoutcie na Node >= 22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs` oraz `node tools/run-offline-tests.mjs`. Nowe przypadki pilnują błędnego rozbicia punktów przy dry-run i przed zapisem, ponownego odczytu zmienionych danych oraz poprawnego IEEE-754. W tym przebiegu wykonano **32/32 adaptowanych przypadków V8 PASS** (31/32 na wersji poprzedniej), **nie** natywny Node. Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit. Pozostają niezależne bramki backupu, własności, IAM/Auth/App Check, zgodności starych klientów, monitoringu/rollback i zgody operatora. WP-07 PARTIAL.

---

## WP-07 — lokalne regresje deskryptorów danych historii (2026-11-01)

Na pełnym checkoutcie Node >=22 uruchomić:

    node --test web/src/history-merge-accessor-boundary.test.js web/src/history-merge-regression.test.js web/src/history-completion-provenance.test.js
    node tools/run-offline-tests.mjs

W tej iteracji: Node 22.16.0 na zrekonstruowanym podzbiorze zgodnym z Git blob SHA. Nowe regresje 3/13 PASS przed zmianą, 15/15 PASS po; wraz z dwoma zaktualizowanymi testami historycznymi 30/30 PASS. Sześć node --check PASS. Nie był to pełny checkout, więc nie wykonano całej ośmioetapowej macierzy, npm ci, zweryfikowanego backend/package-lock.json (brak), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani usług produkcyjnych. GitHub Actions pominięte ze względu na limit. Pozostają manualne bramki backupu, własności danych, IAM/Auth/App Check, starszych klientów, monitoringu/rollback i zgody operatora. WP-07 PARTIAL.

---
## WP-07 — testy czasu zakończenia przy zbieżnych kopiach historii (2026-11-01)

Na pełnym checkoutcie Node >= 22 uruchom:

```sh
node --test web/src/history-completion-provenance.test.js web/src/history-provenance-merge.test.js web/src/history-merge-score-provenance.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js web/src/history-point-breakdown-parity.test.js web/src/history-answer-count-parity.test.js
node tools/run-offline-tests.mjs
```

W tej iteracji na odtworzonym, zweryfikowanym Git blob SHA podzbiorze uruchomiono natywnie siedem wymienionych zestawów w Node.js 22.16.0: **59/59 PASS** po zmianie (nowe regresje 3/8 przed); dodatkowo **11/11 `node --check` PASS**. Odtwarzany zestaw nie jest pełnym checkoutem: ośmiu etapów runnera nie uruchomiono; brak `backend/package-lock.json` i zaufanego `npm ci`, Firebase Admin/Rules Emulator, Gradle, Vite/browser i produkcyjnego IAM/Auth/App Check. GitHub Actions nie uruchamiano z powodu limitu. Przed migracją zachować odrębne manualne bramki backupu, audytu właścicieli, zgodności dawnych klientów, monitoringu, rollback i decyzji operatora. WP-07 PARTIAL.

---

## WP-07 — regresje argumentów przygotowanego dual-read (2026-10-31)

Na kompletnym zaufanym checkoutcie (Node >=22) uruchom:

```sh
node --check web/src/attempt-dual-read.js
node --check web/src/attempt-dual-read.test.js
node --test web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```

Cztery dodane testy obejmują odrzucenie getterów trzech parametrów bez ich wykonania, nieoczekiwane i symboliczne klucze, niepełny argument, poprawny obiekt z prototypem null oraz neutralny błąd null/odwołanego Proxy. Na rzeczywistych modułach i 24 testach z GitHub wykonano wyłącznie izolowaną adaptację V8 (**21/24 PASS przed, 24/24 PASS po**); **nie** uruchomiono natywnej suity ani całej macierzy z powodu DNS blokującego checkout. Nie wykonano `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, Vite/browser, live lub Actions (limit). Odbiór bezpieczeństwa v2 i ręczne backup/audyt/IAM/Auth/App Check/zgodność starych klientów/monitoring/rollback pozostają otwarte. WP-07 PARTIAL.

---

## WP-07 — regresja składowych punktacji w nieaktywnym dual-read (2026-10-31)

Na pełnym checkoutcie z Node.js >=22 uruchom `node --test web/src/attempt-dual-read.test.js`, następnie `node tools/run-offline-tests.mjs`. Nowe przypadki dla legacy i `attemptsV2` odrzucają pozornie poprawne procenty przy sprzecznych `earnedPoints` lub `startPoints`; testy poprawnego zaokrąglenia i ujemnej kary mają zgodne rozbicie, osobna próbka `0.1 + 0.2 ≈ 0.3` jest dozwolona. W bieżącym przebiegu wykonano **tylko adaptowane 20/20 przypadków V8 PASS** na rzeczywistym kodzie/testach pobranych z GitHub (przed zmianą 19/20 PASS), **nie natywny Node `--test`**. Brak pełnego checkoutu przez DNS; nie wykonywano macierzy offline, `npm ci`, audytu `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/przeglądarki ani manualnego odbioru. GitHub Actions pominięto zgodnie z limitem. WP-07 PARTIAL; migrację produkcyjną i zmianę Rules nadal blokują ręczne bramki.

---

## WP-07 — regresje kolizji spójnych wyników historii (2026-10-31)

Na kompletnym checkoutcie Node >= 22 uruchom:
```sh
node --test web/src/history-merge-score-provenance.test.js web/src/history-provenance-merge.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js
node tools/run-offline-tests.mjs
```
Nowe regresje wymagają pierwszeństwa wyniku serwerowego przy innej, ale spójnej punktacji, innym rozbiciu punktów, licznikach, czasie lub brakujących polach lokalnego archiwum; chronią też zgodne kopie i odzysk po uszkodzonym wyniku serwerowym. Lokalnie wykonano **38/38 natywnych testów PASS** w odtworzonym podzbiorze (przed poprawką nowy zestaw **2/7 PASS**), plus **2/2 `node --check` PASS**. SHA dotychczasowych modułów i testów zgadzały się z bazą GitHub, SHA nowego modułu i testu z gałęzi zgadzały się z lokalnymi plikami. **Nie** wykonywano pełnego checkoutu ani całego runnera offline z powodu DNS do GitHub; nie ma dowodu `npm ci`, lockfile backendu (nie istnieje), Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki, live lub ręcznej migracji. GitHub Actions pominięto ze względu na limit. Własność legacy Firestore i bramki WP-07 pozostają otwarte.

---

## WP-07 — lokalne/serwerowe scalenie historii: proweniencja identyfikatora (2026-10-31)

Na pełnym zaufanym checkoutcie z Node >=22 uruchom:

```sh
node --test web/src/history-provenance-merge.test.js web/src/history-merge-regression.test.js web/src/history-score-text.test.js
node tools/run-offline-tests.mjs
```

Nowe regresje sprawdzają kolizje tej samej pary `studentId/attemptId` przy różnych `rankingKey`, `testId`, źródłach i flagach rankingu, brakujących metadanych, błędnych getterach, odmiennym porządku kluczy JSON oraz odzysk historii z uszkodzonego rekordu serwerowego. Wynik lokalny nie jest kasowany, lecz nie zastępuje poprawnego serwerowego przy konflikcie proweniencji. Natywne testy na izolowanym podzbiorze o zweryfikowanych bazowych Git blob SHA: nowe 3/8 PASS przed poprawką i 8/8 PASS po, razem z dwoma odtworzonymi zestawami 31/31 PASS. Dwie kontrole `node --check` PASS. Testowane nowe i zmienione bloby odpowiadają GitHub SHA; to nie jest kompletny checkout ani test Firebase SDK.

Nie wykonano pełnej macierzy offline, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/przeglądarki, testów live i wdrożenia. GitHub Actions nie uruchamiano (limit). Nadal wymagane są serwerowa migracja historii, Rules/Admin Emulator na fikcyjnych kontach, backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczne zatwierdzenie. WP-07 PARTIAL.

---

## WP-07 — natywne regresje spójności odpowiedzi w przywróconej historii (2026-10-31)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/history-answer-count-parity.test.js web/src/archived-point-breakdown.test.js web/src/history-merge-regression.test.js`, następnie `node tools/run-offline-tests.mjs`. Nowe regresje obejmują nadliczbowe i niepełne liczniki, niepoprawne typy, zgodne pominięcia, odmowę zastąpienia rekordu serwerowego oraz getter z prywatnym błędem.

Na izolowanym podzbiorze zgodnym z bazowymi SHA GitHub wykonano Node 22.16.0: **2/7 PASS przed poprawką**, po poprawce **20/20 PASS** w trzech wymienionych plikach; `node --check` trzech zmienionych modułów PASS. Nie wykonano pełnego checkoutu i ośmioetapowej macierzy, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, Vite/browser ani produkcji. GitHub Actions celowo pominięte (limit). Test klientowy nie zastępuje reguł Firestore; historyczny owner legacy pozostaje bramką migracji v2 i wymaga backupu, audytu, Auth/App Check, kompatybilności starszych klientów, rollbacku oraz zgody operatora. WP-07 PARTIAL.

---

## WP-07 — test lokalnej punktacji i scalenia historii (2026-10-31)

Na pełnym checkoutcie Node.js >=22 uruchom `node --test web/src/history-point-breakdown-parity.test.js web/src/history-score-text.test.js web/src/history-merge-regression.test.js`, potem `node tools/run-offline-tests.mjs`. Nowy test obejmuje fałszywą poprawność rozbicia, agregaty, precedencję kopii zdalnej, częściowe archiwum, ujemne kary, IEEE-754 i getter z prywatnym błędem.

Przed PR w lokalnie odtworzonym podzbiorze Node.js 22.16.0: **2/6 PASS przed, 6/6 PASS po**, `node --check` modułu i testu **2/2 PASS**; na oryginalnych modułach odczytanych z GitHub w V8 **2/5 przed, 5/5 po**. Nie uruchamiano pełnych suite'ów repo ani Firebase SDK/Emulator, `npm ci`, `backend/package-lock.json`, Gradle, Vite/browser, produkcji czy Actions (limit). Przed serwerowym odcięciem dawnych właścicieli nadal wymagane są zaufany pełny checkout, backup/audyt właścicieli, IAM/Auth/App Check, starsze klienty, monitoring/rollback i ręczna zgoda operatora. WP-07 PARTIAL.

---

## WP-07 — test spójności rozbicia punktów historii (2026-10-31)

Na kompletnym checkoutcie z Node >=22 uruchom `node --test web/src/archived-point-breakdown.test.js web/src/legacy-unversioned-consistency.test.js`, a następnie `node tools/run-offline-tests.mjs`. Walidacja klienta odrzuca `startPoints + earnedPoints != totalPoints` w pełnym Attempt v1 i częściowych dokumentach legacy, przy tolerancji błędu dodawania liczb zmiennoprzecinkowych. Brak składnika nie oznacza automatycznej utraty archiwum. Nowy test obejmuje także kary, zaokrąglenia, overflow, gettery i brak modyfikacji rekordu.

**Faktyczna kontrola przed PR:** Node.js 22.16.0 na lokalnie odtworzonych modułach o sprawdzonych bazowych SHA GitHub: nowe regresje wykazały 2/4 PASS przed poprawką; po poprawce **11/11 PASS** (6 nowych + 5 istniejących). Kontrola składni zmienionych dwóch modułów i nowego testu **3/3 PASS**. Nie wykonywano pełnego checkoutu, ośmiu etapów offline, `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Rules/Admin Emulator, Gradle, Vite/przeglądarki ani live (DNS kontenera nie rozwiązuje GitHub). GitHub Actions pominięto z powodu limitu. Przed migracją Firestore v2 wymagane są backup, audyt własności, IAM/Auth/App Check, testy starych klientów, monitoring/rollback i ręczna zgoda. **WP-07 PARTIAL.**

---

## WP-07 — regresje niesprzecznej częściowej historii WWW (2026-10-31)

Na zaufanym, kompletnym checkoutcie z Node.js >=22 uruchom `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-unversioned-consistency.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe testy sprawdzają, że rekord bez `schemaVersion` nie może twierdzić jednocześnie `2/10 punktów` i `99%`, nie może przekraczać maksimum ani deklarować więcej odpowiedzi niż pytań; poprawne częściowe dane oraz ujemne kary pozostają zgodne. Na lokalnie odtworzonym, bajtowo zgodnym podzbiorze Node 22.16.0: **11/11 PASS**, trzy kontrole składni **3/3 PASS**; na poprzedniej implementacji nowe regresje dawały **2 PASS / 3 FAIL**. Nie twierdzimy, że uruchomiono wszystkie testy repozytorium.

Nie uruchomiono `node tools/run-offline-tests.mjs` dla pełnego repo, `npm ci`, zweryfikowanego backend lockfile, Firebase Emulator, Gradle, Vite/browser ani testów produkcyjnych (DNS kontenera nadal nie rozwiązuje GitHub/npm). Nie uruchamiano GitHub Actions z powodu wyczerpanego limitu. Bramka serwerowej własności historii, backup, audyt orphanów/IAM/Auth/App Check, kompatybilność starszych klientów, monitoring/rollback i manualna akceptacja pozostają otwarte. WP-07 PARTIAL.

---

## WP-07 — sprawdzenie proweniencji rankingu WWW v0 (2026-10-31)

Na kompletnym checkoutcie Node >=22 uruchom `node --test web/src/source-ranking-regression.test.js web/src/legacy-public-attempt-shape.test.js`, a następnie `node tools/run-offline-tests.mjs`. Regresje potwierdzają, że `source:'web-history-v0'` nie może mieć `rankingEligible:true` nawet przy `isDemoOffline:false`, podczas gdy prawidłowe wpisy i inne wersjonowane źródła pozostają obsługiwane. Wykonano natywnie 5/5 skoncentrowanych testów Node 22.16.0 na odtworzonych modułach o sprawdzonym Git blob SHA, a przed poprawką odtworzono obie fałszywe akceptacje. Kontrola składni modułu i nowego testu PASS. **Nie wykonano** całej istniejącej suity ani pełnej macierzy offline (DNS blokuje checkout), `npm ci`, zatwierdzonego lockfile backendu, Firebase Rules/Admin Emulator, Gradle, Vite/browser ani testów produkcyjnych. GitHub Actions pominięte z powodu limitu. Ręczne dowody WP-07 pozostają do wykonania; WP-07 PARTIAL.

---

## WP-07 — zgodność demo i rankingEligible w historii WWW (2026-10-31)

Po pobraniu kompletnego checkoutu na Node >=22 uruchom `node --test web/src/legacy-public-attempt-shape.test.js web/src/legacy-history-server-snapshot.test.js` i `node tools/run-offline-tests.mjs`. Filtr aktywnej historii odrzuca demo/offline z `rankingEligible:true`; regresje obejmują pełny Attempt v1 i częściowe legacy. Przed PR sprawdzono na faktycznych blobach GitHub **20/20 adaptowanych przypadków V8 PASS**, nie natywne Node ani SDK. Pełny checkout nadal blokuje DNS; brak `npm ci`, zweryfikowanego `backend/package-lock.json`, Firebase Emulator, Gradle, przeglądarki i manualnego odbioru. GitHub Actions pominięte (limit). WP-07 PARTIAL.

## WP-07 — parsowanie jednostkowych testów backendu i importera (2026-10-31)

Etap składni `node tools/run-offline-tests.mjs` obejmuje teraz także pliki `.mjs/.js/.cjs` bezpośrednio w `backend/test/` i `tools/source-importer/test/`. Brak katalogu albo wymaganego `generation-core.test.mjs` / `indexer.test.mjs` uniemożliwia pozytywny wynik. To tylko `node --check` bez importowania bibliotek i nie zastępuje `node --test` ani Firebase Emulator. Lokalnie na odtworzonym podzbiorze sprawdzono 10/10 testów Node oraz 2/2 kontrole składni; całej macierzy nie wykonano z powodu DNS. Nadal brak zweryfikowanego `backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator, Gradle, przeglądarki i manualnego odbioru. GitHub Actions pominięte (limit). WP-07 PARTIAL.

## WP-07 — test certyfikatu podpisującego APK w offline runnerze (2026-10-31)

Szósty etap `node tools/run-offline-tests.mjs` wymaga teraz **obu** testów Node: `tests/security-model.static.test.cjs` i `tests/certificate-parser.test.cjs`. Dotychczas testy prawidłowego odcisku SHA-1/SHA-256, rotacji podpisu i odrzucania Source Stamp nie były uruchamiane przez macierz, mimo że plik istniał w repo. Brak pliku blokuje rozpoczęcie macierzy; negatywne `node:test` zatrzymuje wynik 8/8. To test parsera certyfikatu **bez** faktycznego podpisania APK, bez keystore i bez urządzenia.

Na lokalnie odtworzonych plikach o zgodnych Git SHA, Node 22.16.0: `node --test tests/certificate-parser.test.cjs` **14/14 PASS**, `node --test` izolowanego testu integracji z rzeczywistym modułem runnera **4/4 PASS**, razem **18/18 PASS**; `node --check tools/run-offline-tests.mjs` PASS. Przed zmianą test integracji wykazał 3 FAIL / 1 PASS. Dodano odpowiednie regresje do `tools/run-offline-tests.test.mjs`, lecz **nie uruchomiono repozytoryjnego testu ani pełnej macierzy na całym checkoutcie**, bo kontener nie rozwiązuje DNS GitHub. Nie wykonywano `npm ci`, Firebase Admin/Rules Emulator, testów Android/Gradle, Vite/przeglądarki, publikacji ani GitHub Actions (limit). `backend/package-lock.json` nadal wymaga zaufanego wygenerowania i weryfikacji.

Kiedy dostępny jest pełny checkout, uruchom `node --test tools/run-offline-tests.test.mjs tests/certificate-parser.test.cjs`, następnie `node tools/run-offline-tests.mjs`. Ta zmiana nie zamyka WP-07: migracje historii Firestore v1/v2 i ochrona serwerowa poprzedniego właściciela nadal wymagają SDK/Rules Emulator, audytu, backupu, App Check, kompatybilności starszych klientów, monitoringu i zgody operatora.

---

## WP-07 — naprawa testu discovery i rozszerzenie wykrywania regresji Node (2026-10-31)

W ośmiopakietowej macierzy offline `tools/run-offline-tests.test.mjs` miał błędną atrapę `put()`: zapisywał plik, ale nie zwracał jego ścieżki. Test integracji nowego autodiscovery z poprzedniego PR porównywał zatem plan z `undefined` i nie mógł przejść na pełnym repo. Atrapa zwraca teraz rzeczywistą ścieżkę pliku. Jednocześnie `discoverOfflineToolTests` zbiera pliki `*.test.mjs`, `*.test.cjs` i `*.test.js` bezpośrednio z `tools/` i `tools/attempt-backfill/`, żeby regresje CommonJS nie były po cichu pomijane. Dotychczasowe testy obowiązkowe nadal są wymagane, a Firebase SDK/Rules Emulator nie jest uruchamiany przez tę automatyczną selekcję.

Faktyczne lokalne kontrole Node 22.16.0 na odtworzonym podzbiorze: testy odkrywania 4/4 PASS (nowy test wcześniej FAIL), 2/2 syntaktyczne `node --check` PASS. Dodatkowo 2/2 izolowane testy reprodukujące błąd `undefined`/poprawną ścieżkę PASS; w natywnym procesie Node trzy odkryte pliki MJS/JS/CJS: celowa awaria CJS daje 2 PASS/1 FAIL i status 1, po poprawieniu fixture 3/3 PASS/status 0. Nowy test integracyjny pełnego runnera jest dodany do repozytorium, lecz **nie został uruchomiony** bez pełnego checkoutu (DNS github.com). Na zaufanym checkoutcie wykonać `node --test tools/offline-tool-tests.test.mjs tools/run-offline-tests.test.mjs`, następnie `node tools/run-offline-tests.mjs`.

Nie wykonano `npm ci`, audytu `backend/package-lock.json` (pliku nadal nie ma), Firebase Admin/Rules Emulator, Gradle, WWW/przeglądarki ani wdrożenia. GitHub Actions celowo pominięto. Nie zmieniono kontraktów, reguł, danych, uprawnień ani Source PDF. Manualne evidence WP-07 i serwerowy odczyt legacy historii przez byłego właściciela pozostają otwarte. **WP-07 PARTIAL.**

---

## WP-07 — automatyczne włączanie testów operatora do macierzy offline (2026-10-31)

`node tools/run-offline-tests.mjs` zbiera teraz dodatkowe testy `*.test.mjs` bezpośrednio z katalogów `tools/` i `tools/attempt-backfill/`. Wymagane historyczne testy pozostają jawnie sprawdzane, żeby przypadkowe usunięcie nie obniżyło pokrycia. Nowe pliki w tych dwóch katalogach nie wymagają edycji ręcznej listy; testy SDK/emulatorowe z innych katalogów pozostają odrębne.

Na pełnym checkoutcie uruchom `node --test tools/offline-tool-tests.test.mjs tools/run-offline-tests.test.mjs` oraz `node tools/run-offline-tests.mjs`. W izolowanym podzbiorze uruchomiono natywnie **3/3** testy nowego helpera i **2/2** kontrole `node --check`; testów integracji z pełnym runnerem ani całego zestawu repo nie wykonano (DNS GitHub). Nie potwierdza to `npm ci`, lockfile backendu, Firebase Emulator, Rules, Auth/App Check, Androida lub działania WWW. GitHub Actions pominięto ze względu na limit; WP-07 PARTIAL.

---

## WP-07 — kompletna lokalna kontrola składni narzędzi historii (2026-10-31)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/check-offline-syntax.test.mjs`, a następnie `node tools/run-offline-tests.mjs`. Kontrola składni obejmuje teraz także `tools/attempt-backfill`, w tym narzędzia operatorskie nieimportowane przez istniejące testy. Brak katalogu lub `create-only.mjs` jest błędem przed wykonaniem kontroli; uszkodzony dodatkowy moduł jest wykrywany przez `node --check`.

Lokalnie na odtworzonym podzbiorze: **8/8 natywnych testów PASS**, **1/1 osobna reprodukcja PASS**, **3/3 składnia PASS**; wcześniejsze pominięcie potwierdzone błędem testu przed poprawką. **Nie** uruchomiono pełnej macierzy, npm ci, Emulatorów, Gradle, WWW E2E ani CI (limit Actions). WP-07 pozostaje PARTIAL; wymagany jest zweryfikowany lockfile backendu i ręczne odbiory.

---

## WP-07 — kolejność archiwalnej historii wg chwil UTC (2026-10-31)

`web/src/history-score-text.js` używa teraz współdzielonego `compareAttemptCompletedAt` podczas sortowania wyniku `mergeArchivedHistory`. Prawidłowe daty RFC3339 z różnymi offsetami lub precyzją ułamków sekund są porównywane jako rzeczywiste chwile, malejąco. Niepoprawne, stare znaczniki czasu pozostają w prywatnej historii do ręcznej naprawy, lecz znajdują się za poprawnymi; nie zmieniono deduplikacji według `(studentId, attemptId)`, preferencji spójnej punktacji ani lokalnego pierwszeństwa przy równoważnych kopiach.

**Wykonane:** odtworzono z aktualnego `main` trzy błędne scenariusze sortowania (pierwotnie 13/16 testów PASS), następnie w lokalnym podzbiorze z Node.js 22.16.0 wykonano natywnie **27/27 PASS** dla `history-score-text.test.js` (12 istniejących i 4 nowe przypadki), `history-merge-regression.test.js` (7) oraz `attempt-completed-at.test.js` (4). Testowane moduły produkcyjne `history-score-text.js` i `attempt-completed-at.js` odpowiadają zapisanym Git blob SHA. Testy jednostkowe z rozszerzonego pliku zostały lokalnie odtworzone; nie przeprowadzono całego `node tools/run-offline-tests.mjs` z powodu braku DNS do pobrania pełnego checkoutu. `node --check` zmienionego modułu i testu: **2/2 PASS**.

Brak `npm ci`, potwierdzonego `backend/package-lock.json`, Firebase Admin/Rules Emulator, Gradle, testów przeglądarkowych, produkcyjnych danych i wdrożenia; GitHub Actions celowo pominięto (limit). To poprawka kolejności wyświetlania i lokalnego scalenia, nie ochrona serwerowego odczytu historii dawnego właściciela. WP-07 pozostaje PARTIAL, a operacje na Firestore i migracja v2 nadal wymagają ręcznych bramek.

---

## WP-07 — lokalna walidacja publicznej historii bez Firebase (2026-10-31)

Natywne `node --test web/src/legacy-public-attempt-shape.test.js` (Node >=22) sprawdza kompletność zadeklarowanego Attempt v1, zakresy, daty, zgodność punktów i zachowanie starszych częściowych dokumentów. Regresje wywołania aktywnego adaptera są też w `web/src/legacy-history-server-snapshot.test.js`; uruchom je wraz z `web/src/legacy-history-owner-guard.test.js` oraz `node tools/run-offline-tests.mjs` na **pełnym checkoutcie**. W odtworzonym lokalnie podzbiorze z sześcioma plikami identycznymi z GitHub (sprawdzone blob SHA): natywny Node 22 **18/18 PASS** dla helpera i aktywnej strony historii oraz **6/6 `node --check` PASS**. Całej macierzy repo nie wykonano. Testy te nie zastępują `npm ci`, Firebase Admin/Rules Emulator, kontroli uprawnień kont ani uruchomienia w przeglądarce. GitHub Actions wstrzymano z powodu limitu; WP-07 PARTIAL.

---

## WP-07 — test integralności aktywnego rosteru uczniów (2026-10-31)

Po pełnym zaufanym checkoutcie uruchom `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe regresje odrzucają niezatwierdzony **późniejszy** dokument zanim odczytano pierwszy `data()`, zmianę query/previous-document metadata po odczycie oraz podmianę ucznia pomiędzy preflightem a użyciem. Izolowane testy helpera w Node 22.16.0: **6/6 PASS**, dwie kontrole składni: PASS. Trzy odtworzone błędne scenariusze w pierwotnym helperze oraz poprawione 5/5 sond V8. Cały test pliku WWW i macierz offline nie zostały uruchomione: `git ls-remote` kończy się błędem DNS. Brak Firebase SDK/Emulator, backend lockfile/`npm ci`, Android/Gradle i testu przeglądarkowego. Nie uruchamiano GitHub Actions.

---

## WP-07 — weryfikacja niezmienności strony Firestore legacy (2026-10-31)

Pełny zaufany checkout, Node >=22:
```sh
node --test web/src/legacy-history-server-snapshot.test.js web/src/legacy-history-owner-guard.test.js
node tools/run-offline-tests.mjs
```
Regresja wymaga odrzucenia całej strony, gdy callback `data()` zmienia `metadata.hasPendingWrites` kolejnego dokumentu, podmienia element `docs` lub zmienia flagi metadanych całej strony po pierwszej walidacji. Poprawna zatwierdzona strona musi nadal zwracać odłączony publiczny payload. W obecnym przebiegu **12/12 testów PASS wyłącznie w adaptowanym harnessie V8**; natywne polecenia powyżej nie zostały uruchomione (DNS GitHub). Brak instalacji npm, Firebase SDK/Emulator, Gradle, Vite i live. GitHub Actions pominięte celowo; brak manualnego evidence. Kontrola klienta nie potwierdza izolacji danych w regułach legacy.

---

## WP-07 — odłączony snapshot przed drugą listą uczniów (2026-10-31)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/legacy-history-owner-guard.test.js web/src/legacy-history-server-snapshot.test.js`, potem `node tools/run-offline-tests.mjs`. Nowe przypadki testują zmianę `studentId`, prywatnego `solution` i zagnieżdżonego `rankingKey` przez callback końcowej listy uczniów, a także niedozwolone pola, gettery i sparse tablice. Koordynator kopiuje wyłącznie własne publiczne pola do nowego wyniku **przed** drugim odczytem listy. Testy dowodzą tylko granicy aplikacji, nie bezpieczeństwa serwerowych Rules.

W ograniczonym wykonaniu odtworzono błąd na starym kodzie i sprawdzono **3/3 sondy V8 PASS** po poprawce oraz **25/25 adaptowanych regresji V8 PASS** z dwóch istniejących plików testowych (prosty zamiennik node:test i asercji). Nowych testów natywnych nie wykonano na pełnym checkoutcie; brak Firebase SDK/Rules Emulator, `npm ci`, Gradle/Vite, środowiska produkcyjnego i manualnych akceptacji. Nie uruchamiano GitHub Actions (limit).

---

## WP-07 — natywna regresja opcji aktywnego odczytu WWW (2026-10-31)

Na **pełnym checkoutcie** (Node >=22) uruchom `node --test web/src/legacy-history-owner-guard.test.js`, a następnie `node tools/run-offline-tests.mjs`. Nowe testy odrzucają gettery opcji bez ich wykonania, prototypy z odziedziczonymi getterami, dodatkowe/symboliczne/ukryte klucze i sprawdzają poprawne wejście. Test istniejącego połączenia z `firebase.js` wymaga prawdziwego pliku WWW. W tej iteracji na **odtworzonym podzbiorze** uruchomiono natywnie 11 wybranych testów (PASS) oraz dwa `node --check` (PASS); testu odczytu `firebase.js` i pełnej macierzy **nie wykonano** lokalnie (checkout blokuje DNS). Testy nie są dowodem wykonania Firebase Emulator, `npm ci`, builda Vite/Android ani produkcyjnej autoryzacji. GitHub Actions pominięte z powodu limitu.

---

## WP-07 — test publicznych pól aktywnej historii WWW (2026-10-31)

Na pełnym checkoutcie z Node >= 22 uruchomić `node --test web/src/legacy-history-server-snapshot.test.js` i `node tools/run-offline-tests.mjs`, następnie na lokalnym Firebase Rules Emulator sprawdzić zachowanie historii usuniętych/przeniesionych uczniów. Testy jednostkowe obejmują brak pól spoza Attempt v1 i RankingCompatibilityKey v1, odrzucenie prywatnych kluczy i getterów w późniejszej stronie, zachowanie poprawnych pól oraz niezależne kopie. Zmiana nie wymusza migrowania dokumentów: niezgodne rekordy pozostają na serwerze i wymagają manualnego audytu, nie wolno ich automatycznie kasować.

**Wykonano:** w izolowanym katalogu Node.js 22.16.0, przed poprawką dwa testy regresyjne FAIL (ujawnianie `correctAnswer` i `rubric`), po poprawce natywne **11/11 PASS** oraz `node --check` **2/2 PASS**. Testowane bajty obu plików zostały porównane z blob SHA gałęzi GitHub. **Nie wykonano** pełnego checkoutu przez błąd DNS, `node tools/run-offline-tests.mjs`, Vite, Firebase Rules/Admin Emulator, `npm ci` / zweryfikowanego `backend/package-lock.json`, Gradle, produkcji ani wdrożenia. GitHub Actions pominięte (limit). Żadna bramka manualna nie jest zaliczona; WP-07 PARTIAL.

---

## WP-07 — regresja kasowania historii przez byłego właściciela (2026-10-31)

Na pełnym checkoutcie uruchomić `node --test tests/security-model.static.test.cjs`, następnie z `@firebase/rules-unit-testing` i uruchomionym **lokalnym** Firestore Rules Emulator `node --test tests/firestore.rules.test.cjs` oraz `node tools/run-offline-tests.mjs`. Nowy test Rules sprawdza odmowę usunięcia `attempts` i `skillStats` po przeniesieniu lub usunięciu ucznia, zachowanie obu dokumentów oraz pozytywny przypadek obecnego właściciela. Zwykły odczyt legacy pozostał bez zmian ze względu na zgodność zapytań i wciąż ma znane ryzyko historycznego właściciela. Wykonano tylko izolowane sprawdzenia statyczne i parsowanie testów, **bez Firestore Emulator** (nie ma pełnego checkoutu przez DNS), bez `npm ci`/potwierdzonego lockfile, Gradle/WWW E2E, deployu i operacji live. GitHub Actions pominięte (limit). WP-07 PARTIAL; backup, audyt, IAM, Auth/App Check, starsi klienci, rollback i zgoda operatora pozostają manualne.

---

## WP-07 — exact combined preflight options regression (2026-10-31)

On a complete trusted checkout with Node >= 22, run:

```sh
node --test tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

This adds coverage that `{db, unexpectedFlag}`, a null-prototype options object with extra fields, and a symbol-keyed options object are all rejected **before** querying Firestore. The existing normal `{db}` path remains valid. The exact production entrypoint and helper were SHA-matched to GitHub and checked with `node --check` (**2/2 PASS**); **5/5 native isolated Node tests PASS** using stub scanners and a stub summarizer. The repository's expanded real adapter suite and full runner were **not run**, because GitHub checkout DNS is unavailable. No Firebase Admin/Rules Emulator, `npm ci`, verified `backend/package-lock.json`, Android Gradle, Vite/browser or production check. Actions skipped due quota. This remains WP-07 PARTIAL; manual release gates still apply.

---

## WP-07 — wejścia bez getterów w czterech audytach operatorskich (2026-10-31)

Na zaufanym, kompletnym checkoutcie z Node >= 22:
```sh
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/admin-mirror-coverage.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs
node tools/run-offline-tests.mjs
```
Każdy z czterech zestawów ma nową regresję: getter parametru nie może się wykonać, niestandardowy prototyp i nieoczekiwane pola muszą zakończyć się neutralną odmową. W tej iteracji **nie uruchomiono** tych rozszerzonych testów na całym repo (DNS). Faktycznie uruchomiono tylko izolowany, natywny test `readAdminEntryOptions` w Node.js 22.16.0 (**6/6 PASS**) i `node --check` helpera (PASS); statycznie porównano podłączenie czterech eksportów. To nie potwierdza Firebase SDK ani pełnej zgodności integracyjnej. Brak `npm ci`, `backend/package-lock.json`, Emulatorów, Gradle/Vite oraz operacji live. Actions pominięte (limit). WP-07 PARTIAL.

---

## WP-07 — regresje getterów argumentów preflight (2026-10-30)

Nowe przypadki w `tools/attempt-backfill/admin-preflight-summary.test.mjs` oraz `admin-migration-preflight.test.mjs` wymagają neutralnej odmowy dla getterów własnych i odziedziczonych, bez ich uruchomienia i bez ujawnienia surowego wyjątku. Na pełnym zaufanym checkoutcie (Node >=22):

```sh
node --test tools/attempt-backfill/admin-preflight-summary.test.mjs tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Faktycznie wykonano lokalnie Node.js 22.16.0: **1/5 PASS przed poprawką, 5/5 PASS po poprawce** w skoncentrowanej suicie odtworzonej z dwóch plików produkcyjnych o identycznych SHA blob jak `main` przed zmianą, z atrapami tylko trzech importowanych skanerów (nie były wywoływane); **2/2 `node --check` PASS**. Testów repozytorium rozszerzonych o regresje **nie uruchomiono natywnie** — checkout blokuje DNS. Nie wykonano pełnego runnera, `npm ci`, zaufanego `backend/package-lock.json`, Firebase SDK/Emulator, Gradle/Vite ani live. GitHub Actions pominięto (limit). Żaden manualny gate nie został zaliczony; WP-07 PARTIAL.

---

## WP-07 — natywny test integracji preflight do wykonania na pełnym checkoutcie (2026-10-30)

```sh
node --check tools/attempt-backfill/admin-migration-preflight.test.mjs
node --test tools/attempt-backfill/admin-migration-preflight.test.mjs
node tools/run-offline-tests.mjs
```

Ósmy testowy scenariusz obejmuje także odmowę przy nieprawidłowym obiekcie `db`; pozostałe sprawdzają działanie trzech rzeczywistych adapterów z fikcyjnymi `DocumentSnapshot`. Rejestracja w siódmym pakiecie offline runnera oraz jego fikcyjnym checkoutcie została zaktualizowana. **Uruchomiono tylko pierwszy `node --check` (PASS) i osobny harness V8 8/8 PASS**, nie powyższe dwa polecenia testowe Node na pełnym repozytorium (DNS). Wymagane pozostają Firebase Admin/Rules Emulator na fikcyjnych kontach, lockfile z zaufanego `npm ci` i manualne bramki WP-07. Actions nie uruchamiano.

---

## WP-07 — łączny read-only preflight właścicieli i kopii v1/v2 (2026-10-30)

Na pełnym checkoutcie z Node >=22 wykonaj:
```sh
node --test tools/attempt-backfill/admin-preflight-summary.test.mjs
node --check tools/attempt-backfill/admin-preflight-summary.mjs
node --check tools/attempt-backfill/admin-migration-preflight.mjs
node tools/run-offline-tests.mjs
```
`inspectAttemptMigrationAdminPreflight({db})` nie ma CLI, inicjalizacji Firebase, obsługi kluczy ani zapisów. Zaufany operator musi sam wstrzyknąć uwierzytelniony Firestore Admin SDK po zatwierdzeniu uprawnień. Wspólny raport sumuje audyty właściciela legacy/v2 i pokrycia lustrzanych kopii; rozbieżne liczniki odrzuca neutralnie. Nie jest dowodem snapshotu ani zatwierdzeniem migracji. W izolowanym podzbiorze wykonano 9/9 testów Node sumatora i 3/3 kontrole składni. Nie wykonano pełnego checkoutu/runnera, SDK/Emulator, `npm ci` ani wdrożenia. Actions pominięte, WP-07 PARTIAL.

---

## WP-07 — sprawdzenie lustrzanych kopii historii bez instalacji SDK (2026-10-30)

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

## WP-07 — lokalne testy audytu historii legacy (2026-10-30)

`tools/attempt-backfill/admin-legacy-inventory.mjs` jest biblioteką do **operator-only / read-only** weryfikacji pełnej kolekcji `attempts`, w tym rekordów dawnych właścicieli lub usuniętych uczniów. Nie inicjalizuje żadnego SDK i nie zawiera sekretów. Na pełnym checkoutcie z Node >=22 wykonaj:

```sh
node --check tools/attempt-backfill/admin-legacy-inventory.mjs
node --check tools/attempt-backfill/admin-legacy-inventory.test.mjs
node --test tools/attempt-backfill/admin-legacy-inventory.test.mjs
node tools/run-offline-tests.mjs
```

Nowy test dołączono do offline runnera. W tym przebiegu natywnie na izolowanych, nowych plikach wykonano **9/9 PASS** i obie kontrole składni **PASS**; pełnego runnera nie uruchomiono (brak checkoutu z GitHub wskutek DNS). **Nie** uruchomiono Firebase Admin/Rules Emulator, prawdziwych usług, `npm ci`, sprawdzenia lockfile backendu, Gradle/Vite ani Actions (limit). W Emulator testy z fikcyjnymi studentami muszą obejmować usunięcie/przeniesienie właściciela, błąd strumienia, zmienione `updateTime`, podmianę dokumentów i odmowę udostępnienia danych dziecka. Żadnego skanowania produkcji bez osobnej zgody operatora i backupu. WP-07 PARTIAL.

---

## WP-07 — regresje zatwierdzonych stron historii legacy (2026-10-30)

Pełny checkout z Node >=22: `node --test web/src/legacy-history-server-snapshot.test.js web/src/legacy-history-owner-guard.test.js`, a następnie `node tools/run-offline-tests.mjs`. W Firebase Emulator (fikcyjne konto/uczniowie): odczyt indeksowany i fallback `getDocsFromServer`, oczekujące zapisy lokalne na poziomie `QuerySnapshot` i `DocumentSnapshot`, brak sieci/cache, błędna koperta, zmiana konta i indeks w budowie. Oczekujący lokalny zapis musi odmówić udostępnienia całej zdalnej historii bez wymazania lokalnych wyników.

W tym przebiegu natywnie uruchomiono **tylko** 7/7 testów nowego czystego modułu (Node 22.16.0) w odtworzonym podzbiorze oraz 2/2 `node --check`; zgodność ich Git blob SHA z gałęzią potwierdzona. Dodatkowo statycznie sprawdzono wszystkie punkty połączenia w prawdziwym `firebase.js` z GitHub. Nie wykonano istniejącej suity integracji, pełnego checkoutu/`run-offline-tests`, zweryfikowanego `backend/package-lock.json`/`npm ci`, Firebase Rules/Admin Emulator, Gradle, Vite/przeglądarki, live ani deployu. GitHub Actions świadomie pominięto (wyczerpany limit). **WP-07 PARTIAL.**

---

## WP-07 — testy aktywnej historii legacy i bieżącego właściciela (2026-10-30)

Aktywny `web/src/firebase.js` wywołuje teraz niezależny od SDK koordynator `web/src/legacy-history-owner-guard.js` przed publikacją wyników ze starego magazynu. Najpierw pobiera owner-scoped, serwerowo potwierdzoną listę uczniów, następnie starą historię (indeks lub fallback), a na końcu ponawia listę uczniów. Odrzuca zdalne wyniki dla usuniętego/przeniesionego ucznia, zmianę składu listy w trakcie odczytu, pending writes/cache i zmianę obiektu sesji. Nie czyści `localStorage` i nie migruje rekordów.

Na kompletnym checkoutcie Node >=22 wykonaj `node --test web/src/legacy-history-owner-guard.test.js`, następnie `node tools/run-offline-tests.mjs` (8 zestawów), a po zatwierdzeniu zależności testy w prawdziwym Firebase Rules/Admin Emulator z dwiema fikcyjnymi rodzinami. Sprawdź serwerowy `getDocsFromServer`, zapytanie `students where ownerUserId == uid`, przypadek przeniesienia profilu przed i podczas odczytu, usunięcie profilu z pozostawionym `attempts`, pending writes, utratę indeksu i powrót konta z tym samym UID. Osobno trzeba rozwiązać niezamkniętą serwerową regułę legacy: zmiana `allow read` może wymagać zmiany sposobu zapytania klienta, emulatora i planu zgodności starych wersji.

**W tym przebiegu wykonano faktycznie:** Node 22.16.0 `node --test` dla 8 testów czystego helpera na odtworzonym podzbiorze **8/8 PASS**; `node --check` modułu i testu **2/2 PASS**. Test statycznego połączenia z prawdziwym `firebase.js` nie był uruchomiony natywnie na kompletnym checkoutcie (pojedyncza próba w izolowanym katalogu zakończyła się ENOENT; rozdzielono ją od 8 testów helpera). Nie wykonano `node tools/run-offline-tests.mjs`, zaufanego `backend/package-lock.json`/`npm ci`, SDK/Rules Emulator, Gradle, Vite/przeglądarki, usługi live ani deployu. GitHub Actions nie uruchamiano (limit). Przed pełną ochroną: backup, audyt aktualnych i osieroconych wyników, IAM/Auth/App Check, reguły i indeksy, kompatybilność starszych klientów, billing/monitoring, rollback, ręczna zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — testy przypisania historycznego wyniku do aktualnego właściciela (2026-10-30)

Przygotowany czytnik v1/v2 odrzuca teraz wyniki historyczne, których `studentId` nie należy do potwierdzonej listy uczniów aktualnego właściciela, nawet gdy `ownerUserId` archiwum wskazuje stare konto. Zanim włączysz go do WWW, uruchom natywnie na pełnym checkoutcie:

```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js
node tools/run-offline-tests.mjs
```

Następnie na fikcyjnych danych w Rules/Admin Emulator przetestuj przeniesienie i usunięcie dziecka **przed** pierwszym odczytem, zmianę pomiędzy stronami, brakujące podkolekcje, zgodność starych klientów i ewentualne retry. W tym przebiegu wykonano tylko 35/35 adaptowanych callbacków V8 (poprzedni kod 33/35); natywnych Node, pełnego checkoutu, SDK/Emulator, `npm ci`, Gradle/Vite ani live nie uruchomiono. `backend/package-lock.json` pozostaje nieobecny. Nie traktować przygotowanego adaptera jako produkcyjnego bez backupu, IAM/Auth/App Check, audytu danych i ręcznej zgody. Actions pominięte celowo (limit).

---

## WP-07 — test końcowej listy uczniów przy złożonym odczycie historii (2026-10-30)

Przygotowany odczyt Attempt v1/v2 przed zwróceniem wyniku ponownie sprawdza owner-scoped listę uczniów po pobraniu wszystkich stron. Regresje w `web/src/attempt-validated-read.test.js` symulują usunięcie/zmianę właściciela ucznia, nowego ucznia i podmianę o tej samej liczbie dokumentów, wylogowanie podczas końcowego zapytania oraz lokalne `hasPendingWrites:true`. Czytnik ma odmówić całej historii, nie zwrócić częściowego wyniku. Zapytanie potwierdzające również musi być wyłącznie serwerowe.

Po odzyskaniu pełnego checkoutu z Node >=22 uruchom:
```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```
Dopiero po osobnym przeglądzie zaufanych zależności i lockfile przeprowadź Firebase Rules/Admin Emulator na fikcyjnych właścicielach, studentach i wynikach; sprawdź dwa konta, usuniętego rodzica, zmianę właściciela podczas stron, nowe dziecko między zapytaniami, brak indeksu, zmianę sesji oraz niezatwierdzone zapisy. W tej iteracji faktycznie wykonano **64/64 adaptowanych przypadków V8** na kodzie gałęzi (nie natywne `node --test`) i 4 sondy przed/po. Pełnego checkoutu, real SDK, Emulator, `npm ci`, Gradle ani testów przeglądarkowych nie wykonano. Nie używaj tych wyników jako podstawy do włączenia czytnika w `firebase.js`. GitHub Actions pominięte (limit); manualne bramki z `docs/ATTEMPT_STORAGE_V2_WP07.md` pozostają obowiązkowe.

---

## WP-07 — test złożonego odczytu po weryfikacji pending writes (2026-10-30)

Na pełnym checkoutcie Node >=22 wykonaj `node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js`, a potem `node tools/run-offline-tests.mjs`. Po zmianie adaptera wymuszającej `hasPendingWrites:false` stara atrapa composed-read nie podawała metadanych zapytania ani dokumentu: w adaptowanym V8 5/9 przypadków przechodziło, a poprawne odczyty były błędnie odrzucane. Naprawiono fixture, dodano trzy regresje odmowy dla pending legacy, pending v2 oraz brakujących metadanych; na kodzie i testach gałęzi 12/12 PASS w **adaptowanym V8**, nie w Node na pełnym checkoutcie. Testów Firebase Emulator, `npm ci`, Vite, Android/Gradle i live nie uruchomiono. GitHub Actions pominięto z powodu limitu. Przed aktywacją obowiązują wszystkie dotychczasowe ręczne bramki WP-07.

---

## WP-07 — niepotwierdzone zapisy w odczycie historii (2026-10-30)

Po pełnym checkoutcie z Node >= 22 uruchom:
```sh
node --test web/src/attempt-firestore-pages.test.js web/src/attempt-validated-read.test.js
node tools/run-offline-tests.mjs
```
Testy obejmują `getDocsFromServer` z `fromCache:false`, ale `hasPendingWrites:true` na odpowiedzi zapytania lub dokumencie, brak pola `hasPendingWrites`, odczyt legacy przerwany po wcześniejszej stronie oraz dotychczasową paginację i izolację kont. Przed aktywacją odczytu wykonaj na **fikcyjnych kontach w Firebase Rules Emulator** test pending writes i scenariuszy wylogowania, po zatwierdzeniu prawdziwego SDK i obu lockfile; testy lokalne nie potwierdzają zachowania live.

W tej iteracji wykonano 17/17 adaptowanych testów V8 na rzeczywistych źródłach z GitHub; nowe regresje na poprzednim kodzie: 13/17. **Nie uruchomiono** pełnej natywnej suity Node, offline runnera, `npm ci`, Firebase Emulator, Androida/Gradle, Vite/przeglądarki ani live (git/clone blokuje DNS). Brakuje zaufanego `backend/package-lock.json`; GitHub Actions świadomie pominięto z powodu limitu. WP-07 nadal PARTIAL.

---

## WP-07 — testy walidacji czasu Attempt (2026-10-30)

Na Node >=22 i pełnym checkoutcie: node --test web/src/attempt-completed-at.test.js web/src/attempt-dual-read.test.js tools/attempt-backfill/create-only.test.mjs, następnie node tools/run-offline-tests.mjs. Nowa niezależna suita sprawdza daty przestępne, odrzucenie kalendarzowych normalizacji Date, jawny offset, chronologię przesuniętych stref i precyzję podmilisekundową. Regresje na obu integracjach sprawdzają odrzucenie nieważnej daty przed migracją oraz kolejność sortowania. Wykonano natywnie jedynie 4/4 testów nowego helpera na lokalnym podzbiorze, plus node --check; pełny checkout blokuje DNS GitHub. Nie twierdzić, że wykonano pełny Node test, npm ci, lockfile backendu, Admin/Rules Emulator, Gradle/Vite lub live. Actions pominięte z powodu limitu.

---

## WP-07 — regresje descriptor-safe dual-read wrapper (2026-10-30)

Na pełnym checkoutcie (Node >=22) uruchom `node --test web/src/attempt-dual-read.test.js`, `node --check web/src/attempt-dual-read.js` oraz `node tools/run-offline-tests.mjs`. Dodano trzy testy: getter w `legacy.data`, gettery `versioned.path/data`, poprawne opakowania o prototypie `null`. **Wykonano** 17/17 adaptowanych testów w izolowanym V8 na źródłach GitHub; na poprzednim kodzie 15/17, w tym dwa nowe FAIL. Nie była to natywna suita Node: `node:test` i asercje zamieniono na uproszczony harness. `git ls-remote` kończy się błędem DNS; brak pełnego checkoutu, ośmioetapowego runnera, zaufanego `backend/package-lock.json`/`npm ci`, Firebase Admin/Rules Emulator, Gradle/Vite i wdrożenia. GitHub Actions nie uruchamiano (limit). Manualne bramki WP-07 pozostają obowiązkowe.

---

## WP-07 — test deskryptorów wejścia uprzywilejowanego backfillu (2026-10-30)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs` i `node tools/run-offline-tests.mjs`. Dopiero potem Firestore Rules/Admin Emulator na sztucznych właścicielach i wynikach; nie używaj live. Cztery nowe przypadki testowe obejmują: odmowę bez wykonania getterów legacy, getter istniejącego v2, świeży snapshot z accessor w fazie `write:true` i zgodność źródła o prototypie `null`.

**Wykonano:** 28/28 PASS w adaptowanym JavaScript V8 na pięciu dokładnych plikach GitHub; lekki substytut `node:test` oraz kopia/porównanie JSON, nie Node.js na pełnym checkoutcie. Na kodzie starego `main` 25/28 PASS; 3 nowe regresje FAIL. DNS blokuje pełny checkout; brak natywnego `node --test`, offline runnera, `npm ci`, zatwierdzonego `backend/package-lock.json`, Firebase Emulator, Gradle, WWW oraz manualnego dowodu. GitHub Actions świadomie niewykonywane z powodu limitu. WP-07 nadal PARTIAL.

---

## WP-07 — test wejścia niezależnego od referencji (2026-10-30)

Po pełnym checkoutcie Node >=22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs`, `node tools/run-offline-tests.mjs`; następnie Firebase Admin/Rules Emulator na fikcyjnych danych. Nowe przypadki weryfikują, że zmiana przekazanej tablicy rekordów między `await` nie modyfikuje bazowego eksportu, a mutacja obiektu `getLegacy` po sprawdzeniu nie trafia do `doc.create`. Trzeci przypadek zachowuje dozwolony obiekt bez prototypu. W tej iteracji rzeczywiście uruchomiono 24/24 adaptowanych testów JavaScript V8 (21 istniejących i 3 nowe; dwie regresje FAIL przed poprawką), bez natywnego Node i bez emulatora. Brak pełnego checkoutu przez DNS, zależności backend/lockfile i manualne evidence niezweryfikowane. Actions nie uruchamiano.

---

## WP-07 — testy pełnego preflight create-only (2026-10-30)

Na pełnym checkoutcie z Node >= 22 uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, `node --check tools/attempt-backfill/create-only.mjs` i `node tools/run-offline-tests.mjs`. Pięć nowych regresji sprawdza: wadliwy późniejszy rekord, późniejszy konflikt właściciela/celu, kolejność dwóch odczytów wszystkich kandydatów, zmianę między preflight a zapisem oraz jawną możliwość częściowego zapisu przy awarii w fazie drugiej. Emulator Admin/Rules z prawdziwym SDK musi osobno sprawdzić transakcyjną semantykę `doc.create`, właściciela i zachowanie częściowego wsadu; nie używać produkcyjnej bazy ani rzeczywistych danych dzieci.

W tym przebiegu wykonano 7/7 lokalnych testów izolowanego algorytmu ze stubami zależności i 2/2 kontrole składni (Node 22.16.0), a jedną regresję potwierdzono przez FAIL na starszym algorytmie. Pięć dopisanych testów repozytorium nie zostało jeszcze uruchomionych w pełnym środowisku. Git clone blokowany DNS; bez `npm ci`, backend lockfile, Firestore Emulator, Gradle, Vite, live i Actions (limit). Nie deklarować WP-07 DONE.

---

## WP-07 — regresja zmieniającego się profilu rodzica (2026-10-30)

Na pełnym checkoutcie z Node >=22 uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, `node --check tools/attempt-backfill/admin-v2-inventory.mjs` i `node tools/run-offline-tests.mjs`. Atrapa rodzica ma teraz `updateTime` dla istniejących dokumentów; każdy unikalny rodzic jest odczytywany dwa razy. Testy obejmują także usunięcie/odtworzenie profilu, zmianę rewizji i właściciela przy niezmienionych danych `attemptsV2`. W tej zmianie 15/15 testów Node PASS oraz 5/5 kontroli składni na ręcznie odtworzonym podzbiorze zależności, bez pełnego checkoutu. Obowiązkowy kolejny etap: prawdziwe Firebase Admin/Rules Emulator na danych fikcyjnych oraz pełna macierz offline, lockfile backendu i manualne bramki bezpieczeństwa. Bez Actions (limit). WP-07 PARTIAL.

---

## WP-07 — testy podwojnego skanowania Admin v2 (2026-10-30)

Po uzyskaniu pelnego checkoutu z Node >=22 uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, `node --check tools/attempt-backfill/admin-v2-inventory.mjs` i `node tools/run-offline-tests.mjs`. Atrapy Admin SDK wymagaja teraz `updateTime:{seconds,nanoseconds}`; testy sprawdzaja dwa `stream()`, dwa `count()`, edycje, podmiane przy stalym count, duplikat, uciecie i nieprawidlowa rewizje. W Firebase Admin/Rules Emulator z prawdziwym SDK konieczne sa fikcyjne profile i jednoczesny zapis/usuniecie pomiedzy skanami.

Wykonano 12/12 adaptowanych przypadkow testowych w izolowanym JS V8 oraz 10/10 dodatkowych prob, a nie natywny Node na pelnym repo (DNS GitHub). Nie wykonano Firebase Emulator, backendowego lockfile/`npm ci`, Gradle/Vite ani wdrozenia. Actions pominieto (limit). WP-07 PARTIAL.

---

## WP-07 — testy read-only adaptera Admin inwentaryzacji (2026-10-30)

Na pelnym checkoutcie (Node >= 22) uruchom `node --test tools/attempt-backfill/admin-v2-inventory.test.mjs tools/attempt-backfill/audit-v2-parents.test.mjs`, nastepnie `node tools/run-offline-tests.mjs`. Nowy test jest ujety w siodmej z osmiu suit. Wymaga tylko wstrzyknietej atrapy Firestore Admin, bez sieci i poswiadczen. Kod biblioteczny `inspectAttemptV2AdminInventory({db})` wymaga osobno zatwierdzonej, zaufanej instancji Admin SDK; nie dodawaj kluczy do repo ani nie uruchamiaj na produkcji w ramach automatycznych testow. Dla emulatora sprawdz count/stream/count, brak rodzica, utrate pelnosci skanu, zmiane rekordow miedzy odczytami i owner mismatch; pozostaw dane testowe prywatne.

Faktycznie wykonano izolowane 9/9 testow Node.js 22.16.0 oraz 2/2 kontrole skladni nowych plikow. Pelnego checkoutu, osmiu suit, Firebase Admin/Rules Emulator, npm ci/lockfile, Android/Gradle, WWW/Vite, produkcji i deployu nie wykonano; brak DNS GitHub. GitHub Actions nie uruchamiano. **WP-07 PARTIAL**.

---

## WP-07 — kontrola osieroconych dokumentów v2 (2026-10-30)

Po pełnym checkoutcie Node >=22 uruchom `node --test tools/attempt-backfill/audit-v2-parents.test.mjs`, następnie `node tools/run-offline-tests.mjs`. Test tworzy wyłącznie fikcyjne koperty i atrapę asynchronicznej enumeracji. **Wykonano 8/8 natywnych testów PASS i 2/2 kontroli składni** w izolowanym podzbiorze, nie w pełnym checkoutcie. Audyt live nie jest tu włączony: zaufany operator Admin SDK musi osobno zapewnić kompletny, niefiltrowany `collectionGroup('attemptsV2')` (w tym osierocone podkolekcje), odczyty `getStudent` i prywatną kontrolę spójności. Nie uruchamiano rzeczywistych danych, emulatorów, `npm ci`, Gradle, Vite ani Actions. Manualne bramki WP-07 pozostają w mocy.

---

## WP-07 — lokalna regresja integralności przed backfill (2026-10-30)

Na pełnym checkoutcie (Node >= 22) uruchom `node --test tools/attempt-backfill/create-only.test.mjs`, a następnie `node tools/run-offline-tests.mjs`. Testy obejmują odmowę dla procentu niezgodnego z punktami, zerowego maksimum, przekroczenia maksimum, tolerancję historycznych procentów i ujemne punkty po karach. Import bez-zależnościowego `web/src/attempt-score-integrity.js` nie dodaje pakietu npm.

W tym podpakiecie faktycznie przeprowadzono lokalnie 16/16 testów Node 22.16.0 oraz kontrole składni na odtworzonym zestawie źródeł (SHA modułów zgodne z GitHub), a dwie regresje na poprzednim kodzie poprawnie wykazały brak zabezpieczenia. **Nie** był to kompletny checkout, Firebase Rules/Admin Emulator, test realnego SDK, `npm ci`, Gradle ani test żywej usługi. GitHub Actions pominięto z powodu limitu. Biblioteka nadal nie jest narzędziem do automatycznej migracji: wymagane pozostają backup, Rules deploy, audyt uprawnień i ręczna zgoda operatora.

---

## WP-07 — testy złożonego odczytu v1/v2 (2026-10-30)

W repo znajduje się nowy, **nieaktywny** moduł `web/src/attempt-validated-read.js` i `web/src/attempt-validated-read.test.js`. Na pełnym checkoutcie Node >=22 uruchom:

```sh
node --test web/src/attempt-validated-read.test.js web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js
node tools/run-offline-tests.mjs
```

Dopiero po zweryfikowaniu zaufanych zależności i lockfile testuj Firebase Rules/Admin Emulator z fikcyjnymi rodzicami oraz dwiema historiami o tym samym `attemptId`. Uwzględnij stronicowanie ponad limit, współbieżne zmiany między stronami, cache/serwer, wylogowanie i ponowne logowanie na to samo UID, indeks, usunięte dokumenty uczniów i osierocone v2. Bez testów i manualnych bramek nie importuj helpera do `firebase.js`.

**W tym cyklu rzeczywiście wykonano tylko:** 8/8 regresji na dokładnych plikach branch GitHub po adaptacji z `node:test` do JavaScript V8, z kompilacją składni modułów w pamięci. To nie jest natywny Node i nie zastępuje emulatora. Pełny checkout zablokowany DNS `github.com`; nie wykonano `npm ci`, backend lockfile, pełnego offline runnera, Vite/browser, Gradle, SDK/Rules/Admin Emulator, produkcji ani deployu. GitHub Actions celowo pominięto (limit), brak nowej zależności npm. **WP-07 PARTIAL.**

---

## WP-07 — nieaktywny SDK page reader Attempt v1/v2 (2026-10-30)

Przygotowano `web/src/attempt-firestore-pages.js`, **niepodłączony** do `firebase.js`. Wariant z wstrzykniętym modularnym Firebase SDK używa wyłącznie `getDocsFromServer`, `where('ownerUserId','==',uid)`, `orderBy(documentId())`, stronicowania po snapshotach i dodatkowego dokumentu-sentinela. Czyta v2 tylko spod zweryfikowanych dokumentów uczniów; nie używa kolekcji zbiorczej. Przed użyciem klient musi posiadać zatwierdzone Rules, backup, testy emulatorowe oraz przygotowany rollback i przekazać wynik przez istniejący `collectCompleteOwnerAttemptSnapshots` i `reconcileAttemptHistoryDualRead`.

Uruchom na pełnym checkoutcie: `node --test web/src/attempt-firestore-pages.test.js web/src/attempt-snapshot-pages.test.js`, `node tools/run-offline-tests.mjs` i testy Firestore Rules/Admin Emulator na nieprodukcyjnych pseudonimach. W tym cyklu faktycznie wykonano **24/24 PASS** w natywnym Node 22.16.0 na odtworzonym podzbiorze (13 nowego adaptera, 11 istniejącego koordynatora), **2/2** kontrole składni; Git SHA nowego kodu i kopii zależnych helperów są zgodne. Nie wykonano pełnego checkoutu z uwagi na DNS GitHub, `npm ci`, pełnej macierzy, emulatorów, prawdziwego SDK, Vite, Gradle ani live. `backend/package-lock.json` nieobecny; GitHub Actions celowo pominięte z powodu limitu. WP-07 PARTIAL.

---

## WP-07 — kompletność limitowanej historii WWW (2026-10-29)

Dla legacy Firestore odczyt indeksowany pobiera maksymalnie 501 dokumentów, żeby wykryć wynik ponad 500 przed odfiltrowaniem wadliwych kopert; właścicielski fallback również odmawia przekazania 501. wyniku. Zamiast dotychczasowego niejawnego `.slice(0,500)` rzucany jest `history/too-large` i zachowywany cache/pending. Nie jest to nowy dual-read ani zmiana schematów. Sprawdź `node --test web/src/cloud-utils.test.js`, `node tools/run-offline-tests.mjs`, następnie na zatwierdzonych zależnościach Firebase Emulator i realną integrację sesji/indeksu z >500 próbami testowymi. Osobno przetestuj brak `payload.completedAt`, równoległe zapisy i zgodność starych klientów.

Na dokładnej wersji gałęzi przeprowadzono 12/12 prób V8, ale cztery dopisane testy Node **nie zostały wykonane** (brak pełnego checkoutu przez DNS). `npm ci`, Firebase Emulator, Vite, Gradle, live Firebase i deployment również nie zostały wykonane; Actions pominięto z powodu limitu. WP-07 nadal PARTIAL.

---

## WP-07 — testy nieaktywnego koordynatora stronicowania Attempt (2026-10-29)

Nowy `web/src/attempt-snapshot-pages.js` nie korzysta z Firebase SDK ani nie modyfikuje bieżącego klienta WWW. Na pełnym checkoutcie uruchom `node --test web/src/attempt-snapshot-pages.test.js web/src/attempt-dual-read.test.js`, `node --check web/src/attempt-snapshot-pages.js` i `node tools/run-offline-tests.mjs` (ósma grupa obejmie nowy test). Potem, po zatwierdzeniu zależności, wykonaj Firebase Rules/Admin Emulator i przegląd rzeczywistego stronicowania wyłącznie po właścicielu. Nie używaj niepełnej historii ani zastępczego `slice(0,500)` jako potwierdzenia pełnego snapshotu.

W tym podpakiecie rzeczywiście wykonano w Node.js 22.16.0 test nowego koordynatora `11/11 PASS` i dwie kontrole składni na odtworzonym podzbiorze. SHA obu nowych plików odpowiadają GitHub; pełnego checkoutu, macierzy offline, `npm ci`, emulatorów, builda WWW, Gradle i live Firebase nie wykonano (DNS github.com). GitHub Actions celowo pominięto (limit). Żadnego v2-read/write, backfillu ani deployu nie wykonano. **WP-07 PARTIAL.**

---

## WP-07 — regresje przygotowanego dual-read Attempt (2026-10-29)

Na pełnym checkoutcie z Node >= 22 wykonaj `node --test web/src/attempt-dual-read.test.js web/src/attempt-storage-v2.test.js web/src/attempt-identity.test.js`, następnie `node tools/run-offline-tests.mjs` (nowy test trafia automatycznie do ósmej suity `web/src/*.test.js`). Po instalacji zaufanych zależności obowiązkowo uruchom Rules/Admin Emulator na syntetycznych kontach rodziców i dwóch profilach z tym samym attemptId. Przed integracją Firestore SDK sprawdź też pełność obu snapshotów, indeksy, zmianę sesji, konflikt nieidentycznych kopii, zachowanie lokalnego cache i zgodność starych klientów.

W tym podpakiecie uruchomiono lokalnie Node.js 22.16.0: `node --test web/src/attempt-dual-read.test.js` **13/13 PASS** i `node --check` dwóch nowych plików **2/2 PASS**. Zależne helpery odtworzono z `main`; Git blob SHA nowych i istniejących plików zweryfikowano z repo. Nie wykonano pełnego checkoutu (DNS GitHub), macierzy offline, `npm ci`, Firebase Emulator/SDK, Android/Gradle, przeglądarki, usług live ani wdrożenia. Actions celowo pominięto (wyczerpany limit). Moduł nie jest aktywny w WWW; **WP-07 PARTIAL**.

---

## WP-07 — testy biblioteki create-only backfill Attempt v2 (2026-10-29)

Nowa biblioteka `tools/attempt-backfill/create-only.mjs` jest domyślnie dry-run i nie importuje Firebase Admin SDK. Przed użyciem operator musi zapoznać się z `docs/ATTEMPT_STORAGE_V2_WP07.md`, przygotować backup i uzyskać osobne manualne evidence dla Rules Emulator, deployu Rules, autoryzacji oraz zgodności klientów. Żadnego backfillu w tym podpakiecie nie uruchamiano.

Sprawdź na pełnym checkoutcie: `node --test tools/attempt-backfill/create-only.test.mjs`, `node --test tools/run-offline-tests.test.mjs` oraz `node tools/run-offline-tests.mjs`. Zestaw nowego podpakietu jest włączony do siódmej suity `offline runner regression tests`, więc liczba etapów pozostaje **osiem**. Po zatwierdzeniu zależności przeprowadź Firebase Admin/Rules Emulator; dopiero potem rozważ prawdziwy adapter używający wyłącznie atomowego `doc.create`.

**Wykonano lokalnie** w izolowanym podzbiorze o niezmienionych blobach istniejących helperów: Node 22.16.0, `node --test tools/attempt-backfill/create-only.test.mjs` **13/13 PASS**, `node --check` modułu i testu PASS. Pełnego checkoutu, całego offline runnera, Firebase Emulator, `npm ci`, Android/Gradle, Vite i wdrożenia nie wykonano (DNS GitHub). GitHub Actions celowo pominięto.

---
## WP-07 — testy przygotowanego magazynu historii v2 (2026-10-29)

Na pełnym checkoutcie (Node >=22) wykonaj `node --test web/src/attempt-identity.test.js web/src/attempt-storage-v2.test.js`, `node --test tests/security-model.static.test.cjs`, `node tools/run-offline-tests.mjs`, a po kontrolowanym zainstalowaniu zaufanych zależności: `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-rules 'npm run test:firestore'`. Emulator powinien potwierdzić dwa fikcyjne profile z tym samym `attemptId`, osobne dokumenty v2, niezmienność legacy, owner isolation, brak klientowego rankingu, odmowę zmiany ucznia i zakaz ujawnienia answer key. Nie wykonuj eksportu dzieci do publicznego repo.

W tym podpakiecie wykonano **8/8** izolowanych testów natywnego Node 22.16.0 i **2/2** kontrole składni, ale **nie** pełny checkout, reguły w emulatorze, instalacje npm ani deploy. Actions pominięto (limit). Ten kod nie przełącza WWW na v2 i nie migruje danych. Procedura i manualne bramki: `docs/ATTEMPT_STORAGE_V2_WP07.md`. WP-07 PARTIAL.

---

## WP-07 — regresja kolizji historii WWW/Firestore (2026-10-29)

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

## WP-07 — regresja lokalnego łączenia historii WWW (2026-10-29)

Na pełnym checkoutcie Node >=22 uruchom `node --test web/src/history-merge-regression.test.js web/src/history-score-text.test.js web/src/regression.test.js` oraz `node tools/run-offline-tests.mjs`. Ręcznie sprawdź na nieprodukcyjnym koncie z dwoma pseudonimowymi profilami, że odtworzone wpisy z takim samym `attemptId` nie znikają między profilami. Sprawdź też konflikt prawidłowego rekordu Firestore i uszkodzonej lokalnej kopii, bez prawdziwych danych dzieci. To nie dowodzi bezpieczeństwa kolizji identyfikatora `attempts/{attemptId}` przy zapisie do Firestore.

W tym cyklu natywnie wykonano tylko **7/7** skoncentrowanych testów Node 22.16.0 na lokalnie odtworzonym helperze i **2/2** sprawdzenia składni. Pełnego checkoutu, suite WWW, ośmiu etapów offline, `npm ci`, Gradle, emulatorów i usług live nie wykonano (DNS GitHub/npm). Actions nie uruchamiano ze względu na limit. WP-07 nadal PARTIAL.

---

## WP-07 — odczyt punktacji starej historii WWW (2026-10-29)

Po pełnym checkoutcie (Node >=22) wykonaj `node --test web/src/history-score-text.test.js`, `node --check web/src/main.js` i `node tools/run-offline-tests.mjs`. W ręcznym teście przeglądarkowym sprawdź poprawny wynik ułamkowy i ujemną karę, a następnie w odizolowanym profilu z nieprodukcyjnymi danymi wprowadź błędne tekstowe `totalPoints` lub `maxPoints` w lokalnej historii. Widok nie może interpretować tych wartości jako HTML, wyświetli neutralny opis i nie skasuje historii. Nie używaj rzeczywistych danych dzieci w testach.

W tym przebiegu wykonano 7/7 natywnych testów Node 22 na niezależnym helperze i 2/2 kontrole składni jego plików; głównego UI, macierzy offline, emulatorów, `npm ci` i Gradle nie uruchomiono. Actions pominięto ze względu na limit. Cały WP-07 pozostaje PARTIAL.

---

## WP-07 — regresje prywatnej diagnostyki konta WWW (2026-10-29)

Po pełnym checkoutcie (Node >=22) uruchom:

```sh
node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js web/src/cloud-utils-account-switch.test.js web/src/cloud-utils-diagnostics.test.js
node --check web/src/cloud-utils.js
node --check web/src/firebase.js
node tools/run-offline-tests.mjs
```

Nowe testy obejmują niejawne ujawnienie surowego `error.code`, rzucające gettery i Proxy, zmianę konta w czasie odczytu App Check, profili ucznia i historii oraz prawidłową prezentację statycznych kategorii błędów. Wykonano **8/8 przypadków w adaptowanym V8 na plikach GitHub**, a nie natywne `node --test`; dodatkowo 16/16 prób funkcjonalnych V8 na kandydacie. Pełny checkout blokuje DNS; root/backend `npm ci`, Firebase Emulator, Vite/browser, Gradle i testy produkcyjne nie zostały wykonane. W przeglądarce z prawdziwym kontem należy sprawdzić diagnostykę, opóźniony App Check i przełączenie konta, upewniając się, że widok nie pokazuje starych danych. Nie osłabiaj zasad Firebase.

---

## WP-07 — wylogowanie podczas odczytu historii WWW (2026-10-29)

Odczyt historii indeksowanej musi używać tego samego `stillCurrent` co stronicowanie owner-only. Gdy logowanie zmieni się w trakcie `getDocs`, nie wolno wyświetlić spóźnionego wyniku ani zmienić trybu pobierania po błędzie indeksu. Testy: `node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js web/src/cloud-utils-account-switch.test.js`. Zapisane pięć nowych przypadków uwzględnia oczekujące Promise, zmianę właściciela, błąd indeksu i zachowanie bez regresji dla aktywnego użytkownika. W środowisku bez działającego DNS GitHub wykonano wyłącznie **24/24 callbacków w adaptowanym V8** (w tym pięć nowych), nie natywny Node, pełny offline runner, emulator ani produkcyjną autoryzację. Bez nowych zależności.

---

## WP-07 — regresje dostępu do diagnostyki błędów WWW (2026-10-29)

Przy zmianach `web/src/cloud-utils.js` uruchom na pełnym checkoutcie:

```sh
node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js
node --check web/src/cloud-utils.js
node tools/run-offline-tests.mjs
```

Regresje obejmują błędne/niestabilne gettery SDK, odwołany Proxy, niebezpieczną konwersję `code.toString()`, niezawężanie odczytu historii bez prawdziwego sygnału brakującego indeksu i zachowanie statycznych informacji Auth/App Check. W tym cyklu potwierdzono **19/19** callbacków dwóch testów w dostosowanym JavaScript V8 oraz **15/15** ukierunkowanych prób na odczytanym z GitHub module. To **nie** był natywny Node test runner. Pełny checkout blokuje DNS; instalacja, Vite, emulatory, Android oraz ręczny odbiór pozostają niewykonane. GitHub Actions pominięto ze względu na limit, WP-07 nadal PARTIAL.

---

## WP-07 — pełne etykiety diagramów bez truncation (2026-10-29)

Regresje sprawdzają, czy przekroczenie limitu tytułu/etykiety/komórki tabeli kończy się błędem zamiast utratą części danych oraz czy dokładny limit i brak opcjonalnego tytułu zachowują poprzednie działanie.

Na pełnym checkoutcie uruchom `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Testy z zaszytymi JSON w Android wymagają prawdziwego `org.json` i Gradle; lokalny smoke `kotlinc` samego helpera nie zastępuje tych testów. Dalej obowiązują backend `package-lock.json`, kontrolowane `npm ci`, Firebase Emulator i ręczny odbiór funkcji live. GitHub Actions są pominięte z uwagi na limit.

---

## WP-07 — walidacja opisów diagramów w Androidzie i WWW (2026-10-29)

Uruchom na kompletnym checkoutcie `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Nowe przypadki sprawdzają, czy `null`, obiekt i boolean nie stają się etykietą, nieobsługiwany klucz wielokąta nie znika, a `__proto__` nie usuwa punktu osi. Kontrole pozytywne obejmują etykiety tekstowe, skończone numeryczne komórki tabeli oraz puste, opcjonalne etykiety siatki sześcianu.

W tym podpakiecie faktycznie odtworzono błąd, uruchomiono **9/9 adaptowanych testów V8** na kodzie zgodnym z blobami GitHub i skompilowano/uruchomiono sam helper Kotlin na atrapach. Nie wykonano pełnego natywnego Node/JUnit, Gradle ani Firebase Emulator; nie ma zatwierdzonego `backend/package-lock.json`. GitHub Actions celowo pominięte. WP-07 PARTIAL.

---

## WP-07 — regresja parsowania grafik Android/WWW (2026-10-29)

Poprawny brak opcjonalnych `filledCells`, `points`, `labels` lub `faceLabels` nadal oznacza domyślny pusty zbiór, lecz pole **obecne z błędnym typem** ma kończyć normalizację błędem. Nie wolno zamieniać takiego payloadu na pusty diagram. Dotyczy Android `GeneratedVisualParser`, WWW `normalizeVisual` i falsy nienullowych wejść `renderVisual`. W pełnym repo uruchom `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs` oraz `gradle --no-daemon testDebugUnitTest`. Kotlinowy fragment guardów przeszedł `kotlinc` na atrapach, V8 wykonał próby jednostkowe, ale testów Node i Androida w pełnym projekcie nie wykonano (DNS). GitHub Actions pominięte (limit). WP-07 pozostaje PARTIAL.

---

## WP-07 — regresje ukończenia i lokalnego eksportu WWW (2026-10-29)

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

## WP-07 — spójność szczegółów scoringu w wydruku WWW (2026-10-29)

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

## WP-07 — spójność zakończenia sesji i wydruku WWW (2026-10-29)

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

## WP-07 — regresja metadanych wydruku/PDF WWW (2026-10-29)

Przy zmianach `web/src/print.js` uruchom `node --test web/src/print.test.js` oraz `node --check web/src/print.js`. Test dodatkowo sprawdza, czy spreparowane `grade` i `points` nie tworzą aktywnych znaczników w arkuszu bez odpowiedzi ani w ukończonym arkuszu z rozwiązaniami. W tym cyklu: natywny Node 22.16.0, **4/4 PASS**, składnia **2/2 PASS** na plikach o Git blob SHA zgodnym z branch; zastępczy `renderVisual` obsługiwał wyłącznie `visual:null`. Testowanie prawdziwych diagramów, `window.open`, `document.write` i PDF w przeglądarce pozostaje niewykonane. Brak pełnego checkoutu i `npm ci` (DNS GitHub), emulatorów i live evidence. Nie oznaczać WP-07 jako DONE.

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

## WP-07 — składnia JavaScript WWW i CommonJS w macierzy offline (2026-10-28)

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

## WP-07 — składnia backendu i modułów wspólnych bez SDK (2026-10-28)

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

## WP-07 — bezpieczeństwo kluczy `distractorReasons` (2026-10-28)

Prywatne mapy uzasadnień na nowych arkuszach mają jawnie sprawdzane
nazwy pól (bez metadanych prywatnych/prototypu, znaków niewidocznych
i zduplikowanych identyfikatorów). Po checkoutcie uruchom
`node --test shared/generator-protocol.test.mjs backend/test/private-answer-text-guard.test.mjs backend/test/gemini-model-ports.test.mjs`
oraz `node tools/run-offline-tests.mjs`. W tym cyklu wykonano
18/18 izolowanych prób V8, nie pełną suitę natywną.
Zależności, ręczny odbiór: `backend/PRIVATE_REASON_KEYS_WP07.md`.

---

## WP-07 — odmowa sprzecznego sukcesu modelu (2026-10-28)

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

## WP-07 — zgodność matematycznych tekstów opcji shared/backend (2026-10-28)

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

## WP-07 — wagi jednego formatu odpowiedzi na pytanie (2026-10-28)

Na pełnym checkoutcie uruchom: node --test backend/test/reference-answer-format-mass.test.mjs backend/test/reference-features.test.mjs backend/test/reference-feature-controls.test.mjs; następnie node tools/run-offline-tests.mjs. Jeśli featureDistributions jest obecne, answerFormats musi zawierać co najmniej jedną etykietę, a suma jego wag musi wynosić 1 z tolerancją zaokrąglenia do sześciu miejsc. Pozostałe rodziny mogą być wieloetykietowe. Nie naprawiaj danych zatwierdzonych automatycznie.

W tym podpakiecie wykonano tylko nowy test natywny Node 22 (3/3 PASS, poprzednio 1/3 PASS) i dwie kontrole składni; starszych testów backendu ani pełnej macierzy nie uruchomiono. backend/package-lock.json i pełny odbiór pozostają otwarte. GitHub Actions pominięto.

---

## WP-07 — kontrola nowych numerycznych odpowiedzi (2026-10-28)

Podczas lokalnego odbioru na pełnym checkoutcie uruchom także `node --test backend/test/numeric-markup-boundary.test.mjs backend/test/numeric-answer-content.test.mjs backend/test/answer-equivalence.test.mjs`. Nowy preflight odrzuca HTML-like/code-like payload i piktogramy po prefiksie liczbowym; nie zastępuje niezależnego sprawdzenia matematyki, Firebase Emulator ani weryfikacji klienta. W tym podpakiecie wykonano jedynie ukierunkowane **2/2** testy natywne Node i **2/2** kontrole składni na odtworzonym podzbiorze. Wymagania lockfile, zależności i manualne bramki pozostają bez zmian; WP-07 PARTIAL.

---

## WP-07 — jawne środowisko Node dla npm ci (2026-10-28)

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

## WP-07 — bez sekretów środowiska w podprocesach testów offline (2026-10-28)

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

## WP-07 — lokalna macierz Node bez odziedziczonych NODE_* (2026-10-28)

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

## WP-07 — proste pierwiastki i stałe symboliczne (2026-10-28)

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

## WP-07 — numeryczne odpowiedzi z błędną składnią wewnętrzną (2026-10-28)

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

## WP-07 — minimalne środowisko Firebase Emulator (2026-10-28)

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

## WP-07 — niedokończony operator odpowiedzi numeric (2026-10-28)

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

## WP-07 — niedomknięte nawiasy w nowych odpowiedziach numeric (2026-10-28)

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

## WP-07 — kontrola zawartości odpowiedzi numeric (2026-10-28)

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

## WP-07 — kontrola jednostek w nowej odpowiedzi (2026-10-28)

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

## WP-07 — brakujące i nieobsługiwane formaty w blind verifier (2026-10-28)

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

## WP-07 — testy separatorów werdyktu OMJ (2026-10-27)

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

## WP-07 — procent i brak jednostki w nowym kluczu (2026-10-27)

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

## WP-07 — silnia i numeryczny wykrzyknik w nowym generatorze (2026-10-27)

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

## WP-07 — matematyczne symbole w nowych wariantach odpowiedzi (2026-10-27)

Do wykrywania duplikatów `studentVisibleTextSignature` zachowuje znaczenie indeksów i ułamków: `x²` nie jest `x2`, `H₂O` nie jest `H2O`; pełnoszerokie znaki ASCII (`５` i `5`) wciąż są tą samą widoczną etykietą. Regresje: `backend/test/visible-choice-guard.test.mjs`. W środowisku pełnego checkoutu uruchom:

```sh
node --check backend/src/visible-choice-guard.mjs
node --check backend/test/visible-choice-guard.test.mjs
node --test backend/test/visible-choice-guard.test.mjs
node tools/run-offline-tests.mjs
```

W tym cyklu Node.js 22.16.0: 17/17 testów PASS na lokalnie odtworzonej suicie i 2/2 `node --check` PASS. Kod produkcyjny był zgodny z Git blob SHA; odtworzony plik testów różnił się bajtowo od GitHub. Nie wykonano pełnego checkoutu, `npm ci`, Firebase Emulator, Gradle ani usług live; Actions pominięto (limit). Przed odbiorem nadal potrzebne są zaufane lockfile, emulatory i ręczne bramki WP-07. Więcej: `backend/MATH_NOTATION_VISIBLE_CHOICES_WP07.md`.

---

## WP-07 — test kanonicznych identyfikatorów zatwierdzonych profili (2026-10-27)

Serwerowy `hasSafeApprovedIdentifier` sprawdza obecnie stabilność NFKC oraz jednoznaczne odstępy; te ograniczenia dotyczą tylko kluczy wersji/profilu/punktacji i nie wolno przenosić ich na matematyczne odpowiedzi uczniów. Na autoryzowanym pełnym checkoutcie uruchom:

```sh
node --check backend/src/approved-identifier-guard.mjs
node --check backend/test/approved-identifier-guard.test.mjs
node --test backend/test/approved-identifier-guard.test.mjs
node tools/run-offline-tests.mjs
```

W tym podpakiecie wykonano wyłącznie pierwsze trzy kontrole na odtworzonych plikach: 2/2 składnia PASS, 4/4 natywne testy Node 22.16.0 PASS; regresja wykazała wcześniej błąd (3/4 PASS). Ich Git blob SHA odpowiadają przetestowanym bajtom. **Nie wykonano** pełnego checkoutu, ostatniej komendy, `npm ci` ani emulatora. Przed wydaniem wymagany jest zatwierdzony backendowy lockfile oraz osobny audyt istniejących kohort i pozostałe manualne bramki WP-07. Actions pominięto ze względu na limit.

---

## WP-07 — valid claim lease token before paid stages (2026-10-27)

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

## WP-07 — OMJ: weryfikator rozpoznaje odpowiedzi TAK/NIE (2026-10-27)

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

## WP-07 — parytet opakowanych identyfikatorów odpowiedzi (2026-10-27)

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

## WP-07 — shared/backend single_choice scorer parity (2026-10-27)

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

## WP-07 — lokalny test prywatności publikacji legacy Android (2026-10-27)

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

## WP-07 — test wymaganej autorytatywnej sondy lease (2026-10-27)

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

## WP-07 — lokalny preflight konfiguracji npm (2026-10-27)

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

## WP-07 — kontrola backend .npmrc (2026-10-26)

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

## WP-07 — provenance wszystkich root npm tarballi (2026-10-26)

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

## WP-07 — kontrola root npm ci przed instalacją (2026-10-26)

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

## WP-07 — lokalna kolejność walidacji backendu (2026-10-26)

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

## WP-07 — zależności tranzytywne w lockfile backendu (2026-10-26)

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

## WP-07 — zgodność blind-verifier `single_choice` z oceną Androida (2026-10-26)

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

## WP-07 — dowód rzeczywistego wykonania macierzy Node offline (2026-10-26)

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

## WP-07 — testy regresyjne bez pobierania pakietów npm (2026-10-26)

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
## WP-07 — preflight instalacji backendu npm (2026-10-26)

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

## WP-07 — granice odczytanego Firestore lease (2026-10-26)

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

## WP-07 — walidacja terminu zakończenia Firestore lease (2026-10-26)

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

## WP-07 — kontrola root skryptów i grup zależności przed `npm ci` (2026-10-26)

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

## WP-07 — test ochrony rdzenia przed niebezpiecznym odczytem code (2026-10-25)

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

# Development

## WP-07 — defensywna obsługa metadanych wyjątków Callable (2026-10-25)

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


## Wymagania

Projekt jest aplikacją Android.

Rekomendowane środowisko:

- JDK 17,
- Android SDK 36,
- build-tools 36.0.0,
- Android Studio zgodne z używaną wersją AGP/Kotlin,
- Git.

CI używa obecnie Gradle 9.3.1 przez `gradle/actions/setup-gradle`.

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

Jeżeli lokalne środowisko używa wrappera Gradle w przyszłości, należy preferować `./gradlew` / `gradlew.bat` i zaktualizować również CI.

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

Release używa:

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

## WP-07: Admin SDK integration tests on a local demo Firestore emulator

The isolated `backend/emulator-tests/firestore-admin.test.mjs` suite is NOT part of the default backend `npm test`. It runs against the real Firebase Admin SDK and the Firestore emulator, with a hard guard for loopback `FIRESTORE_EMULATOR_HOST` and project ID `demo-matkonkurs-backend`. See [backend/EMULATOR_WP07.md](../backend/EMULATOR_WP07.md) for prerequisites, commands and cleanup. This is not a Firebase Auth/App Check, Functions emulator or client-rules test. At the 2026-10-23 checkpoint, only `node --check` of the new test has been performed; SDK installation, lockfile, real emulator execution and project evidence remain outstanding. Keep GitHub Actions disabled while the quota is exhausted.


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

## WP-07: classification of recoverable Gemini failures

The backend GenAI adapter recognizes HTTP 408/429/500/502/503/504, selected
gRPC status labels and safe Node transport codes as transient; permanent
authentication and malformed-request statuses stay nonretryable. This allows
the existing Firestore idempotency lease to recover after provider outages
without persisting a transient error as a terminal result. The focused
provider test is `node --test backend/test/gemini-model-ports.test.mjs`.
Full native Node testing, installed SDK verification and the Firebase emulator
are still required before deployment; V8 simulations do not satisfy them.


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

## WP-07 — niewidoczne znaki w opcjach generatora (2026-10-24)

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


## WP-07 — niedrukowalne znaki sterujące w opcjach (2026-10-25)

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

## WP-07 — deduplikacja promptów i slotów po Unicode (2026-10-25)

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

## WP-07 — opakowane błędy transportu Gemini (2026-10-25)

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

## WP-07 — poprawność odpowiedzi jednokrotnego wyboru (2026-10-25)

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

## WP-07 — spójność klucza odpowiedzi wielokrotnego wyboru / OMJ (2026-10-25)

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

## WP-07 — private answer readability guard (2026-10-25)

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


## WP-07 — nazwy pól grafik generowanych przez AI (2026-10-25)

Uruchom node --test backend/test/visual-key-guard.test.mjs oraz
node --check backend/src/visual-key-guard.mjs.
Generator dopuszcza Unicode w wartościach/etykietach grafiki, lecz
w nazwach pól wymaga drukowalnego ASCII — także w obiektach
zagnieżdżonych. To bramka dla **nowych** testów, nie migracja
historycznych PublicTest v1. Osobno uruchom pełne testy Gemini/core
i Firebase Emulator po instalacji zweryfikowanych zależności;
dopisana regresja integracyjna nie jest dowodem jej wykonania.

## WP-07 — shared visual-key boundary (2026-10-25)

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

## WP-07 — kontrola zgodności nowego klucza z typem pytania (2026-10-25)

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


## WP-07 — wielopartiowe generowanie pytań przez backendowy Gemini writer (2026-10-25)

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


## WP-07 — zgodność liczb dziesiętnych w blind verifier (2026-10-25)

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

## WP-07 — preflight lockfile z zaufanego npm (2026-10-25)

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


## WP-07 — regresja Firestore Rules dla rankingEligible (2026-10-27)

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

## WP-07 — numeryczne odpowiedzi bez niewidocznych znaczników (2026-10-28)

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


## WP-07 — regresja eksportu rozwiązań WWW (2026-10-29)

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
