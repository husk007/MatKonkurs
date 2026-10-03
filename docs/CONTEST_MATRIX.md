# Macierz konkursów z paczki Sources.zip

Stan analizy paczki: 28.09.2026. Uzupełniająca weryfikacja oficjalnych regulaminów: 03.10.2026. Przeanalizowano strukturę i tekst **445 PDF-ów** z dostarczonego `Sources.zip`; wszystkie pliki mają nagłówek PDF, a w obrębie paczki nie wykryto duplikatów SHA-256. Część plików to rozwiązania, klucze, statystyki, instrukcje lub materiały spoza klas 1–8. Liczby w tabeli pokrycia oznaczają pliki, nie liczbę niezależnych arkuszy dla ucznia. Trzy arkusze Puchacza z etapu 1 w 2026 r. są obrazami bez warstwy tekstowej; liczby zadań sprawdzono wizualnie i OCR.

Nie kopiujemy PDF-ów ani historycznych zadań do aplikacji, repozytorium czy Firestore. Materiał służy do wyprowadzenia abstrakcyjnych profili. Parametry należy wiązać z rokiem, klasą/kategorią i etapem; nie są uniwersalnym regulaminem przyszłych edycji.

## Pokrycie paczki

| Konkurs | Pliki PDF | Co obejmuje paczka | Ocena pokrycia |
| --- | ---: | --- | --- |
| Alfik | 110 | Arkusze SP z różnych lat, klucze, także gimnazjum i liceum | Dobre dla SP; odfiltrować poziomy spoza klas 1–8 |
| Kangur | 22 | Kategorie 2023–2025, ponadto plakaty i instrukcje | Dobre dla Żaczka, Malucha, Beniamina i Kadeta |
| LEON | 8 | Wiosna 2025, klasy 1–8 | Jeden sezon; punktacja wymaga potwierdzenia regulaminem |
| OMJ | 214 | Testy, zadania otwarte, rozwiązania i statystyki wielu edycji | Dobre dla formatu; różne epoki i dawne nazwy oddzielić |
| Puchacz Piotr | 91 | Klasy 1–3, trzy etapy, wiele lat do 2026 | Dobre; część arkuszy wymaga OCR i kontroli wizualnej |
| Olimpus | 0 | Brak w Sources.zip | Paczka nie daje podstaw do profilu; bieżące parametry zostały jednak niezależnie potwierdzone w oficjalnym regulaminie i archiwum Olimpus |

## Parametry potwierdzone w arkuszach

