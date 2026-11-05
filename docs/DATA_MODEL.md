## WP-10 — Android: odtworzony publiczny test w pamięci (2026-11-04)

Klient Firebase Functions wysyła jedynie `schemaVersion`, `studentId`, `attemptId`
i odbiera od zatwierdzonej funkcji `recoverPublicTestV1` publiczny `PublicTest v1`.
`RecoveredPublicTest` jest nietrwałą, tylko-do-odczytu projekcją pól wyświetlania;
nie przechowuje całego dokumentu ani prywatnych odpowiedzi, nie zmienia Room,
Firestore, rankingów ani schematów. Ścisły parser odrzuca nowe lub nieprawidłowe
pola i próby z `isDemoOffline:true`; pola `visual` nie są renderowane.
Backend z PR #325 jest jedynie nieaktywną fabryką, bez zarejestrowanej funkcji.
Niezbędny odbiór ręczny obejmuje rzeczywisty SDK, Rules/App Check, dwie sesje
oraz deploy za zgodą właściciela.

---

## WP-10 — tylko do odczytu, agregacja AttemptSkillDelta v1 (2026-11-04)

Android pobiera maksymalnie 20 najnowszych `students/{studentId}/attemptsV2` na wskazanie użytkownika, a dla każdej próby maksymalnie 100 `skillDeltas`. Nie wprowadza nowych schematów ani migracji Room. W pamięci łączy wyłącznie kompletnie zweryfikowane `AttemptSkillDelta v1` według `(contestId,grade,skillId)`, potwierdzając sumę liczników z `totalQuestions` rodzica, bieżącego właściciela na serwerze, identyfikator SHA-256 etykiety i brak nieznanych pól. Starsze próby bez delt są liczone osobno; wynik jest jawnie częściowy, nie do rankingów ani przeliczeń `skill_stats`. Nie synchronizuje publicznych testów. Brak cross-query snapshot isolation, wdrożenia indeksu i testów Rules/Android pozostaje manualny.

---

## WP-10 — AttemptSkillDelta v1 (2026-11-04)

Nowe, niemodyfikowalne zdarzenia per próba/umiejetnosc: `students/{studentId}/attemptsV2/{attemptId}/skillDeltas/{skillId}`. Envelope `{ownerUserId,payload}` ma wersjonowany kontrakt `shared/contracts/v1/attempt-skill-delta.schema.json`: tylko `schemaVersion`, `studentId`, `attemptId`, `contestId`, `grade`, `skillId` (SHA-256 etykiety), `skillLabel`, `attempts`, `correct`, `wrong`, `skipped`, `completedAt`. Zero tresci zadania, rozwiazan, odpowiedzi i danych identyfikujacych dziecko. Wysylka transakcyjna w tym samym commicie co Attempt v1, z idempotentnym retry, sprawdzaniem bieżącego ownera oraz bez ACK w przypadku bledu. Statystyki od klienta sa niezaufane i nie naleza do rankingow. Nie ma nowej migracji Room v5: prywatne oceny sa przeliczane w pamieci dopiero po zakonczeniu proby. Dotychczasowy widok legacy `skillStats` pozostaje niezalezny, a agregacja delt i migracja starszych wynikow są otwarte. Admin cleanup WP-09 musi enumerowac i usunac podkolekcje przed rodzicem.

---

## WP-10 — odczyt chmurowych SkillStat v1 (2026-11-04)

Android wyświetla osobno, bez łączenia z Room, maksymalnie 200 dokumentów `skillStats/{statId}` z envelope `{ownerUserId,payload:SkillStat v1}`. Zapytanie filtruje `ownerUserId` i `payload.studentId`. Przyjęcie strony wymaga aktualnej sesji UID, serwerowego Student v1 przed i po, `Source.SERVER`, braku niezapisanych zmian SDK, ścisłej listy pól i kontroli liczników. Duplikaty (contestId,grade,skillId), niezgodny owner/student, dodatkowe pola i strony >200 są odrzucane w całości. Nie jest to synchronizacja w obie strony: lokalne `skill_stats` nadal używa `studentNameNormalized`, a dane nie są przepisywane ani migrowane. Istniejące reguły dla legacy root `skillStats` nadal dopuszczają bezpośredni odczyt przez zapisanego, byłego właściciela; docelowe rozwiązanie w WP-20 wymaga audytu i odbioru dwóch kont. Poziom odbioru tego przyrostu to tylko lokalne testy parsera/kompilacja z atrapami SDK. Indeks, Rules Emulator, App Check i rzeczywiste urządzenia pozostają manualne.

---

## WP-10 — jawna polityka konfliktów historii (2026-11-04)

Bez zmian Room v5, schematu Firestore `attemptsV2`, Attempt v1 i indeksów. Przy kolejnych stronach identyczne `studentId+attemptId` są deduplikowane, ale rozbieżne wersje tego samego publicznego wyniku trafiają do wyłącznie sesyjnej kwarantanny UI — nie są wyświetlane jako wiarygodny wynik. Jeśli pełna lokalna próba Room różni się od chmurowego podsumowania o tym samym kluczu, lokalny wynik pozostaje bez zmian i ma pierwszeństwo; wyświetlane jest ostrzeżenie. Brak automatycznej modyfikacji licznika umiejętności, danych serwera, rozwiązanych testów lub migracji legacy. Brak gwarancji wspólnego snapshotu między stronami. Dalsza synchronizacja `skillStats` i testów nadal otwarta; App Check, dwa konta Rules Emulator i urządzenie wymagają manualnego odbioru.

---

## WP-10 — stronicowanie podsumowań Attempt v1 (2026-11-04)

Nie zmieniono Room v5, struktur `students/{studentId}/attemptsV2/{attemptId}`, kontraktu Attempt v1 ani indeksu `attemptsV2`. Android pobiera strony po 50 wierszy z zapytania serwerowego (limit 51 na lookahead); cursor to ostatni widoczny `DocumentSnapshot`, nigdy wiersz lookahead. Weryfikacja właściciela Student v1 i bieżącego Auth powtarza się dla każdej strony. Kursor nie jest utrwalany, nie zawiera tokenu dostępnego przez sieć i jest unieważniany przy zmianie profilu, sesji i odświeżeniu. Deduplikacja częściowego nakładania stron zachowuje pierwszą kopię `studentId+attemptId`; Room nadal ma pierwszeństwo przy szczegółach. Brak trwałego cache, snapshot isolation ponad stronami i polityki rozwiązywania sprzecznych wyników — przyszłe WP-10. Manualne: istniejący indeks Firestore, testy Auth/Rules Emulator dwóch kont, App Check i urządzenie.

---

## WP-10 — podsumowania Attempt v1 z drugiego urządzenia (2026-11-04)

Bez migracji Room ani zmiany schematu `Attempt v1`. Android pobiera `students/{studentId}/attemptsV2` wyłącznie po potwierdzeniu właściciela dokumentu Student v1 dla aktualnego Firebase Auth. Zapytanie jest ograniczone po `ownerUserId` oraz `payload.studentId`, sortowane po `payload.completedAt` malejąco; wymaga nowego indeksu z `firestore.indexes.json`. Pierwsza strona obejmuje 50 podsumowań z serwera i sygnał istnienia kolejnej strony, ale bez nawigacji po starszych stronach. Ścisła allowlista `Attempt v1` i `RankingKey v1` zapobiega przenoszeniu prywatnych odpowiedzi/rubryk do UI. Wpis z chmury jest wyłącznie odczytem wyniku; nie tworzy w Room fałszywego pełnego testu ani nie zmienia lokalnych statystyk. Lokalny wpis o zgodnym `studentId+attemptId` ma pierwszeństwo. Przy braku serwera/indexu podgląd jest niedostępny, historia lokalna pozostaje dostępna. Wdrożenie indeksu i testy Rules Emulator (dwa konta), App Check oraz urządzenia są nadal MANUAL. WP-20 obejmuje dawne próby.

---

## WP-10 — transakcyjny upload Attempt v1 (2026-11-04)

Bez zmian schematu Room v5 i Firestore Attempt v1. Istniejące `attempt_sync_outbox` przechowuje trwały zamiar do chwili ACK. Android serializuje wyłącznie minimalny `{ownerUserId,payload:Attempt v1}` z `rankingEligible:false` do `students/{studentId}/attemptsV2/{attemptId}`; payload nie zawiera nazwiska/pseudonimu, ocen pojedynczych zadań, testJson ani rozwiązań. `editionId:null` nie dowodzi porównywalności wyników. Firestore SDK transaction wymaga serwera i sprawdza bieżącego właściciela, blokadę zapisu egzekwują Security Rules. Sukces identycznego dokumentu jest idempotentny; różny rekord pod tym samym ID pozostaje konfliktem, bez nadpisania. Po potwierdzonym commit tylko właściwy owner+student+attempt jest ACK-owany lokalnie; timeout lub wylogowanie nie kasuje outboxa. Wyniki legacy nadal wyłącznie lokalnie do WP-20. Testy rzeczywiste SDK/Rules Emulator/App Check, Room i dwóch kont wymagają odbioru manualnego.

---

## WP-10 — lokalny outbox prób na Androidzie, Room v5 (2026-11-03)

Room 4→5: nowa tabela `attempt_sync_outbox` (`attemptId` PK i FK→`attempts.id` ON DELETE CASCADE, `ownerUserId`, `studentId`, `queuedAt`; indeks `ownerUserId,queuedAt`). Przy pierwszym uruchomieniu po migracji kolejka jest pusta: **brak niejawnego importu i przypisywania dawnych wyników według pseudonimu**. Dla nowej próby z jawnie wybranym, należącym do bieżącego Firebase Auth uczniem powstaje w tej samej transakcji co wynik i statystyki **lokalna intencja** powiązana na stałe z UID i studentId. Zapis ponownego `attemptId` nie podmienia właściciela ani nie nalicza statystyk ponownie. Kolejka nie zawiera surowych odpowiedzi, JSON testu ani materiałów Sources.

**To nie jest synchronizacja sieciowa:** brak uploadu, ACK, odczytu historii z Firestore, obsługi konfliktów i propagacji na drugie urządzenie. Dotychczasowa historia `attempts`, `skill_stats` i `reference_sheets` pozostaje bez zmian. Docelowy format przy przyszłej wysyłce: `Attempt v1` w `students/{studentId}/attemptsV2/{attemptId}`, z `rankingEligible:false`; granice prywatnych rozwiązań nadal obowiązują. Osobny WP-20 obejmuje migrację starych rekordów i dual-read. Szczegóły: `docs/WP10_ANDROID_SYNC.md`.

---

## WP-09 — nieaktywny checkpoint przeglądu wykonania (2026-11-03)

Dodatkowe, opcjonalne pole backend-only `accountDeletionJobs/{uid}.executionPreview` ma `version:'1.0'`, `phase:'firestore-review'|'manual-gates-required'`, `cursor` (identyfikator ostatniej strony), `scopeIndex`, `page`, `lastPath`, `scannedPages` i `scannedPaths`. Nie zmienia `checkpoint` rzeczywistej inwentaryzacji ani stanu `fenced`. Jeden transakcyjny krok czyta jedną stronę `inventoryPages` i aktualizuje jedynie marker; nie przepisuje ani nie usuwa inwentaryzowanych dokumentów. Checkpoint to techniczna symulacja, nie zgoda na wykonanie. Wszystkie fazy mają `deletionEnabled:false`. Przy błędzie spójności danych operacja odmawia zapisu.

