# MatKonkurs

**[matkonkurs-wvxq.web.app](https://matkonkurs-wvxq.web.app/)** — wersja WWW/PWA na żywo.

MatKonkurs to aplikacja Android i strona WWW/PWA do treningu przed polskimi konkursami matematycznymi dla szkoły podstawowej. Łączy profile konkretnych konkursów, generator AI, lokalny generator awaryjny, historię wyników oraz wspólną bibliotekę abstrakcyjnych profili rzeczywistych arkuszy.

Aplikacja nie ma kopiować historycznych zadań. Materiały referencyjne służą wyłącznie do rozpoznania stylu, poziomu trudności, mechanizmów rozumowania i struktury konkursu, a nowe zadania są generowane od podstaw.

## Najważniejsze funkcje

- profile konkursów: Kangur, Alfik, LEON, Puchacz Piotr, OMJ, Olimpus – Matematyka (sesja jesienna i zimowa), Olimpus – Logika (Olimpiada Zadań Logicznych) oraz Fenek (kl. 1–4),
- pełne arkusze oraz krótsze tryby treningowe,
- generowanie zadań przez Firebase AI Logic / Gemini, z doborem modeli Lite/Flash do trudności i niezależną weryfikacją,
- niezależna walidacja wygenerowanych zadań oraz pełny generator offline (bez AI i bez sieci) dla każdego konkursu i klasy — patrz niżej,
- masowe generowanie kilku–kilkudziesięciu różnych, niepowtarzających się arkuszy naraz (druk/PDF dla nauczyciela lub opiekuna; Android i WWW, bez AI),
- deterministic scoring zgodny z profilem konkursu,
- historia prób i statystyki umiejętności,
- import historycznych arkuszy PDF z urządzenia lub bezpośredniego HTTPS URL,
- analiza PDF przez AI bez zapisywania pełnej treści arkusza,
- wspólna biblioteka profili konkursowych w Cloud Firestore,
- Room jako lokalny cache i magazyn offline wyników, z właścicielską synchronizacją nowych prób do Firestore,
- App Check: Play Integrity dla release oraz debug provider dla buildów debug.

Zasady wyboru modeli AI (w tym Gemini 3.5 Flash-Lite, limity i Firebase Remote Config) opisano w [docs/AI_MODEL_ROUTING.md](docs/AI_MODEL_ROUTING.md). Zmiany modelu dla Androida nie aktualizują jeszcze generatora WWW.

## Generator offline

Każdy konkurs ma własny katalog szablonów w `shared/generation/*.v1.json` (Android czyta ten sam plik z `app/src/main/resources/`; obie kopie muszą być identyczne bajt w bajt). Silniki: `web/src/*-core.js` i `app/src/main/java/com/example/data/generator/*Core.kt`. Stan katalogów (04.12.2026):

| Konkurs | Katalog | Rodziny / szablony |
| --- | --- | ---: |
| Kangur (Żaczek, Maluch, Beniamin, Kadet) | `kangur.v1.json` | 132 |
| Alfik (kl. 1–8) | `alfik.v1.json` | 180 |
| LEON (kl. 1–8) | `leon.v1.json` | 126 + 4 otwarte |
| OMJ (test T/N i zadania otwarte) | `omj.v1.json` | 60 + 30 |
| Olimpus – Matematyka | `olimpus.v1.json` | 81 |
| Olimpus – Logika | `logika.v1.json` | 48 |
| Fenek (kl. 1–4) | `fenek.v1.json` | 48 |
| Puchacz Piotr (kl. 1–3) | `puchacz.v1.json` + szablony w kodzie | — |

Zasady:
- arkusz bierze rodziny przypisane do klasy w profilu katalogu; LEON i Alfik dodatkowo preferują rodziny o wyższym poziomie (`minGrade`, mniej klas), a kl. 3 ma osobne rodziny z programu kl. 3 (LEON, Kangur Maluch, Alfik, Puchacz na WWW),
- kolejne arkusze tego samego konkursu i klasy rotują rodziny (`web/src/offline-rotation.js`, Kotlin `OfflineRotation`), więc można wygenerować dowolnie wiele arkuszy bez blokady po kilku próbach,
- grafika jest dołączana tylko wtedy, gdy wiernie przedstawia dane z treści i nie zdradza odpowiedzi,
- testy sprawdzają arytmetykę treści i wyjaśnień, odmianę liczebników (`shared/generation/numeral-lexicon.json`), unikalność opcji i dopasowanie do klasy.

Szczegóły audytu: [docs/OFFLINE_GENERATOR_AUDIT_20261110.md](docs/OFFLINE_GENERATOR_AUDIT_20261110.md).

## Jak działa wspólna baza arkuszy

Po imporcie PDF aplikacja oblicza SHA-256 pliku, analizuje dokument i zapisuje wyłącznie znormalizowany profil statystyczny: konkurs, klasy, etap, rok, rozkład umiejętności, mechanizmy rozumowania, formaty odpowiedzi, elementy wizualne, pułapki i poziomy trudności.

Potwierdzone profile standardowych konkursów mogą trafić do kolekcji Firestore `reference_library_v1`. Sam PDF, pełne treści zadań, lokalna nazwa pliku, URL źródłowy, dane ucznia, historia prób i odpowiedzi nie są publikowane do tej kolekcji.

Każde urządzenie pobiera wspólną bibliotekę do Room. Dzięki temu nowe instalacje korzystają z tej samej wiedzy o konkursach, a aplikacja może nadal działać z cache'em przy braku połączenia.

Więcej: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DATA_MODEL.md](docs/DATA_MODEL.md) i [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md).

