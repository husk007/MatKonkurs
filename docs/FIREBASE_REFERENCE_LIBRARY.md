## WP-07 — NFC nazw uczniów w nowych zapisach WWW (2026-11-02)

Przy `setDoc` i `updateDoc` nowy walidator WWW zapisuje pseudonim złożony kanonicznie według NFC. Surowe wejście podlega kontroli niewidocznych znaków, a limit 80 UTF-16 jest oceniany przed normalizacją. Firestore Student v1, `validStudent` i `firestore.rules` **nie zostały zmienione**: Android, starsze wersje WWW i bezpośredni SDK nie są zobowiązane przez Rules do NFC. Istniejących dokumentów nie przepisano. Trzeba ręcznie sprawdzić zgodność dawnych profili i klientów; przed aktualizacją reguł lub migracją wymagany jest Rules Emulator i audyt rzeczywistych danych. Historyczna luka odczytu `attempts`/`skillStats` przez byłego właściciela pozostaje. WP-07 PARTIAL.

---
## WP-07 — pseudonim WWW a zakres autoryzacji Firestore (2026-11-02)

Walidator `web/src/student-display-name.js` odrzuca przed klientowym `setDoc`/`updateDoc` znaki sterujące, wybrane niewidoczne znaczniki formatujące/kierunkowe i niepoprawne UTF-16, zachowując zgodne pseudonimy w Student v1. To **nie** jest zmiana `firestore.rules`: reguła `validStudent` nadal sprawdza właściciela i format pól, ale nie egzekwuje identycznej listy znaków. Android i starsze klienty muszą zostać osobno objęte wspólną polityką, jeżeli ma ona obowiązywać wszystkie zapisy. Istniejące rekordy pozostają nietknięte.

Na pełnym checkoutcie uruchom `node --test web/src/student-display-name.test.js web/src/student-profile-write.test.js web/src/student-profile-wiring.test.js` oraz rzeczywisty Firestore Rules Emulator dla obu ścieżek zapisu. W tym cyklu testy helpera i zapisów na atrapach SDK dały 13/13 PASS; emulatora, klientów ani produkcyjnego wdrożenia nie uruchomiono. W szczególności nowy walidator nie usuwa problemu historycznego odczytu legacy `attempts` i `skillStats` przez byłych właścicieli. WP-07 PARTIAL.

---

## WP-07 — kontrola aktualizacji pseudonimu Student v1 (2026-11-02)

Aktywna WWW/PWA w edycji ucznia używa teraz `updateDoc(students/{studentId}, {displayName, updatedAt})`, a nie `setDoc` całego dokumentu. Nie istnieje automatyczna rekonstrukcja profilu usuniętego podczas edycji. Nowy profil nadal powstaje przez `setDoc` z UUID. `firestore.rules` pozostaje bez zmian: `allow update` wymaga bieżącego `resource.data.ownerUserId == request.auth.uid` oraz `validStudent(request.resource.data,studentId)`. SDK bądź emulator muszą wykazać odmowę update po usunięciu/przeniesieniu profilu i powodzenie edycji bieżącego właściciela, również w scenariuszach z dwoma kontami. Lokalny Node test helpera 8/8 PASS nie zastępuje Rules Emulator ani testu realnego zapisu. Brak deployu, zmiany uprawnień i migracji; WP-07 PARTIAL.

---

## WP-07 — reguła integralności aktualizacji legacy skillStats (2026-11-01)

W `skillStats/{statId}` nowa kontrola `allow update` porównuje `resource.data.payload.studentId` z `request.resource.data.payload.studentId`; dotychczas samo `ownerUserId` pozwalało rodzicowi przypisać istniejący wpis drugiemu własnemu uczniowi. Istniejący tryb odczytu `allow read: if isOwner(resource.data)` pozostaje bez zmian i nadal może udostępniać historyczne rekordy dawnemu właścicielowi po przeniesieniu profilu. Nie jest to zmiana schematu ani migracja.

Nowy test w `tests/firestore.rules.test.cjs` wymaga dwóch lokalnych fikcyjnych uczniów tego samego właściciela. Przed **ręcznym wdrożeniem** uruchom kompletny Firestore Rules Emulator i sprawdź kompatybilność zapisów klientów, rollback i audyt danych. Test emulatorowy przygotowany, nieuruchomiony; adaptowane kontrole statyczne 11/11 PASS. WP-07 PARTIAL.

---

## WP-07 — bezpieczne uruchamianie testów Firestore Rules (2026-11-01)