Nie ma migracji Firestore, Room lub kontraktu Student/Attempt. Produkcyjne usunięcie wymaga osobnej implementacji, audytu pełnej własności i kompletności, Storage/Auth, backupu, zasad retencji oraz niezależnego odbioru manualnego. **Żadne dane nie zostały usunięte.**

---

## WP-09 — wewnętrzny ledger inwentarza kasowania (2026-11-03)

Backend-only `accountDeletionJobs/{ownerUid}/inventoryPages/{scopeIndex-page}` przechowuje `schemaVersion:'1.0'`, `ownerUid`, `operationId`, `scope`, `page`, `paths` (wyłącznie pełne ścieżki dokumentów, bez danych rekordu) i `createdAt`. Marker `accountDeletionJobs/{uid}` zachowuje `schemaVersion:'1.0'`, `state:'fenced'` i rozszerzony zgodnie wstecznie `checkpoint` (faza, wersja, indeks zakresu, strona, kursor). Zapis strony i checkpointu jest transakcyjny; po przejściu wszystkich zadanych zakresów faza to `inventory-review` i `inventoryComplete:false`. Nie jest to publiczny kontrakt Student/Attempt, nie zmienia Room, danych ani schematu generatora.

Ścieżki stanowią dane techniczne poufne: klienci nie mają dostępu do `accountDeletionJobs` ani podkolekcji (deny-by-default w Firestore Rules). Ledger nie jest dowodem kompletności: nie obejmuje Storage/Auth, orphanów z brakującym albo obcym polem właściciela, wszystkich nieznanych kolekcji i zmian w czasie skanowania. Nie upoważnia do usuwania; wymagany audyt i zatwierdzony backup/retencja.

---

## WP-09 — identyfikator wybranego ucznia w lokalnej historii Androida (2026-11-03)

Room schema v4 dodaje do `attempts` nullable `studentId TEXT`; migracja 3→4 wykonuje wyłącznie `ALTER TABLE` bez kasowania, kopiowania ani odgadywania tożsamości starszych prób. Wszystkie dawne wyniki mają `studentId = NULL`, ale zachowują dotychczasowy `studentName` i dostępność offline. Nowe podejście zapisuje ID tylko po jawnym wyborze serwerowo pobranego Student v1, przy zgodności UID bieżącej sesji Firebase Auth z właścicielem i zgodności pseudonimu z przypisaniem zamrożonym na starcie arkusza. Ręczna zmiana pola pseudonimu usuwa powiązanie; wylogowanie lub przełączenie konta przed zapisem pozostawia wynik bez ID. Pole `studentId` nie jest dowodem autoryzacji Firestore, nie wykonuje automatycznej migracji legacy prób, nie uruchamia synchronizacji i nie rozdziela jeszcze lokalnych `skill_stats` (nadal kluczowanych nazwą). Przed wydaniem obowiązkowe Gradle/Room migration i dwukontowe Rules Emulator, w tym aktualizacja istniejącej bazy v1/v2/v3.

---

## WP-07 — kanoniczna reprezentacja pseudonimu Student v1 przy nowych zapisach WWW (2026-11-02)

Wspólny klientowy walidator `web/src/student-display-name.js` zapisuje nowe i edytowane pseudonimy w Unicode **NFC**. Przed złożeniem kanonicznym nadal wymaga 1–80 jednostek UTF-16 wejścia po `trim()`; nie można użyć 81-jednostkowego wejścia, które skraca się przy NFC, by obejść dotychczasowy limit. Kontrolę znaków niewidocznych wykonuje na **oryginalnym** wejściu. Przykładowo `Zo\u0301sia` zostaje zapisana jako `Zósia`. NFC nie wykonuje NFKC i nie utożsamia różnych alfabetów czy symboli matematycznych.

Student v1 (`schemaVersion: '1.0'`), identyfikator i właściciel, Firestore Rules, backend, Android/Room i stare dane nie zmieniają się. To normalizacja nowych zapisów WWW, a nie obowiązkowy, zweryfikowany serwerowo kontrakt dla wszystkich klientów. Profile już zapisane mogą pozostać w starszej postaci; przed ewentualną migracją potrzebny jest audyt i testy zgodności Android/starsze WWW.

---
## WP-07 — wzmocniona kontrola znaków pseudonimu w WWW, Student v1 bez zmiany (2026-11-02)

Struktura `students/{studentId}` i kontrakt Student v1 (`schemaVersion:'1.0'`, `displayName` do 80 jednostek UTF-16) pozostają bez zmian. Wyłącznie aktywne zapisy WWW/PWA odrzucają teraz również znaki Unicode z klas `Default_Ignorable_Code_Point` / `Cf`, z wąskimi wyjątkami dla poprawnych sekwencji emoji ZWJ i emoji variation selectors. Historyczne `displayName` nie są modyfikowane ani ukrywane automatycznie. Reguły Firestore i inne klienty nie egzekwują tej polityki; nie należy przedstawiać jej jako migracji schematu lub serwerowego wymuszenia. Room, Attempt, SkillStat i własność danych pozostają bez zmian. WP-07 PARTIAL.

---

## WP-07 — granica czytelnego pseudonimu Student v1 w WWW (2026-11-02)

Model `students/{studentId}` (Student v1, `schemaVersion:'1.0'`) i wymagane pola pozostają **bez zmian**. Przy utworzeniu nowego profilu lub edycji pseudonimu w aktywnej WWW/PWA wspólna walidacja `validatedStudentDisplayName` odmawia zapisu napisów zawierających znaki sterujące, wybrane niewidoczne znaczniki formatowania/kierunku tekstu albo uszkodzone pary UTF-16. Zachowuje polskie znaki, poprawne sekwencje Unicode i emoji oraz limit 80 jednostek UTF-16. W zapisie nowego profilu nadal używany jest `setDoc` z losowym ID, a w edycji `updateDoc`, który nie odtworzy usuniętego dokumentu. Nie przeprowadzono migracji ani nie oczyszczano istniejących rekordów.

To jest walidacja wejścia **jednego klienta**, nie nowe ograniczenie kontraktu Student v1: Android, stare WWW i bezpośrednie SDK nadal mogą zapisać pseudonimy, których obecna WWW już nie przyjmuje przy edycji. Firestore Rules egzekwują własność i dotychczasową strukturę, ale nie nowy zakres znaków. Ostateczna polityka wieloklientowa i migracja historycznych aliasów wymagają jawnego, osobnego pakietu i testów kompatybilności; obecna zmiana nie wymaga wersjonowania schematu. Historyczne `attempts` i `skillStats` nadal umożliwiają dawnemu właścicielowi bezpośredni odczyt przez stare Rules. WP-07 PARTIAL.

---

## WP-07 — zapis pseudonimu bez przywracania usuniętego Student v1 (2026-11-02)

Schemat `students/{studentId}` (**Student v1**, `schemaVersion:'1.0'`) nie zmienia się. Zapis **nowego** profilu w WWW/PWA nadal używa `setDoc` z losowym `studentId`, natomiast zmiana pseudonimu istniejącego profilu używa tylko `updateDoc` z polami `displayName` i `updatedAt`. Nie nadpisuje `ownerUserId`, `studentId`, `createdAt`, `schemaVersion` ani nie usuwa innych pól. Dla nieistniejącego po usunięciu dokumentu update kończy się błędem, zamiast odtworzyć profil na podstawie starego stanu przeglądarki. Firestore Rules nadal sprawdzają bieżącą własność w chwili zapisu; nie zmieniano reguł, kolekcji, indeksów ani Room i nie przeprowadzano migracji. Manualny odbiór Firebase i kompatybilność starszych klientów pozostają otwarte; WP-07 PARTIAL.

---

## WP-07 — opcjonalny zakres skomponowanego odczytu historii (2026-11-01)

Nie zmieniono `Attempt v1`, `Attempt v2`, identyfikatorów dokumentów, `schemaVersion`, kolekcji `attempts`/`students/*/attemptsV2`, Room ani indeksów. Nieuaktywniona kompozycja odczytu WWW może teraz użyć istniejącego `legacyReadScope:'current-students'`, przekazując go do adaptera SDK z ograniczeniem do aktualnych profili ucznia. Bez opcji domyślny odczyt `all-owner` nie zmienia semantyki. Sam filtr klienta nie zastępuje reguł autoryzacyjnych i nie chroni przed bezpośrednim legacy read dawnego właściciela. Żadnych migracji lub operacji na danych, WP-07 PARTIAL.

---

## WP-07 — tożsamość stron odczytu Attempt v1/v2 (2026-11-01)

Bez zmiany `Attempt v1`, `Student v1`, ich `schemaVersion`, ścieżek `attempts/{attemptId}` i `students/{studentId}/attemptsV2/{attemptId}` oraz Room. Przygotowany adapter odczytu odrzuca surowe strony v2, jeśli `payload.studentId` nie odpowiada rodzicowi w ścieżce albo `payload.attemptId` nie jest identyczny z ID dokumentu. Ten sam warunek dotyczy opcjonalnego per-student legacy read; w starej ścieżce owner-wide nie ma nowego filtra po obecnym uczniu, aby nie udawać zakończonej migracji. Własne enumerowalne pola tożsamości zastępują odczyt getterów/dziedziczenia. Żadnych nowych kolekcji, zapisów, usuwania lub migracji; aktywny klient nadal używa dotychczasowego trybu. WP-07 PARTIAL — przed aktywacją wymagane rzeczywiste testy Rules i ręczne bramki.

---

## WP-07 — nieaktywny per-student read legacy Attempt v1 (2026-11-01)

Nie zmieniono schematu `Attempt v1`, `Student v1`, dokumentów `attempts/{attemptId}` ani `students/{studentId}/attemptsV2/{attemptId}`, kolekcji Room czy klucza rankingu. Przygotowano wyłącznie alternatywny **odczyt** legacy: jedno zapytanie `attempts` na obecnego ucznia z równaniami `ownerUserId == uid` i `payload.studentId == studentId` oraz nowy niewdrożony indeks z tych dwóch pól, zachowując dotychczasowy indeks historii. Aktywny Android/WWW i reguły odczytu się nie zmieniły. Ten tryb celowo nie obejmuje dawnych/osieroconych profili; kompletność kopii musi potwierdzić oddzielny audyt Admin, a prawa dostępowe — rzeczywisty Rules Emulator i ręczny plan przełączenia. Nie dokonywano migracji ani usuwania danych. **WP-07 PARTIAL.**

---

## WP-07 — niezmienność powiązania SkillStat v1 z uczniem (2026-11-01)

Legacy `skillStats/{statId}` nadal zawiera niezmieniony `{ownerUserId, payload: SkillStat v1}`. Aktualizacja istniejącego wpisu nie może już zmienić `payload.studentId`, nawet gdy obydwa identyfikatory uczniów należą do tego samego właściciela. Zmiana innych dozwolonych pól liczników dla pierwotnego ucznia pozostaje możliwa. Nie zmieniono kolekcji, schematu, reguł odczytu, Room ani historycznych rekordów; nie przeprowadzono migracji ani wdrożenia. Przed produkcyjną aktywacją reguły wymagają walidacji w Rules Emulator i akceptacji operatora. WP-07 PARTIAL.

---

## WP-07 — walidacja Attempt v1 w nieaktywnym writerze v2 (2026-11-01)

