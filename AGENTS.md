# AGENTS.md

## Cel

Ten plik jest nadrzędną instrukcją dla agentów AI, Codex i runnerów pracujących nad MatKonkurs.

Projekt rozwijamy jako jedną platformę: istniejący Android + WWW/PWA + wspólny backend + wspólne kontrakty danych Firebase. Migracja ma być stopniowa. Nie przenoś obecnej aplikacji Android do nowej struktury tylko dla porządku.

## Kontekst obowiązkowy

Przed zmianą przeczytaj: `AGENTS.md`, `ROADMAP.md` (krótka kolejka i tabela statusów), definicję wybranego WP w `docs/ROADMAP_PLATFORM.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/SECURITY_AND_PRIVACY.md` i `docs/DEVELOPMENT.md`. Dla Firebase przeczytaj też `docs/FIREBASE_REFERENCE_LIBRARY.md`. **Nie czytaj `docs/ROADMAP_LOG.md`** (archiwum dziennika, ponad 10 tys. linii) ani plików `*_WP07.md`, chyba że dotykasz dokładnie tego guardu.

Dokumentacja implementacyjna opisuje stan faktyczny. Przyszły stan zapisuj w ROADMAP albo wyraźnie oznaczonej sekcji docelowej.

Przy audycie kompletności nie porównuj wyłącznie plików z ROADMAP. Sprawdź też niezbywalne wymagania produktu zapisane w ROADMAP i istniejące funkcje Androida/WWW, aby migracja architektury nie usuwała funkcjonalności. Każde wymaganie ma mieć jawny WP albo świadomą decyzję DEFERRED z uzasadnieniem.

## Runner

W jednym cyklu wykonuj dokładnie jeden kolejny wykonalny pakiet z ROADMAP.

Dozwolone statusy: `TODO`, `PARTIAL`, `MANUAL`, `BLOCKED`, `ONGOING`, `DEFERRED`, `DONE`.

Nie wybieraj jako następnego pakietu pozycji MANUAL, BLOCKED, ONGOING ani DEFERRED, chyba że ROADMAP jawnie wydziela w nich zakres agentowy. Nie omijaj zależności. DONE oznacza, że wszystkie kryteria są spełnione i zmiana jest w `main`.

## Zamykanie pakietów i dziennik (obowiązkowe)

- Jeden cykl = jeden PR = jeden przyrost zakresu **jednego** WP wskazanego w tabeli `ROADMAP.md`.
- Gdy w WP nie zostaje już zakres wykonalny przez agenta, ustaw `MANUAL` (albo `BLOCKED`) z dokładnym warunkiem odblokowania i **przejdź do następnego WP w kolejnym cyklu**. Nie zostawiaj `PARTIAL` bez pracy dla agenta.
- **Zakaz pętli utwardzania:** po zamknięciu zakresu agentowego nie dodawaj kolejnych podpakietów tego samego WP, chyba że to P0 (utrata danych, wyciek answer key, błędna ocena, luka bezpieczeństwa) z odtwarzalnym testem albo zgłoszenie właściciela. Szczegóły: `ROADMAP.md`.
- Dziennik cyklu (testy, SHA, komentarze, ograniczenia dowodu) zapisuj w `docs/ROADMAP_LOG.md`, najwyżej 12 linii. **Nie dopisuj wpisów cyklu** do `ROADMAP.md`, `README.md`, `backend/README.md`, `web/README.md`, `docs/DEVELOPMENT.md` ani `docs/ROADMAP_PLATFORM.md`. Dokumentację zachowania aktualizuj tylko tam, gdzie zachowanie się zmieniło.
- Jeśli PR nie może zostać scalony z powodu realnej blokady (konflikt, branch protection, manualna bramka), zapisz to w wierszu WP i nie zaczynaj kolejnego PR dla tego WP. Nie zostawiaj więcej niż jednego otwartego PR runnera.

Standard cyklu: odczytaj main/branche/PR -> wybierz jeden WP -> branch -> implementacja -> dostępne lokalne/statyczne testy -> review diff -> dokumentacja/ROADMAP -> PR -> odśwież PR -> merge, jeśli GitHub technicznie pozwala i nie ma rzeczywistego konfliktu, branch protection ani manualnego gate'u.

Nie duplikuj PR ani branchy dla tego samego WP. Po błędzie zapisu odśwież plik/SHA i wykonaj najwyżej jedną kontrolowaną próbę ponowienia. Po błędzie create PR sprawdź, czy PR jednak nie powstał; jeśli nie, odśwież head/compare i spróbuj dokładnie raz ponownie.

## GitHub Actions

Do odwołania GitHub Actions nie jest gate'em runnera. Nie uruchamiaj ręcznie, nie rerunuj i nie czekaj na CI. Automatyczny czerwony/pending status, brak runnera lub limit Actions nie blokuje merge, jeśli dostępne lokalne/statyczne kontrole przeszły i GitHub nie narzuca realnej ochrony brancha.

Nigdy nie opisuj niewykonanego CI jako zielonego.

## Struktura docelowa

Zachowaj istniejący `app/` dla Androida. Rozwijaj stopniowo:
- `web/` - WWW/PWA; obecne MVP Vite jest punktem migracyjnym, nie końcową architekturą,
- `backend/` - wspólny generator, walidacja, scoring i operacje uprzywilejowane,
- `shared/` - kontrakty, schematy, wersjonowane profile i fixture'y,
- `tools/source-importer/` - importer prywatnej biblioteki Sources.

## Dane

Docelowo Firestore jest wspólnym źródłem prawdy dla synchronizowanych profili konkursów, referenceProfiles, kont, profili uczniów, testów, wyników, historii, statystyk i rankingów. Android zachowuje Room jako cache/offline i warstwę migracyjną.

