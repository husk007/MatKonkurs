# Macierz konkursów z paczki Sources.zip

Stan analizy paczki: 28.09.2026. Uzupełniająca weryfikacja oficjalnych regulaminów: 03.10.2026. Parametry profili aplikacji zaktualizowane 11.11.2026 (Olimpus jesień/zima, Logika, LEON, Puchacz) oraz 04.12.2026 (Fenek). Przeanalizowano strukturę i tekst **445 PDF-ów** z dostarczonego `Sources.zip`; wszystkie pliki mają nagłówek PDF, a w obrębie paczki nie wykryto duplikatów SHA-256. Część plików to rozwiązania, klucze, statystyki, instrukcje lub materiały spoza klas 1–8. Liczby w tabeli pokrycia oznaczają pliki, nie liczbę niezależnych arkuszy dla ucznia. Trzy arkusze Puchacza z etapu 1 w 2026 r. są obrazami bez warstwy tekstowej; liczby zadań sprawdzono wizualnie i OCR.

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
| Fenek | 0 | Brak w Sources.zip | Paczka nie daje podstaw do profilu; parametry potwierdzone w publicznie opisanym formacie i regulaminie organizatora (2026/27) |

## Parametry potwierdzone w arkuszach

| Konkurs i wariant | Struktura z materiału | Wskazówki dla generatora |
| --- | --- | --- |
| Kangur: Żaczek, kl. 2 | W arkuszach 2023–2025: 21 zadań, 75 minut, trzy grupy po 7 zadań za 3/4/5 pkt, pięć opcji A–E. | Osobny blueprint dla kategorii; znaczący udział obrazów, układanek, tras i obserwacji. Każdy rysunek ma niezbędne, jednoznaczne dane. |
| Kangur: Maluch, kl. 3–4 | 24 zadania, 75 minut, trzy grupy po 8 zadań za 3/4/5 pkt, A–E. | Uwzględniać rotacje, figury i bryły, sprytne liczenie oraz wnioskowanie z diagramu. |
| Kangur: Beniamin/Kadet, kl. 5–8 | 30 zadań, 75 minut, trzy grupy po 10 zadań za 3/4/5 pkt, A–E. | Rozdzielić zakres 5–6 i 7–8. Zadania wieloetapowe mają wymagać nowego toku rozumowania, nie podmienionych liczb. |
| Alfik, kl. 1 | W arkuszu 2025: 21 zadań, 75 minut, sekcje 3/4/5 pkt, **cztery opcje A–D**. | Dokładnie trzy dystraktory i jedna prawidłowa opcja. Uwzględnić schematy, figury i proste relacje. |
| Alfik, kl. 2–8 | W 2025: kl. 2 — 24, kl. 3 — 27, kl. 4–8 — 30 zadań, 75 minut, sekcje 3/4/5 pkt, pięć opcji A–E. Wstęp arkusza podaje: jedna poprawna odpowiedź, brak 0, błąd −¼ wartości zadania. Inne roczniki nie zawsze mają tę samą liczbę pytań. | Liczba pytań i opcji musi zależeć od wersji profilu. Dystraktory mają odpowiadać konkretnym błędom, a punktacja być liczona deterministycznie. |
| LEON, kl. 1–8 | Wiosna 2025: arkusze z czterema polami odpowiedzi, 25/25/26/25/29/29/29/29 zadań (kl. 1–8); występują zadania z więcej niż jedną prawdziwą opcją. Regulamin 2026/27 dopuszcza także zadania otwarte i za 2 pkt. | Profil aplikacji: zadania A–D (jedna lub kilka poprawnych) po 1 pkt + 3 ostatnie zadania otwarte (liczba) po 2 pkt. 45 minut to **ustawienie treningowe** — PDF nie podaje czasu ani kompletnej punktacji. |
| Puchacz Piotr, kl. 1–3, etapy 1–3 | 60 minut; zadania otwarte lub półotwarte, często z kilkoma podpunktami. Liczba i wagi zadań różnią się według roku/klasy/etapu. W 2026: etap 1 — 8/9/9 zadań (kl. 1/2/3); etap 2 — 9/8/10; etap 3 — 11/9/11. Wagi punktowe widoczne przy zadaniach (np. etap 2, kl. 2: 8 zadań, 43 pkt). | Profil aplikacji (`puchacz.v1.json`): 60 minut, liczba zadań z harmonogramu 2026, odpowiedź liczbowa, punkty zadań 2–12 jak w archiwum; ocena automatyczna, bez częściowej punktacji podpunktów. Nie mieszać etapów. |
| OMJ, stopień pierwszy: test | W arkuszach XXI i XXII edycji: 15 zadań, każde zawiera trzy niezależne stwierdzenia T/N, 75 minut. Aktualny regulamin potwierdza: 3 poprawne oceny = 1 pkt, 2 poprawne = 0,5 pkt, pozostałe = 0 pkt. | Weryfikować trzy wartości logiczne. Punktację wiązać z wersją/edycją regulaminu; obecny model 1/0,5/0 jest zgodny z aktualnym regulaminem sprawdzonym 03.10.2026. |
| OMJ, stopień pierwszy: część zadaniowa | W XXI edycji: 7 zadań otwartych, 100 minut; pełne rozwiązanie 3 pkt, istotny postęp 1 pkt; sama odpowiedź bez uzasadnienia 0. | Wymagać dowodu/toku rozumowania i rubryki. Generator ma sprawdzać poprawność zadania niezależnie od AI, w tym kontrprzykłady i warunki brzegowe. |
| OMJ, stopnie drugi i trzeci | W XXI edycji i aktualnych zasadach: po 5 zadań dowodowych, 180 minut. Aktualne zasady oceniania: 0/2/5/6 pkt za zadanie. | Nie przedstawiać ich jako tego samego trybu co test lub siedmiozadaniowa część pierwszego stopnia. Wymagają osobnych profili stopnia oraz wiarygodnej oceny toku rozumowania. |
| Olimpus – Matematyka, sesja jesienna, kl. 4–8 | Brak arkusza w paczce; profil z oficjalnej instrukcji 2026 i archiwum Olimpus. 30 pytań, 80 minut, cztery niezależne decyzje A–D na pytanie (poprawna może być żadna, jedna, kilka lub wszystkie), 120 pkt startowych, +1/−1 za decyzję, 0 za pominięte pytanie (wynik 0–240). | Wersjonować per edycja (`OlimpusCore.VERSION`); nie zakładać niezmienności przyszłych zasad. |
| Olimpus – Matematyka, sesja zimowa, kl. 4–8 | Regulamin 2026/27: 30 pytań jednokrotnego wyboru A–D, 80 minut, 30 pkt startowych, +1 za poprawną, −1 za błędną, 0 za brak (wynik 0–60). | Osobny model punktacji `olimpus_winter`; etap wybierany w formularzu (Android i WWW). |
| Olimpus – Logika (Olimpiada Zadań Logicznych), kl. 1–8 | Regulamin 2026/27: poziomy I (kl. 1–3), II (kl. 4–6), III (kl. 7–8); 26 pytań, 45 minut, cztery odpowiedzi A–D, poprawne jedna–cztery, 104 pkt startowych, +1/−1 za decyzję, 0 za pominięte pytanie (maks. 208). | Osobny konkurs `logika` z własnym katalogiem `shared/generation/logika.v1.json` (rycerze i kłamcy, szufladki, ciągi, ważenie, kolejność). |
| Fenek, kl. 1–4 | Brak arkuszy w paczce; profil z publicznie opisanego formatu i regulaminu organizatora 2026/27: 24 zadania zamknięte, 45 minut, cztery odpowiedzi A–D. Większość zadań ma jedną poprawną odpowiedź; część poleceń każe zaznaczyć wszystkie poprawne opcje (może ich być zero, jedna, kilka albo wszystkie cztery). Punkt za zadanie tylko przy wyborze wyłącznie poprawnych opcji; brak kar za błąd, 0 pkt startowych, maks. 24. | Osobny konkurs `fenek` z własnym katalogiem `shared/generation/fenek.v1.json` (48 autorskich konstrukcji, kumulatywna pula według klasy: 24/32/40/48 dla kl. 1–4). Na Androidzie i WWW renderowany jednolicie jako wybór wielokrotny (`multiple_choice`/`multi`), zgodnie z konwencją już stosowaną przez LEON/Olimpus/Logikę niezależnie od liczby poprawnych opcji. |