Przy transakcyjnym create-only `students/{studentId}/attemptsV2/{attemptId}` eksportowany writer dodatkowo sprawdza typy wszystkich publicznych pol `Attempt v1`, `RankingCompatibilityKey v1`, liczniki, skladniki punktacji i date. Odrzuca `rankingEligible:true` oraz obiekty w polach skalarnych przed klonowaniem; prawidlowe ujemne `earnedPoints` pozostaja obslugiwane. To nie zmienia `schemaVersion:'1.0'`, ukladu Firestore, Room, klientow ani danych; nie uruchamia migracji. Test Node na izolowanym podzbiorze 10/10 PASS, bez SDK/Emulator. **WP-07 PARTIAL.**

---

## WP-07 — atomowa integralnosc dokumentu Student v1 (2026-11-01)

Przy nieaktywnym kopiowaniu Attempt v1 do attemptsV2 zapis transakcyjny potwierdza teraz oba wlasne pola `students/{studentId}`: `studentId` musi odpowiadac docelowej sciezce, a `ownerUserId` aktualnemu wlascicielowi wyniku. Brak/mismatch/accesor blokuje `create`; dodatkowe dane profilu ucznia nie sa czytane przez walidator. Bez migracji lub zmiany Student v1/Attempt v1/Room/Firestore Rules. Testy izolowane Node 22: 13/13 PASS, bez SDK/Emulator. **WP-07 PARTIAL.**

---

## WP-07 — adapter Admin dla kopii Attempt v1 do attemptsV2 (2026-11-01)

Nowy createOwnerFencedAdminBackfillAdapter({db}) nie zmienia modelu danych ani dokumentow: odczytuje istniejace attempts/{attemptId} (envelope Attempt v1), aktualne students/{studentId} (Student v1: studentId i ownerUserId) oraz samo istnienie students/{studentId}/attemptsV2/{attemptId}. Zapis nadal wymaga oddzielnie zatwierdzonej transakcji create-only z kontrola wlasciciela i niezmiennosci zrodla. Bez nowego schemaVersion, bez migracji Room, zmian Firestore Rules, klientow, usuwania starych wynikow czy dodatkowych danych dzieci. Odczyt dawnego wlasciciela przez stare legacy Rules nadal wymaga rozwiazania. Testy na atrapach Node 22: 10/10 PASS w izolowanym podzbiorze; nie emulator ani produkcja. **WP-07 PARTIAL.**

---

## WP-07 — transakcyjna kontrola tożsamości przed kopią v1 → v2 (2026-11-01)

Nowa, nieaktywna biblioteka operatora nie zmienia `Attempt v1`, `schemaVersion:'1.0'`, `RankingCompatibilityKey v1`, żadnej kolekcji, Room ani istniejących rekordów. Przygotowany zapis `students/{studentId}/attemptsV2/{attemptId}` używa w jednej transakcji potwierdzenia `students/{studentId}.ownerUserId`, pełnej tożsamości istniejącego `attempts/{attemptId}` oraz braku celu, po czym wyłącznie `transaction.create`. Brak aktualnego rodzica albo zmiana właściciela/źródła zatrzymuje zapis, nie przypisuje automatycznie historii nowemu właścicielowi. Historyczny dostęp `attempts` według zapisanego `ownerUserId` pozostaje nierozwiązany. Emulator, audyt i ręczna zgoda są obowiązkowe przed produkcyjnym backfill; WP-07 PARTIAL.

---

## WP-07 — preflight prywatnych eksportów historii (2026-11-01)

Przygotowana migracja `attempts/{attemptId}` do `students/{studentId}/attemptsV2/{attemptId}` odrzuca teraz niedozwolone struktury obu przekazanych tablic eksportowych przed planowaniem kopii. Dozwolone są zwykłe, gęste tablice najwyżej 10 000 elementów bez własnych akcesorów/dodatkowych kluczy i z niezmienionym prototypem. Reguła jest walidacją danych operatora, **nie** nową wersją Attempt, zmianą schematu Firestore/Room ani aktywacją v2. Nie przepisano, nie skasowano ani nie odczytano danych produkcyjnych. Weryfikacja helpera Node 22: 16/16 PASS, 3 kontrole składni PASS; testy integracyjne backfill/Emulator nadal wymagane. **WP-07 PARTIAL.**

---

## WP-07 — dane i granica parametrów migracji (2026-11-01)

Biblioteczny, nieaktywny backfill create-only przyjmuje trzy wymagane własne pola parametrów `ownerUid`, `legacyDocuments`, `existingV2Documents` oraz opcjonalne `adapter`, `write`, `approvals`. Odrzuca pola niespodziewane, symbole i akcesory przed wykonaniem ich getterów. Flagi operatora są kopiowane jako własne dane bez akcesorów. Bez modyfikacji `Attempt v1`, `attemptsV2`, `students`, schematu rankingu, Firestore, Room lub źródeł PDF; żadnych migracji ani zapisów produkcyjnych. WP-07 PARTIAL.

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

Bez zmiany Attempt v1, ścieżek Firestore ani Room: niewykonywany produkcyjnie operatorowy create-only backfill stosuje do pełnego wyniku zarówno kontrolę `totalPoints/maxPoints/percentage`, jak i `startPoints + earnedPoints ≈ totalPoints`. Nie kopiuje sprzecznych składników do v2; poprawne dane nie są zaokrąglane ani przepisywane. Ta walidacja nie ustanawia uprawnień właściciela ani nie zastępuje ręcznej migracji; WP-07 PARTIAL.

---

## WP-07 — deskryptory własnych pól przy scalaniu historii (2026-11-01)

Scalanie lokalnej i serwerowej historii WWW/PWA wymaga zwykłych własnych pól danych do identyfikacji próby, ucznia, daty i punktacji. Wpis z własnym getterem w tych polach jest pomijany bez wywołania tego gettera; niezgodne dane Proxy nie zastępują poprawnej historii. Prawidłowe obiekty z prototypem null i starsze częściowe rekordy pozostają dostępne. Brak nowej wersji Attempt, rankingu, profilu, Firestore lub Room; dane nie są usuwane ani migrowane. To nie dowód autentyczności rekordu i nie serwerowa kontrola byłego właściciela. WP-07 PARTIAL.

---
## WP-07 — integralność daty zakończenia podczas lokalnego scalania historii (2026-11-01)

Bez zmiany `Attempt v1`, `RankingCompatibilityKey v1`, Firestore, Room czy danych: przy zbieżnej parze `(studentId, attemptId)` i prawidłowej punktacji lokalnie odtworzony rekord może zastąpić poprawny rekord serwerowy wyłącznie wtedy, gdy jego `completedAt` jest obecne i **identyczne jako własna wartość danych**. Inny zapis RFC3339, choćby wskazywał ten sam moment, oznacza niepotwierdzoną tożsamość kopii i pozostawia pierwszeństwo serwera. Wcześniejsza możliwość odzyskania poprawnego wyniku lokalnego przy niespójnej punktacji zdalnej pozostaje. To kontrola odczytu/scalania klienta, nie zapis, migracja ani dowód serwerowej autoryzacji; WP-07 PARTIAL.

---

## WP-07 — wejście przygotowanego odczytu Attempt v1/v2 (2026-10-31)

Nieaktywny adapter `reconcileAttemptHistoryDualRead` sprawdza argumenty jako dokładnie trzy własne pola danych (`ownerUid`, `legacyDocuments`, `versionedDocuments`), zanim odczyta ich wartości. Odrzuca akcesory, symbole i dodatkowe pola bez dostępu do Firestore. Zwykłe zaufane wejście i pusty snapshot zachowują dotychczasowy rezultat. Nie zmieniono Attempt v1, ścieżek `attempts`/`attemptsV2`, modelu właściciela, migracji ani danych. WP-07 PARTIAL.

---

## WP-07 — integralność rozbicia punktów w przygotowanym dual-read (2026-10-31)

Bez zmiany Attempt v1, schematów, wersji profili, Firestore i Room: nieaktywny czytnik v1/v2 odrzuca także rekordy, w których wszystkie trzy obecne pola `startPoints`, `earnedPoints`, `totalPoints` nie spełniają `startPoints + earnedPoints ≈ totalPoints`. Weryfikacja jest wspólna dla legacy `attempts` i `attemptsV2`, przed zwróceniem historii, bez utrwalania lub kasowania danych. Prawidłowe punkty ujemne i precyzja zmiennoprzecinkowa pozostają akceptowane. Aktywacja v2, Rules Emulator oraz kontrolowana migracja historii nadal wymagają osobnego zatwierdzenia; WP-07 PARTIAL.

---

## WP-07 — integralność wartości przy kolizji historii WWW/PWA (2026-10-31)

Bez zmiany `Attempt v1`, Firestore, Room, `RankingCompatibilityKey v1` i schematów. Przy tej samej parze `(studentId,attemptId)` oraz zgodnej proweniencji lokalny odtworzony wynik nie zastępuje spójnego wyniku serwerowego, jeśli różnią się znane wartości albo sama obecność punktów, liczników odpowiedzi, liczby pytań lub czasu trwania. Wartości porównywane są jako własne skalary, bez wywoływania getterów. Zgodne kopie zachowują lokalne pierwszeństwo, a wadliwa zdalna punktacja może zostać odzyskana z poprawnej lokalnej. Nie ma utrwalania naprawczego ani nadania uprawnienia rankingowego. Odczyt dawnych właścicieli na poziomie reguł legacy nadal pozostaje nierozwiązany; WP-07 PARTIAL.

---

## WP-07 — zgodność tożsamości podczas scalenia Attempt v1 w WWW/PWA (2026-10-31)

Bez zmiany schematu `Attempt v1`, `RankingCompatibilityKey v1`, ścieżek Firestore, Room, reguł ani danych. Przy kolizji identyfikatorów `(studentId,attemptId)` lokalna kopia o poprawnej arytmetyce nie zastępuje poprawnego rekordu zdalnego, jeżeli różni się `testId`, wersją schematu, `source`, flagami demo/rankingu lub zestawem i wartościami skalarów `rankingKey`. Brak pola w starym archiwum jest różnicą proweniencji, nie domniemaniem zgodności. Spójne kopie zachowują lokalne pierwszeństwo; przy uszkodzonym wyniku zdalnym możliwy jest odzysk z poprawnej kopii lokalnej. Porównanie nie wywołuje getterów i nie modyfikuje dokumentów. Historyczne `allow read` nadal ufa starym owner UID; odrębna migracja i ręczne bramki WP-07 pozostają obowiązujące. **WP-07 PARTIAL.**

---

## WP-07 — liczba udzielonych odpowiedzi w lokalnym archiwum (2026-10-31)

Bez nowej wersji schematu i bez zapisu migracyjnego: lokalna historia WWW/PWA oraz odczyt legacy stosują wspólną walidację liczników `correctCount/wrongCount/skippedCount/totalQuestions`, jeśli te pola istnieją. W częściowym archiwum brak licznika pozostaje brakiem, ale obecne wartości muszą być nieujemnymi bezpiecznymi liczbami całkowitymi; nie można przekroczyć `totalQuestions`, a kompletna trójka musi sumować się dokładnie. Uszkodzony wpis zostaje w pamięci dla odzysku, bez punktacji w statystykach i bez pierwszeństwa w scalaniu. Firestore/Room/RankingCompatibilityKey/Attempt v1 bez zmian. WP-07 PARTIAL.

---

## WP-07 — walidacja rozbicia punktów w lokalnym archiwum (2026-10-31)

Bez zmiany schematu Attempt v1, Room i Firestore. Lokalny czytnik historii WWW/PWA uznaje punktację za spójną tylko wtedy, gdy obecne `startPoints`, `earnedPoints` i `totalPoints` spełniają istniejącą arytmetykę `isCoherentAttemptPointBreakdown` (z tolerancją IEEE-754). Historyczne rekordy bez wszystkich składników nadal mogą być wyświetlane, a wadliwe pozostają w bazie do odzyskania; nie wpływają jednak na statystyki ani preferencję scalenia. Nie aktualizowano schematów, rankingów produkcyjnych, danych dzieci, Room ani wersji profili. WP-07 PARTIAL.

