# Model danych

## Room

Aktualna wersja bazy Room: **3**.

Baza: `matkonkurs_database`.

### attempts

Prywatna historia ukończonych testów.

Najważniejsze pola:

- `id`
- `studentName`
- `contestId`
- `contestName`
- `grade`
- `category`
- `stage`
- `profileVersion`
- `mode`
- `scoringModel`
- wyniki punktowe i procentowe
- liczba odpowiedzi poprawnych/błędnych/pominiętych
- czas
- `evaluationsJson`
- `testJson`

Ta tabela nie jest synchronizowana do wspólnej biblioteki Firestore.

### skill_stats

Statystyki umiejętności dla ucznia, konkursu i klasy.

Klucz złożony:

- `studentNameNormalized`
- `contestId`
- `grade`
- `skillName`

Przechowuje liczbę prób, odpowiedzi poprawnych, błędnych i pominiętych oraz czas ostatniej próby.

Ta tabela pozostaje lokalna.

### reference_sheets

Lokalne profile arkuszy i cache wspólnej biblioteki.

Najważniejsze pola:

- `id` — lokalny identyfikator Room,
- `contentHash` — SHA-256 PDF, indeks unikalny,
- `title`
- `sourceType` — m.in. `file`, `url`, `shared`,
- `sourceLabel`
- `sourceUrl`
- `contestId`
- `gradesCsv`
- `stage`
- `year`
- `confidence`
- `isConfirmed`
- `questionCount`
- `analysisJson`
- `generationProfile`
- `importedAt`

Dla rekordów pobranych ze wspólnej biblioteki:

- `sourceType = shared`,
- `sourceLabel = Wspólna baza MatKonkurs`,
- `sourceUrl = null`.

## Migracje Room

### 1 → 2

Rozszerzenie historii prób i statystyk umiejętności.

### 2 → 3

Dodanie tabeli `reference_sheets` oraz indeksów:

- indeks po `contestId`,
- unikalny indeks po `contentHash`.

Nie wolno używać `fallbackToDestructiveMigration()` jako substytutu prawidłowej migracji produkcyjnej.

## Shared contracts v1 (WP-01)

Neutralne kontrakty platformy znajdują się w `shared/contracts/v1/`. Nie oznacza to jeszcze, że wszystkie te rekordy są zapisywane w Firestore — model persystencji jest zakresem WP-02.

Wersjonowanie:
- `schemaVersion` opisuje kształt payloadu; pierwsza rodzina ma wersję `1.0`,
- `profileVersion` opisuje semantykę profilu konkursu/referenceProfile,
- `generatorVersion` identyfikuje generator testu,
- zmiana niekompatybilna wymaga nowej głównej wersji schematu.

Kontrakty v1:
- `PublicTest` — aktywny test bez klucza odpowiedzi, rozwiązania, rubryki i podpowiedzi o dystraktorach,
- `PrivateAnswerKey` — osobny, backendowy klucz odpowiedzi,
- `Student` — techniczny studentId, ownerUserId, displayName i znaczniki czasu,
- `Attempt` — wynik powiązany z studentId, testId i pełnym kluczem porównywalności,
- `SkillStat` — statystyka umiejętności powiązana z technicznym studentId,
- `ReferenceProfile` — wersjonowany profil cech ze źródłowymi hashami, bez treści historycznych zadań,
- `RankingCompatibilityKey` — contestId, editionId, grade, category, stage, mode, scoringModel i profileVersion.

Fixture'y migracyjne dokumentują mapowanie bieżącego Android Room v3 oraz lokalnej historii WWW. Stare wpisy WWW nie mają pełnego provenance profilu/scoringu, dlatego są jawnie oznaczone `rankingEligible=false`.

Automatyczna walidacja kontraktów i fixture'ów: `node shared/validate-contracts.mjs`.

## Firestore

Kolekcja:

`reference_library_v1`

Document ID:

`SHA-256 źródłowego PDF`

Przykładowa struktura logiczna:

```text
reference_library_v1/
  <64-char-sha256>/
    schemaVersion: 1
    contentHash: <sha256>
    title: ...
    contestId: kangur
    gradesCsv: 3,4
    stage: ...              # opcjonalne
    year: 2025              # opcjonalne
    confidence: 0.96
    isConfirmed: true
    questionCount: 24       # opcjonalne
    analysisJson: "{...}"
    generationProfile: "{...}"
    publishedAt: ...
```

Dozwolone konkursy wspólnej biblioteki:

- `kangur`
- `alfik`
- `leon`
- `puchacz`
- `omj`
- `olimpus`

`custom` nie jest publikowany.

## analysisJson

To znormalizowany JSON zbudowany przez `ReferenceArchiveService`. Nie jest to surowy JSON zwrócony przez model.

Dozwolony profil obejmuje m.in.:

- podsumowanie formatu,
- wzorzec punktacji,
- krzywą trudności,
- rozkład umiejętności,
- abstrakcyjne wzorce pytań,
- wskazówki generacyjne.

Dla każdego wzorca pytania mogą być przechowywane wyłącznie abstrakcyjne cechy, np.:

- skill,
- mechanism,
- reasoningSteps,
- answerFormat,
- visualElements,
- trapType,
- difficulty.

Pełna treść zadania, prompt, nazwy własne z fabuły i charakterystyczne dane liczbowe nie należą do schematu.

## Zasada źródła prawdy

Dla prywatnych danych użytkownika źródłem prawdy jest Room.

Dla wspólnej wiedzy o arkuszach po udanej synchronizacji źródłem prawdy jest Firestore, a Room pełni rolę cache.

W przypadku konfliktu tego samego SHA-256 urządzenie powinno przyjąć kanoniczny rekord istniejący w Firestore.