## Macierz mechanizmów, bez treści historycznych zadań

| Konkurs | Reprezentacje i rozumowanie | Warunek jakości |
| --- | --- | --- |
| Kangur | Bryły, układanki, drogi, położenie, porządek, kombinatoryka i niezmienniki | Obraz ma wnosić dane, a dystraktory mają reprezentować różne błędy, nie losowe liczby. |
| Alfik | Relacje liczbowe, zegar i kalendarz, jednostki, wiek, figury, ciągi i rachunki w kontekście | Zachować stopniowanie 3/4/5 pkt, zakres klasy i liczbę opcji właściwą klasie/rocznikowi. |
| LEON | Działania szkolne, porównania, liczby i cyfry, miary, geometria, zadania z treścią | Odróżniać jednokrotny i wielokrotny wybór na poziomie zadania. |
| Puchacz Piotr | Monety, wzory, wypełnianie tabel i równości, figury, zależności ukrytych wartości, podzielność | Wieloczęściowa rubryka, kontrola widoczności rysunków i etap właściwy dla klasy. |
| OMJ | Teoria liczb, geometria, algebra, kombinatoryka, dowodzenie i kontrprzykłady | Nie uznawać samego końcowego wyniku za pełne rozwiązanie; sprawdzać każde stwierdzenie T/N osobno. |
| Fenek | Działania i zadania tekstowe, czas/kalendarz/jednostki, geometria i figury, liczby/podzielność/cyfry rzymskie | Rozróżniać zadania jednoznaczne (jedna poprawna odpowiedź wśród czterech zbliżonych liczb) od zadań „zaznacz wszystkie poprawne"; punktacja podzbiorowa nie przyznaje punktu za wybór zawierający choćby jedną niepoprawną opcję. |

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
- Profil LEON (`ContestProfile.getLeonProfile`) ma liczbę zadań z arkuszy 2025 i 3 zadania otwarte za 2 pkt; czas 45 minut i punktacja pozostają profilem treningowym do czasu potwierdzenia pełnych zasad właściwej edycji.
- Olimpus nie występuje w `Sources.zip`. Wcześniejsza wersja tego dokumentu przypisywała matematyce Olimpus parametry Olimpiady Zadań Logicznych (26 pytań / 45 minut / 104 pkt); to są parametry konkursu **Logika**, obsługiwanego teraz osobno. Matematyka Olimpus: sesja jesienna 30 pytań / 80 minut / 120 pkt startowych (A–D, wiele poprawnych), sesja zimowa 30 pytań / 80 minut / 30 pkt (jednokrotny wybór).
- Punktacja testowej części OMJ w kodzie (1/0,5/0 za zadanie) jest zgodna z aktualnym regulaminem zweryfikowanym 03.10.2026. Nadal trzeba zapisać wersję/edycję reguł zamiast ogólnego `profileVersion`.
- Stopnie II i III OMJ są niezaimplementowane jako osobne profile, mimo że aktualne materiały potwierdzają 5 zadań, 180 minut i skalę 0/2/5/6. Ich automatyczna ocena zależy od wiarygodnego modułu oceny dowodów.
- Puchacz 2026 etap 1 jest skanem. Weryfikacja numeracji wymagała podglądu/OCR; szczegółowe proporcje umiejętności i punktacji należy audytować ręcznie.
- Oficjalne archiwum Olimpus zawiera testy i klucze m.in. z lat 2023/24–2025/26. Można użyć ich do dalszej kalibracji abstrakcyjnych profili, bez kopiowania treści zadań.
- Fenek nie występuje w `Sources.zip` i nie ma lokalnych PDF-ów referencyjnych; profil (24 zadania, 45 minut, A–D, punktacja podzbiorowa) pochodzi z publicznie opisanego formatu i regulaminu organizatora 2026/27. Jak Olimpus/LEON/Logika, katalog `fenek.v1.json` zawiera wyłącznie autorskie konstrukcje, bez kopiowania pytań z arkuszy.

Źródła analizy: `Sources.zip` dostarczony przez użytkownika oraz uzupełniająca weryfikacja oficjalnych stron/regulaminów 03.10.2026: `https://www.olimpus.edu.pl/logika/regulamin`, `https://www.olimpus.edu.pl/logika/archiwum-testow`, `https://omj.edu.pl/uploads/attachments/regulamin.pdf` i `https://omj.edu.pl/o-olimpiadzie`; oraz 04.12.2026 dla Fenka: `https://fenek-konkursy.pl`. Paczka pozostaje poza repozytorium; dokument zawiera tylko wnioski zbiorcze.