---

## WP-07 — arytmetyka historycznych punktów WWW/PWA (2026-10-31)

Nie zmieniono kontraktu Attempt v1 ani wersji schematu. Publiczny czytnik historycznych wyników, w tym zapisów bez `schemaVersion`, sprawdza dodatkowo równanie `startPoints + earnedPoints ≈ totalPoints`, jeśli obecne są wszystkie trzy wartości. Dopuszcza wyłącznie niewielką tolerancję błędów reprezentacji zmiennoprzecinkowej (8 × `Number.EPSILON` względem skali liczb). Ujemne kary i historyczne niepełne rekordy pozostają możliwe; rekord o sprzecznych składnikach jest odrzucany bez przepisywania, usuwania ani nadawania mu wiarygodności rankingowej.

Zmiana dotyczy wyłącznie bieżącego czytnika WWW/PWA. Nie zastępuje reguł dostępu Firestore ani planowanego odczytu v2; serwerowy odczyt przez poprzedniego właściciela ucznia pozostaje osobną bramką. **WP-07 PARTIAL.**

---

## WP-07 — niesprzeczne pola częściowej historii WWW/PWA (2026-10-31)

Dla archiwalnych dokumentów bez `schemaVersion` nie zakładamy pełnego Attempt v1, ale jeżeli podano `totalPoints` i `maxPoints`, wynik nie może przekraczać maksimum. Obecna pełna trójka `totalPoints/maxPoints/percentage` musi spełniać istniejącą kontrolę historycznych zaokrągleń. Liczniki `correctCount/wrongCount/skippedCount` nie mogą przekroczyć podanego `totalQuestions`; jeżeli obecne są wszystkie trzy, suma musi równać się `totalQuestions`. Niepełny poprawny wpis może być nadal czytelny. Walidacja dotyczy odczytu, nie przerabia, nie usuwa ani nie nadaje zaufania rankingowego starym rekordom. Kontrakt Attempt v1, rankingKey, Firestore i Room pozostają niezmienione; serwerowy odczyt przez dawnego właściciela pozostaje odrębnym blokującym wymaganiem WP-07 PARTIAL.

---

## WP-07 — niezweryfikowane pochodzenie historycznego WWW v0 (2026-10-31)

Kontrakt `Attempt v1` i schemat kolekcji nie zmieniają się. Dla zapisów `source:'web-history-v0'` obowiązuje istniejąca zasada migracji: `rankingEligible:false`, niezależnie od deklaracji `isDemoOffline`. Aktualny walidator historii WWW/PWA odrzuca naruszenia również w niekompletnych rekordach legacy, bez automatycznego przepisywania lub usuwania danych i bez wpływu na Room. Odmowa klienta nie jest serwerową kontrolą odczytu przez poprzedniego właściciela; wymaga osobnego audytu i zatwierdzonej migracji v2. WP-07 PARTIAL.

---

## WP-07 — zgodność flag demo i rankingu w odczycie legacy (2026-10-31)

Kontrakt `Attempt v1` (`schemaVersion: '1.0'`) i ścieżki Firestore pozostają niezmienione. Walidator publicznego odczytu WWW/PWA odrzuca teraz sprzeczne `isDemoOffline:true` i `rankingEligible:true` także w nieoznaczonych wersją rekordach legacy, zgodnie z istniejącym ograniczeniem tworzenia prób w `firestore.rules`. Niepełny rekord bez obu flag nadal może być odzyskany. Nie zmieniono danych ani Room: sprzeczne rekordy pozostają w źródle do audytu; klient nie naprawia ich ani nie przyznaje punktów rankingowych. Serwerowy odczyt dawnych właścicieli pozostaje osobną bramką WP-07 PARTIAL.

## WP-07 — chronologia scalonej historii WWW/PWA (2026-10-31)

`Attempt v1.completedAt` zachowuje typ `string` i format date-time. Poprawna chwila jest już porównywana wspólnym parserem RFC3339 (z uwzględnieniem offsetu i pełnej precyzji ułamków sekund) również przy scalaniu lokalnej i zdalnej historii WWW/PWA. Poprzednie porównanie tekstowe `localeCompare` mogło ustawić późniejsze UTC za wcześniejszym czasem lokalnym. Starsze wpisy z błędną datą pozostają dostępne do odzyskiwania, lecz są prezentowane po poprawnie datowanych rekordach. Deduplikacja i własność `(studentId, attemptId)` bez zmian.

Nie zmieniono schematu `Attempt v1`, `RankingCompatibilityKey v1`, ścieżek Firestore, Room, reguł dostępu, własności ucznia ani danych w magazynie. Ta korekta dotyczy wyłącznie kolejności lokalnego scalenia; serwerowy dostęp dawnych właścicieli do legacy `attempts` nadal wymaga odrębnej migracji v2 oraz manualnych bramek WP-07. **WP-07 PARTIAL.**

---

## WP-07 — walidacja aktywnego publicznego Attempt bez zmiany schematu (2026-10-31)

Format `Attempt v1` w `shared/contracts/v1/attempt.schema.json` i `RankingCompatibilityKey v1` nie zmienia się. Klientowy `isValidPublicLegacyAttemptShape` sprawdza wymagane pola, typy, zakresy, liczby odpowiedzi i spójność punktów **gdy dokument deklaruje `schemaVersion:'1.0'`**. Nieoznaczone wersją legacy może być niekompletne, ale jego obecne pola muszą mieć poprawne wartości. Ta zgodność nie oznacza migracji v2, zmiany Room, Firestore Rules ani zapewnienia praw dawnych właścicieli. Odmowa nie poprawia i nie usuwa zdalnych danych. WP-07 PARTIAL.

---

## WP-07 — projekcja aktywnej historii bez zmian modelu (2026-10-31)

Warstwa aktywnego WWW/PWA po odczycie historycznej koperty `{ownerUserId,payload}` ze starego `attempts/{attemptId}` przepuszcza jedynie dozwolone własne, skalarne pola publicznego Attempt v1 oraz dozwolone pola `rankingKey` zgodnego z RankingCompatibilityKey v1. Niedozwolona własność lub zagnieżdżony obiekt powoduje odmowę synchronizacji, nie zapis naprawczy ani usunięcie rekordu. `Attempt v1`, `schemaVersion:'1.0'`, `rankingKey`, Room, `attemptsV2`, reguły Firestore i kontrakty pozostają niezmienione. Walidacja wymagań wszystkich pól schematu nadal pozostaje osobnym zadaniem; projektowanie publicznego payloadu po pobraniu nie zastępuje uprawnień Firestore. WP-07 PARTIAL.

---

## WP-07 — operatorowe zestawienie niezależnych audytów (2026-10-30)

`inspectAttemptMigrationAdminPreflight` nie dodaje dokumentów, pól ani kolekcji. Zestawia liczniki z `attempts/{attemptId}`, `students/{studentId}/attemptsV2/{attemptId}` i bieżących rodziców `students/{studentId}`, bez modyfikacji Attempt v1 (`schemaVersion: '1.0'`), Room ani Firestore Rules. Spójność liczników nie jest gwarancją transakcyjną ani pozwoleniem na usuwanie legacy. WP-07 PARTIAL.

---

## WP-07 — porównywanie historii v1/v2 bez zmiany schematów (2026-10-30)

Nowa, tylko operatorska biblioteka `inspectAttemptMirrorCoverage` porównuje koperty istniejących `attempts/{attemptId}` i `students/{studentId}/attemptsV2/{attemptId}` po parze `studentId,attemptId` oraz pełnym payloadzie. Zwraca wyłącznie liczniki zgodnych kopii, konfliktów i rekordów występujących tylko w jednym magazynie. Nie zmienia `Attempt v1`, `schemaVersion:'1.0'`, dokumentów `students`, Room, reguł, indeksów ani wersji kontraktów. Nie usuwa, nie kopiuje i nie zatwierdza żadnych danych. Potwierdzenie właściciela rodzica i rzeczywista migracja pozostają osobnymi bramkami WP-07 PARTIAL.

---

## WP-07 — nieinwazyjna inwentaryzacja historii v1 (2026-10-30)

Nowy audyt `inspectLegacyAttemptAdminInventory` **nie zmienia** schematu `Attempt v1`, `schemaVersion: '1.0'`, `attempts/{attemptId}`, `students/{studentId}`, `attemptsV2`, Room ani reguł Firestore. Zestawia historyczny `ownerUserId` koperty z aktualnym `ownerUserId` dokumentu ucznia i zwraca tylko liczby. Utrata/przeniesienie ucznia pozostaje zadaniem ręcznej oceny; bez automatycznej zmiany właściciela, migracji czy kasowania rekordów. WP-07 PARTIAL.

---

## WP-07 — weryfikacja przypisania ucznia bez zmiany formatu historii (2026-10-30)

Nie zmieniono `Attempt v1`, `ownerUserId`, `payload.studentId`, `schemaVersion:'1.0'`, ścieżek legacy/`attemptsV2`, Room ani Firestore Rules. Przygotowany klientowy dual-read sprawdza, czy każdy zweryfikowany historyczny rekord należy do **aktualnego** profilu ucznia odczytanego dla właściciela, a potem ponownie potwierdza zestaw uczniów. Wynik starego konta po przeniesieniu/usunięciu dziecka wymaga audytu operatora; kod go nie kopiuje, nie migruje i nie usuwa. WP-07 PARTIAL.

---

## WP-07 — walidacja daty zakończenia Attempt v1 (2026-10-30)

Kontrakt Attempt v1 pozostaje bez zmian: completedAt ma format date-time. Nieaktywne narzędzia przygotowujące dual-read i create-only backfill weryfikują rzeczywisty kalendarz oraz jawny offset RFC3339 (Z lub +HH:MM/-HH:MM), przed użyciem rekordu. Sortowanie przygotowanego dual-read uwzględnia offset i ułamki sekund, aby historia dwóch urządzeń nie mieszała chronologii. Wadliwe starsze dokumenty pozostają w źródle i wymagają przeglądu; brak automatycznej konwersji, usuwania lub zmiany Room/Rules. WP-07 PARTIAL.

---

## WP-07 — opakowanie wiersza historii bez zmiany kontraktu (2026-10-30)

Reconciler `Attempt v1` odrzuca accessory i pola dodatkowe na opakowaniu legacy `{id,data}` i v2 `{path,data}` przed odczytem. Dane `Attempt v1 schemaVersion:'1.0'`, envelope `{ownerUserId,payload}`, `rankingKey`, Room, kolekcje Firestore oraz zasady dostępu pozostają niezmienione. Jest to wyłącznie nieaktywne przygotowanie dual-read; brak migracji lub wdrożenia. WP-07 PARTIAL.

## WP-07 — rewizje rodziców bez zmian schematu (2026-10-30)

Operacja tylko do odczytu `inspectAttemptV2AdminInventory` potwierdza teraz również serwerowe rewizje i istnienie dokumentów `students/{studentId}` przed zakończeniem raportu agregatów. Nie zmienia `Attempt v1`, koperty `attemptsV2`, pól `ownerUserId`, `schemaVersion`, Room, reguł Firestore ani wymagań migracji. Dwukrotne odczyty nie zapewniają izolacji transakcyjnej. WP-07 PARTIAL.

---