| Konkurs i wariant | Struktura z materiału | Wskazówki dla generatora |
| --- | --- | --- |
| Kangur: Żaczek, kl. 2 | W arkuszach 2023–2025: 21 zadań, 75 minut, trzy grupy po 7 zadań za 3/4/5 pkt, pięć opcji A–E. | Osobny blueprint dla kategorii; znaczący udział obrazów, układanek, tras i obserwacji. Każdy rysunek ma niezbędne, jednoznaczne dane. |
| Kangur: Maluch, kl. 3–4 | 24 zadania, 75 minut, trzy grupy po 8 zadań za 3/4/5 pkt, A–E. | Uwzględniać rotacje, figury i bryły, sprytne liczenie oraz wnioskowanie z diagramu. |
| Kangur: Beniamin/Kadet, kl. 5–8 | 30 zadań, 75 minut, trzy grupy po 10 zadań za 3/4/5 pkt, A–E. | Rozdzielić zakres 5–6 i 7–8. Zadania wieloetapowe mają wymagać nowego toku rozumowania, nie podmienionych liczb. |
| Alfik, kl. 1 | W arkuszu 2025: 21 zadań, 75 minut, sekcje 3/4/5 pkt, **cztery opcje A–D**. | Dokładnie trzy dystraktory i jedna prawidłowa opcja. Uwzględnić schematy, figury i proste relacje. |
| Alfik, kl. 2–8 | W 2025: kl. 2 — 24, kl. 3 — 27, kl. 4–8 — 30 zadań, 75 minut, sekcje 3/4/5 pkt, pięć opcji A–E. Wstęp arkusza podaje: jedna poprawna odpowiedź, brak 0, błąd −¼ wartości zadania. Inne roczniki nie zawsze mają tę samą liczbę pytań. | Liczba pytań i opcji musi zależeć od wersji profilu. Dystraktory mają odpowiadać konkretnym błędom, a punktacja być liczona deterministycznie. |
| LEON, kl. 1–8 | Wiosna 2025: arkusze z czterema polami odpowiedzi, około 25–29 numerowanych zadań według ekstrakcji; występują zadania z więcej niż jedną prawdziwą opcją. | Nie zakładać globalnie jednokrotnego wyboru. Typ i zestaw poprawnych opcji walidować per zadanie. Czas, liczba zadań i skala punktów w obecnym kodzie to **profil treningowy**, nie potwierdzony wzorzec oficjalny. |
| Puchacz Piotr, kl. 1–3, etapy 1–3 | 60 minut; zadania otwarte lub półotwarte, często z kilkoma podpunktami. Liczba i wagi zadań różnią się według roku/klasy/etapu. W 2026: etap 1 — 8/9/9 zadań (kl. 1/2/3); etap 2 — 9/8/10; etap 3 — 11/9/11. Wagi punktowe widoczne przy zadaniach (np. etap 2, kl. 2: 8 zadań, 43 pkt). | Model odpowiedzi powinien dopuszczać pola, sekwencje, figury i częściową punktację. Obecny kod uczciwie oznacza równą wagę 1 pkt jako **uproszczenie treningowe**. Nie mieszać etapów. |
| OMJ, stopień pierwszy: test | W arkuszach XXI i XXII edycji: 15 zadań, każde zawiera trzy niezależne stwierdzenia T/N, 75 minut. Aktualny regulamin potwierdza: 3 poprawne oceny = 1 pkt, 2 poprawne = 0,5 pkt, pozostałe = 0 pkt. | Weryfikować trzy wartości logiczne. Punktację wiązać z wersją/edycją regulaminu; obecny model 1/0,5/0 jest zgodny z aktualnym regulaminem sprawdzonym 03.10.2026. |
| OMJ, stopień pierwszy: część zadaniowa | W XXI edycji: 7 zadań otwartych, 100 minut; pełne rozwiązanie 3 pkt, istotny postęp 1 pkt; sama odpowiedź bez uzasadnienia 0. | Wymagać dowodu/toku rozumowania i rubryki. Generator ma sprawdzać poprawność zadania niezależnie od AI, w tym kontrprzykłady i warunki brzegowe. |
| OMJ, stopnie drugi i trzeci | W XXI edycji i aktualnych zasadach: po 5 zadań dowodowych, 180 minut. Aktualne zasady oceniania: 0/2/5/6 pkt za zadanie. | Nie przedstawiać ich jako tego samego trybu co test lub siedmiozadaniowa część pierwszego stopnia. Wymagają osobnych profili stopnia oraz wiarygodnej oceny toku rozumowania. |
| Olimpus | Brak arkusza w paczce. Oficjalny regulamin edycji 2026/27 potwierdza 26 pytań, 45 minut, cztery odpowiedzi A–D (1–4 poprawne), 104 pkt startowe, +1 za poprawną decyzję, −1 za błędną i 0 za brak odpowiedzi; poziomy SP: I–III, IV–VI, VII–VIII. | Obecny model struktury i punktacji jest zgodny z bieżącym regulaminem. Nadal trzeba go wersjonować per edycja i nie zakładać niezmienności przyszłych zasad. |

## Macierz mechanizmów, bez treści historycznych zadań

| Konkurs | Reprezentacje i rozumowanie | Warunek jakości |
| --- | --- | --- |
| Kangur | Bryły, układanki, drogi, położenie, porządek, kombinatoryka i niezmienniki | Obraz ma wnosić dane, a dystraktory mają reprezentować różne błędy, nie losowe liczby. |
| Alfik | Relacje liczbowe, zegar i kalendarz, jednostki, wiek, figury, ciągi i rachunki w kontekście | Zachować stopniowanie 3/4/5 pkt, zakres klasy i liczbę opcji właściwą klasie/rocznikowi. |
| LEON | Działania szkolne, porównania, liczby i cyfry, miary, geometria, zadania z treścią | Odróżniać jednokrotny i wielokrotny wybór na poziomie zadania. |
| Puchacz Piotr | Monety, wzory, wypełnianie tabel i równości, figury, zależności ukrytych wartości, podzielność | Wieloczęściowa rubryka, kontrola widoczności rysunków i etap właściwy dla klasy. |
| OMJ | Teoria liczb, geometria, algebra, kombinatoryka, dowodzenie i kontrprzykłady | Nie uznawać samego końcowego wyniku za pełne rozwiązanie; sprawdzać każde stwierdzenie T/N osobno. |

