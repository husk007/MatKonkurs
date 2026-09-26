# AGENTS.md

## Cel

Ten plik określa zasady dla agentów AI, Codex i innych automatycznych narzędzi modyfikujących MatKonkurs.

Przed zmianą kodu przeczytaj:

1. `README.md`
2. `docs/ARCHITECTURE.md`
3. `docs/DATA_MODEL.md`
4. `docs/SECURITY_AND_PRIVACY.md`
5. `docs/DEVELOPMENT.md`
6. `ROADMAP.md`

## Zasady nadrzędne

1. Nie kopiuj historycznych zadań konkursowych do kodu, Firestore ani dokumentacji, jeśli projekt nie ma do tego praw.
2. Zadania generowane przez AI muszą być oryginalne; materiały referencyjne służą do kalibracji mechanizmu, poziomu i struktury.
3. Dane ucznia pozostają lokalne, chyba że osobny, świadomie zaprojektowany moduł prywatnej synchronizacji zostanie kiedyś zatwierdzony.
4. Nie publikuj do wspólnej biblioteki PDF, pełnej treści zadań, nazw plików użytkownika ani URL źródłowych.
5. Nie osłabiaj Firestore Rules, App Check ani ochrony SSRF dla wygody implementacji.
6. Nie używaj destrukcyjnych migracji Room jako rozwiązania problemów ze schematem.
7. Nie zmieniaj zasad punktacji wyłącznie w promptach. Punktacja musi być deterministyczna w kodzie i testach.
8. Każda zmiana funkcjonalna powinna mieć test, jeśli da się ją rozsądnie przetestować jednostkowo.

## Architektura

Zachowuj obecny podział odpowiedzialności:

- UI: prezentacja i interakcje,
- ViewModel: orkiestracja,
- ContestRegistry: zasady konkursów,
- GeminiExamService: generowanie online,
- OfflineQuestionBank: fallback,
- ReferenceArchiveService: analiza i sanitizacja materiałów,
- SharedReferenceLibraryService: wspólna biblioteka Firestore,
- Room: prywatne dane i cache.

Nie przenoś ciężkiej logiki biznesowej do composables.

## Firebase i Firestore

Kolekcja wspólna to `reference_library_v1`.

Przy zmianie schematu:

- aktualizuj klienta,
- aktualizuj `firestore.rules`,
- aktualizuj dokumentację,
- aktualizuj testy,
- zachowaj kompatybilność lub wersjonuj schemat.

Klienci mobilni nie mogą nadpisywać istniejących wspólnych rekordów.

Jeżeli projekt zacznie być używany przez dużą publiczną grupę, preferowanym kierunkiem jest moderowany backend do publikowania profili zamiast rozszerzania praw zapisu klienta.

## Room

Aktualna wersja: 3.

Zmiana tabel lub kolumn wymaga:

- zwiększenia wersji,
- migracji,
- zachowania danych,
- testu/zweryfikowania migracji,
- aktualizacji `docs/DATA_MODEL.md`.

## Generator

Nie upraszczaj generatora do jednego promptu.

Zachowaj:

- blueprint,
- osobne generowanie,
- walidację i deduplikację,
- niezależną weryfikację,
- fallback offline.

Nie twórz „nowych” zadań przez zmianę wyłącznie liczb lub nazw w zadaniu referencyjnym.

## Workflow i CI

Workflow powinien:

- uruchamiać się tylko wtedy, gdy ma sens,
- nie wykonywać kosztownych kroków wielokrotnie bez potrzeby,
- używać cache zależności, gdy jest to uzasadnione,
- kończyć się jednoznacznym wynikiem test/build,
- nie publikować artefaktów release z PR bez wyraźnej potrzeby.

Jeżeli Actions nie przydzieli runnera i job ma `steps=[]`, nie wykonuj kolejnych bezcelowych rerunów w pętli.

## Pull requesty

Dla większej zmiany:

1. utwórz branch z aktualnego `main`,
2. wprowadź kompletny zakres zmiany,
3. przejrzyj cały diff,
4. napraw znalezione problemy,
5. dodaj/aktualizuj testy i dokumentację,
6. otwórz PR,
7. sprawdź mergeability i realne wykonanie CI.

Nie scalaj PR automatycznie, jeśli użytkownik prosi tylko o przygotowanie PR.

## Dokumentacja

Dokumentacja ma opisywać stan faktyczny kodu, nie planowany stan.

Po zmianie architektury sprawdź co najmniej:

- README,
- ARCHITECTURE,
- DATA_MODEL,
- SECURITY_AND_PRIVACY,
- DEVELOPMENT,
- ROADMAP.

## ROADMAP

Realizuj pakiety z `ROADMAP.md` w kolejności, chyba że użytkownik wyraźnie wskaże inny priorytet.

Po zakończeniu pakietu zaktualizuj jego status i wpisz wynik lub PR.
