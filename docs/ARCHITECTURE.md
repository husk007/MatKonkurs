# Architektura MatKonkurs

## Cel architektury

Aplikacja ma generować oryginalne zadania możliwie dobrze dopasowane do rzeczywistych konkursów, a jednocześnie:

- nie kopiować historycznych zadań,
- zachować działanie offline,
- trzymać dane ucznia lokalnie,
- współdzielić pomiędzy instalacjami wyłącznie abstrakcyjną wiedzę o konkursach,
- mieć deterministyczne zasady punktacji niezależne od modelu AI.

## Warstwy

### UI

Jetpack Compose odpowiada za ekrany, formularze, tryb rozwiązywania, historię, statystyki, źródła i ustawienia.

Główne wejście:

- `MainActivity.kt`
- `ui/screens/*`

Nawigacja jest utrzymywana przez typ `Screen` w `MatKonkursViewModel`.

### ViewModel / orkiestracja

`MatKonkursViewModel` łączy UI z:

- Room,
- generatorem AI,
- generatorem offline,
- analizą PDF,
- synchronizacją Firestore,
- historią i statystykami.

ViewModel nie powinien implementować zasad konkretnego konkursu. Te należą do warstwy profili/generatora.

### Profile konkursów

`ContestType` definiuje dostępne konkursy i zakres klas.

`ContestRegistry` buduje dokładny `ContestProfile`, m.in.:

- liczbę zadań,
- czas,
- typy pytań,
- punktację,
- poziom trudności,
- kategorię lub etap,
- zakres umiejętności.

Zmiana zasad konkursu powinna być w pierwszej kolejności wykonana tutaj i objęta testami.

### Generowanie online

`GeminiExamService` realizuje wieloetapowy pipeline:

1. blueprint arkusza,
2. wygenerowanie zadań,
3. walidacja struktury i deduplikacja,
4. niezależna weryfikacja rozwiązań,
5. uzupełnienie braków generatorem offline, jeśli AI nie dostarczy pełnego poprawnego zestawu.

Materiał referencyjny jest kontekstem kalibracyjnym, nie źródłem treści do kopiowania.

### Generator offline

`OfflineQuestionBank` jest fallbackiem, gdy Firebase AI jest niedostępny lub wynik nie przejdzie walidacji.

Offline generator powinien zawsze respektować `ContestProfile` i liczbę pytań wynikającą z trybu.

### Analiza arkuszy PDF

`ReferenceArchiveService`:

- pobiera lub odczytuje PDF,
- sprawdza format i limit rozmiaru,
- dla URL wymusza HTTPS i blokuje adresy prywatne/lokalne,
- przekazuje PDF do Firebase AI Logic,
- oczyszcza wynik przez whitelistę pól,
- usuwa potencjalną treść zadania,
- wylicza/obsługuje SHA-256,
- tworzy profil wykorzystywany przez generator.

PDF nie jest zapisywany w Room ani Firestore.

### Wspólna biblioteka Firestore

`SharedReferenceLibraryService` odpowiada wyłącznie za wspólne profile konkursowe.

Cloud Firestore jest źródłem wspólnej wiedzy, a Room jest cache'em.

Dokument Firestore:

- jest identyfikowany SHA-256 PDF,
- można utworzyć tylko wtedy, gdy jeszcze nie istnieje,
- z aplikacji mobilnej nie można go później edytować ani usunąć,
- nie zawiera danych ucznia ani lokalnych danych źródłowych.

Po publikacji klient pobiera kanoniczny dokument z Firestore. Dzięki temu dwa urządzenia analizujące ten sam PDF nie utrzymują rozbieżnych wersji w cache.

### Dane lokalne

Room przechowuje:

- `attempts` — historię testów,
- `skill_stats` — statystyki umiejętności,
- `reference_sheets` — lokalne profile i cache profili wspólnych.

Migracje Room są jawne. Nie wolno zastępować ich destrukcyjną migracją w celu „naprawienia” schematu.

## Przepływ generowania testu

