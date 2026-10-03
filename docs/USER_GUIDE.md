# Instrukcja użytkownika

## Do czego służy MatKonkurs

MatKonkurs pomaga ćwiczyć matematykę w formatach zbliżonych do wybranych polskich konkursów szkolnych. Aplikacja może generować pełne arkusze i krótsze treningi, zapisywać wyniki oraz korzystać ze wspólnej bazy abstrakcyjnych profili historycznych arkuszy.

Aplikacja nie jest oficjalnym produktem organizatorów wymienionych konkursów.

## Ekran Nowy test

Przed rozpoczęciem wybierz:

- imię ucznia,
- konkurs,
- klasę,
- etap lub kategorię, jeśli dany konkurs je rozróżnia,
- tryb treningu,
- poziom trudności,
- ustawienie timera.

Dostępne tryby obejmują m.in.:

- pełny arkusz,
- szybki trening,
- trening konkretnej umiejętności,
- trening błędów,
- pełne profile niektórych konkursów mogą zawierać zadania otwarte. Osobny tryb treningu otwartego nie jest jeszcze traktowany jako ukończony, dopóki aplikacja nie domknie wiarygodnej oceny rubrykowej i punktów za częściowy postęp.

Po wybraniu parametrów uruchom generowanie.

## Generowanie

Przy aktywnym Firebase aplikacja próbuje utworzyć zestaw przez generator AI.

Generator:

1. planuje strukturę arkusza,
2. generuje nowe zadania,
3. sprawdza format i powtórzenia,
4. niezależnie weryfikuje rozwiązania,
5. uzupełnia odrzucone lub brakujące pytania generatorem offline.

Jeżeli usługa AI jest niedostępna albo wynik nie przejdzie kontroli, aplikacja może przejść na generator offline.

## Rozwiązywanie testu

W trakcie testu:

- wybieraj lub wpisuj odpowiedzi zgodnie z typem zadania,
- możesz oznaczać pytania do późniejszego powrotu,
- timer działa tylko wtedy, gdy został włączony,
- zakończenie testu uruchamia deterministyczne obliczenie wyniku dla typów odpowiedzi, które aplikacja potrafi jednoznacznie ocenić. Ocena pełnych dowodów i częściowego postępu w zadaniach otwartych jest nadal rozwijana i nie powinna być traktowana jako oficjalna ocena konkursowa.

Wynik nie jest wyliczany przez model AI.

## Historia i postępy

Aplikacja zapisuje lokalnie:

- ukończone próby,
- wyniki,
- czas,
- odpowiedzi i ocenę poszczególnych zadań,
- statystyki umiejętności.

Dane te są wykorzystywane m.in. przy treningu błędów.

## Źródła

Ekran Źródła prowadzi do informacji o konkursach i materiałach używanych do kalibracji profili.

Oficjalna strona organizatora jest nadrzędnym źródłem aktualnych zasad konkursu.

## Ustawienia i baza arkuszy

W Ustawieniach znajduje się baza materiałów referencyjnych.

### Wspólna baza MatKonkurs

Po udanej synchronizacji aplikacja pobiera abstrakcyjne profile arkuszy z Cloud Firestore do lokalnego cache Room.

Na ekranie widoczna jest liczba:

- profili wspólnych,
- profili lokalnych,
- arkuszy wymagających potwierdzenia.

Przycisk „Synchronizuj teraz” wymusza próbę odświeżenia biblioteki.

### Import z internetu

Wklej bezpośredni adres HTTPS do pliku PDF i wybierz analizę.

Aplikacja:

- pobiera PDF,
- oblicza jego SHA-256,
- analizuje konkurs, klasy, etap i rok,
- analizuje abstrakcyjne cechy każdego zadania,
- nie zapisuje pełnej treści arkusza do wspólnej biblioteki.

### Import z urządzenia

Możesz wybrać lokalny plik PDF.

Aktualny limit pliku wynosi 12 MB.

### Potwierdzanie metadanych

Jeżeli AI nie jest dostatecznie pewne rozpoznania, profil wymaga ręcznego potwierdzenia.

Sprawdź szczególnie:

- nazwę konkursu,
- klasy,
- etap/podtyp,
- rok.

Dla arkusza wspólnego dla kilku klas można zaznaczyć kilka klas.

### Co dzieje się po potwierdzeniu

Dla standardowego konkursu profil może zostać opublikowany do wspólnej biblioteki.

Do Firestore nie trafia:

- sam PDF,
- pełna treść zadania,
- lokalna nazwa pliku,
- źródłowy URL,
- dane ucznia,
- historia wyników.

Profil typu „Własny / CUSTOM” pozostaje lokalny.

## Działanie bez internetu

Przy braku sieci aplikacja korzysta z:

- wbudowanych profili konkursów,
- generatora offline,
- wcześniej pobranego cache Room.

Funkcje wymagające Firebase nie będą wtedy dostępne, ale podstawowe generowanie i historia lokalna powinny nadal działać.

## Reinstalacja aplikacji

Prywatne dane przechowywane wyłącznie lokalnie mogą zostać utracone przy usunięciu danych aplikacji lub reinstalacji, zależnie od działania backupu Androida.

Wspólna biblioteka konkursowa zostanie ponownie pobrana z Firestore po udanej synchronizacji.

## Ważne

MatKonkurs jest narzędziem treningowym. Struktura i zasady konkursów mogą się zmieniać, dlatego przed oficjalnym startem konkursu należy sprawdzić aktualny regulamin organizatora.
