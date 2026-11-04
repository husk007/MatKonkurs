# WP-10 — Android: outbox, upload, historia i konflikty (przyrosty 1–10)

Stan: **PARTIAL.** Przyrost 8 dodaje serwerowo potwierdzany, ograniczony odczyt i agregację nowych delt (oddzielnie od Room i legacy skillStats); przyrost 7 dopisuje niemodyfikowalne delty umiejętności do nowych prób; starsze opisy poniżej dokumentują poprzednie przyrosty.  Przyrost 1 przygotował outbox Room; przyrost 2 uruchomił wysyłkę nowych, jawnie przypisanych prób do Firestore; przyrost 3 dodał pierwszą stronę historii z drugiego urządzenia, a przyrost 4 pozwala pobierać kolejne strony na żądanie. Przyrost 5 ustanawia politykę rozbieżnych podsumowań. Przyrost 6 dodaje tylko bezpieczny odczyt SkillStat v1; zapis statystyk, testów oraz migracja legacy nie są jeszcze wdrożone.

## Zachowanie zaimplementowane

- Baza Room v5 dodaje `attempt_sync_outbox` z `attemptId`, `ownerUserId`, `studentId`, `queuedAt`. Żadne odpowiedzi, `evaluationsJson`, `testJson`, dane źródłowe ani PDF-y nie trafiają do kolejki.
- Migracja 4→5 tylko tworzy nową pustą tabelę i indeks. Migracje 1→2→3→4→5 pozostają niedestrukcyjne; dawne próby i statystyki nie są reinterpretowane. Usunięcie lokalnej próby usuwa również jej niewysłaną intencję (FK CASCADE).
- Zapis nowego wyniku, aktualizacja statystyk i dodanie intencji są w **jednej transakcji Room**. Powtórzone zapisanie tego samego `testId` nie dodaje kolejnego wpisu ani nie nalicza statystyk drugi raz.
- Intencja powstaje wyłącznie, gdy na początku testu jawnie wybrano profil `Student v1`, podczas zapisu Firebase Auth jest zgodny z właścicielem, a nazwa nadal zgadza się z zamrożoną tożsamością. Nie powstaje dla historycznych, anonimowych ani samych pseudonimów.
- Kolejka jest pobierana wyłącznie dla aktualnego `ownerUserId`. Przyrost 2 dodaje serwerowo potwierdzaną wysyłkę i bezpieczne usuwanie intencji dopiero po ACK. Nadal **nie ma** automatycznej migracji legacy ani odczytu historii z drugiego urządzenia.

## Kolejny przyrost i odbiór

**Zrealizowany przyrost 2:** `AndroidAttemptUploader` na jawnych sygnałach (zalogowanie, dostępna sieć, wybór ucznia, powrót na ekran główny/ustawień i zakończenie testu) pobiera maksymalnie 20 intencji bieżącego UID. `attemptV1Envelope` emituje tylko dozwolone pola Attempt v1, `rankingEligible:false`, bez `evaluationsJson`, `testJson`, pseudonimów i kluczy odpowiedzi. Firestore `runTransaction` czyta z serwera aktualny Student v1 i istniejący wynik przed zapisem. Transakcja nie zapisuje offline do kolejki SDK i odrzuca cudze profile, kolizje i zmianę konta. Istniejący identyczny rekord oznacza idempotentny sukces. Lokalny outbox jest ACK-owany warunkowym DELETE dopiero po potwierdzonej transakcji, ponownym porównaniu wyniku lokalnego i UID; błędy/timeout pozostawiają intencję do retry. Obecny Room pozostaje źródłem historii offline, a Firestore źródłem potwierdzonych prób. Nadal nie ma dual-read ani synchronizacji statystyk.