Aktualny `main` nadal przechowuje historię ucznia lokalnie; traktuj to jako stan przejściowy, nie jako docelową zasadę platformy.

Zmiana Room wymaga jawnej migracji, zachowania danych i aktualizacji `docs/DATA_MODEL.md`. Nie używaj destrukcyjnej migracji jako skrótu.

Profil ucznia należy do użytkownika nadrzędnego. Minimalizuj dane: pseudonim/displayName i identyfikator techniczny mają wystarczać, jeśli funkcja nie wymaga niczego więcej.

## Generator i scoring

Android i WWW mają korzystać z jednego kontraktu generatora. Backend odpowiada docelowo za generowanie, walidację, deduplikację, niezależną weryfikację, ocenę wymagającą rubryki/AI oraz dostęp do prywatnych materiałów referencyjnych.

Zachowaj pipeline: blueprint -> generation -> structural validation + deduplication -> independent verification -> fallback/uzupełnienie.

Deterministyczna punktacja pozostaje w kodzie/testach, nie tylko w promptach.

Podczas aktywnego testu klient nie może otrzymać `correctAnswer`, `solution`, `fullSolution` ani `rubric`. Publiczny payload i prywatny answer key muszą być rozdzielone.

Wydruk, PDF i udostępnianie podlegają tej samej granicy: podczas aktywnego podejścia nie wolno oferować ani renderować wariantu z poprawnymi odpowiedziami/rozwiązaniami. Nie wystarcza ukrycie kontrolki UI; warstwa eksportu ma ponownie wymusić bezpieczny tryb. Rozwiązania mogą być ujawnione dopiero po zakończeniu podejścia.

Ranking porównuje wyłącznie zgodne: `contestId`, `grade`, `category/stage`, `mode`, `scoringModel`, `profileVersion`. Nie łącz wyników demo/offline z rankingiem produkcyjnym, jeśli nie są równoważne.

Zachowaj ścieżkę ekran + wydruk/PDF. AI „Mistrz Gry” może korzystać z rozwiązań i błędów dopiero po zakończeniu próby; nie może omijać izolacji answer key podczas aktywnego testu. Import pliku/HTTPS URL jest funkcją ustawień/narzędzi, a nie głównego ekranu ucznia; przy niepewnym rozpoznaniu konkursu/etapu/klasy/edycji wymagaj potwierdzenia.

## Sources

Biblioteka startowa obejmuje Alfik, Kangur, LEON, OMJ i Puchacz Piotr; Olimpus może początkowo nie mieć lokalnych PDF-ów.

Importer zapisuje co najmniej: konkurs, sezon/rok, klasę/poziom, etap, typ dokumentu, MIME, rozmiar, SHA-256 i wersję schematu. SHA-256 służy do deduplikacji.

Pełnych historycznych zadań nie kopiuj do kodu, Firestore, logów ani publicznego klienta. PDF-y mogą pozostać prywatną biblioteką deweloperską albo trafić do prywatnego Storage dostępnego backendowi/adminowi, ale nie mogą być pakowane do APK/PWA ani publikowane jako katalog produktu. Generator tworzy nowe zadania, nie reprodukcje ani proste parafrazy.

## Bezpieczeństwo i wersjonowanie

Stosuj least privilege. Nie zapisuj sekretów w repo. Klient nie ma uprawnień administracyjnych do prywatnych źródeł. Operacje uprzywilejowane wykonuje backend. Używaj App Check tam, gdzie jest dostępny. Nie osłabiaj SSRF, walidacji redirectów ani limitów importu URL.

Jawnie wersjonuj współdzielone schematy Firestore, profile konkursów, referenceProfiles, kontrakt generatora, publiczny format testu i prywatny answer key. Zmiana niekompatybilna wymaga migracji lub nowej wersji.

## Koniec cyklu

Po jednym kompletnym pakiecie zakończ cykl. Podsumuj: WP, zakres, realnie wykonane testy/walidacje, branch/commity, PR, merge, status ROADMAP, brakujące manualne evidence i następny wykonalny pakiet.

## Kontrole Node bez npm registry

Gdy zaufany rejestr npm jest niedostępny, uruchom na pełnym lokalnym
checkoutcie `node tools/run-offline-tests.mjs` (Node >= 22).
Skrypt uruchamia istniejące testy shared, backend, importera i statycznego
modelu bezpieczeństwa oraz własne regresje. Nie używaj jego wyniku jako
dowodu `npm ci`, Firebase Emulator, usług live lub pełnego odbioru
Android/WWW. Raportuj osobno każdy faktycznie uruchomiony zakres.
Nie pomijaj `backend/package-lock.json` ani manualnych bramek WP-07.

---

## Marka huSk

Właściciel: huSk. Każda aplikacja, strona i dokumentacja w tym repozytorium ma nieść znak autora.

- Jako autora podawaj huSk, nie imię i nazwisko (wyjątek: noty prawne w licencjach).
- Pisownia zawsze **huSk** (wielkie S). Podpis: „Zrobione przez huSk”, po angielsku „Made by huSk”.
- Interfejs: sygnet i podpis w stopce, na ekranie startowym lub w „O aplikacji”. CLI: `<(•)> huSk`. README: lockup na końcu pliku.
- Pliki: `brand/husk/`. Wersja `light` na ciemne tło, `dark` (#0F1318) na jasne. Sygnet min. 16 px, lockup min. 80 px szerokości.
- Nie rozciągaj znaku, nie dodawaj cieni ani gradientów. Znak huSk jest pieczęcią autora: nie zastępuje logo produktu ani klienta.
- Nie przypisuj huSk autorstwa cudzego kodu i materiałów; zachowuj istniejące informacje o autorach i licencjach.