## WP-07 — potwierdzanie wersji odczytu bez zmiany schematu (2026-10-30)

Sciezka `students/{studentId}/attemptsV2/{attemptId}`, koperta `{ownerUserId,payload:Attempt v1}`, `schemaVersion:'1.0'`, Room, Firestore Rules i kontrakty pozostaja niezmienione. Nieaktywny operatorski skaner Admin SDK zapamietuje sciezki i serwerowe `DocumentSnapshot.updateTime` z pierwszego odczytu i w drugim potwierdza identyczny zestaw dokumentow i rewizje. Nie modyfikuje danych; zwraca tylko liczniki. Nie jest to transakcyjny snapshot, migracja danych ani gotowy mechanizm synchronizacji klientow. WP-07 PARTIAL.

---

## WP-07 — niefiltrowana inwentaryzacja Attempt v2 przez Admin SDK (2026-10-30)

Nie zmieniono schematu `Attempt v1`, sciezek `attempts/{attemptId}` ani `students/{studentId}/attemptsV2/{attemptId}`, Firestore Rules, Room i wersji kontraktow. Przygotowana biblioteka `tools/attempt-backfill/admin-v2-inventory.mjs` moze po osobnym zatwierdzeniu odczytac niefiltrowana grupe `attemptsV2` oraz rodzicow `students/{studentId}`, rowniez przy osieroconych podkolekcjach. Agregacja `count()` przed/po skanie wykrywa czesc uciec, ale nie zapewnia atomowego snapshotu ani bezpieczenstwa migracji przy wspolbieznych zmianach. Wynik zawiera wylacznie agregaty; zadnych aktualizacji, kopii ani usuniecia dokumentow. Testy izolowane 9/9 PASS, prawdziwy SDK i emulatory nadal nieuruchomione. **WP-07 PARTIAL.**

---

## WP-07 — audyt dokumentów rodzica dla Attempt v2 (2026-10-30)

Przygotowany operator-only `auditVersionedAttemptParents` analizuje kompletną, prywatną enumerację `collectionGroup('attemptsV2')`, włącznie z podkolekcjami bez istniejącego rodzica `students/{studentId}`. Potwierdza zgodność `students/{studentId}/attemptsV2/{attemptId}` z `payload.studentId/attemptId`, właściciela koperty i aktualnego dokumentu ucznia. Brak rodzica oraz zmiana właściciela to wyłącznie zagregowane kategorie do ręcznego przeglądu; nie wprowadza zmian w schemacie `Attempt v1`, Firestore, Room ani ścieżkach. Nieaktywny kod, bez przetwarzania live i bez zapisów; WP-07 PARTIAL.

---

## WP-07 — spójność punktacji przed kopią Attempt v1 do v2 (2026-10-30)

Bez zmiany `Attempt v1`, wersji schematu, ścieżek dokumentów ani Room. Biblioteka create-only backfill weryfikuje teraz arytmetykę `totalPoints/maxPoints/percentage` tym samym sprawdzonym helperem co przyszły dual-read, zanim w ogóle dopuści plan albo kolejny zapis. Niespójny wynik oznacza manualny przegląd bez zmiany starych rekordów; zachowano tolerancję zaokrąglania i punktów ujemnych po karach. Brak produkcyjnej migracji i zmiany reguł Firebase. **WP-07 PARTIAL.**

---

## WP-07 — integralność procentu przy nieaktywnym dual-read (2026-10-30)

Bez zmiany `Attempt v1`, `schemaVersion:'1.0'`, struktury dokumentów, Room i Firestore Rules. Przed wejściem wyniku do przygotowanego sumatora v1/v2 odrzuca się niespójne `totalPoints/maxPoints/percentage` zgodnie z tolerancją punktacji historycznej (0.500001 p.p.). Zerowy `maxPoints` lub nadwyżka ponad maksimum wymaga ręcznego przeglądu. Stare rekordy nie są zmieniane ani usuwane; brak aktywacji kodu w aplikacji i produkcji. **WP-07 PARTIAL.**

---

## WP-07 — odczyt v1/v2 po wspólnej walidacji (2026-10-30)

Nieaktywny `web/src/attempt-validated-read.js` składa istniejące moduły odczytu owner-scoped stron legacy `attempts/{attemptId}` oraz `students/{studentId}/attemptsV2/{attemptId}`, kontroli pełności i walidacji `Attempt v1`. Jedynie zweryfikowane rekordy i liczniki `legacyOnly/versionedOnly/mirrored` są zwracane; surowych kopert nie udostępnia się UI. Nie zmienia to `Attempt v1 schemaVersion: '1.0'`, Firestore Rules, indeksów, danych, Room ani działającego klienta. Brak transakcyjnej spójności wielu stron i audytu osieroconych podkolekcji. Bez migracji lub v2-write; manualny rollout jest blokowany do czasu testów Rules Emulator, backupu i weryfikacji starych klientów. WP-07 pozostaje PARTIAL.

---

## WP-07 — odczyt SDK obu magazynów bez zmiany schematów (2026-10-30)

Przygotowany, **nieaktywny** adapter `web/src/attempt-firestore-pages.js` odczytuje wersjonowane `students/{studentId}/attemptsV2/{attemptId}` tylko dla serwerowo zweryfikowanych uczniów danego właściciela. Legacy `attempts/{attemptId}` jest czytane oddzielnie, przy `ownerUserId == uid`. Surowe rekordy wymagają weryfikacji `reconcileAttemptHistoryDualRead`; adapter nie zmienia envelope `{ownerUserId,payload:Attempt v1}`, `schemaVersion:'1.0'`, Room, Firestore Rules, rankingKey, danych uczniów ani kolekcji. Paginuje dokument-ID, nie polem opcjonalnym `completedAt`. Nie migruje danych, nie usuwa wyników i nie aktywuje dual-read w WWW. Brak spójnego transakcyjnego snapshotu przy równoległych zapisach; potrzebny osobny gate przed wdrożeniem. WP-07 PARTIAL.

---

## WP-07 — limit kompletności starej historii WWW (2026-10-29)

Bez zmian `Attempt v1`, `schemaVersion`, Firestore Rules, Room i `students/{studentId}/attemptsV2`. Odczyt WWW z legacy `attempts/{attemptId}` nie może już uznać pierwszych 500 rekordów za całą historię, gdy zapytanie zwróciłoby kolejne. Indeksowany odczyt używa sentinel 501 i liczy surowe dokumenty; fallback odrzuca wyniki ponad 500 zamiast zwracać obcięty zbiór. Nie usuwa to rekordów, nie dokonuje migracji i nie rozwiązuje kolizji `attemptId`. Odczyt przekraczający limit wymaga pełnego przyszłego stronicowania v1/v2 oraz zachowania lokalnego cache, a nie częściowego scalenia. Nadal nie ma dowodu spójności wielu stron ani pełności zapytania sortowanego po opcjonalnym `payload.completedAt`. **WP-07 PARTIAL.**

---

## WP-07 — kompletność snapshotów magazynu Attempt (przygotowanie, 2026-10-29)

Przygotowany moduł `web/src/attempt-snapshot-pages.js` zbiera stronicowane, właścicielsko ograniczone **pełne** snapshoty legacy i v2 do późniejszego przekazania istniejącemu `reconcileAttemptHistoryDualRead`. Nie zmienia `Attempt v1`, `RankingCompatibilityKey v1`, Firestore Rules, Room, identyfikatorów ani zapisanych wyników. Dwa uczniowskie `attemptId` mogą pozostać takie same tylko w różnych ścieżkach v2; legacy nadal ma pojedynczy klucz dokumentu. Czysty moduł nie jest źródłem autoryzacji i nie dowodzi spójności wielostronicowego snapshotu w czasie współbieżnych zmian. Zmiana konta lub brak jednej ze stron oznacza odmowę całej operacji, nie częściową migrację i nie wyczyszczenie cache. Wymagany ręczny gate przed runtime integration i v2-write. **WP-07 PARTIAL.**

---

## WP-07 — czysty model dual-read Attempt v1 przy ścieżkach legacy/v2 (2026-10-29)

`web/src/attempt-dual-read.js` **nie zmienia schematu ani danych**. Z dwóch kompletnych, właścicielsko ograniczonych snapshotów buduje bez zapisu sumę rekordów `Attempt v1` według `(studentId,attemptId)`. Identyczne legacy/v2 są deduplikowane, lecz sprzeczne kopie blokują cały wynik do ręcznej weryfikacji. Zwracana lista zawiera wyłącznie dokładnie zwalidowane pola Attempt v1, a nie prywatny klucz odpowiedzi. Brak migracji Room/Firestore, dual-read w runtime, v2-write i usunięć. Szczegóły: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **WP-07 PARTIAL.**

---

## WP-07 — przygotowana kopia create-only Attempt v1 → magazyn v2 (2026-10-29)

Nowy helper operatora `tools/attempt-backfill/create-only.mjs` potrafi w izolowanych testach przenieść dokument legacy `attempts/{attemptId}` do rozłącznej ścieżki `students/{studentId}/attemptsV2/{attemptId}` wyłącznie przez atomowe utworzenie nieistniejącego dokumentu. Kontroluje pełną listę pól `Attempt v1`/RankingCompatibilityKey, właściciela ucznia oraz niezmienność źródła po preflight. **Nie zmienia wersji schematu** (`Attempt v1`, `schemaVersion: '1.0'`) ani danych Room/WWW; w rzeczywistym Firestore nic nie zapisano. Stary magazyn pozostaje czytelny i nieusunięty. Szczegóły: `docs/ATTEMPT_STORAGE_V2_WP07.md`. **WP-07 PARTIAL.**

---
## WP-07 — przygotowany magazyn Attempt v2 (2026-10-29)

Docelowa lokalizacja zapisów ucznia może używać `students/{studentId}/attemptsV2/{attemptId}`, zamiast legacy `attempts/{attemptId}`. Dzięki segmentowi `studentId` identyczne `attemptId` dwóch uczniów nie kolidują. **To wersja układu dokumentów, nie zmiana `Attempt v1` ani jego `schemaVersion: '1.0'`.** Envelope `{ownerUserId,payload}` jest ten sam. Firestore Rules dla nowej ścieżki wymagają własności dokumentu ucznia, zgodności identyfikatorów ścieżki i payloadu, niezmiennego ucznia przy update i braku klientowego statusu `rankingEligible:true`. Dla starszego magazynu reguły i dane pozostają dotychczasowe.

Obecnie NIE ma backfillu, dual-read, zapisu v2 w kliencie, migracji Room ani produkcyjnego wdrożenia Rules. Nowy `web/src/attempt-storage-v2.js` to samodzielny preflight prywatnych snapshotów i helper ścieżek, a nie uruchomiony proces migracyjny. Każdy istniejący target wymaga ręcznej decyzji zamiast nadpisania. Szczegóły i rollback: `docs/ATTEMPT_STORAGE_V2_WP07.md`. WP-07 pozostaje PARTIAL.

---

## WP-07 — niezmienna tożsamość ucznia we wpisie `Attempt v1` (2026-10-29)

`Attempt v1` i dokument `attempts/{attemptId}` zachowują schemaVersion 1.0. Dla istniejącego dokumentu Firestore klient nie może przy aktualizacji zmienić `payload.studentId`, nawet jeżeli obie osoby należą do tego samego ownerUserId. UI, bufor pending i lokalna historia WWW rozpoznają próby według pary `studentId` + `attemptId`; operacja usuwania używa transakcji odczyt–kontrola–usuń. Brak migracji Room ani utraty starych danych.

