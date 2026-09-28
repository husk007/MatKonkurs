# ROADMAP — MatKonkurs: Android + WWW + shared backend

Ta roadmapa zastępuje wcześniejszy plan wyłącznie androidowy. Zachowuje już wykonane elementy i prowadzi projekt do jednej platformy z dwoma klientami.

## Statusy

- `TODO` — pakiet gotowy po spełnieniu zależności,
- `PARTIAL` — część rozwiązania już istnieje, ale kryteria nie są spełnione,
- `MANUAL` — wymaga działania użytkownika lub dostępu niedostępnego runnerowi,
- `BLOCKED` — blokada techniczna/zewnętrzna,
- `ONGOING` — proces ciągły,
- `DEFERRED` — świadomie odłożony,
- `DONE` — kryteria spełnione i zmiana jest w `main`.

Runner realizuje dokładnie jeden wykonalny pakiet na cykl zgodnie z `AGENTS.md`.

## Stan wejściowy po audycie WP-00

Obecny `main` jest aplikacją Android w `app/`.

Już istnieją:
- profile konkursów i deterministyczna punktacja,
- wieloetapowy generator Firebase AI Logic po stronie Androida,
- generator offline,
- Room v3 z `attempts`, `skill_stats` i `reference_sheets`,
- import/analiza materiałów PDF,
- SHA-256 dla materiałów referencyjnych,
- Firestore `reference_library_v1` dla abstrakcyjnych profili,
- Android App Check i Firestore Rules,
- dokumentacja Firebase wspólnej biblioteki.

Nie istnieją jeszcze jako wspólne elementy platformy:
- `web/`,
- `backend/`,
- `shared/`,
- `tools/source-importer/`,
- centralny backend generatora,
- wspólne konta/profile uczniów,
- synchronizacja historii/wyników/statystyk Android ↔ WWW,
- serwerowe oddzielenie publicznego testu od prywatnego answer key.

Biblioteka `Sources.zip` dostarczona do projektu zawiera 446 plików: 445 PDF-ów + plik opisowy. PDF-y: Alfik 110, Kangur 22, LEON 8, OMJ 214, Puchacz Piotr 91. W audytowanym `main` nie ma katalogu prywatnych źródeł ani nowych katalogów platformowych. Olimpus wymaga osobnego uzupełnienia materiałów.

GitHub Actions nie jest gate'em runnera, dopóki limity/runner nie są stabilnie dostępne. Niewykonanego CI nie traktujemy jako zielonego.

---

## WP-00 — Bootstrap shared-platform i inwentaryzacja

Status: **DONE**

Cel: ustanowić nadrzędne zasady pracy oraz jedną roadmapę dla Android + WWW + backend.

Zakres:
- aktualizacja `AGENTS.md`,
- zastąpienie starej roadmapy planem WP-00…WP-22,
- inwentaryzacja istniejących elementów Android/Firebase,
- jawne wskazanie brakujących warstw WWW/backend/shared/importer,
- zasady małych pakietów, PR/merge, bezpieczeństwa i pomijania niedostępnego CI.

Kryteria akceptacji:
- `AGENTS.md` definiuje workflow runnera, bezpieczeństwo i architekturę docelową,
- `ROADMAP.md` ma statusy, zależności, kryteria i kolejny pakiet,
- obecny stan Androida nie jest opisany jako już zmigrowany do shared backend.

Zależności: brak.

NEXT: **WP-01**.

---

## WP-01 — Wspólne kontrakty danych i wersjonowanie profili

Status: **TODO**

Cel: zdefiniować jeden kanoniczny kontrakt używany przez Android, WWW i backend.

Zakres:
- `shared/` z neutralnymi schematami,
- identyfikatory konkursu/klasy/kategorii/etapu,
- `profileVersion`, `schemaVersion`, `scoringModel`,
- publiczny format testu bez odpowiedzi,
- prywatny format answer key,
- kontrakty Attempt/Student/SkillStat/ReferenceProfile,
- fixture'y i przykłady migracyjne z obecnych modeli Android.

Kryteria akceptacji:
- klient może otrzymać publiczny test bez pól odpowiedzi/rozwiązania,
- ranking ma komplet pól porównywalności,
- schematy są wersjonowane i opisane,
- istnieje test/statyczna walidacja przykładowych payloadów.

Zależności: WP-00.

---

## WP-02 — Docelowy model Firestore/Storage i reguły dostępu

Status: **PARTIAL**

