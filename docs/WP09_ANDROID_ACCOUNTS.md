# WP-09 — Android: konto opiekuna i profile Student v1 (2026-11-03)

Pierwszy przyrost agentowy umożliwia dobrowolne logowanie/rejestrację opiekuna przez Firebase Auth e-mail/hasło oraz odczyt, utworzenie i zmianę pseudonimu profilu ucznia w \`students/{studentId}\` z poziomu Ustawień Androida. E-mail dotyczy wyłącznie konta opiekuna; profil dziecka ma tylko identyfikator techniczny, właściciela i pseudonim. Nie zapisujemy haseł w Room, preferencjach ani logach.

Zachowany jest Student v1 (schemaVersion \`1.0\`, \`studentId\`, \`ownerUserId\`, \`displayName\`, \`createdAt\`, \`updatedAt\`). Zapis nowego profilu ma losowy UUIDv4 i korzysta z klientowego `set`: istniejące reguły odmawiają odczytu nieistniejącego dokumentu, więc transakcja z wcześniejszym `get` nie zadziałałaby. Kolizja UUIDv4 jest skrajnie mało prawdopodobna, ale nie jest mechanicznie wykluczona; migracja lub uprawnienia nie są zmieniane. Edycja używa \`update\` wyłącznie dla \`displayName\` i \`updatedAt\`, więc nie odtwarza usuniętego profilu i nie zmienia właściciela. UID jest zawsze pobierany z bieżącej sesji FirebaseAuth. Lista ma filtr \`ownerUserId == uid\`, wymusza \`Source.SERVER\`, limit 200, spójność dokumentu z ID i sesją oraz odmawia pokazania wyników po zmianie konta. Firestore Rules są ostatecznym mechanizmem autoryzacji. Firebase SDK może utrzymywać własny cache; to nie jest dowód usunięcia wszystkich bajtów danych z urządzenia.

Pseudonim jest trimowany i składany w NFC; limit 80 jednostek UTF-16 egzekwujemy przed NFC. Walidator Androida nie jest pełną kopią ostrzejszego walidatora WWW — kontrakt Student v1 i Rules nie zostały zmienione. Lokalny \`studentName\` i historia Room pozostają osobną, dotychczasową funkcją; **nie ma automatycznego łączenia historii z nowym studentId** ani migracji danych. Brak konfiguracji Firebase nie blokuje treningu offline.

## Brakujące odbiory i następny przyrost

- Aktywować metodę e-mail/hasło w docelowej konsoli Firebase Auth, skonfigurować \`app/google-services.json\` lokalnie, App Check i zasady weryfikacji adresu.
- Wykonać \`gradle --no-daemon testDebugUnitTest assembleDebug\` (nie wykonano z powodu niedostępnego checkoutu/dependencji), Firebase Rules Emulator dla dwóch kont oraz ręczny test Android z przełączaniem sesji i offline.
- Zaplanować bezpieczne usunięcie konta/profilu razem z historią i danymi potomnymi po stronie zaufanego backendu, z ponownym uwierzytelnieniem i audytem retencji. Nie wywoływać samotnego \`FirebaseUser.delete()\` ani nie kasować profilu z pozostawieniem osieroconych danych.
- Po potwierdzeniu reguł połączyć wybór profilu z \`studentId\` w UI/history i dopiero w WP-10 przenieść synchronizację Room. Bez automatycznej migracji, bez zmian schematu ani produkcyjnego deployu.

Test lokalny: \`StudentAlias.kt\` skompilowano przez \`kotlinc\` i wykonano 10/10 smoke assertions w JVM (nie jest to test Gradle/Android). Statyczne preflight 12/12 PASS. Brak pełnej suity offline 8/8, Gradle, emulatora oraz Firebase live; GitHub Actions celowo pominięte.

## Przyrost drugi — jawne powiązanie nowych wyników lokalnych

Użytkownik może wybrać profil `Student v1` z listy pobranej z serwera w Ustawieniach. Wybór ustawia bieżący pseudonim nowego testu, ale nie zapisuje identyfikatora na stałe w preferencjach. Każda ręczna zmiana pseudonimu zrywa wybór, a zmiana konta czy utrata profilu w następnym poprawnym odczycie serwera usuwa zaznaczenie. Przy rozpoczęciu testu tożsamość jest zamrażana, aby późniejszy wybór nie zmieniał autorstwa wyniku. Podczas zapisu po zakończeniu wymagamy nadal tej samej sesji właściciela; brak Auth, zmiana UID lub zmiana pseudonimu oznacza `studentId = NULL`, nigdy przypisanie na podstawie samego imienia.

Room v4 używa niedestrukcyjnej migracji `3→4`, wyłącznie nullable `attempts.studentId`. Historia sprzed aktualizacji pozostaje niepołączona, ale czytelna offline. Identyfikator nie synchronizuje jeszcze historii z Firestore i nie jest dostępem do chmurowego profilu; `skill_stats` są nadal kluczowane lokalną nazwą i zostaną rozwiązane w WP-10. Naprawiono również wyświetlanie adresu e-mail opiekuna: wcześniej ekran renderował dosłowny zapis interpolacji Kotlin. Nie zmieniono Firebase Rules ani Student v1, nie usuwano żadnych danych; bezpieczny backendowy proces usunięcia konta i potomnych rekordów pozostaje następnym zadaniem agentowym.

Odbiory nadal potrzebne: pełny Gradle/JUnit, rzeczywista migracja Room ze starszych wersji z backupem, test dwóch kont w Rules Emulator, Android fizyczny i test wylogowania podczas aktywnego testu; bez tego nie twierdzimy, że testy integracyjne przeszły.

## Przyrost trzeci — serwerowy, wyłącznie odczytowy preflight usunięcia

Dodano \`backend/src/account-deletion-preflight.mjs\` z niezależnym adapterem Firebase Functions v2 \`onCall\` (App Check obowiązkowy). Mechanizm wymaga prawdziwego UID z zweryfikowanego kontekstu Firebase Auth i nowego logowania (auth_time nie starsze niż 5 minut). Akceptuje **wyłącznie** \`{action:'preview'}\` — żadna komenda kasowania nie istnieje, a funkcja nie jest rejestrowana w aktywnym runtime ani wdrażana. Zwrot to tylko liczniki, sygnał rozłączonych odwołań do uczniów i informacja \`deletionEnabled:false\`, bez pseudonimów, UID, kluczy odpowiedzi czy danych dzieci.

Preflight czyta kolekcje \`students\`, legacy \`attempts\`, \`skillStats\`, \`tests\`, \`privateAnswerKeys\`, \`generationJobs\`, \`generationQuotaHours\`, podkolekcje \`attemptsV2\` znalezionych uczniów oraz \`users/{uid}\`; każda skanowana lista ma limit 200 i przy nadmiarze odmawia zwrotu pozornie kompletnego inwentarza. To **nie** jest spójny snapshot transakcyjny, pełny skan arbitralnych podkolekcji, audyt Storage ani danych rankingowych. Nie rozwiązuje wyścigu ze starymi klientami. Do bezpiecznego kasowania potrzeba tombstone/write-fence, idempotentnego cursora do wszystkich rekordów, uzgodnienia retencji kopii i historii (w tym transferowanych/orphanów), obsługi Storage/Auth dopiero na końcu, monitoringu i ręcznej zgody operatora.

\`firestore.rules\` blokują bezpośredni klientowy \`delete\` \`users/{uid}\` i \`students/{studentId}\` (Admin SDK może usuwać dopiero w autoryzowanej procedurze). Testy reguł rozszerzono o odmowy dla właściciela i obcego konta; **reguł nie wdrożono**. Przed produkcją obowiązkowe Rules Emulator dla dwóch kont, sprawdzenie kompatybilności aktualnych klientów i starszych wersji, backup, ręczny audyt historii oraz retencji. Skrypt nie uruchamia usuwania z klienta Androida/WWW, nie usuwa Room lokalnego ani cache Firebase.

Moduł ma testy bez zewnętrznych zależności w \`backend/test/account-deletion-preflight.test.mjs\` (wymagany Node 22). Nie uznawać samego podglądu za potwierdzenie realizacji prawa do usunięcia danych. Bez \`npm ci\`, Firebase Emulator i manualnego odbioru nie wolno włączać żadnej destrukcyjnej operacji.


## Przyrost czwarty — stronicowany, nadal niepełny preflight usuwania (2026-11-03)

Niewdrożony preflight Admin skanuje własne `students`, `attempts`, `skillStats`, `tests`, `privateAnswerKeys`, `generationJobs`, `generationQuotaHours` i `students/{studentId}/attemptsV2` stronami po 100, przez `orderBy('__name__')` i `startAfter(lastSnapshot)`. Weryfikuje właściciela każdego odczytanego dokumentu; odmawia przy powtórzonym ID lub >2000 rekordów w jednej kolekcji/podkolekcji. Wynik zawiera tylko liczniki, `inventoryComplete:false` oraz `deletionEnabled:false`; klient nie dostaje ID ani kursora. To nie jest dowód kompletności inwentarza ani gotowy executor.

Strony Firestore nie są spójnym snapshotem. Preflight nie znajduje osieroconych `collectionGroup(attemptsV2)` poza wykrytymi rodzicami, obiektów Storage, kont Auth, rankingów i rekordów z historycznie innym właścicielem. Nie ma write-fence, trwałego checkpointu, retencji ani wykonawcy kasowania. Do usuwania wymagane są pełne pokrycie danych i testy Firebase Emulator/dwóch kont, manualna akceptacja retencji, backup i kolejność Storage/Auth na końcu. Zapytania i indeksy należy potwierdzić w Emulatorze. Nie aktywowano funkcji, nie wykonywano deployu ani operacji na danych.