```mermaid
sequenceDiagram
    participant UI
    participant VM as ViewModel
    participant DB as Room
    participant AI as GeminiExamService
    participant FAI as Firebase AI Logic
    participant OFF as OfflineQuestionBank

    UI->>VM: Generuj test
    VM->>DB: Pobierz pasujące potwierdzone profile
    DB-->>VM: reference_sheets
    VM->>AI: Profil konkursu + kontekst referencyjny
    AI->>FAI: Blueprint
    FAI-->>AI: Plan
    AI->>FAI: Generowanie
    FAI-->>AI: Zadania
    AI->>FAI: Niezależna weryfikacja
    FAI-->>AI: Wynik walidacji
    alt Braki lub odrzucone pytania
        AI->>OFF: Uzupełnij brakujące
        OFF-->>AI: Pytania offline
    end
    AI-->>VM: GeneratedTest
    VM-->>UI: Arkusz
```

## Przepływ importu PDF

```mermaid
sequenceDiagram
    participant UI
    participant VM as ViewModel
    participant REF as ReferenceArchiveService
    participant FAI as Firebase AI Logic
    participant DB as Room
    participant FS as Firestore

    UI->>VM: PDF / HTTPS URL
    VM->>REF: Odczytaj i przeanalizuj
    REF->>FAI: PDF + bezpieczny prompt analityczny
    FAI-->>REF: JSON analizy
    REF-->>VM: Oczyszczony profil
    VM->>DB: Zapis lokalny

    alt Profil potwierdzony i współdzielony
        VM->>FS: create SHA-256 document
        FS-->>VM: dokument istnieje / utworzony
        VM->>FS: pobierz kanoniczny profil
        FS-->>VM: profil
        VM->>DB: zaktualizuj cache
    end
```

## Granice odpowiedzialności

- AI nie decyduje o końcowej punktacji.
- Firestore jest docelowym magazynem historii ucznia po jawnie wybranym profilu; Room pozostaje magazynem offline. Historyczne, niepowiązane próby lokalne są migrowane dopiero w WP-20.
- Room nie jest źródłem prawdy dla wspólnej wiedzy po udanej synchronizacji.
- UI nie powinien zawierać logiki konkursowej.
- Parser materiałów referencyjnych nie może przepuszczać pełnych treści zadań do wspólnej biblioteki.

## Rozszerzanie projektu

Dodając nowy konkurs należy co najmniej:

1. rozszerzyć `ContestType`,
2. dodać profil w `ContestRegistry`,
3. dodać/zmienić generator offline,
4. rozszerzyć walidację importów,
5. zaktualizować allowlistę Firestore, jeśli konkurs ma być współdzielony,
6. dodać testy punktacji, struktury pełnego arkusza i trybów treningowych,
7. zaktualizować README oraz dokumentację modelu danych, jeśli zmienia się schemat.

## WP-10 — przygotowanie synchronizacji historii Androida

Room v5 przechowuje lokalny outbox identyfikatorów nowych prób należących do jawnie wybranego ucznia i bieżącego opiekuna. Zapisy wyniku i intencji są atomowe, a żadne prywatne rozwiązania nie trafiają do kolejki. Kolejny etap uruchamia transakcyjny uploader nowych, jawnie powiązanych prób do `students/{studentId}/attemptsV2` z kontrolą właściciela i idempotentnym ACK. Firestore transakcje nie są kolejkowane offline; Room zachowuje niewysłane intencje. Historia z drugiego urządzenia pokazuje wyłącznie serwerowo potwierdzone podsumowania Attempt v1 należące do wybranego ucznia (strony po 50, read-only, bez treści testów) obok lokalnej historii; wymaga indeksu Firestore. Starsze strony są pobierane na żądanie kursem DocumentSnapshot powiązanym z UID i uczniem; UI unieważnia go przy zmianie sesji. Room nadal zachowuje lokalne próby i pełne recenzje. Powtarzające się, sprzeczne podsumowania chmurowe są ukrywane i oznaczane jako konflikt w pamięci sesji; gdy lokalny wynik odbiega od chmury, UI ostrzega, ale nie nadpisuje Room. Nie łączymy ani nie przeliczamy statystyk na podstawie spornych odczytów. Szczegóły i testy manualne: `docs/WP10_ANDROID_SYNC.md`. Legacy historia pozostaje lokalna do WP-20.