## Stos technologiczny

- Kotlin
- Jetpack Compose / Material 3
- Android minSdk 24, targetSdk 36
- Room
- Moshi
- Kotlin Coroutines / Flow
- Firebase AI Logic
- Cloud Firestore
- Firebase App Check
- OkHttp / Retrofit
- JUnit / Robolectric / AndroidX Test

## Uruchomienie projektu

Wymagane:

- JDK 21 (jak CI; kod kompiluje się do bajtkodu Java 11),
- Gradle 9.3.1 (repozytorium nie ma wrappera),
- Android SDK 36,
- Android Studio lub działające środowisko Gradle,
- dla funkcji Firebase: poprawny `app/google-services.json` z projektu Firebase.

Repozytorium celowo nie zawiera `google-services.json`.

Podstawowe komendy:

```bash
gradle --no-daemon testDebugUnitTest      # testy Androida (jak CI)
gradle --no-daemon assembleDebug          # debug APK
(cd web && npm ci && npm run check:local) # WWW: lint, typecheck, testy, build
node tools/run-offline-tests.mjs          # shared/backend/importer bez sieci
```

Wydanie APK i wdrożenie strony: [docs/DEPLOY.md](docs/DEPLOY.md).

Bez konfiguracji Firebase aplikacja powinna nadal kompilować się i korzystać z generatora offline, natomiast funkcje AI oraz współdzielona biblioteka Firestore wymagają właściwej konfiguracji projektu Firebase.

Pełna instrukcja środowiska: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Konfiguracja Firebase

Instrukcja uruchomienia wspólnej biblioteki, wdrożenia reguł Firestore i App Check znajduje się w:

[docs/FIREBASE_REFERENCE_LIBRARY.md](docs/FIREBASE_REFERENCE_LIBRARY.md)

Najważniejsze pliki infrastruktury:

- `firebase.json`
- `firestore.rules`
- `firestore.indexes.json`

## Architektura w skrócie

```mermaid
flowchart LR
    U[Użytkownik] --> UI[Jetpack Compose]
    UI --> VM[MatKonkursViewModel]

    VM --> GEN[GeminiExamService]
    GEN --> FAI[Firebase AI Logic]
    GEN --> OFF[OfflineQuestionBank]

    VM --> ROOM[(Room)]
    ROOM --> A[attempts]
    ROOM --> S[skill_stats]
    ROOM --> R[reference_sheets]

    VM --> REF[ReferenceArchiveService]
    REF --> FAI

    VM --> SYNC[SharedReferenceLibraryService]
    SYNC <--> FS[(Cloud Firestore)]
    FS --> R
```