Testy `tests/firestore.rules.test.cjs` wywołują `clearFirestore()`, dlatego przed importem SDK wymagają jawnego projektu `demo-matkonkurs-rules` i lokalnego adresu emulatora (`localhost`, `127.0.0.1` albo `[::1]`) z portem TCP 1–65535. Wszystkie ustawione zmienne projektu muszą być zgodne. Nie wolno podłączać tej suite do zdalnego emulatora ani środowiska produkcyjnego. Nowy test offline sprawdza odmowę niewłaściwej konfiguracji; prawdziwy test Rules Emulator i ręczne wdrożenie regul pozostają oddzielnymi bramkami. Zmiana nie ogranicza jeszcze bezpośredniego odczytu historycznych `attempts` przez dawnych właścicieli. WP-07 PARTIAL.

---

## WP-07 — bieżący właściciel przy usuwaniu historii (2026-10-31)

Repozytoryjne reguły Firestore ograniczają `delete` w starych kolekcjach `attempts` i `skillStats` do bieżącego właściciela `students/{studentId}` wskazanego przez dokument historyczny. Nie zmieniono `read`: legacy odczyt oparty o `ownerUserId` nadal umożliwia dostęp dawnemu właścicielowi bezpośrednim SDK i wymaga osobnej migracji zapytań/starszych klientów. Przed **ręcznym wdrożeniem reguł** sprawdzić nowy test `tests/firestore.rules.test.cjs` w Rules Emulator dla przeniesionego/usuniętego i aktualnego ucznia, audyt danych oraz kompatybilność usuwania. Brak produkcyjnego deployu i brak zakończenia WP-07.

---

## WP-07 — przed wdrożeniem reguł historii `attempts` (2026-10-29)

Nowa reguła klientowego `update` w `attempts/{attemptId}` odrzuca zmianę `payload.studentId` istniejącego dokumentu. Ma zabezpieczać starszy identyfikator bez zmiany formatu `Attempt v1` i bez kasowania wyników. Przed ręcznym `firebase deploy --only firestore:rules` uruchom test `legacy attempt documents cannot be reassigned` w Firestore Rules Emulator; sprawdź zgodność istniejących klientów i przeanalizuj kolizje z już zapisanej historii. Nie zmieniaj uprawnień do `privateAnswerKeys`, `sourceMetadata` ani prywatnych PDF. Samo `attemptId` nadal nie pozwala zapisać dwóch wyników różnych uczniów w dwóch dokumentach: pełna migracja pozostaje odrębnym zadaniem.

---

## WP-07 — bezpieczeństwo publikacji z Androida (2026-10-27)

Przed utworzeniem dokumentu w legacy `reference_library_v1` Android
ponownie normalizuje `analysisJson` i `generationProfile` przez
`ReferenceArchiveService.parseAnalysis`; nie publikuje surowych ciągów
z lokalnego Room. Nieprawidłowy JSON zatrzymuje wysyłkę, ale nie usuwa
lokalnego profilu. Korekta klasy/konkursu przez użytkownika pozostaje
zachowana. Nie jest to przegląd semantyczny swobodnych pól tekstowych
ani moderowany backend. Już istniejące dokumenty i reguły klientowego
`create` nie zmieniły się: ręczny audyt i migracja do backend-only
pozostają niezbędne przed udostępnieniem kolekcji szerokiej grupie.

---

## WP-07 — read gate dla zatwierdzonych profili (2026-10-27)

Przed wdrożeniem nowych Firestore Rules sprawdź, czy klienci odczytujący
`referenceProfiles` pobierają wyłącznie `approved: true`; zapytania
o całą kolekcję bez filtra będą odrzucane. Pojedynczy dokument bez
`approved: true` pozostaje niewidoczny dla SDK klienta. Backend Admin
SDK może nadal pobierać profile robocze. Sprawdź istniejące dokumenty
i uruchom Rules Emulator; sam test statyczny nie zastępuje emulatora.
Legacy `reference_library_v1` pozostaje bez zmian. Wdrożenie reguł
i odbiór klientów są operacjami manualnymi.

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


## Rozszerzenie platformowe WP-02

Oprócz legacy `reference_library_v1` repo definiuje docelowy model platformy dla `users`, `students`, `tests`, `privateAnswerKeys`, `attempts`, `skillStats`, `contestProfiles`, `referenceProfiles`, `sourceMetadata` i `rankings`.

Najważniejsze granice:
- dane uczniów/prób/statystyk są izolowane po właścicielu,
- aktywny test nie ma dostępu do `privateAnswerKeys`,
- prywatne source metadata oraz Cloud Storage są niedostępne klientom,
- rankingi są zapisywane tylko przez backend i wymagają pełnego compatibility key,
- Android/WWW zostaną podłączone do tych kolekcji w kolejnych WP; WP-02 ustanawia bezpieczny model, nie udaje ukończonej synchronizacji.

Produkcyjne wdrożenie nowych Firestore/Storage Rules i indeksów pozostaje manualnym gate'em.