WP-10 / przyrost 6: ekran Statystyki ma odrębny, tylko-do-odczytu widok serwerowych SkillStat v1 dla aktualnie posiadanego Student v1. Odczyt weryfikuje profil przed i po, ma limit 200 i odrzuca niepoprawne rekordy; nie miesza ich z licznikami Room powiązanymi z pseudonimem. Nie ma jeszcze przesyłania lokalnych statystyk ani testów. Legacy Rules wymagają oddzielnego domknięcia uprawnień w WP-20; odbiory Firebase i Android pozostają MANUAL.

WP-10 / przyrost 7: Android wysyla po zamknieciu nowego testu identyfikowane per próba, niemodyfikowalne i pozbawione odpowiedzi `AttemptSkillDelta v1`. Upload prob i delt jest jedna transakcja z warunkowym ACK w Room. Firestore weryfikuje obecnego właściciela i parent `attemptsV2`; update/delete z klienta jest zabronione. Room v5 nie zmienia schematu, a legacy `skill_stats` po pseudonimie pozostaje lokalne. Nie ma jeszcze chmurowej agregacji i migracji starych danych.


WP-10 / przyrost 8: osobny ręczny odczyt `students/{studentId}/attemptsV2/*/skillDeltas/*` z serwera, ograniczony do najnowszych 20 prób. Dla każdego dziecka przed i po sekwencji zapytań weryfikowana jest własność Student v1; publiczna, ścisła projekcja liczników `AttemptSkillDelta v1` jest agregowana w pamięci tylko po kompletnym odczycie per próba. Starsze próby bez delt są raportowane jako brak pokrycia; ekran nie miesza tych liczników z Room ani historycznym `skillStats`. To nie jest pełna synchronizacja testów/rankingów ani dowód spójnego wielokolekcyjnego snapshotu.


WP-10 / przyrost 10: Android History potrafi na żądanie pobrać **tekstową projekcję**
PublicTest v1 ukończonej próby przez przygotowany serwerowy port Callable.
To wyłącznie ekran podglądu bez ocen, kluczy odpowiedzi, rozwiązań, eksportu
i lokalnego zapisu. Podgląd jest unieważniany przy zmianie właściciela/profilu/
ekranu, nie zastępuje Room. Wymagany ręczny deploy backendowego eksportu
`recoverPublicTestV1`, pełne testy Firebase i urządzeń (nie zrealizowano).

## WP-12 — powłoka WWW (2026-11-04)

Istniejący Vite/Web MVP pozostaje aktywny bez migracji do Next.js. Typowany `web/src/platform-shell.ts` udostępnia zamknięty zbiór tras i nawigację; analiza PDF, diagnostyka i pomocnicze matryce są dostępne przez `Ustawienia → Narzędzia opiekuna`, a nie jako linki pod ekranem ucznia. Manifest i ikona są tylko metadanymi PWA, bez service workera czy cache. Klient nadal ma własny, nietrwały generator treningu; pełne przełączenie na kontrakty `shared/`, backend i Firebase bootstrap pozostaje następne w WP-12/WP-14. Nie zmieniono separacji prywatnego answer key ani modelu uprawnień.

## WP-18A — prywatna orkiestracja analizy PDF (przed wdrożeniem)

W backendzie istnieje niepubliczny łańcuch `source-pdf-intake.mjs` → `source-metadata-ai.mjs` → `source-import-review.mjs` → `source-import-service.mjs` → `source-import-draft.mjs`. Serwis sprawdza SHA dokumentu, przed płatną analizą odczytuje istniejący szkic danego właściciela, a do Firestore przekazuje wyłącznie wybrane metadane i confidence. Gemini otrzymuje bajty PDF wyłącznie na zaufanym serwerze; odpowiedź modelu przechodzi pełną walidację i nie jest traktowana jako polecenie ani dowód poprawnej klasyfikacji. Brak klientowego Callable, quota, wdrożenia, potwierdzenia modeli i testów rzeczywistych usług; nie należy traktować kodu jako funkcji produktu. Szczegóły i ograniczenia: [`backend/SOURCE_IMPORT_WP18A.md`](../backend/SOURCE_IMPORT_WP18A.md).