Cel: rozszerzyć obecną wspólną bibliotekę profili do bezpiecznej bazy całej platformy.

Już istnieje:
- `reference_library_v1`,
- część Firestore Rules,
- Android App Check dla istniejących funkcji.

Do wykonania:
- kolekcje użytkowników i profili uczniów,
- testy/wyniki/statystyki/ranking,
- wersjonowane contest/reference profiles,
- prywatne answer keys,
- prywatne metadane źródeł,
- Storage tylko dla backend/admin,
- reguły least privilege i indeksy.

Kryteria akceptacji:
- schemat odpowiada kontraktom WP-01,
- klient nie czyta cudzych danych ani prywatnego answer key,
- PDF-y nie są publicznie dostępne,
- reguły mają testy emulatorowe lub równoważną automatyczną weryfikację.

Zależności: WP-01.

---

## WP-03 — Manifest i importer biblioteki Sources

Status: **TODO**

Cel: zamienić prywatny korpus PDF w kontrolowane wejście dla profili, bez publikowania treści arkuszy.

Zakres:
- `tools/source-importer/`,
- skan struktury katalogów,
- konkurs, sezon/rok, klasa/poziom, etap, typ dokumentu,
- MIME, rozmiar, SHA-256,
- manifest JSON,
- tryb dry-run,
- opcjonalny upload do prywatnego Storage,
- brak zależności od publicznego klienta.

Kryteria akceptacji:
- importer działa na reprezentatywnych ścieżkach Alfik/Kangur/LEON/OMJ/Puchacz,
- nie zakłada obecności Olimpus,
- dry-run nie modyfikuje Firebase,
- błędny/nieznany plik jest raportowany, nie zgadywany.

Zależności: WP-01.

---

## WP-04 — Indeksowanie metadanych i deduplikacja SHA-256

Status: **PARTIAL**

Cel: kanonicznie identyfikować źródła i nie analizować tego samego pliku wielokrotnie.

Już istnieje:
- SHA-256 w androidowym imporcie/reference_sheets.

Do wykonania:
- wspólny manifest/indeks,
- kanoniczny document ID,
- deduplikacja przed uploadem i analizą,
- raport kolizji metadanych dla identycznego hash,
- idempotentny import.

Kryteria akceptacji:
- drugi import tego samego korpusu nie tworzy duplikatów,
- ten sam SHA ma jeden rekord kanoniczny,
- konflikt metadanych jest jawny.

Zależności: WP-03.

---

## WP-05 — Wersjonowane referenceProfiles z cech materiałów

Status: **PARTIAL**

Cel: budować profile konkursów z abstrakcyjnych cech korpusu, nie z treści zadań.

Już istnieje:
- analiza PDF i generationProfile po stronie Androida,
- wspólna biblioteka abstrakcyjnych profili.

Do wykonania:
- agregacja wielu dokumentów per konkurs/klasa/etap,
- wersjonowanie profilu i provenance przez hashe/metadane,
- rozkład trudności, umiejętności, mechanizmów, formatów i wizualizacji,
- quality gates,
- brak pełnych treści zadań w wynikowym profilu.

Kryteria akceptacji:
- profil można odtworzyć z manifestu,
- zmiana korpusu tworzy nową wersję,
- profil nie zawiera reprodukcji źródłowych zadań.

Zależności: WP-04.

---

## WP-06 — Wspólny kontrakt backendu generatora

Status: **TODO**

Cel: jeden interfejs generatora dla Android i WWW.

Zakres:
- request/response zgodny z WP-01,
- obsługa contest/grade/category/stage/mode/difficulty/profileVersion,
- identyfikacja wersji generatora,
- błędy i retry semantics,
- kontrakt online/offline.

Kryteria akceptacji:
- Android i przyszły WWW mogą użyć tego samego API,
- publiczna odpowiedź nie zawiera answer key,
- kontrakt ma testy.

Zależności: WP-01, WP-05.

---

## WP-07 — Backend generowania z Firebase AI Logic / Gemini

Status: **PARTIAL**

Cel: przenieść generowanie uprzywilejowane z klienta do wspólnego backendu.

Już istnieje:
- wieloetapowy `GeminiExamService` w Androidzie.

Do wykonania:
- `backend/`,
- serwerowy pipeline blueprint/generation/validation/verification,
- pobranie właściwego referenceProfile,
- zapis testu zgodnie z kontraktem,
- kontrolowany fallback.