Nierozwiązane: Firestore nadal ma jeden dokument na `attemptId`, więc kolizja dwóch uczniów powoduje zachowanie drugiego rekordu lokalnie, nie pełną synchronizację. Potrzebny jest osobny wersjonowany klucz dokumentu, migration/backfill i plan zgodności klientów; nie zamieniać schematu po cichu.

---

## WP-07 — klucz tożsamości wpisu historii WWW (2026-10-29)

Lokalne łączenie `Attempt v1` nie utożsamia już prób wyłącznie po `attemptId`; w pamięci i cache deduplikacja uwzględnia również `studentId`. Nie zmieniono dokumentowych identyfikatorów Firestore ani wersji schematu i **nie rozwiązuje to** potencjalnego konfliktu dwóch zapisów pod tym samym ścieżkowym identyfikatorem dokumentu `attempts/{attemptId}`. Dla faktycznej migracji do wspólnego źródła prawdy konieczna będzie osobna, wersjonowana decyzja dotycząca globalnej unikalności identyfikatorów. Dane lokalne i Room pozostają bez migracji; wpisy wadliwe zachowujemy, jeśli nie mają poprawnego duplikatu.

---

## WP-07 — spójność lokalnego Attempt v1 w WWW (2026-10-29)

`Attempt v1`, `Student`, Room i kolekcje Firestore zachowują
dotychczasowe schematy. Przed wyeksportowaniem lokalnego `Attempt`
WWW waliduje czas rozpoczęcia/ukończenia, identyfikatory i punkty
bieżącego arkusza, a następnie porównuje zapisany wynik z ponownym
przeliczeniem `evaluateExam` na podstawie zapisanych odpowiedzi.
Pola punktacji i liczników wysyłane do historii pochodzą z tego
ponownego przeliczenia. Wadliwa próba pozostaje lokalnie do diagnozy,
zamiast po cichu zapisać nieprawdziwą historię. Odtwarzanie
ukończonej próby może przeliczyć przestarzały cache punktacji,
nie modyfikując odpowiedzi. Wszystkie takie próby pozostają
`rankingEligible: false`: nie są dowodem wyniku zweryfikowanego
przez zaufany backend. Nie ma migracji ani destrukcyjnego resetu.

---

## WP-07 — walidacja nazw kluczy `distractorReasons` (2026-10-28)

`PrivateAnswerKey v1` zachowuje dotychczasowy schemat. W nowej
generacji odrzucamy nazwy prywatnych metadanych, nazwy prototypowe,
niewidoczne znaki i kolizje po NFKC/uppercase. Starszych danych nie
migrujemy automatycznie; dane publicznego `PublicTest` nie zmieniły
granicy bezpieczeństwa. Szczegóły:
`backend/PRIVATE_REASON_KEYS_WP07.md`.

---

### WP-07 — wyłączność formatów odpowiedzi w profilu (2026-10-28)

W zatwierdzonym ReferenceProfile v1 z opcjonalnym featureDistributions mapa answerFormats pochodzi z obserwacji WP-05, w których każde zadanie ma jeden format odpowiedzi. Dlatego wymagane są niepuste etykiety i suma wag 1 w granicach sześciomiejscowego zaokrąglenia. Mapa answerFormats z sumą mniejszą lub większą od 1 jest niespójna i zostaje odrzucona przed płatnym generowaniem. To nie dotyczy wieloetykietowych skills, mechanisms i visualElements ani starszego wariantu bez featureDistributions. Nie zmieniono schematu v1, formatów persistencji, Room ani Firestore Rules; wadliwe zatwierdzone profile muszą zostać zweryfikowane przez administratora.

---

## WP-07 — kontrola single_choice w PrivateAnswerKey v1 (2026-10-27)

Nie zmieniono struktury `PrivateAnswerKey v1` ani `PublicTest v1`.
Wspólny walidator przyjmuje zgodne z Android
`equivalentClientNumericAnswers` zapisy liczby/jednostki w kluczu
single_choice, jeśli wskazują dokładnie jedną widoczną opcję.
Odrzuca arkusze, gdzie numerycznie równoważne dystraktory pozwalają
uzyskać tę samą punktację za więcej niż jedną opcję. Backend i shared
korzystają z tej samej funkcji, bez migracji zapisanych danych,
Room, Firestore, profili czy schematów JSON. Walidacja matematycznej
poprawności nadal wymaga niezależnego weryfikatora.

---

## WP-07 — normalizacja legacy reference_library_v1 przy publikacji (2026-10-27)

Nie zmieniono schematu ani wersji `reference_library_v1`. Pola
`analysisJson` i `generationProfile` publikowane przez Android są teraz
generowane ponownie z `ReferenceArchiveService.parseAnalysis` (whitelist),
a nie kopiowane bezpośrednio z lokalnego rekordu Room. Wadliwy JSON
uniemożliwia publikację. Lokalna zawartość Room pozostaje nietknięta,
podobnie jak ręcznie potwierdzone `contestId` i `gradesCsv`.
Dotychczas opublikowane rekordy nie są przepisane ani usunięte;
wymagają osobnego audytu źródła i zawartości.

---

## WP-07 — publikacja referenceProfiles tylko po zatwierdzeniu (2026-10-27)

`referenceProfiles` nadal jest kolekcją backend-write-only.
Firestore Security Rules udostępniają klientom wyłącznie dokumenty
`approved: true`; robocze `approved: false` lub bez znacznika są
niedostępne klientowi. Odczyt listy wymaga zapytania ograniczonego
`where('approved', '==', true)`. To ograniczenie dostępu, bez zmiany
schematu `ReferenceProfile v1`, identyfikatorów, Room ani migracji danych.
Backend Admin SDK zachowuje dostęp do roboczych rekordów.

# Model danych

### WP-07 — status rankingEligible dla klienta (2026-10-27)

`Attempt v1` oraz envelope `attempts/{attemptId}` nie zmieniły
formatu. W Firestore Rules klient ma prawo tworzyć/aktualizować
wyłącznie `payload.rankingEligible: false` i własne rekordy.
Wcześniej zapisane próby z `rankingEligible: true` są teraz tylko
do odczytu/ewentualnego usunięcia przez właściciela; samo pole nie
stanowi wiarygodnego poświadczenia wyniku. Zaufany backend może
potwierdzać wyniki i publikować rankingi dopiero po niezależnej
weryfikacji i pełnym kluczu `RankingCompatibilityKey`.
Nie przeniesiono danych, nie zmieniono Room v3 ani wersji schematów.
Przed produkcyjną publikacją rankingu konieczny jest audyt pochodzenia
starszych wpisów oraz ręczne wdrożenie Rules.


## Room

Aktualna wersja bazy Room: **3**.

Baza: `matkonkurs_database`.

### attempts

Prywatna historia ukończonych testów.

Najważniejsze pola:

- `id`
- `studentName`
- `contestId`
- `contestName`
- `grade`
- `category`
- `stage`
- `profileVersion`
- `mode`
- `scoringModel`
- wyniki punktowe i procentowe
- liczba odpowiedzi poprawnych/błędnych/pominiętych
- czas
- `evaluationsJson`
- `testJson`

Ta tabela nie jest synchronizowana do wspólnej biblioteki Firestore.

### skill_stats

Statystyki umiejętności dla ucznia, konkursu i klasy.

Klucz złożony:

- `studentNameNormalized`
- `contestId`
- `grade`
- `skillName`

Przechowuje liczbę prób, odpowiedzi poprawnych, błędnych i pominiętych oraz czas ostatniej próby.

Ta tabela pozostaje lokalna.

### reference_sheets

Lokalne profile arkuszy i cache wspólnej biblioteki.

Najważniejsze pola:

- `id` — lokalny identyfikator Room,
- `contentHash` — SHA-256 PDF, indeks unikalny,
- `title`
- `sourceType` — m.in. `file`, `url`, `shared`,
- `sourceLabel`
- `sourceUrl`
- `contestId`
- `gradesCsv`
- `stage`
- `year`
- `confidence`
- `isConfirmed`
- `questionCount`
- `analysisJson`
- `generationProfile`
- `importedAt`

Dla rekordów pobranych ze wspólnej biblioteki:

- `sourceType = shared`,
- `sourceLabel = Wspólna baza MatKonkurs`,
- `sourceUrl = null`.

## Migracje Room

### 1 → 2

Rozszerzenie historii prób i statystyk umiejętności.

### 2 → 3

Dodanie tabeli `reference_sheets` oraz indeksów:

- indeks po `contestId`,
- unikalny indeks po `contentHash`.

Nie wolno używać `fallbackToDestructiveMigration()` jako substytutu prawidłowej migracji produkcyjnej.

## Shared contracts v1 (WP-01)

Neutralne kontrakty platformy znajdują się w `shared/contracts/v1/`. Nie oznacza to jeszcze, że wszystkie te rekordy są zapisywane w Firestore — model persystencji jest zakresem WP-02.

Wersjonowanie:
- `schemaVersion` opisuje kształt payloadu; pierwsza rodzina ma wersję `1.0`,
- `profileVersion` opisuje semantykę profilu konkursu/referenceProfile,
- `generatorVersion` identyfikuje generator testu,
- zmiana niekompatybilna wymaga nowej głównej wersji schematu.

Kontrakty v1:
- `PublicTest` — aktywny test bez klucza odpowiedzi, rozwiązania, rubryki i podpowiedzi o dystraktorach,
- `PrivateAnswerKey` — osobny, backendowy klucz odpowiedzi,
- `Student` — techniczny studentId, ownerUserId, displayName i znaczniki czasu,
- `Attempt` — wynik powiązany z studentId, testId i pełnym kluczem porównywalności,
- `SkillStat` — statystyka umiejętności powiązana z technicznym studentId,
- `ReferenceProfile` — wersjonowany profil cech ze źródłowymi hashami, bez treści historycznych zadań,
- `RankingCompatibilityKey` — contestId, editionId, grade, category, stage, mode, scoringModel i profileVersion.

Fixture'y migracyjne dokumentują mapowanie bieżącego Android Room v3 oraz lokalnej historii WWW. Stare wpisy WWW nie mają pełnego provenance profilu/scoringu, dlatego są jawnie oznaczone `rankingEligible=false`.

Automatyczna walidacja kontraktów i fixture'ów: `node shared/validate-contracts.mjs`.

### WP-07 — walidacja cech zatwierdzonego referenceProfile

Serwerowy generator akceptuje w `referenceProfiles/{profileId}.payload.features`
wyłącznie rodziny `difficultyDistribution`, `skills`, `mechanisms`,
`answerFormats`, `visualElements` oraz opcjonalne
`featureDistributions` z czterema właściwymi rozkładami.
Listy etykiet muszą zawierać ciągi znaków, a wartości rozkładów
skończone liczby od 0 do 1. Nadmiarowe pola zatwierdzonego profilu
nie przechodzą do Gemini. Jest to walidacja kontraktu v1, bez migracji
schematu Firestore czy Room; istniejące niezgodne profile wymagają
poprawienia i ponownego zatwierdzenia, nie cichej konwersji.

### WP-07 — niewidoczne znaczniki w zatwierdzonych etykietach

Serwerowa walidacja `ReferenceProfile v1` odrzuca teraz znaki Unicode
z właściwością `Default_Ignorable_Code_Point` w listach cech oraz w kluczach
ich opcjonalnych map wag. Dotyczy m.in. ukrytych separatorów, znaków bidi,
soft hyphen i selektorów wariantów. Normalne polskie znaki i inne alfabety
pozostają poprawne. To zaostrzenie warunków akceptacji istniejącego
kontraktu bez zmiany `schemaVersion`, migracji Firestore/Room czy
samoczynnego poprawiania zapisanych profili. Historyczne niezgodne
zatwierdzone dokumenty wymagają przeglądu i ponownej akceptacji.

