# ROADMAP — MatKonkurs

Roadmapa opisuje stan faktyczny kodu oraz brakujące elementy produktu. Jest aktualizowana po audycie kodu, dokumentacji i macierzy konkursów.

Statusy:

- `DONE` — wdrożone do `main` i zgodne z aktualnym zakresem,
- `CODE MERGED — VERIFY` — kod jest w `main`, ale pozostało potwierdzenie środowiska, wdrożenia lub CI,
- `PARTIAL` — część zakresu działa, ale pakiet nie spełnia jeszcze wszystkich warunków,
- `NEXT` — najbliższy rekomendowany pakiet,
- `BACKLOG` — później.

## Audyt zgodności produktu — 03.10.2026

Poniższa tabela łączy potrzeby produktu z aktualnym kodem. Jest nadrzędną checklistą kompletności roadmapy.

| Potrzeba | Android | WWW | Dalsze działanie |
| --- | --- | --- | --- |
| Generowanie nowych, oryginalnych zadań dopasowanych do konkursu i klasy | DONE: Gemini + generator offline + profile | PARTIAL: proste autorskie ćwiczenia, bez profili konkursowych w generatorze | Pakiety 6, 8 i 9 |
| Rozwiązywanie na ekranie | DONE | DONE w zakresie MVP | Rozszerzyć WWW o pełne typy zadań w Pakiecie 8 |
| Arkusz do druku / zapis jako PDF | DONE przez Android Print Framework | brak | Pakiet 8 |
| Wynik i wyjaśnienia krok po kroku | DONE | DONE w uproszczonym treningu | Pełna parytetowość WWW w Pakiecie 8 |
| Historia i ranking per konkurs / klasa | DONE lokalnie w Room; ranking ma filtry konkurs/klasa/tryb | historia lokalna, brak rankingu | Pakiet 8 |
| Normalizacja odpowiedzi liczbowych, tekstowych i wyboru | DONE dla aktywnych typów automatycznie ocenianych | uproszczona | Rozszerzać razem z typami WWW |
| Import PDF z urządzenia i HTTPS URL, ukryty w Ustawieniach | DONE | brak | Android spełnia wymaganie; dodać do WWW tylko jeśli ma być pełnym klientem administracyjnym |
| Rozpoznanie konkursu, klas, etapu i roku przez AI | DONE | brak | Brak obowiązku po stronie WWW na dziś |
| Wspólna podstawowa baza Android + WWW | CODE MERGED: `reference_library_v1`; Android synchronizuje, WWW odczytuje | CODE MERGED: odczyt | Potwierdzić produkcyjny Firebase/App Check; WWW ma zacząć używać profili do generowania |
| Macierz konkursów na podstawie `Sources.zip` | DONE: `docs/CONTEST_MATRIX.md` | wspólna dokumentacja | Pakiet 9 wdraża brakujące wnioski z macierzy do modeli |
| Wersjonowanie profilu per edycja/kategoria/etap | brak pełnego modelu; nadal ogólne `profileVersion` | brak | Pakiet 9 |
| OMJ stopnie II/III jako odrębne profile | brak; oficjalne zasady potwierdzają 5 zadań, 180 min i skalę 0/2/5/6 | brak | Pakiety 9 i 10 |
| Automatyczna ocena dowodów i częściowego postępu według rubryki | NIEUKOŃCZONE: model `OpenEvaluationResult` istnieje, ale scorer go nie wykorzystuje | brak | Pakiet 10; nie przedstawiać obecnego wyniku jako oficjalnej oceny dowodu |
| Potwierdzenie parametrów konkursów | LEON nadal PARTIAL; bieżące Olimpus i OMJ zweryfikowane w oficjalnych regulaminach 03.10.2026 | analogicznie | Pakiet 9: wersjonowanie edycji i domknięcie LEON |
| Bezpieczne generowanie, import i wspólna biblioteka | PARTIAL/DONE zależnie od obszaru | PARTIAL | Pakiety 2, 3, 6 i 7 |
| Produkcyjny release, CI i testy na realnym urządzeniu | PARTIAL | PARTIAL | Pakiet 7 |
| Dostarczony korpus analogicznych, autorskich arkuszy | materiał istnieje poza repo: 76 zestawów JSON / 1484 zadania; nie jest jeszcze formalnym quality gate | brak wykorzystania | Pakiet 11 |

Wspólny ranking między różnymi użytkownikami/urządzeniami **nie jest obecnie zatwierdzonym wymaganiem**. Aktualny ranking Androida jest lokalny, zgodnie z zasadą, że dane ucznia pozostają na urządzeniu.

## Pakiet 0 — Fundament generatora, rozwiązywania i wyników

