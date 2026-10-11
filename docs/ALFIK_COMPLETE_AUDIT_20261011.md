# Alfik — pełny audyt 110 dokumentów, odpowiedzi i grafiki (2026-10-11)

## Zakres

Ponownie zinwentaryzowano wszystkie 110 dostarczonych PDF-ów Alfika według SHA-256 i kanonicznej ścieżki prywatnego archiwum. Zbiór obejmuje 100 arkuszy z pytaniami / 2904 numerowane pozycje oraz 10 plików kluczy. Do matrycy treningowej klas 1-8 trafiają wyłącznie abstrakcyjne dane ze szkoły podstawowej; starsze gimnazjum i poziomy ponadpodstawowe pozostają oddzielną ewidencją.

Oryginalnych treści pytań ani obrazów historycznych nie umieszczono w app/, web/, Firestore ani publicznym kontrakcie. Prywatny manifest developerski zapisuje jedynie klasyfikację, kanoniczną ścieżkę i SHA. Binarne PDF-y pozostają w osobno dostarczonym prywatnym archiwum.

## Klucze odpowiedzi

Poprzedni audyt błędnie traktował plik klucza oznaczony 2021 jako możliwy klucz całej edycji listopadowej. Analiza tabeli i arkuszy potwierdziła, że ten PDF dotyczy lutowej edycji 2021 dla klas I-III. Brakujące odpowiedzi do listopada 2021 uzupełniono z oficjalnego raportu JERSZ dla konkursu z 24 listopada 2021.

Po tym rozdzieleniu developerowy indeks kluczy pokrywa 2904/2904 pozycji historycznych. Nie było potrzeby tworzenia modelowych odpowiedzi do historycznych pytań. Zachowano wyjątki źródłowe:
- pięć zadań anulowanych: 2016 GM2/16, 2016 SP2/30, 2018 SP2/26, 2018 SP4/16, 2025 LIC2-3-4/19;
- 2023 SP5/14 ma dwie zaakceptowane odpowiedzi: D i E.

Klucze historyczne służą wyłącznie do audytu i kalibracji. Nie są wysyłane do aktywnego klienta ani używane jako gotowy bank pytań.

## Pełny przegląd elementów wizualnych

Każdy z 100 arkuszy pytań został podzielony na numerowane zadania, a wszystkie strony sprawdzono pod kątem:
- jawnych odwołań do rysunku/diagramu/ilustracji;
- odpowiedzi reprezentowanych graficznie;
- obiektów rysunkowych i obrazów przecinających obszar konkretnego zadania.

Konserwatywny indeks potwierdził lub uznał za prawdopodobne 68 pozycji graficznych w całym korpusie, w tym 60 w arkuszach szkoły podstawowej. Najczęstsze wykryte motywy to diagramy, siatki/plansze, wielokąty, kostki, cięcia figur, cele, klocki, wzory i zegary. Starszy zestaw 285 szerokich flag visual-risk pozostaje w matrycy jako szersza siatka bezpieczeństwa; nie jest przedstawiany jako 285 ręcznie potwierdzonych rysunków.

## Generator v3

Wersja źródeł Alfika: `alfik-sources-2026-v3`.

Nie dodano kopii ilustracji historycznych. Zamiast tego 25 istniejących rodzin konstrukcyjnych może wytworzyć własny, deterministyczny `VisualSpec` z tych samych parametrów, z których powstaje treść i rozwiązanie. Obsługiwane reprezentacje obejmują siatki, oś liczbową, zegar, prostą figurę geometryczną, wykres słupkowy, tabelę i układ zapałek.

Pełny trening offline ma minimalny cel graficzny:
- klasy 1-3: co najmniej 3 zadania ze strukturalnym diagramem;
- klasy 4-8: co najmniej 2.

Krótsze treningi skalują ten cel proporcjonalnie. Wybór nadal respektuje tier punktowy, profil klasy, brak powtórzeń rodzin i pamięć ostatnich arkuszy. Nie resetuje się dotychczasowej historii rodzin.

## AI

Android i WWW mogą teraz przyjąć od modelu wyłącznie strukturalny obiekt `visual`. Dozwolone typy są ograniczone do znanego schematu; surowe SVG, HTML, URL i obrazy binarne z modelu są odrzucane. Niezależne wywołanie weryfikujące otrzymuje publiczną treść pytania razem ze strukturalnym diagramem, więc nie zatwierdza zadania wymagającego grafiki, której nie widziało.

Matryca AI otrzymuje `visualTargetFull` oraz istniejące abstrakcyjne sygnały źródłowe, ale nie historyczne obrazki i klucze.

## Powierzchnie klienta

- Android ekran testu już renderował `VisualSpec`; Alfik offline i AI mogą teraz rzeczywiście je dostarczać.
- Android podgląd Compose drukowania renderuje `VisualSpec`.
- Android HTML używany przez systemowe Drukuj / Zapisz jako PDF został podłączony do bezpiecznego generatora HTML dla diagramów.
- WWW renderuje diagram na ekranie pytania i wyniku oraz w arkuszu drukowanym.
- Klucz odpowiedzi i rozwiązanie pozostają ukryte podczas aktywnego testu.

## Ewidencja prywatna na GitHub

`tools/source-importer/private/alfik-manifest.v1.json` opisuje dokładnie 110 źródeł według kanonicznej ścieżki i SHA. Folder `tools/source-importer/private/alfik/` zawiera przenośne skrypty odtwarzające pełny indeks odpowiedzi i wizualny z prywatnego uporządkowanego katalogu oraz kompaktowe podsumowania. Nie jest to runtime aplikacji.

## Weryfikacja

Rzeczywiście wykonano lokalnie:
- ponowne zbudowanie indeksu odpowiedzi: 100 arkuszy, 2904/2904 pozycji, 0 braków;
- zachowanie 5 anulowanych pozycji i 1 pozycji z dwiema zaakceptowanymi literami;
- ponowny pełny skan wizualny 100 arkuszy: 68 konserwatywnych kandydatów, 60 SP;
- 10 JVM checks produkcyjnego `AlfikCore` po zmianie v3;
- 16 istniejących testów Node generatora Alfika + 3 nowe testy kontraktu grafik;
- testy 25 nasion pełnego arkusza dla każdej klasy potwierdzające minimalny cel grafik i brak duplikacji rodzin;
- kompilację `AlfikVisualFactory` razem z produkcyjnym `AlfikCore` przeciw jawnym modelowym doubles.

Nie wykonano nowego pełnego Gradle builda Androida, rzeczywistych wywołań Gemini ani testu na fizycznym telefonie. GitHub Actions nie jest uruchamiany ręcznie zgodnie z AGENTS.md. Te elementy pozostają MANUAL przed publikacją nowego APK/WWW.