### WP-07 — spójność rozkładów zatwierdzonego profilu

Zatwierdzony agregat z WP-05 musi posiadać dokładnie trzy udziały
trudności: `easy`, `medium`, `hard`, których suma wynosi 1 z tolerancją
0,000002 (zaokrąglenia do sześciu miejsc). Jeżeli obecna jest opcjonalna
`featureDistributions`, klucze map `skills`, `mechanisms`,
`answerFormats` i `visualElements` muszą dokładnie odpowiadać
wymienionym etykietom tych rodzin; duplikaty etykiet są niedozwolone.
Nie wymagamy sumy 1 dla rozkładów wieloetykietowych (np. umiejętności
mogą współwystępować w jednym zadaniu). Ta bramka serwerowa doprecyzowuje
semantykę zatwierdzonego profilu bez migracji kontraktu JSON v1 ani Room.
Niezgodny dokument należy poprawić i ponownie zatwierdzić, nie usuwać
ani przekształcać automatycznie w trakcie generowania.

## Firestore platform model (WP-02)

WP-02 definiuje docelową warstwę persystencji i Security Rules. Nie oznacza to jeszcze, że obecny Android synchronizuje wszystkie te kolekcje — podłączenie kont i synchronizacji klientów jest zakresem WP-09/WP-10.

Kolekcje platformowe:

- `users/{uid}` — minimalny profil właściciela; tylko dany użytkownik może czytać i modyfikować swój rekord,
- `students/{studentId}` — kontrakt Student v1; `ownerUserId` jest niezmiennym właścicielem z punktu widzenia klienta,
- `tests/{testId}` — envelope `{ ownerUserId, payload: PublicTest v1 }`; klient właściciela może czytać, zapis jest backend-only,
- `privateAnswerKeys/{testId}` — PrivateAnswerKey v1; brak odczytu i zapisu z Android/WWW, tylko zaufany backend/Admin SDK,
- `attempts/{attemptId}` — envelope `{ ownerUserId, payload: Attempt v1 }`; klient może synchronizować wyłącznie próby własnych profili uczniów,
- `skillStats/{statId}` — envelope `{ ownerUserId, payload: SkillStat v1 }`; analogiczna izolacja właściciela,
- `contestProfiles/{profileId}` i `referenceProfiles/{profileId}` — wersjonowane profile czytelne przez klientów, publikowane wyłącznie przez backend/admin,
- `sourceMetadata/{sourceId}` — prywatne metadane korpusu (np. ścieżki/Storage); całkowicie niedostępne klientom,
- `rankings/{rankingId}` — publikowane wyłącznie przez backend; klient odczytuje tylko rekordy `rankingEligible=true` i `isDemoOffline=false`.

Ranking musi zawsze filtrować pełny `RankingCompatibilityKey`: contestId, editionId, grade, category, stage, mode, scoringModel i profileVersion. Reguły bezpieczeństwa ograniczają dostęp, natomiast kompletne filtrowanie porównywalności jest obowiązkiem zapytania/backendu.

Cloud Storage jest prywatnym magazynem materiałów referencyjnych. `storage.rules` blokuje cały dostęp klienta; dostęp uprzywilejowany realizuje backend/Admin SDK.

Indeksy dla historii, statystyk i rankingu są deklarowane w `firestore.indexes.json`.

### Backend generator state (WP-07, PARTIAL)

Zaufany port Firestore przygotowany dla backendu zapisuje operacyjne dokumenty (nie są to publiczne profile konkursowe):

- `generationJobs/{SHA256(JSON.stringify([ownerUid, requestId]))}` — przypisanie do właściciela, odcisk kanonicznego żądania, status, token i termin lease oraz idempotentnie zapamiętana odpowiedź; bez prywatnego klucza w odpowiedzi klienta,
- `generationQuotaHours/{SHA256(JSON.stringify([ownerUid, UTC_hour_index]))}` — `ownerUid`, całkowity indeks godziny UTC (`hour`), `count`, `createdAt`, `updatedAt` i `expiresAt` (Firestore Timestamp: 72 godziny po końcu godziny UTC). Nowe zlecenie i inkrementacja licznika są zapisywane w jednej transakcji. Ponowienia tego samego żądania i odzyskanie lease nie naliczają kolejnego miejsca.

Obie kolekcje są domyślnie niedostępne klientom przez `firestore.rules`; planowany zapis korzysta z zaufanego Firebase Admin SDK. Quota przypisuje się do konta nadrzędnego, nie do dziecka; nie zawiera promptów, treści zadań ani odpowiedzi. Brak wdrożonego Callable, rzeczywistego egzekwowania Auth/App Check, testu Firebase Emulator i skonfigurowanej retencji/TTL. Nie zmieniono Room v3, PublicTest ani numerów schematów przez dodanie licznika.

### Retencja liczników godzinowych (WP-07, PARTIAL)

Backend zapisuje `generationQuotaHours.expiresAt` jako natywny znacznik czasu Firestore przy utworzeniu licznika oraz przy inkrementacji istniejącego licznika z bieżącej godziny. Termin jest stały — 72 godziny po zakończeniu danej godziny UTC. Retry, odzyskanie lease i odrzucenie po przekroczeniu limitu nie przesuwają tego terminu. Liczniki starszego formatu bez `expiresAt` dostają go wyłącznie podczas kolejnej inkrementacji w aktywnej godzinie.

Sam zapis pola **nie włącza polityki TTL**. Uprawniony administrator musi oddzielnie skonfigurować Firestore TTL dla grupy kolekcji `generationQuotaHours` i pola `expiresAt`, zweryfikować konfigurację i zatwierdzić ewentualny backfill lub usuwanie starszych dokumentów bez pola. Usuwanie TTL jest asynchroniczne. Żaden proces administracyjny nie został tutaj uruchomiony. Klienci nadal nie mają dostępu do liczników; Room v3, publiczne schematy i dane dzieci nie ulegają zmianie.

### WP-07 — granica znaczników czasu Firestore (2026-10-27, PARTIAL)

Walidacja operacyjnych dat `generationJobs.leaseUntil` i
`generationQuotaHours.expiresAt` ogranicza teraz dodatnie milisekundy UTC
do zakresu obsługiwanego przez Firestore Timestamp, najwyżej
`9999-12-31T23:59:59.999Z` (`253402300799999` ms), nie do szerszego
zakresu JavaScript Date. Próba odnowienia lease albo wyliczenia TTL poza
tym zakresem kończy się odmową przed zapisem. Wartości i struktury
obecnych rekordów nie są migrowane; nie zmieniono retencji 72 godzin,
Firestore Rules, Room ani wersji kontraktów. Wymagane jest rzeczywiste
uruchomienie testów Firebase Emulator i manualne zatwierdzenie TTL.

## Legacy Firestore reference library

Kolekcja:

`reference_library_v1`

Document ID:

`SHA-256 źródłowego PDF`

Przykładowa struktura logiczna:

```text
reference_library_v1/
  <64-char-sha256>/
    schemaVersion: 1
    contentHash: <sha256>
    title: ...
    contestId: kangur
    gradesCsv: 3,4
    stage: ...              # opcjonalne
    year: 2025              # opcjonalne
    confidence: 0.96
    isConfirmed: true
    questionCount: 24       # opcjonalne
    analysisJson: "{...}"
    generationProfile: "{...}"
    publishedAt: ...
```

Dozwolone konkursy wspólnej biblioteki:

- `kangur`
- `alfik`
- `leon`
- `puchacz`
- `omj`
- `olimpus`

`custom` nie jest publikowany.

## analysisJson

To znormalizowany JSON zbudowany przez `ReferenceArchiveService`. Nie jest to surowy JSON zwrócony przez model.

Dozwolony profil obejmuje m.in.:

- podsumowanie formatu,
- wzorzec punktacji,
- krzywą trudności,
- rozkład umiejętności,
- abstrakcyjne wzorce pytań,
- wskazówki generacyjne.

Dla każdego wzorca pytania mogą być przechowywane wyłącznie abstrakcyjne cechy, np.:

- skill,
- mechanism,
- reasoningSteps,
- answerFormat,
- visualElements,
- trapType,
- difficulty.

Pełna treść zadania, prompt, nazwy własne z fabuły i charakterystyczne dane liczbowe nie należą do schematu.

## Zasada źródła prawdy

Docelowo Firestore jest wspólnym źródłem prawdy dla zsynchronizowanych kont, profili uczniów, testów, prób, statystyk i rankingów. Android zachowuje Room jako cache/offline.

Do czasu realizacji WP-09/WP-10 obecny Android nadal przechowuje historię prób i skill stats lokalnie; sam WP-02 ustanawia model, reguły i indeksy, ale nie udaje wykonanej synchronizacji klienta.

Dla wspólnej wiedzy o arkuszach po udanej synchronizacji źródłem prawdy pozostaje Firestore, a Room pełni rolę cache. W przypadku konfliktu tego samego SHA-256 urządzenie powinno przyjąć kanoniczny rekord istniejący w Firestore.


### WP-07 — odnowienie dzierżawy zlecenia

Dokument `generationJobs` zachowuje istniejący schemat. W stanie `working`
backend może w transakcji przedłużyć `leaseUntil` i `updatedAt` wyłącznie
dla bieżącego `leaseId`, właściciela i odcisku żądania przed jego
wygaśnięciem. Nie ma nowej kolekcji, migracji ani dodatkowego naliczenia
`generationQuotaHours`.

### WP-07 — wsteczna obsługa zleceń z błędem dostawcy (2026-10-23)

Starsze `generationJobs.status=done` zawierające poprawną
odpowiedź `RATE_LIMITED` / `TEMPORARILY_UNAVAILABLE` z polem
`retryable=true` mogą zostać atomowo przywrócone do `working`
po upływie pełnego czasu lease od `updatedAt`. Odcisk żądania,
konto i requestId są sprawdzane przed odzyskaniem. Zmieniany jest
token lease, a starego komunikatu nie odtwarzamy; licznik godzinowy
pozostaje bez zmian. Błędne lub przyszłe daty są odrzucane.
`jobs.finish` nie przyjmuje już nietrwałych błędów. Nie dodano
pól Firestore, nowych wersji schematu ani migracji Room.


## WP-07: PrivateAnswerKey v1 persistence invariant (PARTIAL, 2026-10-24)

Before a trusted Firestore transaction stores a generated test, the backend
validates the private key against `shared/contracts/v1/private-answer-key.schema.json`
and the corresponding `PublicTest`: exact permitted fields, required answer
types, matching `testId`, `profileVersion`, `scoringModel`, ordered
`questionId` values, and exactly one answer per public question. Unknown
keys are rejected. Failed validation does not persist a test or key and does
not permanently finalize the generation job. This is stricter enforcement of
the existing schema, not a change in version or data layout; existing
`privateAnswerKeys` documents have **not** been scanned or migrated.


### WP-07 — ograniczenie niejednoznacznych widocznych pól PublicTest

Runtime `PublicTest v1` odrzuca obecnie niewidoczne lub sterujące znaki
w tekście widocznym dla ucznia oraz nieodróżnialne ID/teksty opcji
i stwierdzeń po normalizacji porównawczej. Nie zapisuje ani nie zmienia
tekstu odpowiedzi; nie zmienia `schemaVersion`, kontraktów Firestore,
Room v3 ani klucza prywatnych odpowiedzi. Historycznych rekordów nie
należy automatycznie przepisywać ani usuwać; niezgodne wymagają przeglądu.