Kryteria akceptacji:
- backend generuje test zgodny z profilem,
- klient nie potrzebuje bezpośredniego dostępu do prywatnych źródeł,
- nie ma sekretów w repo.

Zależności: WP-06.

---

## WP-08 — Backend walidacji odpowiedzi i rozdzielenie answer key

Status: **PARTIAL**

Cel: uniemożliwić poznanie odpowiedzi przez klienta przed zakończeniem testu.

Już istnieje:
- deterministyczny scorer i częściowa sanitizacja modeli w Androidzie.

Do wykonania:
- prywatny answer key/rubric,
- publiczne pytania bez rozwiązania,
- endpoint zakończenia/oceny,
- AI evaluation tylko tam, gdzie rzeczywiście potrzebna,
- audyt payloadów.

Kryteria akceptacji:
- aktywny klient nie może odczytać answer key,
- scoring deterministyczny jest powtarzalny,
- ocena otwarta ma ślad wersji rubryki/modelu.

Zależności: WP-06, WP-07.

---

## WP-09 — Konta i profile uczniów

Status: **TODO**

Cel: jedna tożsamość użytkownika i profile uczniów dostępne na Androidzie i WWW.

Zakres:
- Firebase Auth,
- właściciel profilu,
- pseudonim/displayName,
- minimalizacja danych,
- reguły dostępu i usuwania.

Kryteria akceptacji:
- użytkownik widzi wyłącznie swoje profile,
- dwa konta mogą mieć uczniów o tym samym displayName bez konfliktu,
- brak wymagania zbędnych danych identyfikujących.

Zależności: WP-02.

---

## WP-10 — Synchronizacja Android ↔ Firestore z Room cache/offline

Status: **PARTIAL**

Cel: zachować działanie Android offline, ale synchronizować dane wspólne.

Już istnieje:
- Room,
- synchronizacja reference_library_v1.

Do wykonania:
- students/attempts/skillStats/tests,
- kolejka zmian offline,
- rozwiązywanie konfliktów,
- migracja istniejących danych lokalnych do konta.

Kryteria akceptacji:
- wynik zapisany offline synchronizuje się po odzyskaniu sieci,
- ponowna synchronizacja jest idempotentna,
- dane lokalne nie giną przy migracji.

Zależności: WP-02, WP-09.

---

## WP-11 — Android na wspólnym generatorze

Status: **TODO**

Cel: Android przestaje być jedynym miejscem logiki generowania online.

Zakres:
- klient API backendu,
- mapowanie shared contracts ↔ Compose/ViewModel/Room,
- fallback offline,
- kompatybilność istniejącej historii.

Kryteria akceptacji:
- online test powstaje przez wspólny backend,
- offline nadal działa,
- aktywny test nie zawiera answer key.

Zależności: WP-08, WP-10.

---

## WP-12 — Scaffold web/ jako Next.js/PWA

Status: **TODO**

Cel: uruchomić drugi klient bez duplikowania domeny.

Zakres:
- `web/`,
- Next.js + TypeScript,
- Firebase client bootstrap,
- PWA shell,
- shared contracts,
- podstawowa nawigacja i layout.

Kryteria akceptacji:
- lokalny build/lint działa,
- aplikacja używa shared contracts,
- nie zawiera skopiowanej logiki punktacji/generatora.

Zależności: WP-01, WP-02.

---

## WP-13 — Logowanie i profile uczniów WWW

Status: **TODO**

Cel: korzystać z tych samych kont i profili co Android.

Kryteria akceptacji:
- logowanie działa,
- lista profili jest zgodna z WP-09,
- brak dostępu do cudzych profili.

Zależności: WP-09, WP-12.

---

## WP-14 — Konfiguracja testu WWW

Status: **TODO**

Cel: wybrać ucznia, konkurs, klasę/kategorię/etap, tryb i trudność.

Kryteria akceptacji:
- opcje wynikają z wersjonowanych profili,
- nie można wysłać sprzecznej konfiguracji,
- request jest zgodny z WP-06.

Zależności: WP-06, WP-13.

---

## WP-15 — Rozwiązywanie testu WWW

Status: **TODO**

Cel: pełny aktywny test w przeglądarce.

Zakres:
- typy pytań,
- nawigacja,
- timer,
- elementy wizualne,
- autosave odpowiedzi.

Kryteria akceptacji:
- brak answer key w payloadzie/DOM/state,
- odświeżenie nie gubi zapisanych odpowiedzi,
- zakończenie używa WP-08.

Zależności: WP-08, WP-14.

---

## WP-16 — Wynik, historia i analiza WWW