Szczegółowy opis odpowiedzialności warstw: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Dokumentacja

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — warstwy, przepływy i odpowiedzialności.
- [DATA_MODEL.md](docs/DATA_MODEL.md) — Room i Firestore.
- [CONTEST_MATRIX.md](docs/CONTEST_MATRIX.md) — pokrycie źródeł, potwierdzone parametry konkursów, hipotezy i wymagania walidacyjne.
- [SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — granice danych, bezpieczeństwo importu i zasady prywatności.
- [DEVELOPMENT.md](docs/DEVELOPMENT.md) — środowisko, build, testy i zasady zmian.
- [FIREBASE_REFERENCE_LIBRARY.md](docs/FIREBASE_REFERENCE_LIBRARY.md) — wdrożenie wspólnej biblioteki Firestore.
- [DEPLOY.md](docs/DEPLOY.md) — budowanie APK (GitHub lub lokalnie) i wdrożenie strony WWW (komputer lub Termux).
- [AI_MODEL_ROUTING.md](docs/AI_MODEL_ROUTING.md) i [AI_FIREBASE_ACTIVATION.md](docs/AI_FIREBASE_ACTIVATION.md) — modele Gemini i włączenie AI.
- [OFFLINE_GENERATOR_AUDIT_20261110.md](docs/OFFLINE_GENERATOR_AUDIT_20261110.md) — audyt generatorów offline.
- [USER_GUIDE.md](docs/USER_GUIDE.md) — obsługa aplikacji z perspektywy użytkownika.
- [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) — diagnozowanie typowych problemów.
- [AGENTS.md](AGENTS.md) — instrukcje dla agentów AI i automatycznych zmian w repo.
- [CONTRIBUTING.md](CONTRIBUTING.md) — zasady zmian i pull requestów.
- [ROADMAP.md](ROADMAP.md) — dalszy plan rozwoju w pakietach.

## Zastrzeżenie

Stopień potwierdzenia parametrów różni się między konkursami. LEON ma obecnie profil treningowy (czas i punktacja nie wynikają z arkuszy). Aktualne parametry Olimpus 2026/27 (Matematyka i Logika) i punktacja testu OMJ zostały dodatkowo zweryfikowane w oficjalnych regulaminach, ale nadal powinny być wersjonowane per edycja zamiast traktowane jako niezmienne. Szczegóły i ograniczenia są opisane w [docs/CONTEST_MATRIX.md](docs/CONTEST_MATRIX.md).

MatKonkurs jest niezależnym narzędziem treningowym i nie jest oficjalną aplikacją organizatorów wymienionych konkursów. Nazwy konkursów służą do identyfikacji formatów treningowych. Aktualny regulamin, terminy, kategorie i zasady punktacji należy zawsze potwierdzić w oficjalnych materiałach organizatora.

## Zasady dotyczące materiałów konkursowych

MatKonkurs nie powinien przechowywać ani publikować kopii historycznych arkuszy lub pełnych treści zadań w repozytorium ani w Firestore, jeśli nie ma do tego wyraźnych praw. Import PDF ma służyć wyłącznie do wyprowadzenia abstrakcyjnego profilu potrzebnego generatorowi.

Kod parsera celowo odrzuca pola spoza dozwolonego schematu i nie przechowuje treści polecenia zadania.

## CI

Workflow `.github/workflows/android-ci.yml` uruchamia testy jednostkowe i debug build dla pull requestów do `main` oraz pushy do `main`.

Workflow `release - GitHub` (`.github/workflows/release-github.yml`) buduje podpisany APK na ręczne polecenie właściciela.

Jeżeli job kończy się bez żadnych wykonanych kroków, należy najpierw zweryfikować dostępność/limit runnera GitHub Actions zamiast traktować taki status jako błąd kompilacji. Od listopada 2026 Actions nie przydziela runnera (limit konta), dlatego testy uruchamia się lokalnie, a APK buduje skryptem `tools/deploy/build-android-apk.sh` (patrz [docs/DEPLOY.md](docs/DEPLOY.md)).

Testy reguł Firestore można uruchomić osobno przez emulator; instrukcja znajduje się w [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Wspólny kontrakt generatora — etap WP-06

W `shared/contracts/v1/generator-*.schema.json` przygotowywany jest wersjonowany kontrakt żądania i odpowiedzi generatora. `shared/generator-protocol.mjs` sprawdza zgodność payloadów, izolację aktywnego testu od klucza odpowiedzi, semantykę retry oraz tryb offline. Dokumentacja: `shared/GENERATOR_PROTOCOL_WP06.md`. Sam kontrakt nie jest jeszcze uruchomionym backendem ani działającą integracją Android/WWW; zadania te pozostają w ROADMAP.

## Status projektu

Projekt jest aktywnie rozwijany. Bieżące priorytety znajdują się w [ROADMAP.md](ROADMAP.md).

## Wersja WWW

Strona na żywo: **[matkonkurs-wvxq.web.app](https://matkonkurs-wvxq.web.app/)**. Źródło znajduje się w [`web/`](web/README.md) (Vite, PWA). Ma te same konkursy, katalogi szablonów i zasady punktacji offline co Android, a także opcjonalne generowanie AI, logowanie, profile uczniów, historię i wydruk/PDF. Wdrożenie na Firebase Hosting wykonuje właściciel ([docs/DEPLOY.md](docs/DEPLOY.md)). Serwerowy generator i ranking nadal czekają na bramki manualne opisane w [ROADMAP.md](ROADMAP.md).

## Licencja

Wszystkie prawa zastrzeżone — patrz [LICENSE](LICENSE). Widoczność repozytorium (publiczne/prywatne) nie zmienia tych warunków.

---

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/husk/husk-lockup-light.svg">
  <img src="brand/husk/husk-lockup-dark.svg" alt="huSk" width="120">
</picture>

Zrobione przez **huSk**
