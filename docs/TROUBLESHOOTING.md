# Troubleshooting

## AI nie generuje testu

Możliwe przyczyny:

- brak internetu,
- brak lub błędny `app/google-services.json`,
- problem Firebase AI Logic,
- App Check odrzuca żądanie,
- model zwrócił zestaw, który nie przeszedł walidacji.

Oczekiwane zachowanie aplikacji: przejście na generator offline zamiast przerwania całej sesji.

W logach szukaj komunikatów z `GeminiExamService`, ale nie dodawaj do logów prywatnej treści ucznia ani materiałów PDF.

## Wspólna baza pokazuje 0 arkuszy

Sprawdź:

1. czy Cloud Firestore został utworzony w tym samym projekcie co `google-services.json`,
2. czy wdrożono `firestore.rules`,
3. czy aplikacja ma dostęp do internetu,
4. czy App Check jest poprawnie skonfigurowany,
5. czy kolekcja `reference_library_v1` zawiera dokumenty.

Następnie użyj „Synchronizuj teraz”.

Jeżeli Firestore jest niedostępny, lokalny cache nadal może być używany przez generator.

## Import PDF z URL nie działa

Adres musi:

- używać HTTPS,
- prowadzić do publicznie dostępnego pliku,
- nie wskazywać na localhost ani sieć prywatną,
- mieścić się w limicie rozmiaru,
- po przekierowaniach nadal prowadzić do dozwolonego hosta.

Link do strony HTML zamiast bezpośredniego PDF może zostać odrzucony.

## Lokalny PDF jest odrzucany

Sprawdź:

- czy plik jest rzeczywistym PDF,
- czy nie jest pusty,
- czy nie przekracza 12 MB,
- czy dostawca dokumentu Android pozwala aplikacji otworzyć plik.

## AI źle rozpoznało konkurs lub klasę

Otwórz metadane arkusza w Ustawieniach i popraw:

- konkurs,
- klasy,
- etap,
- rok.

Nie zatwierdzaj profilu tylko dlatego, że AI podało wysoką wartość confidence.

## Tego samego PDF nie da się zaimportować ponownie

To celowe.

Aplikacja używa SHA-256 zawartości PDF i traktuje taki sam plik jako ten sam materiał referencyjny.

## Wspólny arkusz nie ma przycisku edycji lub usuwania

To oczekiwane.

Profil pobrany ze wspólnej biblioteki jest lokalnym cache'em kanonicznego rekordu Firestore. Klient mobilny nie może go nadpisać ani usunąć.

## Profil CUSTOM nie pojawia się na innym urządzeniu

To oczekiwane.

Profile CUSTOM są prywatne/lokalne i nie są publikowane do wspólnej biblioteki.

## Build bez google-services.json

Projekt ma strategię pozwalającą kompilować build bez pliku Firebase, aby możliwy był offline fallback.

Pełna funkcjonalność Firebase nie będzie jednak działać.

## GitHub Actions kończy się natychmiast na czerwono

Sprawdź job.

Jeżeli:

- nie ma kroków,
- `steps=[]`,
- brak logów z checkout/Gradle,

to runner nie uruchomił właściwego workflow. Taki wynik nie potwierdza błędu kodu ani przejścia testów.

Nie wykonuj wielokrotnych rerunów bez sprawdzenia limitu/dostępności runnera.

## Testy lokalne

Podstawowa walidacja:

```bash
gradle --no-daemon testDebugUnitTest
gradle --no-daemon assembleDebug
```

Jeżeli pojawi się Gradle wrapper, używaj odpowiednio `./gradlew` lub `gradlew.bat`.

## Problemy po zmianie schematu Room

Nie usuwaj bazy użytkownika jako pierwszego rozwiązania.

Sprawdź:

- wersję `@Database`,
- komplet migracji,
- nazwy i typy kolumn,
- indeksy,
- ścieżkę migracji ze wszystkich wspieranych wersji.

Destrukcyjna migracja nie powinna być używana w produkcji do maskowania brakującej migracji.