## WP-07 — shared PublicTest scorer-compatible IDs (2026-10-25)

The shared client-visible `PublicTest v1` boundary must not accept question
identifiers that the existing Android/WWW scoring paths cannot interpret.
For `multiple_choice`, there must be 2–5 distinct ASCII option IDs from
A–E (case-insensitive). For `true_false_statements`, exactly three
statements are required with the lower-case IDs a/b/c, in any order.
Other question formats are unchanged. This is enforced in
`public-format-ids.mjs`, `generator-protocol.mjs` and the v1 JSON Schema
question constraints, not only by the Gemini writer.

Historical tests are not rewritten or deleted; incompatible saved tests need
review and regeneration before reuse. This runtime acceptance hardening does
not alter the envelope schemaVersion, disclose correctAnswer/solution/rubric,
change client data or Firestore/Room, or publish Sources/PDF.
Scoped verification: native Node 22.16.0 helper tests 4/4 and two syntax
checks PASS. A V8 check reproduced acceptance of invalid IDs on previous
main, and patched shared contract accepted 2 valid / rejected 2 invalid
cases (4/4 PASS). Complete shared/backend native suites, Firebase emulator,
live Auth/App Check/Vertex and device testing were not run; Actions skipped.

### WP-07 — nowy PrivateAnswerKey zgodny z widocznym typem zadania

Oprócz zgodności `testId`, `questionId` i `profileVersion`, nowy
`PrivateAnswerKey v1` musi przejść wspólną kontrolę sensowności
`correctAnswer` dla swojego pytania: `single_choice` wskazuje
jednoznaczną widoczną opcję (ID lub tekst), `multiple_choice` tylko
istniejące i niepowtórzone litery A–E (`NONE` wyłącznie Olimpus A–D),
a OMJ `true_false_statements` zawiera trzy różne a/b/c z T/N.
Nie zastępuje to niezależnego sprawdzenia rozwiązania matematycznego.
Kontrola obowiązuje przy zapisie nowego klucza. Nie zmieniono JSON
v1 ani istniejących dokumentów Firestore, Room i uprawnień; dane
historyczne wymagają osobnej oceny, nie destrukcyjnego przepisania.

## WP-09 — wewnętrzny AccountDeletionJob v1.0 (2026-11-03)

Nowa, backend-only kolekcja `accountDeletionJobs/{ownerUid}` nie jest udostępniona SDK klienta. Dokument kontrolny ma `schemaVersion:'1.0'`, `ownerUid`, `operationId`, `manualApprovalId`, `state:'fenced'`, `checkpoint:{phase:'inventory',cursor:null}`, `createdAt` i `updatedAt` (ISO UTC). Istnienie markera w dowolnej wersji blokuje właścicielskie zapisy klientowe w przygotowanych Rules i zapisy generatora sprawdzające transakcyjny guard. Nie zawiera danych ani pseudonimów dzieci. **Marker jest jedynie trwałym punktem startowym, nie dowodem wykonanego skasowania**; żaden executor ani procedura autodelete nie jest aktywna. Zmiany nie wymagają migracji Room ani istniejących dokumentów Firestore. Rzeczywiste użycie wymaga odrębnego manualnego odbioru reguł, writerów backendu, retencji, Storage i Auth.

## WP-09 — executionPlan v1.0: wyłącznie zablokowane przekazanie do odbioru (2026-11-03)

Opcjonalne, prywatne pole `accountDeletionJobs/{ownerUid}.executionPlan` zapisuje `schemaVersion:'1.0'`, `ownerUid`, `operationId`, `phase:'manual-gates-required'`, `nextStage:'firestore'`, `deletionEnabled:false`, `createdAt`, dziewięć `manualGates` oraz trzy etapy `stages` w stałej kolejności Firestore → Storage → Auth. Każdy etap ma `status:'blocked'`, `processed:0`, `cursor:null`. Zapis jest transakcyjny i idempotentny; nie oznacza wykonania żadnego kasowania ani zatwierdzenia przez operatora. Bez nowego manualnie odebranego wykonawcy żaden etap nie przechodzi w `done`. Brak zmian w Student v1, Room v4, Rules i jakimkolwiek istniejącym dokumencie na produkcji.

---

## WP-18A — prywatne liczniki importu URL (przygotowanie bez deployu)

Backend-only `sourceImportJobs/{sha256(JSON.stringify([ownerUid,requestId]))}`
ma `schemaVersion:'1.0'`, `ownerUid`, UUID v4 `requestId`,
`fingerprint=sha256(JSON.stringify([ownerUid,url]))`, `status` (`working`/`done`),
`leaseId`, `leaseUntil` (ms), `createdAt`, `updatedAt`, a po sukcesie
`sourceSha256`. Nie ma tekstu PDF, adresu URL, dziecka, odpowiedzi ani rubryki.
Token dzierżawy i pola `leaseUntil` stają się null po zakończeniu.
Powtórzenie requestId z innym fingerprint nie nadpisuje zadania.

`sourceImportQuotaHours/{sha256(JSON.stringify([ownerUid,UTC-hour]))}`
zawiera `schemaVersion:'1.0'`, `ownerUid`, godzinę UTC w formie liczby,
`count`, znaczniki ISO oraz `expiresAt` jako Firestore Timestamp;
domyślnie najwyżej 2 nowe importy na właściciela/godzinę.
Zapis dwóch dokumentów następuje w jednej transakcji Admin Firestore.
Dostęp klientowy do obu kolekcji jest jawnie zabroniony w `firestore.rules`.
Przed zapisem wynikowego szkicu `privateSourceImportDrafts` i przed jego
potwierdzeniem ponownie sprawdzany jest znacznik `accountDeletionJobs`
wewnątrz tej samej transakcji.

Nie ma migracji Room, publikacji `referenceProfiles` ani aktywnego Callable;
TTL licznika wymaga osobnego wdrożenia w Firebase, a zadania importu nie mają
jeszcze zatwierdzonej retencji. Istniejący audyt usuwania konta WP-09 nie
ma zatwierdzonego planu kasowania nowych kolekcji; przed produkcyjnym
uruchomieniem i zwłaszcza przed usuwaniem konta wymagany jest rozszerzony
ownership/inventory audit, backup i ręczna zgoda operatora.
Szczegóły: `backend/SOURCE_IMPORT_CALLABLE_WP18A.md`.

---

## WP-08 — prywatne sesje prób `attemptSessions` (przygotowanie bez deployu)

Backend-only `attemptSessions/{sha256(JSON.stringify([ownerUid,attemptId]))}`
(Rules: `allow read, write: if false`) zapisuje `schemaVersion:'1.0'`, `ownerUid`,
`attemptId`, `testId`, `studentId`, `status` (`active` / `awaiting_review` / `finished`),
`startedAtMs`, `responses` (mapa `questionId → string ≤ 2048`), `openReviews`
(wyłącznie z zaufanego portu oceny, nigdy od klienta), `result` (wynik
`attempt-evaluation-v1` po zakończeniu), `attempt` (Attempt v1 zapisany też w
`students/{studentId}/attemptsV2/{attemptId}` w tej samej transakcji), `reviewLeaseUntilMs` (ms albo null; dzierżawa
wywołania oceny AI), opcjonalny `gameMasterTurns` (licznik rozmów „Mistrza Gry”, najwyżej 20) i `updatedAt`. Nie zawiera answer key,
rozwiązań ani rubryk; te pozostają w `privateAnswerKeys` i są czytane tylko przy
`finish`. Każdy zapis sprawdza w tej samej transakcji fence `accountDeletionJobs`.
Kolekcja nie jest jeszcze w zakresie inwentarza WP-09; audyt pokrycia liczy ją jako
nieznany katalog główny, więc inwentarz pozostaje niekompletny (fail-closed) do czasu
jawnego dodania zakresu przy odbiorze WP-09.

---

## WP-17 — zaufana publikacja rankingu (przygotowanie bez deployu)

`backend/src/ranking-publication.mjs` publikuje **tylko na wyraźne żądanie właściciela** (`publish`) wynik
ukończonej próby ocenionej przez serwer (`attemptSessions` w stanie `finished`, `Attempt v1` z
`source:'shared-v1'`, `isDemoOffline:false`, uczeń nadal należy do właściciela):

- `rankings/{sha256(["ranking",ownerUid,attemptId])}` (publiczny dla zalogowanych, zapis tylko backend):
  `schemaVersion:'1.0'`, pełny `rankingKey` (contestId, editionId, grade, category, stage, mode,
  scoringModel, profileVersion), `rankingEligible:true`, `isDemoOffline:false`, `displayName`
  (pseudonim ucznia), `percentage`, `totalPoints`, `maxPoints`, `completedAt`, `publishedAt`.
  **Bez** `ownerUid`, `studentId`, `attemptId`, `testId`.
- `rankingPublications/{ten sam id}` (Rules: deny): `schemaVersion`, `ownerUid`, `studentId`,
  `attemptId`, `publishedAt` — do wycofania zgody (`withdraw` usuwa oba dokumenty atomowo) i do
  inwentarza kasowania konta. Kolekcja nie jest jeszcze w zakresie inwentarza WP-09 (audyt fail-closed).

Wynik serwerowy (WP-17) zapisuje też w tej samej transakcji `finish` delty umiejętności
`students/{studentId}/attemptsV2/{attemptId}/skillDeltas/{sha256(label)}` = `{ownerUserId, payload}` w kształcie
`attempt-skill-delta.schema.json` i według reguły Androida (`AttemptSkillDelta.kt`: etykieta przycięta,
grupowanie i sortowanie po etykiecie, częściowa odpowiedź liczona jako `wrong`). Publikację w rankingu
z WWW uruchamia przycisk na ekranie wyniku arkusza serwerowego (Callable `rankingPublicationV1`, za flagą).

---

## WP-18A — prywatny upload PDF (przygotowanie bez deployu)

Backend-only `sourceUploads/{sha256([ownerUid,uploadId])}`: `schemaVersion`, `ownerUid`, `uploadId`,
`status` (`issued`/`consumed`), `createdAt`, `urlExpiresAtMs`, `consumedAt`, `expiresAt` (TTL 24 h).
`sourceUploadQuotaHours/{sha256([ownerUid,hour])}`: `schemaVersion`, `ownerUid`, `hour`, `count` (≤ 6),
`updatedAt`, `expiresAt`. Obiekt Storage `privateSourceUploads/{ownerUid}/{uploadId}.pdf` istnieje tylko do
importu (usuwany zawsze po `consume`; porzucone — reguła cyklu życia 1 dzień). Nie przechowujemy treści PDF
ani URL w Firestore. Opis: `backend/SOURCE_UPLOAD_WP18A.md`.

---

## WP-19 — limity nadużyć prób serwerowych

`attemptTestClaims/{sha256(["attempt-test",ownerUid,testId])}` (Rules: deny): `schemaVersion`, `ownerUid`,
`testId`, `attemptId`, `createdAt` — tworzony w tej samej transakcji co nowa sesja `attemptSessions`; druga
próba z innym `attemptId` na tym samym teście dostaje `not_found` i niczego nie zapisuje. Sesja ma licznik
`submitCount` (≤ 300; po przekroczeniu `submit` zwraca `rate_limited`, zapisane odpowiedzi zostają, `finish`
działa). Kolekcja poza inwentarzem WP-09 (audyt fail-closed). Audyt: `backend/CALLABLE_ABUSE_AUDIT_WP19.md`.
