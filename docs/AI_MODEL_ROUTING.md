# MatKonkurs — dobór modeli AI i limity (Android)

Stan projektu: 12 października 2026. Konfiguracja modelu w Androidzie jest niezależna od ustawień generatora WWW i nie usuwa ograniczeń Firebase/Google.

## Co pokazuje Google AI Studio

W zrzucie ekranu projektu: **Gemini 3.5 Flash-Lite** ma 500 RPD, 10 RPM, 250 tys. TPM. Starszy pomiar w tej samej rozmowie pokazał **Gemini 3.8 Flash** 20 RPD, którego żądania kończyły się HTTP 429 (`QuotaExceededException`). Są to limity obserwowane w danym projekcie, nie gwarantowana stała pojemność.

Firebase AI Logic obsługuje dokładnie `gemini-3.5-flash-lite` i `gemini-3.8-flash` przez Gemini Developer API, także w projekcie bez włączonego Blaze. Limity są zwykle rozdzielone według modelu, ale dodatkowe limity Firebase AI Logic i projektu są wspólne.

- Modele: https://firebase.google.com/docs/ai-logic/models
- Limity: https://firebase.google.com/docs/ai-logic/quotas
- Remote Config: https://firebase.google.com/docs/ai-logic/change-model-name-remotely

## Domyślna polityka Androida

| Kategoria | Konkursy/tryby | Tworzenie | Niezależna weryfikacja |
|---|---|---|---|
| BASIC | Puchacz kl. 1–3; Kangur kl. 2–4; Alfik kl. 1–3; LEON kl. 1–3 | 3.5 Flash-Lite | 3.5 Flash-Lite |
| ADVANCED | Starsze klasy powyższych konkursów, Olimpus, własny profil; również `hard`/`open_training` | 3.5 Flash-Lite | 3.8 Flash |
| OLYMPIAD | OMJ kl. 6–8 | 3.8 Flash | 3.8 Flash |

Dwa żądania na poprawnie utworzony arkusz: *plan + zadania* oraz *niezależne rozwiązanie zadań bez podania autorskiego klucza*. W razie błędu jakości są dopuszczone ograniczone ponowienia. Nigdy nie publikuj arkusza, którego weryfikator odrzucił.

**Ostrożność:** Lite nie zapewnia gwarancji poprawności, nawet po dwóch etapach. Dla starszych klas Flash kontroluje rozwiązania, a OMJ zachowuje Flash w obu krokach. Dzielenie limitów modelowych poprawia dostępność prostego treningu, ale 10 RPM Lite i pozostałe limity nadal obowiązują.

Teoretyczne **250 prostych testów dziennie** wynika z 500/2 i zakłada brak ponowień; nie jest obietnicą liczby testów. Pula **20 Flash RPD** oznacza np. maksymalnie 20 zaawansowanych weryfikacji albo 10 pełnych arkuszy OMJ, gdy nie korzystają z niej inne sesje.

## Firebase Remote Config — bez nowego APK

W aplikacji Android parametry Remote Config są odczytywane asynchronicznie, domyślne ustawienia są wbudowane. Nawet jeżeli Remote Config jest wyłączony lub brak internetu, generator korzysta z powyższej polityki. Tylko dwa sprawdzone identyfikatory modeli są akceptowane. Niepoprawna wartość zostaje zastąpiona domyślną. Ze względów jakościowych OMJ nie da się przestawić na Lite.

Jeżeli chcesz modyfikować politykę z telefonu:

1. Wejdź do **Firebase Console → matkonkurs-wvxq → DevOps & Engagement → Remote Config**.
2. Wybierz konfigurację **Client** (Android).
3. Dodaj potrzebne parametry tekstowe z poniższej tabeli i opublikuj.
4. Nie twórz nowych kluczy API ani nie zmieniaj planu rozliczeniowego.

| Klucz | Wartość domyślna |
|---|---|
| `ai_model_basic_generation` | `gemini-3.5-flash-lite` |
| `ai_model_basic_verification` | `gemini-3.5-flash-lite` |
| `ai_model_advanced_generation` | `gemini-3.5-flash-lite` |
| `ai_model_advanced_verification` | `gemini-3.8-flash` |
| `ai_model_olympiad_generation` | `gemini-3.8-flash` |
| `ai_model_olympiad_verification` | `gemini-3.8-flash` |

Możesz np. zmienić `ai_model_basic_verification` na `gemini-3.8-flash`, jeśli istotniejsza jest weryfikacja niż duża liczba treningów. Nie można włączyć modeli zewnętrznych ani niezweryfikowanych.

Aplikacja pobiera konfigurację w tle, z minimalnym interwałem jednej godziny. Przy zmianie parametru rozpocznij nową sesję aplikacji, żeby ponownie pobrać konfigurację. W już trwającym teście nie zmieniamy modelu.

## Obsługa błędu 429

Jeśli wyczerpie się limit Flash, prosty trening BASIC oparty wyłącznie na Lite nadal może działać. Cooldown 10 minut jest przypisany do konkretnego modelu. Aplikacja nie zużyje niepotrzebnie żądania Lite na generację trudnego arkusza, kiedy wcześniej zapamiętała brak dostępności potrzebnego weryfikatora Flash.

Nie omijamy limitów przez rotację kont, projektów czy kluczy; nie włączamy automatycznie płatnych usług. Zdarzenie 429 nadal może oznaczać inny niż RPD limit lub niedostępność usługi.

## Kontrola jakości i ranking

Wersja profilu nowych arkuszy to `-sourced-ai-v5-<tier>-<route>`, np. `-sourced-ai-v5-basic-lite-lite`. Dzięki temu wyniki z różnych polityk nie są niejawnie porównywane w rankingu. Nie modyfikujemy historii, danych dziecka w Room, podpisu APK, Firebase Rules ani prywatnych źródeł.

**Uwaga:** funkcja dotyczy obecnego generatora Androida. WWW/PWA nie ma jeszcze identycznego routingu — wymaga osobnego pakietu prac i sprawdzenia kontraktów.
