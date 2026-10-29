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