**Przyrost 3 — odczyt historii z drugiego urządzenia:** po wejściu do Historii, dla aktualnie zalogowanego UID i jawnie wybranego Student v1, Android odczytuje serwerowo `students/{studentId}` i potwierdza właściciela, a następnie pobiera do 51 dokumentów `students/{studentId}/attemptsV2`, posortowanych po `payload.completedAt`. Pokazuje maksymalnie 50 ostatnich **podsumowań**, z informacją o dalszych rekordach. Zapytanie ogranicza `ownerUserId` i `payload.studentId`. Wymaga nowego indeksu z `firestore.indexes.json` (jego wdrożenie i sprawdzenie zapytania to MANUAL). `Source.SERVER`, kontrola braku pending writes i ponowne sprawdzanie bieżącego Firebase Auth eliminują podgląd z niepotwierdzonego cache'u. Zmiana profilu, wylogowanie lub zamknięcie Historii unieważnia starsze callbacki. Każdy rekord przechodzi ścisłą allowlistę Public Attempt v1; nie wyświetla testJson, evaluationsJson, correctAnswer, solution ani rubric. Lokalna kopia o tym samym `studentId+attemptId` ma pierwszeństwo, a podsumowanie z chmury **nie otwiera ekranu rozwiązań**. Przy braku internetu bądź indeksu aplikacja zachowuje lokalną historię i pokazuje komunikat o błędzie. Stronicowanie starszych niż 50, trwały cache Room, konflikt i synchronizacja skillStats/testów to następne przyrosty.

**Przyrost 4 — stronicowanie historii:** przycisk „Pokaż starsze wyniki” pobiera kolejne strony po 50 podsumowań. Czytnik żąda 51 dokumentów dla sprawdzenia istnienia kolejnej strony i przekazuje do UI tylko 50, a kursor buduje z **ostatniego widocznego** `DocumentSnapshot` (również przy identycznym `completedAt`). Kursor istnieje tylko w pamięci danej sesji Historii, jest przypisany do UID i `studentId`, a na każdej stronie powtarzane jest serwerowe potwierdzenie właściciela Student v1. `Source.SERVER` i allowlista publicznych pól nadal obowiązują. Zmiana konta, ucznia, ekranu lub odświeżenie unieważnia stare callbacki i kursory. Błąd kolejnej strony nie usuwa już pobranych wyników; użytkownik może spróbować ponownie. Nakładające się strony są deduplikowane po `studentId+attemptId` z pierwszeństwem wcześniej odczytanego podsumowania, a lokalny Room pozostaje nadrzędny w UI. Nie ma trwałego cache, realnego rozwiązywania konfliktów ani gwarancji spójnego snapshotu wszystkich stron przy równoczesnych zapisach.

Bez zmian: Room v5, format Attempt v1, Firestore Rules i indeks `attemptsV2` (konieczny przed produkcyjnym odczytem). Nie ma importu legacy ani propagacji statystyk/treści testów. Nie wolno otwierać rozwiązań z samych podsumowań chmurowych.

**Przyrost 5 — jawna polityka konfliktów:** identyczne kopie `studentId+attemptId` na kolejnych stronach są deduplikowane; różne wyniki tego samego klucza są usuwane z widoku podsumowań chmurowych i zapamiętywane tylko w pamięci aktualnej sesji jako konflikt. Następna strona nie przywróci ukrytego wpisu. Gdy Room ma pełny wynik o tym samym kluczu, ale inne publiczne pola punktacji/datę, lokalny pełny wynik zachowuje pierwszeństwo, a Historia sygnalizuje liczbę rozbieżności. Nie ma automatycznego łączenia punktów, zmian w Room/Firestore ani logowania identyfikatorów konfliktów. Kursor i lista konfliktów znikają po odświeżeniu/zmianie profilu. Strony nie stanowią jednego snapshotu przy równoczesnych aktualizacjach — to ograniczenie nadal obowiązuje.

**Przyrost 6 — odczyt SkillStat v1 (Android):** osobny widok w Statystykach pokazuje maksymalnie 200 serwerowo potwierdzonych statystyk z istniejącej kolekcji `skillStats` wyłącznie po wybraniu aktualnie należącego do UID profilu Student v1. Czytnik sprawdza właściciela Student v1 przed i po odczycie, kontroluje `Source.SERVER`, `hasPendingWrites`, pozwala tylko na pola schematu SkillStat v1 i odrzuca sprzeczne lub niekompletne strony. Zmiana ekranu, konta albo ucznia unieważnia callback. Lokalny Room `skill_stats` nadal jest kluczowany pseudonimem i **nie jest łączony, przeliczany, nadpisywany ani wysyłany**. Nie ma backendowego zapisu SkillStat v1, synchronizacji treści testów, cache'u chmurowego ani migracji. Limit 200 i istniejący indeks Firestore wymagają odbioru; starsze Rules dla legacy `skillStats` wciąż mogą pozwalać byłemu właścicielowi na bezpośredni odczyt po transferze ucznia — zamknięcie tej luki jest w WP-20, a obecny klient jej nie usuwa.

