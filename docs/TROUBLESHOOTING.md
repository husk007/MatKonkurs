# Troubleshooting

## APK z GitHub nie chce się aktualizować: wersja starsza (downgrade)

Na 12 października 2026 użytkownik miał Android `1.0.129-698f3dc3` o `versionCode=100129`. GitHub Actions posiada niezależne numery `run_number` w różnych workflow: release #6 mógł wyprodukować `versionCode=100006` (z nowym kodem!), czego Android nie przyjmie w miejsce 100129.

**Nie odinstalowuj aplikacji i nie czyść danych Room.** Nie instaluj wydania `github-6` jako naprawy tego incydentu. W nowszej poprawce oba workflow obliczają `versionCode` ze wspólnego `GITHUB_RUN_ID / 100`, a `versionName` pokazuje ten numer i SHA8 commita. Po skończonym zielonym wydaniu sprawdź w `BUILD_INFO.txt`, że `version_code` jest większy od obecnego, a w `SIGNING_CERTIFICATE.txt` sprawdź SHA-256 dotychczasowego certyfikatu. Wtedy instaluj APK w miejscu obecnej aplikacji.


## Nieczytelne działania matematyczne / OMJ Prawda-Fałsz

Diagnostyka ze zrzutów i dziennika APK `1.0.129-698f3dc3` (Android 16, 2026-10-12): dawniej teksty matematyczne z generatora AI zawierały nieprzetworzony LaTeX, np. `$AB# Troubleshooting

, `\times`, `\le`, `\ldots` i `\circ`. Ekran wyników OMJ pokazywał techniczny kod `a:T,b:N,c:N` zamiast zdań a/b/c i pełnych odpowiedzi. Również druk nie umieszczał wszystkich stwierdzeń.

Naprawa w kolejnej wersji obejmuje wspólne, bezpieczne tłumaczenie **obsługiwanego podzbioru** LaTeX na symbole matematyczne w widoku, historii, podglądzie PDF, udostępnianiu i HTML wydruku. Nieznane komendy LaTeX w nowych zadaniach AI powodują odrzucenie arkusza (nie jego ciche przycięcie). PDF jest generowany z HTML po escapowaniu, więc model nie może wstrzyknąć HTML.

Wyniki T/F powinny pokazywać zarówno treść każdego stwierdzenia, jak i odpowiedzi `a) Prawda; b) Fałsz; ...`; wydruk musi zawierać trzy stwierdzenia oraz pola P/F. Starszych prób i wyników zapisanych w Room nie usuwaj: nadal są dostępne, ale poprzednie klucze AI mogły być błędne. Nowe AI ma profil `sourced-ai-v3`, by nie mieszać jakościowo odmiennych arkuszy z dawnymi.

Znany błąd matematyczny w starej próbie OMJ: jeśli z liczb 1–20 wybiera się 11 różnych, zawsze istnieją dwie różniące się o 10, bo 20 liczb tworzy 10 par `(1,11), …, (10,20)`. Poprawna odpowiedź na takie stwierdzenie to **Prawda**, nie Fałsz. Wzmocniony weryfikator ma wymagać pełnego uzasadnienia trzech podpunktów; AI nadal nie gwarantuje nieomylności. Podejrzane arkusze weryfikuj ręcznie, nie używaj starych wyników AI do oceniania ucznia.

Z logu widać też `ServerException`, `ResponseStoppedException`, `UnknownHostException` (DNS/sieć) i `GenerationQualityException` (niezgodny obiekt graficzny); to odrębne przyczyny, nie dowód braku API. Komunikaty błędów mają teraz rozróżniać serwer, zatrzymaną odpowiedź i sieć. Nowa wersja wymaga kompilacji i instalacji aktualizacji podpisanej tym samym kluczem. Nie odinstalowuj aplikacji dla samego naprawienia formatowania.
## AI nie generuje testu

Możliwe przyczyny:

- brak internetu,
- brak lub błędny `app/google-services.json`,
- problem Firebase AI Logic,
- App Check odrzuca żądanie,
- model zwrócił zestaw, który nie przeszedł walidacji.

Oczekiwane zachowanie: aplikacja pokazuje przyczynę błędu i pozwala **osobno** wybrać trening offline. Nie miesza automatycznie zadań offline z arkuszem AI. Jeśli uruchomiono przygotowanie PDF, przejście na offline zachowuje zamiar wydrukowania arkusza.

### `APINotConfiguredException` na Androidzie

Jest to odmowa wywołania wybranego dostawcy AI Logic dla projektu Firebase, a nie błąd matematyczny ani automatycznie błąd SHA certyfikatu.

1. Wybierz właściwy projekt w https://console.firebase.google.com.
2. W **AI Services → AI Logic** ukończ konfigurację **Gemini Developer API**. Potrzebne są włączone `generativelanguage.googleapis.com` i `firebasevertexai.googleapis.com`.
3. Zweryfikuj `app/google-services.json`, identyfikator projektu, package ID i App Check. Zainstalowana wersja debug wymaga rejestracji **tokenu App Check debug** przy aktywnym egzekwowaniu; wpisanie SHA certyfikatu nie zastępuje tego kroku.
4. Ponów generowanie krótkiego zestawu, a przy kolejnym niepowodzeniu wyeksportuj lokalny dziennik (typ wyjątku, bez wiadomości i danych ucznia).

Nie kopiuj prywatnego klucza Gemini do kodu Androida. Nazwa `gemini-3.8-flash` jest obsługiwana przez Firebase AI Logic (stan na październik 2026), ale sam poprawny identyfikator modelu nie włącza API.

### `PatternSyntaxException` w KangurCore / AlfikCore

Starszy kod tworzył regex z nieescapowanym zamykającym nawiasem klamrowym, który Android ICU odrzucał. Poprawiony parser używa `\\{([^{}]+)\\}` we wzorcu regex; do weryfikacji po aktualizacji APK służy test instrumentacyjny na Androidzie. Nie wymaga to czyszczenia danych ani usuwania aplikacji.

W logach szukaj typów wyjątków z `GeminiExamService` i `KangurCore/AlfikCore`, ale nie dodawaj do logów prywatnej treści ucznia ani materiałów PDF.

## Wspólna baza pokazuje 0 arkuszy

Sprawdź:

1. czy Cloud Firestore został utworzony w tym samym projekcie co `google-services.json`,
2. czy wdrożono `firestore.rules`,
3. czy aplikacja ma dostęp do internetu,
4. czy App Check jest poprawnie skonfigurowany,
5. czy kolekcja `reference_library_v1` zawiera dokumenty (to **nie** to samo co lokalna macierz źródeł w APK).

Następnie użyj „Synchronizuj teraz”. Od wersji poprawionej w październiku 2026 żądanie sprawdza serwer, nie udaje udanej synchronizacji na podstawie pustego cache; komunikat odróżnia pustą kolekcję, błędy dostępu oraz dokumenty odrzucone podczas walidacji.

Jeżeli Firestore jest niedostępny, lokalny cache nadal może być używany przez generator. Jeśli serwer zwraca **0 profili**, oznacza to brak opublikowanych dokumentów albo inny projekt Firebase, a nie automatycznie awarię synchronizacji. Do zapełnienia bazy potrzeba zatwierdzonych, zgodnych z regułami abstrakcyjnych profili; sam katalog `Sources.zip` na GitHub niczego nie publikuje.

Obecny Android synchronizuje tylko `reference_library_v1`; historii uczniów, ich wyników i rankingów nie synchronizuje jeszcze z WWW. Jest to osobny zakres ROADMAP.

## Przycisk „Pobierz arkusz PDF” otwiera test

Przycisk PDF przygotowuje nowy arkusz, ale **nie powinien rozpoczynać interaktywnego egzaminu ani naliczać wyniku**. W starszej wersji aplikacji przejście po błędzie AI do jawnie wybranego offline gubiło opcję PDF i uruchamiało zwykły ekran rozwiązywania.

Poprawiona ścieżka zachowuje zamiar PDF zarówno po generowaniu AI, jak i offline, a po zakończeniu uruchamia od razu natywny dialog drukowania Android. W tym dialogu wybierz **Zapisz jako PDF** i wskaż lokalizację pliku. Sam Android decyduje o szczegółach systemowego zapisu. Podgląd pozostaje dostępny, ale dodatkowe otwieranie interaktywnego testu nie jest potrzebne. Wydruk podczas aktywnego egzaminu nie może ujawniać rozwiązań.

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
