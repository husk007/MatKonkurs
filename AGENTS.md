# AGENTS.md

## Cel

Ten plik jest nadrzędną instrukcją dla agentów AI, Codex i runnerów pracujących nad MatKonkurs.

Projekt rozwijamy jako jedną platformę: istniejący Android + WWW/PWA + wspólny backend + wspólne kontrakty danych Firebase. Migracja ma być stopniowa. Nie przenoś obecnej aplikacji Android do nowej struktury tylko dla porządku.

## Kontekst obowiązkowy

Przed zmianą przeczytaj: `AGENTS.md`, `ROADMAP.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/SECURITY_AND_PRIVACY.md` i `docs/DEVELOPMENT.md`. Dla Firebase przeczytaj też `docs/FIREBASE_REFERENCE_LIBRARY.md`.

Dokumentacja implementacyjna opisuje stan faktyczny. Przyszły stan zapisuj w ROADMAP albo wyraźnie oznaczonej sekcji docelowej.

## Runner

W jednym cyklu wykonuj dokładnie jeden kolejny wykonalny pakiet z ROADMAP.

Dozwolone statusy: `TODO`, `PARTIAL`, `MANUAL`, `BLOCKED`, `ONGOING`, `DEFERRED`, `DONE`.

Nie wybieraj jako następnego pakietu pozycji MANUAL, BLOCKED, ONGOING ani DEFERRED. Nie omijaj zależności. DONE oznacza, że wszystkie kryteria są spełnione i zmiana jest w `main`.

Standard: sprawdź main/branche/PR -> branch -> implementacja -> dostępne testy/statyczna walidacja -> review diff -> dokumentacja/ROADMAP -> PR -> merge, jeśli brak blockera i runner ma zgodę. Po błędzie zapisu sprawdź, czy operacja nie wykonała się mimo błędu; dopiero potem wykonaj najwyżej jedną kontrolowaną próbę ponowienia.

Nie duplikuj PR ani branchy dla tego samego pakietu.

## GitHub Actions

Przy wyczerpanym limicie nie uruchamiaj bezcelowych rerunów i nie czekaj na CI. Wykonuj dostępne kontrole lokalne/statyczne i jawnie zapisz, czego nie zweryfikowano. Niewykonanego CI nie opisuj jako zielonego.

## Struktura docelowa

Zachowaj istniejący `app/` dla Androida. Dodawaj stopniowo:
- `web/` - WWW/PWA,
- `backend/` - wspólny generator, walidacja i operacje uprzywilejowane,
- `shared/` - kontrakty, schematy, wersjonowane profile i fixture'y,
- `tools/source-importer/` - importer prywatnej biblioteki Sources.

## Dane

Docelowo Firestore jest wspólnym źródłem prawdy dla danych synchronizowanych między Androidem i WWW: profili konkursów, referenceProfiles, kont, profili uczniów, testów, wyników, historii, statystyk i rankingów. Android zachowuje Room jako cache/offline i warstwę migracyjną.

Zmiana Room wymaga jawnej migracji, zachowania danych i aktualizacji `docs/DATA_MODEL.md`. Nie używaj destrukcyjnej migracji jako skrótu.

Profil ucznia należy do użytkownika nadrzędnego. Minimalizuj dane; pseudonim/displayName i identyfikator techniczny mają wystarczać, jeśli funkcja nie wymaga niczego więcej.

## Generator

Android i WWW mają korzystać z jednego kontraktu generatora. Backend odpowiada za generowanie, walidację, deduplikację, niezależną weryfikację, ocenę wymagającą rubryki/AI oraz dostęp do prywatnych materiałów referencyjnych.

Zachowaj pipeline: blueprint -> generation -> structural validation + deduplication -> independent verification -> fallback/uzupełnienie.

Deterministyczna punktacja pozostaje w kodzie/testach, nie tylko w promptach.

Podczas aktywnego testu klient nie może otrzymać pól takich jak `correctAnswer`, `solution` czy `rubric`. Publiczny payload i prywatny answer key muszą być rozdzielone.

Ranking porównuje wyłącznie zgodne: `contestId`, `grade`, `category/stage`, `mode`, `scoringModel`, `profileVersion`. Nie łącz wyników demo/offline z rankingiem produkcyjnym, jeśli nie są równoważne.

## Sources

Biblioteka startowa obejmuje Alfik, Kangur, LEON, OMJ i Puchacz Piotr; Olimpus może początkowo nie mieć lokalnych PDF-ów.

Importer zapisuje co najmniej: konkurs, sezon/rok, klasę/poziom, etap, typ dokumentu, MIME, rozmiar, SHA-256 i wersję schematu. SHA-256 służy do deduplikacji.

Pełnych historycznych zadań nie kopiuj do kodu, Firestore, logów ani publicznego klienta. PDF-y mogą być prywatną biblioteką deweloperską albo trafić do prywatnego Storage dostępnego backendowi/adminowi, ale nie mogą być pakowane do APK/PWA ani publikowane jako katalog produktu. Generator tworzy nowe zadania, nie reprodukcje ani proste parafrazy.

## Bezpieczeństwo i wersjonowanie

Stosuj least privilege. Nie zapisuj sekretów w repo. Klient nie ma uprawnień administracyjnych do prywatnych źródeł. Operacje uprzywilejowane wykonuje backend. Używaj App Check tam, gdzie jest dostępny. Nie osłabiaj SSRF, walidacji redirectów ani limitów importu URL.

Jawnie wersjonuj współdzielone schematy Firestore, profile konkursów, referenceProfiles, kontrakt generatora, publiczny format testu i prywatny answer key. Zmiana niekompatybilna wymaga migracji lub nowej wersji.

## Koniec cyklu

Po jednym kompletnym pakiecie zakończ cykl. Podsumuj pakiet, zmiany, realnie wykonane testy/walidacje, ograniczenia, PR/merge oraz następny wykonalny pakiet.