## Wymagania implementacyjne

1. Dane profilu wersjonować jako `contestId + edition + category/grade + stage + formatVersion`. Profilu z jednego rocznika nie stosować automatycznie jako oficjalnego w innym.
2. Blueprint musi określać liczbę zadań, bloki punktowe, typ odpowiedzi, reprezentację wizualną, mechanizm i trudność. Każdy konkurs ma osobną walidację struktury.
3. Punktacja należy do kodu i testów. Dla niepotwierdzonych regulaminem przypadków wyświetlać „profil treningowy”.
4. Generator tworzy nowe zadania. Odrzuca bliskie parafrazy i warianty zmieniające tylko liczby, imiona albo obrazek. Niezależny weryfikator ma rozwiązać zadanie bez podpowiedzianej odpowiedzi.
5. Wspólna baza Firestore przechowuje wyłącznie abstrakcyjne profile. Nie wysyła się PDF, pełnych poleceń, danych ucznia ani lokalnych nazw plików.
6. Testy regresji: liczba i bloki Kangura/Alfika, liczba opcji Alfika w klasie 1, tryby i punktacja OMJ, liczby Puchacza 2026 oraz różne typy odpowiedzi LEON.
7. Wizualny QA zadań na Androidzie i WWW jest konieczny dla diagramów, pól do uzupełniania i tabel.

## Rozbieżności i dalsza weryfikacja

- `ContestRegistry` już rozróżnia cztery opcje Alfika w klasie 1 oraz liczbę zadań Puchacza 2026. Zachować te poprawne ustawienia.
- `ContestRegistry` ma uproszczony profil LEON (20 pytań, 45 minut). LEON nadal oznaczać jako profil treningowy do czasu potwierdzenia pełnych zasad właściwej edycji.
- Olimpus nie występuje w `Sources.zip`, ale oficjalny regulamin i archiwum zweryfikowane 03.10.2026 potwierdzają bieżący model 26 pytań / 45 minut / A–D / 104 pkt startowe / +1/−1/0. Brakującym elementem jest wersjonowanie edycji, nie sama bieżąca punktacja.
- Punktacja testowej części OMJ w kodzie (1/0,5/0 za zadanie) jest zgodna z aktualnym regulaminem zweryfikowanym 03.10.2026. Nadal trzeba zapisać wersję/edycję reguł zamiast ogólnego `profileVersion`.
- Stopnie II i III OMJ są niezaimplementowane jako osobne profile, mimo że aktualne materiały potwierdzają 5 zadań, 180 minut i skalę 0/2/5/6. Ich automatyczna ocena zależy od wiarygodnego modułu oceny dowodów.
- Puchacz 2026 etap 1 jest skanem. Weryfikacja numeracji wymagała podglądu/OCR; szczegółowe proporcje umiejętności i punktacji należy audytować ręcznie.
- Oficjalne archiwum Olimpus zawiera testy i klucze m.in. z lat 2023/24–2025/26. Można użyć ich do dalszej kalibracji abstrakcyjnych profili, bez kopiowania treści zadań.

Źródła analizy: `Sources.zip` dostarczony przez użytkownika oraz uzupełniająca weryfikacja oficjalnych stron/regulaminów 03.10.2026: `https://www.olimpus.edu.pl/logika/regulamin`, `https://www.olimpus.edu.pl/logika/archiwum-testow`, `https://omj.edu.pl/uploads/attachments/regulamin.pdf` i `https://omj.edu.pl/o-olimpiadzie`. Paczka pozostaje poza repozytorium; dokument zawiera tylko wnioski zbiorcze.
