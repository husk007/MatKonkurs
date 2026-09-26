# Wspólna baza arkuszy w Firebase

MatKonkurs używa kolekcji Cloud Firestore `reference_library_v1` jako centralnego źródła abstrakcyjnych profili konkursowych. Room na urządzeniu jest cache'em i trybem offline.

## Co trafia do Firestore

Do wspólnej kolekcji trafiają wyłącznie: SHA-256 źródłowego PDF, nazwa profilu konkursowego, konkurs, klasy, etap, rok, pewność analizy, liczba zadań oraz oczyszczony JSON statystycznych cech zadań.

Nie są wysyłane: sam PDF, pełna treść zadań, lokalna nazwa pliku, URL źródłowy, dane ucznia, historia wyników ani odpowiedzi użytkownika.

Dokument Firestore ma identyfikator równy SHA-256 PDF. Klient może utworzyć nowy dokument, ale nie może go później zmienić ani usunąć. Dzięki temu inna instalacja nie nadpisze istniejącej wspólnej wiedzy.

## Jednorazowa konfiguracja projektu Firebase

1. W projekcie Firebase używanym przez `app/google-services.json` utwórz domyślną bazę Cloud Firestore, jeśli jeszcze nie istnieje.
2. Zainstaluj Firebase CLI i zaloguj się do właściwego projektu.
3. W katalogu repozytorium wdroż reguły:
   `firebase deploy --only firestore:rules --project <PROJECT_ID>`
4. W Firebase Console włącz egzekwowanie App Check dla Cloud Firestore. Aplikacja ma już zależność Play Integrity App Check dla buildów produkcyjnych.

Plik `.firebaserc` nie jest commitowany, aby repozytorium nie wiązało się na stałe z jednym identyfikatorem projektu.

## Zachowanie aplikacji

Przy starcie aplikacja próbuje:
1. opublikować do Firestore potwierdzone lokalne arkusze istniejące sprzed migracji na wspólną bibliotekę,
2. pobrać wszystkie wspólne profile,
3. zaktualizować lokalny Room.

Po imporcie nowego PDF profil jest najpierw analizowany i zapisany lokalnie. Gdy metadane są potwierdzone, aplikacja publikuje abstrakcyjny profil do Firestore. Przy braku internetu lub błędzie Firestore profil pozostaje lokalny i synchronizacja jest ponawiana przy kolejnym uruchomieniu albo po użyciu przycisku „Synchronizuj teraz”.

Konkurs typu CUSTOM pozostaje lokalny i nie jest publikowany do wspólnej biblioteki.
