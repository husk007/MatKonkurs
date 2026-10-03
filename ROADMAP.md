# ROADMAP — MatKonkurs

Roadmapa jest podzielona na pakiety, które można realizować niezależnymi PR-ami. Statusy:

- `DONE` — wdrożone do `main`,
- `IN PR` — gotowe lub rozwijane w otwartym PR,
- `NEXT` — kolejny rekomendowany pakiet,
- `BACKLOG` — później.

## Pakiet 0 — Fundament generatora i punktacji

Status: **DONE**

Zakres:

- profile konkursów,
- deterministyczna punktacja,
- generator offline,
- wieloetapowy generator Firebase AI,
- historia i statystyki Room,
- walidacja liczby/typów zadań,
- migracje Room 1 → 2.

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

Status: **CODE MERGED — wdrożenie Firebase do potwierdzenia**

Zakres:

- Firestore jako wspólne źródło profili,
- Room jako cache/offline,
- migracja istniejących lokalnych potwierdzonych profili do wspólnej biblioteki,
- synchronizacja przy starcie i ręcznie,
- immutable/create-only documents po SHA-256,
- ponowna sanitizacja rekordów pobranych z sieci,
- App Check,
- Firestore Rules,
- dokumentacja wdrożenia,
- README i dokumentacja techniczna.

Warunki zakończenia:

- PR #4 scalony — wykonane,
- baza Cloud Firestore utworzona w projekcie produkcyjnym,
- reguły wdrożone,
- App Check enforcement dla Firestore włączony,
- test na dwóch czystych instalacjach potwierdza ten sam zestaw wspólnych profili.

## Pakiet 3 — Testy infrastruktury Firebase

Status: **IN PR**

Cel: móc automatycznie udowodnić, że reguły Firestore i synchronizacja są bezpieczne.

Zakres:

- Firebase Emulator Suite dla Firestore,
- testy reguł create/read/update/delete,
- testy nieprawidłowych pól i zakresów,
- test równoczesnego importu tego samego SHA,
- test cache offline → online (test pojednania rekordów w Kotlin),
- test przejścia z lokalnego profilu do kanonicznego rekordu,
- uruchomienie emulatora i Android CI do potwierdzenia po otwarciu PR,
- osobny workflow uruchamiany tylko przy zmianach Firebase/rules.

## Pakiet 4 — Seed oficjalnych profili konkursowych

Status: **BACKLOG**

Cel: świeża instalacja powinna od razu mieć wartościową bazę wiedzy bez ręcznego importowania dziesiątek arkuszy przez każdego użytkownika.

Zakres:

- zidentyfikować oficjalne/publiczne archiwa,
- analizować wyłącznie materiały dostępne zgodnie z prawami i warunkami źródła,
- nie commitować pełnych PDF ani treści zadań,
- wytworzyć zestaw kanonicznych abstrakcyjnych profili,
- dodać metadane pochodzenia bez URL zawierających tokeny,
- wersjonować seed.

## Pakiet 5 — Moderowana publikacja

Status: **BACKLOG**

Warunek uruchomienia: aplikacja wychodzi poza małą, zaufaną grupę użytkowników.

Cel: użytkownik może proponować nowe arkusze, ale nie publikuje bezpośrednio do produkcyjnej wspólnej biblioteki.

Możliwe rozwiązanie:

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
- deduplikacja odpowiedzi również w generatorze offline,
- rozszerzona kontrola języka polskiego w niezależnym verifierze,
- deterministyczne odrzucanie oczywistych błędów odmiany wieku typu `3 lat` / `1 lat`,
- testy regresyjne dla powyższych przypadków.

Pozostały zakres:

- metryki podobieństwa nowych zadań do wzorców,
- lepsza kontrola różnorodności mechanizmów,
- szersza walidacja arytmetyczna i logiczna niezależna od generatora,
- większa liczba testów regresyjnych per konkurs,
- porównanie rozkładu trudności z bazą referencyjną,
- oznaczanie powodów odrzucenia zadań bez logowania prywatnej treści.

## Pakiet 7 — Release hardening

Status: **BACKLOG**

Zakres:

- stabilny self-hosted runner lub przywrócone limity GitHub-hosted runnerów,
- pełny build release w CI,
- testy instrumentacyjne kluczowych ścieżek,
- polityka prywatności aplikacji,
- backup/data extraction review,
- monitoring kosztów Firebase,
- alerty błędów bez prywatnych treści,
- finalny przegląd wersjonowania i podpisu Play Store.

## Reguła realizacji

Dla każdego pakietu:

1. branch z aktualnego `main`,
2. implementacja + testy,
3. aktualizacja dokumentacji,
4. PR,
5. weryfikacja mergeability,
6. potwierdzenie, że CI faktycznie wykonał kroki,
7. po scaleniu aktualizacja statusu w ROADMAP.

## Pakiet 8 — Strona WWW i wspólne profile

Status: **IN PR**

Pierwszy zakres: responsywny trening lokalny, historia w przeglądarce oraz odczyt `reference_library_v1` z tego samego projektu Firebase co Android. Do dalszej realizacji: konfiguracja produkcyjna Web App i App Check, wdrożenie hostingu, wersjonowane blueprinty konkursowe, generowanie i walidacja zadań według macierzy, odpowiedzi otwarte i testy wizualne. Ta wersja nie zapisuje danych ucznia do Firestore.

Macierz źródeł i wytyczne generatora: PR #7 (`docs/CONTEST_MATRIX.md`).