Status: **DONE**

Zakres wdrożony:

- profile konkursów i klas,
- deterministyczna punktacja dla automatycznie ocenianych typów odpowiedzi,
- generator offline,
- wieloetapowy generator Firebase AI,
- walidacja liczby/typów zadań,
- tryby pełny, szybki, trening błędów oraz trzyzadaniowe „Przećwicz to” dla konkretnej umiejętności,
- rozwiązywanie arkusza na ekranie,
- wynik z pełnymi rozwiązaniami i wyjaśnieniami,
- historia i statystyki Room,
- lokalny ranking z filtrami konkurs / klasa / tryb,
- druk i zapis arkusza do PDF przez Android Print Framework, z wariantem bez odpowiedzi, kartą odpowiedzi i pełnymi rozwiązaniami,
- normalizacja odpowiedzi wyboru i odpowiedzi liczbowych,
- migracje Room 1 → 2.

Wyłączenie: automatyczna ocena dowodów i częściowego postępu dla zadań otwartych nie jest częścią zakończonego zakresu; patrz Pakiet 10.

## Pakiet 1 — Inteligencja historycznych arkuszy

Status: **DONE**

Zakres:

- import PDF z urządzenia i HTTPS,
- analiza multimodalna Firebase AI,
- rozpoznanie konkursu, klas, etapu i roku,
- wieloklasowe profile,
- sanitizacja i whitelist parser,
- SHA-256 / deduplikacja,
- profile statystyczne zamiast kopiowania treści,
- Room `reference_sheets`,
- migracja Room 2 → 3,
- wykorzystanie profili w generowaniu i treningach.

## Pakiet 2 — Wspólna biblioteka Firestore

Status: **CODE MERGED — VERIFY**

Zakres wdrożony w kodzie:

- Firestore jako wspólne źródło profili,
- Room jako cache/offline,
- migracja istniejących lokalnych potwierdzonych profili do wspólnej biblioteki,
- synchronizacja przy starcie i ręcznie,
- immutable/create-only documents po SHA-256,
- ponowna sanitizacja rekordów pobranych z sieci,
- App Check,
- Firestore Rules,
- dokumentacja wdrożenia.

Warunki do potwierdzenia poza repozytorium:

- baza Cloud Firestore istnieje w docelowym projekcie,
- aktualne `firestore.rules` są wdrożone,
- App Check enforcement dla Firestore jest włączony,
- dwie czyste instalacje widzą ten sam zestaw wspólnych profili.

PR #4 jest scalony.

## Pakiet 3 — Testy infrastruktury Firebase

Status: **CODE MERGED — VERIFY**

Wdrożono w PR #6:

- Firebase Emulator Suite dla Firestore,
- testy reguł create/read/update/delete,
- testy nieprawidłowych pól i zakresów,
- test równoczesnego importu tego samego SHA,
- test cache offline → online,
- test przejścia z lokalnego profilu do kanonicznego rekordu,
- osobny workflow dla zmian Firebase/rules.

Weryfikacja:

- lokalny emulator przeszedł 6/6 testów w PR #6,
- Android CI był potwierdzony dla zakresu PR #6,
- workflow Firestore Rules nie wykonał wtedy kroków (`steps=[]`), dlatego pakiet nie jest oznaczony jako DONE, dopóki test reguł nie przejdzie w realnym CI/runnerze.

## Pakiet 4 — Seed zweryfikowanych profili konkursowych

Status: **PARTIAL**

Zrealizowane:

- pełna inwentaryzacja dostarczonego `Sources.zip`,
- analiza 445 PDF-ów bez kopiowania ich do repo,
- macierz pokrycia, struktury i mechanizmów w `docs/CONTEST_MATRIX.md`,
- wskazanie luk w samej paczce; Olimpus nie występuje w `Sources.zip`, ale bieżące zasady zostały później potwierdzone bezpośrednio w oficjalnym regulaminie i archiwum.

Pozostały zakres:

- zbudować wersjonowany seed wyłącznie z dostatecznie potwierdzonych profili,
- zachować metadane pochodzenia bez URL z tokenami i bez treści zadań,
- powiązać seed z edycją, klasą/kategorią, etapem i wersją formatu,
- określić proces aktualizacji po nowych edycjach konkursów,
- nie seedować parametrów oznaczonych w macierzy jako hipoteza/trening bez dodatkowej weryfikacji,
- dla Olimpus seedować profil dopiero z jawnym oznaczeniem edycji/regulaminu, mimo że bieżące parametry są już potwierdzone.

## Pakiet 5 — Moderowana publikacja

Status: **BACKLOG**

Warunek uruchomienia: aplikacja wychodzi poza małą, zaufaną grupę użytkowników.

