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
| FIX-0 | DONE | tak | Zamknięte 2026-11-04 na pełnym checkoucie (Node 22.23.4): `node tools/run-offline-tests.mjs` **8/8 PASS** (poziom OFFLINE). Ostatnie 3 czerwone asercje były nieaktualne względem celowo zaostrzonych reguł (WP-09 write-fence `ownerCanWrite`, WP-10 niemutowalne `attemptsV2`) i brzmienia instrukcji LEON; testy zaktualizowano bez osłabiania reguł. Brak dowodu `npm ci`, Emulatora i LIVE (bramki manualne bez zmian). Następny WP: **08**. |
| 00–06 | DONE | — | Zamknięte (WP-06: PR #45). Zastrzeżenia manualne dot. prywatnego korpusu i emulatorów bez zmian. |
| 07 | **MANUAL** | tak | **Zakres agentowy w repo zamknięty 2026-11-02** (Callable + Auth/App Check, transakcyjna quota/lease, porty Gemini planner/writer/verifier, rozdział PublicTest/PrivateAnswerKey, monitoring, stronicowany odczyt historii przygotowany do dual-read). Odblokowanie wymaga człowieka: (1) zaufany `backend/package-lock.json` + `npm ci`, (2) pełna suita `node tools/run-offline-tests.mjs` na pełnym checkoucie, (3) `npm --prefix backend run test:firestore-emulator`, (4) IAM/billing/TTL/monitoring, (5) live Auth/App Check/Vertex, (6) deploy Callable. Skrót: [`backend/LOCAL_ACCEPTANCE_WP07.md`](backend/LOCAL_ACCEPTANCE_WP07.md). Nowe podpakiety tylko wg „Zakaz pętli utwardzania”. |
| 08 | **MANUAL (zakres agentowy w repo zamknięty, odbiór oczekuje)** | tak (FIX-0 DONE) | W repo (OFFLINE): `attempt-evaluation.mjs` (start/submit/finish, key tylko przy finish, audyt payloadu, punktacja zgodna z Androidem), `attempt-evaluation-firestore.mjs` (prywatne `attemptSessions` z fence, Rules deny, niezarejestrowany Callable v2 Auth+App Check bez recenzji od klienta), `open-answer-review.mjs` (zaufana ocena AI z `rubricVersion`/`modelId`/`modelVersion`, niepewność → człowiek, dzierżawa poza transakcją). Opis: `backend/ATTEMPT_EVALUATION_WP08.md`. **MANUAL:** (1) zaufany `backend/package-lock.json` + `npm ci`; (2) Rules/Admin Emulator z dwoma kontami dla `attemptSessions`/`tests`/`privateAnswerKeys`; (3) jakość live Vertex oceny otwartej na próbce zatwierdzonej przez człowieka i narzędzie recenzji człowieka; (4) eksport i deploy Callable oraz IAM/App Check po zgodzie właściciela. Nie oznaczać DONE bez tych dowodów. Następny WP: **11**. |
| 09 | **MANUAL (zakres agentowy w repo zamknięty)** | tak — agentowe zakończenie 2026-11-03 | Android Auth/Student v1, nowe próby z `studentId` w Room v4, niedestrukcyjna migracja, właścicielski preflight, stronicowany ledger, write-fence, read-only audyt i wznawialny dry-run są przygotowane. **Najnowszy przyrost:** `account-deletion-executor-gate.mjs` utrwala nieaktywny kontrakt etapów **Firestore → Storage → Firebase Auth** z dziewięcioma niespełnionymi bramkami i idempotentnym checkpointem (`deletionEnabled:false`); **to nie jest uruchomiony executor kasowania**. Odblokowanie wymaga: kompletnego audytu własności/osieroconych danych i Storage/Auth, spójnego snapshotu, potwierdzonych indeksów i zabezpieczenia wszystkich writerów, restorable backup, polityki retencji, Rules/Admin Emulator (dwa konta), prawdziwego sprawdzenia migracji Room/Android, IAM/App Check oraz niezależnej zgody właściciela; dopiero potem osobny przegląd i wdrożenie realnego mechanizmu usuwania. Bez tego żadne kasowanie nie jest dozwolone. Szczegóły `docs/WP09_ANDROID_ACCOUNTS.md`. Kolejny wykonalny WP: 10 (zależność 09 uznawana za MANUAL z zamkniętym zakresem agentowym). |
| 10 | **MANUAL (zakres agentowy w repo zamknięty, odbiór oczekuje)** | po 09 | Android: Room v5/outbox, transakcyjny upload Attempt v1 i delt umiejętności, właścicielska stronicowana Historia, polityka konfliktów, odczyt SkillStat/delt, tekstowy podgląd ukończonego PublicTest v1 z nieaktywnego backendu przez klienta Functions i izolację odpowiedzi. **MANUAL:** (1) pełny checkout + `node tools/run-offline-tests.mjs` i `gradle testDebugUnitTest`/Room migracje; (2) zaufany `backend/package-lock.json`, `npm ci` + Firestore Rules Emulator dwa konta i App Check; (3) wdrożenie Rules/indeksów i jawny eksport Callable `recoverPublicTestV1` oraz region pod zatwierdzoną konfigurację Firebase; (4) test na dwóch urządzeniach, offline, utraty sesji, braku answer key i wizualnych zadań; (5) zgoda właściciela na deploy. **Nie oznaczać DONE przed evidence i zmianami w main**; starsze anonimowe próby zostają do WP-20. Następny niezależny wykonalny WP: **12** (WP-08 czeka na FIX-0, WP-11 na WP-08). |
| 11 | TODO | tak (08 i 10: MANUAL z zamkniętym zakresem agentowym) | Android korzysta ze wspólnego generatora (klient Callable, offline fallback). |
| 12 | **MANUAL (zakres agentowy w repo zamknięty, odbiór oczekuje)** | tak | Shell Vite/TS, manifest, kontrakty Attempt/Generator v1, bootstrap Firebase i ukryte narzędzia; lint AST całego JS/TS (składnia, konflikty, debugger/eval/Function), ścisły typecheck i `npm run check:local` (lint + testy + Vite) z testami lintera. **MANUAL:** (1) pełny checkout i zaufane `npm ci` na Node >=22, potem `npm run check:local` ze wszystkimi PASS; (2) testy desktop/mobile: trening, historia, logowanie, PDF/druk i ustawienia; (3) Firebase Auth/App Check/Rules Emulator z dwoma kontami i zgodność z zatwierdzonym backendem; (4) jawna zgoda na deploy, jeśli potrzebny. Bez tego brak dowodu pełnego buildu; aktywny trening WWW nie został przełączony na Callable. Kolejny wykonalny WP: **13** (09 i 12: MANUAL z zamkniętym zakresem agentowym). |
| 13 | **MANUAL (zakres agentowy WWW zamknięty, odbiór oczekuje)** | 09 i 12: MANUAL z zamkniętym zakresem agentowym | Firebase Auth Google/e-mail i profile Student v1 współdzielone z Androidem (students/ownerUserId), owner-only odczyt SERVER, tworzenie/zmiana aliasu z potwierdzeniem listy na serwerze bez optymistycznej publikacji. **MANUAL:** pełny checkout `cd web && npm ci && npm run check:local`; Auth/Rules Emulator dwa konta, App Check, transfer/usunięcie profilu, współdziałanie Android/WWW na 2 urządzeniach, testy UI; zgoda na ewentualny deploy. Bez tych dowodów nie oznaczać DONE. Następny WP: 14. |
| 14 | **MANUAL (zakres agentowy zamknięty, odbiór oczekuje)** | po 06, 13 (13: MANUAL, zakres agentowy zamknięty) | WWW waliduje wersjonowany lokalny profil i czyta informacyjnie tylko konkretny zatwierdzony `referenceProfiles` przez server-only SDK (zgodność profilu, klasy, punktacji i rozkładu trudności, jawny lokalny fallback). **MANUAL:** pełny checkout + `cd web && npm ci && npm run check:local`; Rules Emulator dla approved/draft/dwóch kont, App Check i faktyczne profile/policy w Firebase, UI desktop/mobile, offline i limit 2 s. Brak zmiany aktywnego generatora/score; Callable i wdrożenie tylko po zgodzie właściciela. **NEXT: WP-18A** (jego zakres agentowy i niezależne zależności są otwarte); FIX-0/08 i 15 czekają. |
| 15 | PARTIAL | po 08, 14 | Rozwiązywanie testu przez serwerowy przepływ; oficjalne rubryki diagram/dowód. |
| 16 | PARTIAL | po 15, 10 | Historia, skillStats i analiza, wspólna z Androidem. |
| 17 | PARTIAL | po 16 | Ranking z zaufaną publikacją (po WP-07/08). |
| 18 | TODO | po 15, 16 | Service worker, polityka offline, kolejka między urządzeniami. |
| 18A | PARTIAL | po 12 | Prywatne intake file/HTTPS, metadane AI, szkic Admin, `SourceImportReview v1` i niezarejestrowany Callable v2 są w repo. Callable wymaga zweryfikowanego Auth/App Check, transakcyjnie rezerwuje **2 nowe URL/owner/godzinę**, odtwarza requestId z lease 180 s, nie zapisuje URL/PDF ani nie publikuje profilu; finalny zapis szkicu ma transakcyjną bramkę `accountDeletionJobs`. **NEXT agentowy:** prywatny upload pliku przez Storage z polityką retencji i bez 20 MiB w Callable; potem potwierdzany workflow publikacji wyłącznie abstrakcyjnych profili i UI ustawień Android/WWW. **MANUAL przed wdrożeniem:** pełne offline 8/8, backend `npm ci`, Rules/Admin Emulator dwa konta, prawdziwe Vertex/IAM/billing, HTTPS, App Check, TTL/inwentarz kasowania, zgoda właściciela. Brak deploymentu. |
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

**WP-11** — Android korzysta ze wspólnego generatora (klient Callable, offline fallback); definicja w `docs/ROADMAP_PLATFORM.md`. Przed każdym cyklem uruchom `node tools/run-offline-tests.mjs`; regresja 8/8 to P0.