**Przyrost 7 — zapisywany per-attempt SkillDelta v1:** uploader z prywatnych ocen w Room oblicza trzy liczniki correct/wrong/skipped per etykieta umiejętności, bez kopiowania odpowiedzi, pytań, rubryk i rozwiazan. Czesciowo punktowana, nie w pelni poprawna odpowiedz jest tutaj `wrong` (kontrakt trzech licznikow), choc lokalne `wrongCount` punktacji moze byc inne. `skillId` to SHA-256 etykiety; dokumenty `students/{studentId}/attemptsV2/{attemptId}/skillDeltas/{skillId}` maja osobny schemat `AttemptSkillDelta v1`. Transakcja najpierw odczytuje Student v1, Attempt v1 i wszystkie istniejące delty, sprawdza wlasnosc i kolizje, potem tworzy tylko brakujace dokumenty. Identyczne zdarzenie nie zlicza sie ponownie; odmienny rekord pod tym samym ID, zmiana sesji, brak sieci lub timeout nie czyszcza lokalnego outbox. Po wdrozeniu nowych reguł Firestore klient nie moze update/delete `attemptsV2` ani `skillDeltas`, bo inaczej powstalyby osierocone i niespojne dane. Delt nie miesza sie z legacy `skillStats` ani z anonimowymi, starymi wynikami; wczesniej ACK-owane próby nie dostają automatycznego backfill. Przy usuwaniu konta Admin musi najpierw usunac wszystkie `skillDeltas` po wymaganych audytach WP-09. Do produkcji wymagane Rules Emulator/2 konta, App Check, Gradle/Room, urządzenie i wdrozenie reguł.

**Przyrost 8 — czytnik i widok delt:** Na żądanie rodzica, wyłącznie na ekranie Statystyk, Android pobiera maksymalnie 20 ostatnich serwerowo potwierdzonych Attempt v1 bieżącego Student v1 (oraz jeden lookahead), a dla każdej maksymalnie 100 rekordów `skillDeltas` (oraz jeden lookahead). Bieżąca własność profilu jest sprawdzana z `Source.SERVER` przed oraz po całym odczycie. Każdy rekord ma dokładną allowlistę AttemptSkillDelta v1, zgodne owner/student/attempt/contest/grade/completedAt, identyfikator SHA-256 etykiety i sumę liczników równą liczbie pytań u rodzica. Niepełna/cudzo-właścicielska/niepotwierdzona strona jest odrzucana w całości. Próby sprzed uruchomienia delt, które nie mają podkolekcji, są jawnie liczone jako **brak pokrycia**, nie generują fikcyjnych liczników. Agregacja grupuje wyłącznie zatwierdzone delty według konkursu, klasy i skillId. UI pokazuje zakres 20 prób i informację o starszych próbach. Brak automatycznego pobierania przy każdej zmianie sieci, brak zapisu do Room, legacy `skillStats`, rankingów i testów. Serwerowe odczyty nie tworzą transakcyjnego snapshotu obejmującego wiele kolekcji; to widok poglądowy, nie audyt całości historii. Czytnik korzysta z istniejącego indeksu attemptsV2, którego wdrożenie nadal jest MANUAL. Nie ma zmian schematu Room/Firestore ani migracji starszych danych.

**NEXT:** wspólne publiczne testy przez backend, bez answer key/rubric podczas aktywnego testu; dalsza migracja legacy tylko WP-20.

Wymagane dowody: wdrożony indeks attemptsV2 i test rzeczywistego zapytania, pełny Gradle + Room migration tests dla baz v1/v2/v3/v4; Rules Emulator z dwoma kontami i App Check; test utraty sieci, ponownego logowania, duplikatu i odzyskania po awarii; manualny przegląd danych historycznych. Samo `newAttemptOutboxEntry` i smoke SQLite nie stanowią dowodu pełnej synchronizacji.

## Przyrost 9 — właścicielski odczyt publicznego testu z backendu (nieaktywny)