Cel: użytkownik może proponować nowe arkusze, ale nie publikuje bezpośrednio do produkcyjnej wspólnej biblioteki.

Zakres:

- kolejka `reference_submissions`,
- Cloud Function / backend walidujący,
- moderacja lub automatyczne kryteria jakości,
- promocja do `reference_library_v1` tylko przez zaufany backend,
- rate limiting,
- audyt źródła.

## Pakiet 6 — Jakość generatora

Status: **PARTIAL**

Zrealizowane:

- twarda walidacja unikalności opcji odpowiedzi, także dla równoważnych zapisów liczbowych typu `2` / `2,0`,
- deduplikacja odpowiedzi w generatorze offline,
- rozszerzona kontrola języka polskiego w niezależnym verifierze,
- deterministyczne odrzucanie oczywistych błędów odmiany wieku,
- testy regresyjne dla powyższych przypadków.

Pozostały zakres:

- metryki podobieństwa nowych zadań do wzorców,
- lepsza kontrola różnorodności mechanizmów,
- szersza walidacja arytmetyczna i logiczna niezależna od generatora,
- większa liczba testów regresyjnych per konkurs,
- porównanie rozkładu trudności z bazą referencyjną,
- oznaczanie powodów odrzucenia zadań bez logowania prywatnej treści,
- testy anty-parafrazowe: odrzucanie wariantów zmieniających wyłącznie liczby, imiona lub dekorację.

## Pakiet 7 — Release hardening i testy urządzeniowe

Status: **BACKLOG**

Zakres:

- stabilny self-hosted runner lub dostępny GitHub-hosted runner,
- pełny build release w CI,
- testy instrumentacyjne kluczowych ścieżek,
- testy na fizycznym urządzeniu Android jako uzupełnienie emulatorów,
- polityka prywatności aplikacji,
- backup/data extraction review: dziś `android:allowBackup="true"` działa z szablonowymi regułami; zdecydować, czy wykluczyć prywatną historię Room, dopuścić odzyskiwanie czy wyłączyć backup,
- monitoring kosztów Firebase,
- alerty błędów bez prywatnych treści,
- finalny przegląd wersjonowania i podpisu Play Store,
- QA bezpieczeństwa eksportu/drukowania i renderowania treści generowanych przez AI.

## Pakiet 8 — Strona WWW i wspólne profile

Status: **PARTIAL — MVP MERGED**

Zrealizowane w PR #8:

- responsywna strona WWW,
- wybór konkursu i klasy,
- pięć autorskich ćwiczeń w sesji,
- wynik i objaśnienia,
- lokalna historia w przeglądarce,
- odczyt `reference_library_v1` z tego samego projektu Firebase co Android,
- brak zapisu danych ucznia do Firestore,
- testy generatora i Web CI.

Audyt 03.10.2026 naprawił brak klasy 6 dla OMJ w WWW.

Pozostały zakres do osiągnięcia użytecznej parytetowości podstawowych funkcji:

- produkcyjna konfiguracja Web App i App Check,
- hosting i domena,
- używanie wspólnych profili do kalibracji generatora, a nie tylko ich zliczanie,
- wersjonowane blueprinty konkursowe zgodne z macierzą,
- pełne typy odpowiedzi: single/multiple choice, T/N, numeric, short text i zadania otwarte,
- konkursowe zasady punktacji tam, gdzie są potwierdzone,
- wybór kategorii/etapu dla konkursów, które tego wymagają,
- pełne arkusze i krótsze tryby treningowe,
- ranking lokalny per konkurs/klasa oraz spójna historia,
- druk/zapis arkusza do PDF,
- renderowanie diagramów, tabel i pól do uzupełniania,
- testy wizualne oraz responsywność na telefonie/tablecie/desktopie.

Import PDF z WWW jest opcjonalnym rozszerzeniem administracyjnym; Android już spełnia wymaganie importu pliku i URL.

## Pakiet 9 — Zgodność profili z macierzą konkursów

Status: **NEXT**

Cel: przenieść wszystkie wnioski z `docs/CONTEST_MATRIX.md` z dokumentacji do modelu danych, generatora, UI i testów.

Zakres:

