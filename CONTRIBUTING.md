# Contributing to MatKonkurs

## Przed rozpoczęciem

Przeczytaj:

- [README.md](README.md)
- [AGENTS.md](AGENTS.md)
- [ROADMAP.md](ROADMAP.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md)
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)

## Branch i zakres

Twórz osobny branch z aktualnego `main`.

Jedna większa zmiana funkcjonalna powinna trafić do jednego spójnego PR. Nie łącz przypadkowych refaktorów z funkcją, jeżeli nie są wymagane do jej działania.

## Kod

Zmiana powinna zachować aktualny podział odpowiedzialności:

- Compose — UI,
- ViewModel — orkiestracja,
- ContestRegistry — zasady konkursów,
- GeminiExamService — generator online,
- OfflineQuestionBank — fallback,
- ReferenceArchiveService — analiza i sanitizacja,
- SharedReferenceLibraryService — Firestore,
- Room — dane lokalne i cache.

## Konkursy i punktacja

Zmiana zasad konkursu wymaga aktualizacji kodu deterministycznego oraz testów. Prompt AI nie jest źródłem prawdy dla punktacji.

## Materiały referencyjne

Nie dodawaj pełnych historycznych arkuszy ani skopiowanych zadań do repozytorium.

Materiały mogą służyć do wyprowadzenia abstrakcyjnych cech, ale generator ma tworzyć nowe zadania.

## Dane i prywatność

Nie wysyłaj danych ucznia do wspólnej biblioteki Firestore.

Przy zmianie payloadu Firestore sprawdź jednocześnie:

- klienta,
- reguły,
- testy,
- dokumentację danych,
- dokumentację prywatności.

## Migracje

Zmiana schematu Room wymaga nowej wersji i jawnej migracji.

Nie używaj destrukcyjnej migracji do naprawiania problemu ze schematem.

## Testy

Przed PR uruchom, jeżeli środowisko na to pozwala:

```bash
gradle --no-daemon testDebugUnitTest
gradle --no-daemon assembleDebug
```

Jeżeli CI nie przydzieli runnera i nie wykona żadnego kroku, opisz to w PR zamiast deklarować wynik testów.

## Pull request

Opis PR powinien zawierać:

- cel,
- zakres,
- wpływ na dane i prywatność,
- migracje,
- testy,
- znane ograniczenia,
- instrukcje wdrożeniowe, jeśli są potrzebne.

Nie scalaj PR tylko dlatego, że jest mergeable. Najpierw zweryfikuj, czy testy faktycznie się wykonały lub jasno opisz brak takiej walidacji.
