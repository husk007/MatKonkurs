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
