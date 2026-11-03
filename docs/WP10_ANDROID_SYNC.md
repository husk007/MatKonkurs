# WP-10 — Android: trwała kolejka nowych prób (przyrost 1)

Stan: **PARTIAL, tylko zapis lokalny; brak wysyłania do chmury.** Ten przyrost przygotowuje atomowy outbox w Room. Firestore pozostaje docelowym źródłem prawdy dla zsynchronizowanych wyników, ale obecny Android jeszcze nie przesyła ani nie pobiera historii.

## Zachowanie zaimplementowane

- Baza Room v5 dodaje `attempt_sync_outbox` z `attemptId`, `ownerUserId`, `studentId`, `queuedAt`. Żadne odpowiedzi, `evaluationsJson`, `testJson`, dane źródłowe ani PDF-y nie trafiają do kolejki.
- Migracja 4→5 tylko tworzy nową pustą tabelę i indeks. Migracje 1→2→3→4→5 pozostają niedestrukcyjne; dawne próby i statystyki nie są reinterpretowane. Usunięcie lokalnej próby usuwa również jej niewysłaną intencję (FK CASCADE).
- Zapis nowego wyniku, aktualizacja statystyk i dodanie intencji są w **jednej transakcji Room**. Powtórzone zapisanie tego samego `testId` nie dodaje kolejnego wpisu ani nie nalicza statystyk drugi raz.
- Intencja powstaje wyłącznie, gdy na początku testu jawnie wybrano profil `Student v1`, podczas zapisu Firebase Auth jest zgodny z właścicielem, a nazwa nadal zgadza się z zamrożoną tożsamością. Nie powstaje dla historycznych, anonimowych ani samych pseudonimów.
- Pobieranie kolejki po `ownerUserId` jest przygotowane na kolejny przyrost. **Nie ma wysyłacza, retry sieciowego, automatycznego przypisywania lokalnych prób do konta, odczytu z innych urządzeń ani statusu `synced`.** Przełączenie konta nie może zmieniać właściciela już zapisanej intencji; przyszły uploader musi sprawdzać aktualne UID przed każdym zapisem.

## Kolejny przyrost i odbiór

Następny zakres WP-10: bezpieczna, idempotentna wysyłka wyłącznie jawnie powiązanych prób do `students/{studentId}/attemptsV2/{attemptId}` zgodnie z `Attempt v1`, z `rankingEligible:false`, bez prywatnych rozwiązań i bez Firestore offline write po zmianie konta; serwerowe sprawdzenie właściciela, bezpieczne ACK, retry i kontrola kolizji. Później odczyt na drugim urządzeniu, `skillStats`/testy, konflikty i osobna migracja legacy (WP-20).

Wymagane dowody: pełny Gradle + Room migration tests dla baz v1/v2/v3/v4; Rules Emulator z dwoma kontami i App Check; test utraty sieci, ponownego logowania, duplikatu i odzyskania po awarii; manualny przegląd danych historycznych. Samo `newAttemptOutboxEntry` i smoke SQLite nie stanowią dowodu pełnej synchronizacji.