Status: **TODO**

Cel: wspólny wynik i historia z Androidem.

Kryteria akceptacji:
- wynik zapisuje się w tej samej domenie danych,
- historia rozróżnia profile/scoring versions,
- rozwiązania pokazują się dopiero po zakończeniu, zgodnie z polityką testu.

Zależności: WP-15, WP-10.

---

## WP-17 — Ranking i postępy WWW

Status: **TODO**

Cel: te same reguły porównywalności i statystyk na obu klientach.

Kryteria akceptacji:
- ranking filtruje pełny kontekst,
- demo/offline są wyłączone, jeśli nieporównywalne,
- postępy korzystają ze wspólnych skillStats.

Zależności: WP-16.

---

## WP-18 — Offline/PWA

Status: **TODO**

Cel: sensowne zachowanie WWW przy utracie sieci.

Zakres:
- app shell cache,
- bezpieczny cache danych,
- queue/sync dla wspieranych operacji,
- jawne ograniczenia generowania offline.

Kryteria akceptacji:
- aplikacja jasno rozróżnia offline/online,
- nie cache'uje prywatnego answer key,
- ponowna synchronizacja jest idempotentna.

Zależności: WP-15, WP-16.

---

## WP-19 — App Check i security hardening

Status: **PARTIAL**

Już istnieje:
- Android App Check,
- Firestore Rules dla obecnej biblioteki,
- zabezpieczenia importu URL.

Do wykonania:
- App Check dla WWW i backendu,
- Storage Rules,
- emulator tests,
- rate limiting/abuse controls,
- audyt least privilege,
- logowanie bez prywatnej treści.

Kryteria akceptacji:
- prywatne źródła i answer keys nie są czytelne z klienta,
- reguły mają automatyczną weryfikację,
- brak sekretów w repo.

Zależności: WP-02, WP-08, WP-12.

---

## WP-20 — Migracja istniejących danych i zgodność wsteczna

Status: **TODO**

Cel: przejść z lokalnego Androida do wspólnej platformy bez utraty historii.

Zakres:
- mapping Room -> shared schema,
- przypisanie prób do profili ucznia,
- profileVersion/scoringModel,
- migracja reference_sheets,
- rollback/backup plan.

Kryteria akceptacji:
- migracja jest idempotentna,
- stara historia pozostaje czytelna,
- brak destrukcyjnej migracji.

Zależności: WP-10, WP-11.

---

## WP-21 — Testy integracyjne Android/WWW/backend

Status: **TODO**

Cel: udowodnić zgodność całej platformy.

Zakres:
- kontrakty,
- Firestore Emulator,
- generator backend,
- answer key isolation,
- sync offline/online,
- wspólna historia i ranking,
- smoke Android i WWW.

Kryteria akceptacji:
- testy wykrywają złamanie wersji kontraktu,
- brak przecieku answer key,
- scenariusz Android -> WWW i WWW -> Android przechodzi.

Zależności: WP-11, WP-17, WP-19, WP-20.

---

## WP-22 — Dokumentacja wdrożenia, prywatność i release gates

Status: **TODO**

Cel: przygotować platformę do kontrolowanego wydania.

Zakres:
- README/ARCHITECTURE/DATA_MODEL/SECURITY/DEVELOPMENT,
- instrukcja backend/web/Firebase,
- polityka retencji i usuwania danych,
- zasady używania materiałów referencyjnych,
- release checklist Android + WWW,
- przywrócenie CI gate, gdy infrastruktura jest dostępna.

Kryteria akceptacji:
- nowy developer może uruchomić oba klienty bez zgadywania,
- dokumentacja odpowiada stanowi kodu,
- release nie zależy od prywatnych PDF-ów w kliencie.

Zależności: WP-21.

---

## Manualne gate'y wdrożeniowe

Te czynności mogą wymagać konsoli Firebase lub właściciela projektu i nie są automatycznie uznawane za wykonane:
- wdrożenie produkcyjnych Firestore/Storage Rules,
- konfiguracja providerów Firebase Auth,
- App Check enforcement,
- konfiguracja hostingu/domeny,
- ewentualne przeniesienie prywatnego korpusu do Storage.

Runner ma przygotować kod i instrukcje, a brak ręcznego wdrożenia oznaczać jawnie jako MANUAL, nie jako sukces.

## Reguła NEXT

Aktualny następny wykonalny pakiet: **WP-01 — Wspólne kontrakty danych i wersjonowanie profili**.