Fabryka `createPublicTestRecoveryCallable` w `backend/src/public-test-recovery.mjs` przygotowuje zweryfikowany Firebase Functions v2 `onCall` z `enforceAppCheck:true`. Żądanie `{schemaVersion:'1.0', studentId, attemptId}` musi pochodzić od zalogowanego opiekuna z poprawnym App Check. Transakcja tylko-do-odczytu sprawdza znacznik `accountDeletionJobs`, aktualne prawo do `students/{studentId}`, właściciela i identyfikatory `students/{studentId}/attemptsV2/{attemptId}`, potem właściciela backendowego `tests/{testId}`. Test jest ponownie sprawdzany wspólnym kontraktem PublicTest v1, łącznie z zabronionymi zagnieżdżonymi polami, zgodnością punktacji, rankingu i liczby pytań. Nigdy nie jest pobierany `privateAnswerKeys`; zapisane dane podejścia, rubryki i oceny pojedynczych odpowiedzi nie trafiają do odpowiedzi. Niedostępny albo cudzy wpis ma identyczny `not_found`.

To **nie jest synchronizacja aktywnego testu**, obsługa anonimowych prób offline ani przywracanie rozwiązań po zakończeniu. Port nie wykonuje zapisów, nie modyfikuje Room, kolekcji, kontraktów ani indeksów. Jest przygotowaną fabryką, **nie wdrożoną funkcją**; Android nie ma jeszcze klienta, a produkcyjna rejestracja Callable wymaga jawnego zatwierdzenia i testów. NEXT: odczyt po ukończonej próbie na drugim urządzeniu, bez klucza odpowiedzi; pełny Gradle/Room, emulator dwóch kont i Firebase App Check pozostają bramkami manualnymi.


## Przyrost 10 — Android: tekstowy podgląd PublicTest po zakończonej próbie

Nowy klient \`AndroidPublicTestRecovery\` wywołuje przyszły Callable \`recoverPublicTestV1\`
wyłącznie dla aktualnie zalogowanego UID, jawnie wybranego Student v1 i niespornego
podsumowania próby widocznego na ekranie Historia. Żądanie ma dokładnie
\`{schemaVersion:'1.0', studentId, attemptId}\`. Firebase Functions SDK przekazuje
Auth/App Check z konfiguracji aplikacji; backend przyrostu 9 ponownie weryfikuje
aktualnego właściciela, ukończony Attempt i bezpieczny PublicTest.
\`recoverPublicTestV1\` nie jest jeszcze eksportowaną ani wdrożoną funkcją — jej
rejestracja, region, nazwa i uruchomienie wymagają ręcznego odbioru.

Klient akceptuje wyłącznie ścisłą odpowiedź \`{schemaVersion,status:'ok',attemptId,publicTest}\`
zgodną z PublicTest v1, bez obcych pól, nawet głęboko w strukturach wizualnych.
Zwraca tylko kopię pól potrzebnych do **podglądu tekstowego**: polecenia, opcje,
stwierdzenia i instrukcje. Nigdy nie przechowuje surowego JSON ani pól
\`correctAnswer/solution/fullSolution/rubric\`, nie odczytuje privateAnswerKeys,
nie tworzy \`GeneratedTest\`, nie uruchamia ekranu Exam/Result/Print i nie zapisuje
materiałów do Room. Warianty z elementami graficznymi mają ostrzeżenie, że
tekstowy podgląd jest niepełny. Błąd backendu i \`not_found\` są obsługiwane
bez pokazywania cudzych danych.

Przy zmianie UID/profilu, wyjściu z Historii lub odświeżeniu historii unieważniane
są callbacki i pamięć podglądu. Rozbieżne/niepotwierdzone podsumowania nie mogą
uruchomić żądania. Stare anonimowe testy pozostają lokalne. Brak nowych schematów
i migracji Room. Kotlin parser: 4/4 metody uruchomione lokalnie z atrapą adnotacji
JUnit (prawdziwy kod parsowania, Node/SDK Firebase nie zostały uruchomione).

**Odbiór MANUAL:** pełny checkout i Gradle/JUnit, realny klient Functions SDK,
ręczna rejestracja Callable i testy Rules/Auth/App Check na dwóch kontach,
sprawdzenie niejawnych pól, offline, odnowienia sesji i wizualnych pytań na Androidzie;
osobno pełna macierz FIX-0 oraz migracje Room. Nie uruchomiono deployu.
