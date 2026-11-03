# ROADMAP — MatKonkurs: Android + WWW + wspólny backend

Stan na 2026-11-02. To jest **kolejka zadań dla runnera**, nie dziennik. Dziennik cykli (do 2026-11-02 dopisywany tutaj) jest w [`docs/ROADMAP_LOG.md`](docs/ROADMAP_LOG.md) i nie jest czytany przy wyborze zadania. Pełne definicje WP-00…WP-22 (zakres, zależności, kryteria akceptacji): [`docs/ROADMAP_PLATFORM.md`](docs/ROADMAP_PLATFORM.md).

## Jak runner wybiera zadanie

1. Przeczytaj `AGENTS.md`, ten plik i **tylko** definicję wybranego WP w `docs/ROADMAP_PLATFORM.md`.
2. Jeśli istnieje otwarty PR runnera dla wybranego WP, dokończ go (krok „Zamknięcie”). Nie zaczynaj drugiego PR dla tego samego WP.
3. Wybierz **pierwszy wiersz z tabeli niżej o statusie `TODO` albo `PARTIAL`, którego zależności są `DONE` albo `MANUAL`-z-zamkniętym-zakresem-agentowym** (kolumna „Zależności spełnione”). Pomiń `MANUAL`, `BLOCKED`, `ONGOING`, `DEFERRED`.
4. Wykonaj w jednym cyklu **jeden** spójny przyrost zakresu tego WP, wskazany w kolumnie „Następny przyrost”. Jeden cykl = jeden PR.
5. Zaktualizuj w tym pliku wyłącznie wiersz tabeli (status + „Następny przyrost”) i, gdy to potrzebne, jedną pozycję w „Dowody”. **Dziennik prac (testy, SHA, komentarze) zapisz w `docs/ROADMAP_LOG.md`, najwyżej 12 linii na cykl.** Nie dopisuj wpisów cyklu do `ROADMAP.md`, `README.md`, `docs/DEVELOPMENT.md` ani `docs/ROADMAP_PLATFORM.md`.

### Zamknięcie WP (obowiązuje każdy pakiet)

WP przechodzi w `DONE`, gdy spełnione są wszystkie kryteria akceptacji z `docs/ROADMAP_PLATFORM.md` **na poziomie dowodu osiągalnego w repozytorium** (kod + testy uruchomione lokalnie lub statycznie). Jeśli zostaje wyłącznie zakres wymagający człowieka (konsola Firebase, urządzenie, `npm ci` z zaufanego rejestru, billing), oznacz WP jako `MANUAL` i wpisz w tabeli **dokładny warunek odblokowania**. Nie zostawiaj WP jako `PARTIAL`, gdy nie ma już pracy dla agenta.

**Zakaz pętli utwardzania.** Po zamknięciu zakresu agentowego WP nie wolno dodawać kolejnych „podpakietów” tego samego WP (dodatkowe guardy, preflighty, odporność na `Proxy`, normalizacje Unicode itp.), chyba że: (a) wada jest P0 (utrata danych, wyciek answer key, błędna ocena ucznia, luka bezpieczeństwa) **i** ma odtwarzalny test, albo (b) zgłasza ją właściciel / wynik odbioru manualnego. Inne pomysły utwardzania zapisz jako jedną linię w sekcji „Pomysły (nie do wykonania automatycznego)” w `docs/ROADMAP_LOG.md`.

### Poziomy dowodu (nie mieszać)

`STATIC` (przegląd/składnia) < `OFFLINE` (`node tools/run-offline-tests.mjs`, testy Node bez sieci) < `EMULATOR` (Firebase Emulator) < `LIVE` (usługi/urządzenie). Agent zapisuje faktyczny poziom i nigdy nie opisuje niewykonanego testu ani CI jako zielonego. GitHub Actions nie jest bramką (patrz `AGENTS.md`).

## Tabela WP (jedyne źródło statusów)