- zastąpić ogólne `profileVersion = "4.0"` wersją wiążącą co najmniej `contestId + edition + category/grade + stage + formatVersion`,
- nie stosować parametrów jednego rocznika jako oficjalnych dla innych edycji bez jawnej reguły,
- dodać jawny status profilu, np. `verified`, `training`, `provisional`,
- utrzymać LEON jako profil treningowy do czasu potwierdzenia liczby zadań, czasu i punktacji,
- zapisać Olimpus 2026/27 jako profil zweryfikowany: 26 pytań, 45 min, A–D, 104 pkt startowe i +1/−1/0; nie rozciągać automatycznie na przyszłe edycje,
- zapisać bieżącą punktację testowej części OMJ 1/0,5/0 jako zweryfikowaną dla aktualnego regulaminu,
- dodać odrębne profile stopnia II i III OMJ: 5 zadań, 180 minut, 0/2/5/6; ich automatyczne ocenianie toku rozumowania pozostaje zależne od Pakietu 10,
- rozszerzyć listy etapów/podtypów OMJ w HomeScreen, imporcie, walidacji i wspólnej bibliotece tak, aby II/III stopień nie był odrzucany jako nieznany,
- rozszerzyć testy regresyjne o wymagania z macierzy: Kangur, Alfik kl. 1, Puchacz 2026, OMJ oraz typy odpowiedzi LEON,
- w UI jasno odróżniać format potwierdzony od treningowego.

Audyt 03.10.2026 poprawił zakres WWW OMJ 6–8 oraz zweryfikował bieżące reguły Olimpus i OMJ w źródłach oficjalnych. Nie zastępuje to pełnego wersjonowania profili per edycja.

## Pakiet 10 — Wiarygodna ocena zadań otwartych i dowodowych

Status: **NEXT po Pakiecie 9**

Problem wykryty w audycie:

- model `OpenEvaluationResult` istnieje,
- pytania mogą zawierać `scoringRubric`,
- dokumentacja i część opisów sugerowały ocenę rubrykową,
- aktualny `DeterministicScorer` nie wykorzystuje `OpenEvaluationResult` i nie potrafi wiarygodnie przyznać punktu za częściowy postęp w dowodzie.

Zakres:

- zaprojektować osobny evaluator odpowiedzi otwartych,
- oceniać kryteria rubryki i częściowy postęp bez udawania pewności,
- nie opierać wyniku wyłącznie na zgodności końcowego tekstu z `correctAnswer`,
- rozdzielić wynik automatyczny od wyniku wymagającego ręcznej weryfikacji, gdy pewność jest zbyt niska,
- zachować deterministyczne maksimum/minimum i zasady punktacji w kodzie,
- dodać testy: pełne rozwiązanie, istotny postęp, błędny tok, poprawny wynik bez uzasadnienia, równoważne rozwiązanie inną metodą,
- wykorzystać `OpenEvaluationResult` w wyniku i UI,
- dopiero po tym udostępnić osobny tryb `OPEN_TRAINING` jako ukończoną funkcję.

## Pakiet 11 — Korpus analogicznych arkuszy jako quality gate

Status: **PARTIAL — MATERIAŁ DOSTARCZONY**

Dostarczony `MatKonkurs_analogiczne_arkusze.zip` zawiera autorskie materiały referencyjne dla wszystkich sześciu konkursów: 76 zestawów JSON i łącznie 1484 zadania, z odpowiadającymi im materiałami Markdown. Nie jest jeszcze używany systemowo przez repozytorium.

Audyt próbki wykazał, że korpus jest wartościowy jako szeroki benchmark, ale nie może być traktowany jako bezbłędny „golden dataset” — występują w nim m.in. błędy fleksyjne typu „6 godziny” czy „2 metrów”.

Zakres:

- napisać walidator/importer korpusu przeznaczony do QA, nie do bezpośredniego publikowania treści,
- sprawdzać schemat JSON, liczbę zadań, typy odpowiedzi, unikalność opcji, poprawność kluczy, rachunki i zgodność z profilem konkursu,
- dodać rozszerzone reguły językowe dla jednostek, liczebników i polskiej fleksji,
- wykryte błędy zamieniać w małe, jawne fixture'y regresyjne zamiast kopiować cały korpus do testów aplikacji,
- mierzyć per konkurs: błędy językowe, duplikaty, poprawność odpowiedzi, różnorodność mechanizmów i rozkład trudności,
- używać korpusu do porównywania jakości generatora offline i AI, ale nie jako źródła oficjalnych zasad konkursu,
- nie wysyłać pełnych treści tego korpusu do `reference_library_v1`; wspólna biblioteka nadal przechowuje wyłącznie abstrakcyjne profile.

## Reguła realizacji

Dla każdego pakietu:

1. branch z aktualnego `main`,
2. implementacja + testy,
3. aktualizacja dokumentacji,
4. PR,
5. weryfikacja mergeability,
6. potwierdzenie, że CI faktycznie wykonał kroki,
7. po scaleniu aktualizacja statusu w ROADMAP.

Nie oznaczamy pakietu jako DONE tylko dlatego, że istnieje PR lub workflow ma status bez wykonanych kroków.
