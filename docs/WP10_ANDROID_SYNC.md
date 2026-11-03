# WP-10 — Android: kolejka Room i transakcyjna wysyłka prób (przyrosty 1–2)

Stan: **PARTIAL.** Przyrost 1 przygotował outbox Room; przyrost 2 uruchamia wysyłkę nowych, jawnie przypisanych prób do Firestore. Pobieranie historii z drugiego urządzenia, statystyki i migracja legacy nie są jeszcze wdrożone.

## Zachowanie zaimplementowane

- Baza Room v5 dodaje `attempt_sync_outbox` z `attemptId`, `ownerUserId`, `studentId`, `queuedAt`. Żadne odpowiedzi, `evaluationsJson`, `testJson`, dane źródłowe ani PDF-y nie trafiają do kolejki.
- Migracja 4→5 tylko tworzy nową pustą tabelę i indeks. Migracje 1→2→3→4→5 pozostają niedestrukcyjne; dawne próby i statystyki nie są reinterpretowane. Usunięcie lokalnej próby usuwa również jej niewysłaną intencję (FK CASCADE).
- Zapis nowego wyniku, aktualizacja statystyk i dodanie intencji są w **jednej transakcji Room**. Powtórzone zapisanie tego samego `testId` nie dodaje kolejnego wpisu ani nie nalicza statystyk drugi raz.
- Intencja powstaje wyłącznie, gdy na początku testu jawnie wybrano profil `Student v1`, podczas zapisu Firebase Auth jest zgodny z właścicielem, a nazwa nadal zgadza się z zamrożoną tożsamością. Nie powstaje dla historycznych, anonimowych ani samych pseudonimów.
- Kolejka jest pobierana wyłącznie dla aktualnego `ownerUserId`. Przyrost 2 dodaje serwerowo potwierdzaną wysyłkę i bezpieczne usuwanie intencji dopiero po ACK. Nadal **nie ma** automatycznej migracji legacy ani odczytu historii z drugiego urządzenia.

## Kolejny przyrost i odbiór

**Zrealizowany przyrost 2:** `AndroidAttemptUploader` na jawnych sygnałach (zalogowanie, dostępna sieć, wybór ucznia, powrót na ekran główny/ustawień i zakończenie testu) pobiera maksymalnie 20 intencji bieżącego UID. `attemptV1Envelope` emituje tylko dozwolone pola Attempt v1, `rankingEligible:false`, bez `evaluationsJson`, `testJson`, pseudonimów i kluczy odpowiedzi. Firestore `runTransaction` czyta z serwera aktualny Student v1 i istniejący wynik przed zapisem. Transakcja nie zapisuje offline do kolejki SDK i odrzuca cudze profile, kolizje i zmianę konta. Istniejący identyczny rekord oznacza idempotentny sukces. Lokalny outbox jest ACK-owany warunkowym DELETE dopiero po potwierdzonej transakcji, ponownym porównaniu wyniku lokalnego i UID; błędy/timeout pozostawiają intencję do retry. Obecny Room pozostaje źródłem historii offline, a Firestore źródłem potwierdzonych prób. Nadal nie ma dual-read ani synchronizacji statystyk.

**NEXT:** odczyt historii na drugim urządzeniu, synchronizacja skillStats/testów, konflikty i WP-20 migracji legacy.

Wymagane dowody: pełny Gradle + Room migration tests dla baz v1/v2/v3/v4; Rules Emulator z dwoma kontami i App Check; test utraty sieci, ponownego logowania, duplikatu i odzyskania po awarii; manualny przegląd danych historycznych. Samo `newAttemptOutboxEntry` i smoke SQLite nie stanowią dowodu pełnej synchronizacji.