| WP | Status | Zależności spełnione | Następny przyrost (zakres agentowy) / warunek odblokowania |
| --- | --- | --- | --- |
| **FIX-0** | **BLOCKED (P0; przejściowa blokada wykonania)** | tak, po przywróceniu pełnego checkoutu | Poprawki znanych regresji kontraktów i fixture offline runnera są w `main` (PR #305 i #306), lecz **nie ma dowodu wymaganych 8/8 suit PASS**. Na 2026-11-03 środowisko agenta ma Node.js 22, ale nie ma DNS ani połączenia HTTPS do `github.com`, więc nie da się pobrać pełnego checkoutu i wykonać `node tools/run-offline-tests.mjs`. **Odblokowanie automatyczne:** na początku każdego kolejnego cyklu ponownie sprawdź możliwość checkoutu; gdy działa, przywróć `PARTIAL`, uruchom pełną macierz, napraw wykryte błędy i ustaw `DONE` dopiero po 8/8 PASS oraz merge do `main`. **W czasie tej przejściowej blokady** wybieraj kolejny niezależny WP-09 (potem inne pakiety z niezależnymi spełnionymi zależnościami), nie WP-08; nie wyłączaj runnera i nie deklaruj FIX-0 jako DONE. |
| 00–06 | DONE | — | Zamknięte (WP-06: PR #45). Zastrzeżenia manualne dot. prywatnego korpusu i emulatorów bez zmian. |
| 07 | **MANUAL** | tak | **Zakres agentowy w repo zamknięty 2026-11-02** (Callable + Auth/App Check, transakcyjna quota/lease, porty Gemini planner/writer/verifier, rozdział PublicTest/PrivateAnswerKey, monitoring, stronicowany odczyt historii przygotowany do dual-read). Odblokowanie wymaga człowieka: (1) zaufany `backend/package-lock.json` + `npm ci`, (2) pełna suita `node tools/run-offline-tests.mjs` na pełnym checkoucie, (3) `npm --prefix backend run test:firestore-emulator`, (4) IAM/billing/TTL/monitoring, (5) live Auth/App Check/Vertex, (6) deploy Callable. Skrót: [`backend/LOCAL_ACCEPTANCE_WP07.md`](backend/LOCAL_ACCEPTANCE_WP07.md). Nowe podpakiety tylko wg „Zakaz pętli utwardzania”. |
| 08 | PARTIAL | po FIX-0 | **Następne zadanie po FIX-0.** Prywatny answer key/rubric i publiczne pytania bez rozwiązania w trybie submit/finish/evaluate; ocena AI tylko gdzie konieczna i z wersją rubryki/modelu; audyt payloadów (test: aktywny klient nigdy nie dostaje `correctAnswer`/`solution`/`fullSolution`/`rubric`). Poziom: OFFLINE. |
| 09 | PARTIAL | tak | Android Auth + Student v1 + nowe próby powiązane przez `studentId` w Room v4 (bez backfillu). **Zrobiono:** backendowy, tylko-odczyt preflight kasowania: niedawne Auth + App Check, audyt własności oraz liczników w kolekcjach i `attemptsV2`, wykrywanie rozłączonych linków; **stronicowanie po 100 dokumentów do 2000 na kolekcję/podkolekcję (nadmiar = odmowa; brak spójnego snapshotu)**; Rules blokują bezpośrednie kasowanie `users`/`students` z klienta (wdrożenie MANUAL). Niczego nie usuwa. **Dodano:** przygotowany write-fence `accountDeletionJobs/{uid}` (backend-only, approval ID + operation ID, checkpoint fazy inventory), reguły odmowy klientowych zapisów i transakcyjny guard generatora; brak deployu i kasowania. **Dodano:** niewdrożony, transakcyjny ledger inwentarza po 50 ścieżek na stronę (`accountDeletionJobs/{uid}/inventoryPages`), z trwałym checkpointem w markerze, wznawianiem, owner-scoped `collectionGroup(attemptsV2)` również dla rekordów pod nieistniejącym rodzicem; żadnego kasowania i nadal `inventoryComplete:false`. **Dodano:** nieaktywny, read-only audyt root collections i ograniczonego próbkowania brakujących/błędnych ownerów oraz osieroconych powiązań; zawsze `ownershipAuditComplete:false`. **Dodano:** transakcyjny, wznawialny dry-run stron ledgeru z osobnym `executionPreview` i kontrolą ciągłości, kończący zawsze na `manual-gates-required` (`deletionEnabled:false`); brak API kasowania, Storage/Auth i deployu. **NEXT agent:** opracować nadal nieaktywny wykonawca Firestore → Storage → Auth z idempotentnymi etapami i twardymi bramkami pełnego audytu, backupu, retencji oraz niezależnego zatwierdzenia; bez kasowania. **MANUAL:** Gradle/Room, Rules Emulator (dwa konta), Auth/App Check, bezpieczeństwo retencji i urządzenie. Szczegóły: `docs/WP09_ANDROID_ACCOUNTS.md`. |
| 10 | PARTIAL | po 09 | Synchronizacja Android ↔ Firestore z Room jako cache; migracja Room tylko jawna i niedestrukcyjna. |
| 11 | TODO | po 08, 10 | Android korzysta ze wspólnego generatora (klient Callable, offline fallback). |
| 12 | PARTIAL | tak | Szkielet `web/` jako PWA: TypeScript/wspólny generator/powłoka. |
| 13 | PARTIAL | po 09, 12 | Logowanie i profile uczniów WWW; dowód izolacji produkcyjnej = MANUAL. |
| 14 | PARTIAL | po 06, 13 | Konfiguracja testu WWW z wspólnym profilem/API; kalibracja trudności. |
| 15 | PARTIAL | po 08, 14 | Rozwiązywanie testu przez serwerowy przepływ; oficjalne rubryki diagram/dowód. |
| 16 | PARTIAL | po 15, 10 | Historia, skillStats i analiza, wspólna z Androidem. |
| 17 | PARTIAL | po 16 | Ranking z zaufaną publikacją (po WP-07/08). |
| 18 | TODO | po 15, 16 | Service worker, polityka offline, kolejka między urządzeniami. |
| 18A | PARTIAL | po 12 | Import HTTPS, publikacja centralna i potwierdzenie metadanych backendem. |
| 19 | PARTIAL | po 08, 12, 18A | App Check enforcement i security hardening (dowody EMULATOR/LIVE = MANUAL). |
| 20 | TODO | po 10, 11 | Idempotentna migracja Room → konto, rollback; **dual-read historii i luka odczytu przez dawnego właściciela zamykane tutaj**, nie w WP-07. |
| 21 | TODO | po 11, 17, 18A, 19, 20 | Testy integracyjne Android/WWW/backend (nie same atrapy). |
| 22 | TODO | po 21 | Dokumentacja wdrożenia, prywatność, release gates. |

## Bramki manualne (nie blokują kodowania innych WP)

| Bramka | Warunek / kto |
| --- | --- |
| Zaufany lockfile backendu + `npm ci` | Właściciel, środowisko z npm registry (`backend/scripts/check-lockfile.mjs`). |
| Firebase Emulator (Admin + Rules) | Właściciel/CI lokalne: `npm --prefix backend run test:firestore-emulator`, testy reguł. |
| Wdrożenie reguł/indeksów, Auth providers, App Check enforcement, Hosting | Konsola Firebase. |
| Billing / IAM / TTL liczników / alerty | Właściciel. |
| Podpisane APK na urządzeniu, Android 16, kompatybilność aktualizacji (ten sam klucz) | Właściciel. |
| Live Gemini: jakość zestawów BASIC/ADVANCED/OMJ, kontrola matematyczna człowiekiem | Właściciel. |

Otwarte odbiory z paczek P0 (APK, kwoty AI, wizualne uziemienie, OMJ, drukowanie, incydent Androida 2026-10-12) — szczegóły i warunki odbioru: `docs/ROADMAP_LOG.md`, sekcje `P0-*`. Są `MANUAL`; nie wybiera ich runner.

## Zasady stałe (z poprzednich właścicielskich decyzji)

- Android i WWW: wspólny kontrakt generatora, profile konkursów i dane; funkcje Androida nie znikają przy migracji.
- Podczas aktywnego testu klient nie dostaje answer key/rozwiązań; dotyczy też wydruku/PDF/udostępniania (granica wymuszana w warstwie eksportu).
- Nie kopiować pełnych historycznych zadań do kodu, Firestore, logów ani klienta; prywatne PDF-y poza APK/PWA.
- Audyty źródłowe konkursów Alfik, Kangur, LEON, OMJ i Olimpus są wykonane (pozostają tylko odbiory MANUAL); Puchacz ma audyt częściowy opisany w `docs/ROADMAP_LOG.md`. Dowody: [`docs/ALFIK_AUDIT.md`](docs/ALFIK_AUDIT.md), [`docs/KANGUR_AUDIT.md`](docs/KANGUR_AUDIT.md), [`docs/LEON_AUDIT.md`](docs/LEON_AUDIT.md), [`docs/OMJ_AUDIT.md`](docs/OMJ_AUDIT.md), [`docs/OLIMPUS_AUDIT.md`](docs/OLIMPUS_AUDIT.md). Dawne „SEQUENTIAL-CONTEST-AUDIT — czekaj na »continue«” **nie obowiązuje**; runner nie zatrzymuje się na tej regule.
- Nowe wydanie APK/Hosting tylko na wyraźne polecenie właściciela.

## Następny krok

**FIX-0** (czerwona baza offline), następnie **WP-08** — pierwszy przyrost: test kontraktowy „brak answer key w payloadzie aktywnego testu” dla pełnej ścieżki submit/finish/evaluate w `backend/` i `shared/`, a potem implementacja brakujących elementów (patrz tabela). Po jego zamknięciu: WP-09.
