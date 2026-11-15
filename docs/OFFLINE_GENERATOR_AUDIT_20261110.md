# Audyt generatorów offline względem archiwów konkursów (2026-11-10)

> **Stan po audycie (2026-11-11):** wszystkie wady z sekcji 3 zostały naprawione w PR #368–#388 (rodziny
> dopasowane do klas 3–8, OMJ z nieprzewidywalnym kluczem, Puchacz w formacie archiwum, rotacja zamiast limitu
> arkuszy, odmiana liczebników, czytelne treści i wierne grafiki). Dokument opisuje stan z dnia audytu; liczby
> szablonów są teraz wyższe — aktualne zestawienie w `README.md` („Generator offline”).

Zakres: banki offline WWW (`web/src/*-core.js`, `questions.js`) i Androida (`OfflineQuestionBank`, katalogi
`shared/generation/*.v1.json` — te same pliki czytają obie platformy, Android z `app/src/main/resources`).
Metoda: masowe generowanie pełnych arkuszy (WWW: 40–80 ziaren na konkurs/klasę/etap; Android: test JUnit
z prawdziwym `DeterministicScorer`), ręczna weryfikacja matematyczna jednego egzemplarza **każdego** z 387
szablonów WWW, automatyczne przeliczenie 23 623 działań z treści i wyjaśnień, porównanie z profilami archiwów
oraz z oficjalnymi stronami konkursów (Kangur, Alfik/jersz.pl, OMJ; LEON i Olimpus blokują pobieranie — 403
serwera, Puchacz — 502).

## 1. Pochodzenie danych — potwierdzone

- **Kangur:** 12/12 oficjalnych arkuszy 2023–2025 (Żaczek, Maluch, Beniamin, Kadet) z kangur-mat.pl ma SHA-256
  identyczne z `kangur.v1.json`. Regulamin: 75 min, 21/24/30 zadań, bloki 3/4/5 pkt, start = liczba zadań,
  5 odpowiedzi, kara 25% — **zgodne** z aplikacją. Na stronie są już odpowiedzi 2026; arkuszy 2026 brak w archiwum.
- **Alfik:** 16/16 sprawdzonych PDF (2022–2025, w tym klucz 2025) z jersz.pl ma SHA-256 obecne w `alfik.v1.json`.
- **OMJ:** aktualny test 22. edycji z omj.edu.pl = `currentProfiles.test.sourceSha256`; 15 zadań × 3 stwierdzenia
  T/N, 75 min — zgodne.

## 2. Parametry arkuszy — zgodne z archiwami

Na obu platformach liczba zadań, opcji, czas, punkty startowe i bloki punktowe Alfika (8 klas), Kangura
(4 kategorie), LEON (8 klas), Olimpusa (5 klas, start 120, max 240) i OMJ (test 15 × 1 pkt, otwarte 7 × 3 pkt)
odpowiadają profilom archiwów. Klucze: poprawne odpowiedzi dają maksimum, pusty arkusz daje punkty startowe,
brak duplikatów opcji i zadań w arkuszu, rozkład liter A–E zrównoważony.

## 3. Wady (od najpoważniejszej)

1. **[P0, naprawione]** `olimpus:capacity-jars`: odpowiedzią była liczba pojemników zamiast `total : pojemniki`
   (np. „8 l do 4 pojemników → 4”), poprawnej odpowiedzi nie było wśród opcji. Poprawka `ans=a` w obu kopiach
   katalogu; testy `web/src/offline-arithmetic-consistency.test.js` (ogólny, wszystkie konkursy) i
   `OlimpusCapacityJarsKeyTest.kt`. Pozostałe 386 szablonów matematycznie poprawnych.
2. **Dopasowanie do klasy.** Banki są zdominowane przez zadania z klas 1–2, skalowane tylko liczbami:
   LEON — 52/60 rodzin na poziomie kl. 1 (kl. 8 dostaje m.in. „10+10+10”, „połowa 14”, nogi ptaków, a archiwum
   kl. 8 to geometria 7, ułamki/procenty 6, algebra 4); Kangur Kadet — 48/60 rodzin z Żaczka; Alfik kl. 4–8 —
   36/60 rodzin wspólnych z kl. 1–2 (także w bloku 3 pkt kl. 8). Parametry się zgadzają, poziom treści nie.
3. **OMJ test — przewidywalny klucz.** Stwierdzenia to 12 szablonów „Wynik jest podzielny przez #…”; na 3000
   zadań: TNT 70%, TTT 14%, NNT 10%, NTT 6%, c) = T w 99,97%. Strategia „zawsze TNT” daje ~0,82 pkt/zadanie
   (~12/15). Oficjalny test 22: 50% T, różne wzory (w tym NNN), stwierdzenia to twierdzenia matematyczne.
4. **Puchacz.** Archiwum (kl. 3, etapy 1–3) ma zadania o 2–9 pkt; WWW daje test 4-opcyjny po 1 pkt, Android
   zadania otwarte po 1 pkt — platformy niespójne i żadna nie odtwarza punktacji. Kl. 1–2 nie mają źródeł.
   Bank nie śledzi nowości (WWW wydaje bez końca, powtarzając konstrukcje).
5. **Android offline wymaga AI do oceny.** Puchacz (wszystkie zadania) i „OMJ zadania otwarte” są
   `open_reasoning`; ich ocena idzie przez `DescriptiveAnswerReviewer` (Firebase AI) — bez sieci lub Firebase
   arkusza nie da się ocenić.
6. **LEON — format wyboru.** Archiwum miesza jedno- i wielokrotny wybór; offline zawsze dokładnie jedna poprawna
   odpowiedź przy instrukcji „zaznacz wszystkie poprawne”.
7. **Odmiana liczebników** (wszystkie konkursy, obie platformy): szablony mają stałą formę rzeczownika, np.
   „4 wierszy i 4 kolumn”, „Wyjęto 3 pól”, „jest 2 czerwonych klocków”, „3 dziesiątek”, „1 małych żetonów”,
   „Są 6 pudełka”, „Ile kosztuje 3 takich zeszytów”, „102 kredek”, „za 1 lata”.
8. **Dystraktory** to głównie odpowiedź ±1/±2 — przy dużych wynikach odpowiedź da się odgadnąć bez liczenia
   (np. 2880 wśród 2878–2882; 360° wśród 358–362). Pojedyncze nielogiczne opcje (stacja 0, 0 zł).
9. **Pojemność banków:** 2 świeże pełne arkusze na kategorię (Alfik, Kangur, LEON, Olimpus), 4 dla OMJ — potem
   jawna odmowa (zgodnie z polityką, bez kosmetycznych powtórek).
10. Drobne: błędne wyjaśnienie `omj-test:nt-remainder` („33 = 14·2+5”), otwarte znane: LEON kl. 1 ma na Androidzie
    2 zadania z grafiką przy celu ≥ 3 (`SourceVisualCoverageTest`).

## 4. Rekomendowana kolejność prac

1. Odmiana liczebników: pomocnik form (1 / 2–4 / 5+) w silniku szablonów obu platform i oznaczenie rzeczowników
   w katalogach.
2. OMJ: stwierdzenia jako twierdzenia o sytuacji z kontrolą rozkładu T/N (pozycja i wzór), test rozkładu.
3. Rozszerzenie banków LEON (kl. 4–8), Kangur (Beniamin/Kadet) i Alfik (kl. 4–8) o rodziny zgodne z tematami
   archiwów; filtr minimalnej klasy dla bloków 3 pkt.
4. Puchacz: jeden format na obu platformach z punktacją z archiwum i oceną deterministyczną offline.
5. Dystraktory oparte na typowych błędach zamiast ±1/±2.

Dowody: `node tools/run-offline-tests.mjs` 8/8, `web npm run check:local` 615/615 + build,
`gradle :app:testDebugUnitTest` 152/153 (jedyna porażka — punkt 10). Pełnych treści historycznych zadań nie
kopiowano do repozytorium.

## 5. Uzupełnienie: prywatne repozytorium `husk007/MatKonkurs-sources` (2026-11-10)

Właściciel dodał prywatne repo z 445 PDF (Alfik, Kangur, LEON, OMJ, Puchacz Piotr; bez Olimpusa). Porównanie
SHA-256 z katalogami w `shared/generation`: Alfik 110/110, Kangur 22/22, LEON 8/8, OMJ 214/214 — **identyczne**
z archiwum, z którego zbudowano generatory. Nowe są wyłącznie arkusze **Puchacza: 88 plików, klasy 1–3,
lata 2016–2026** (dotąd w katalogu były tylko 3 arkusze kl. 3 z 2026). Plik `regulamin_matematyka-obiektywnie…`
dotyczy innego konkursu MathRiders (fotograficznego) i nie opisuje zasad Puchacza.

Cechy archiwum Puchacza (87 arkuszy z warstwą tekstową, po 29 na klasę; 3 bez tekstu):

| | kl. 1 | kl. 2 | kl. 3 |
| --- | --- | --- | --- |
| Czas | 60 min | 60 min | 60 min |
| Zadań w arkuszu | 7–11 (śr. 8,5) | do 12 (śr. 9,1) | 8–12 (śr. 10,2) |
| Punkty za zadanie | 2–12 | 2–12 | 2–12 |
| Suma punktów | 33–59 | 41–60 | 46–68 |

Zadanie to blok kilku pozycji do uzupełnienia (punkty = liczba pozycji): obliczenia/wpisywanie (prawie każdy
arkusz), zegar i czas, pieniądze, pokoloruj/dorysuj, prawda/fałsz, połącz; w kl. 3 także ułamki (16/29 arkuszy)
i liczby rzymskie (13/29). Wniosek dla punktu 3.4: czas i liczba zadań offline są zgodne, ale forma (1 pozycja
po 1 pkt; WWW wybór A–D) i zakres tematów kl. 3 (brak ułamków i liczb rzymskich) nie odpowiadają archiwum;
zadania rysunkowe wymagają odrębnej, deterministycznej formy (np. wybór/wskazanie) albo pominięcia z adnotacją.
Pełnych treści zadań nie kopiowano do repozytorium aplikacji.

## 6. Uzupełnienie: regulaminy 2026/27 i pełne archiwum Olimpusa (aktualizacja `MatKonkurs-sources`)

Repozytorium ma teraz 645 plików, w tym 12 regulaminów, 129 PDF Olimpusa (2023/24–2025/26, sesje jesienna,
zimowa i wiosenna, SP 4–8 i LO 1–4, **z kluczami**), Olimpus Logika (24) i Olimpusek (6). Sumy SHA-256: Alfik,
Kangur, LEON i dotychczasowe 10 arkuszy Olimpusa zgodne z katalogami; nowe: Olimpus 119, Logika 24,
Olimpusek 6, OMJ 3, Puchacz 88.

Weryfikacja parametrów aplikacji z regulaminami:

| Konkurs | Regulamin | Aplikacja |
| --- | --- | --- |
| Kangur 2026 | 75 min; 21/24/30 zadań, bloki 3/4/5, start = liczba zadań, A–E, kara 25% | zgodna |
| Alfik 2026/27 (SP) | jednokrotny wybór; 21/24/27/30 pytań, bloki 3/4/5; kl. 1 A–D, pozostałe A–E; start = liczba pytań; kara 1/4; 75 min | zgodna |
| Olimpus jesień/wiosna | 30 pytań, 80 min, A–D, 0–4 poprawnych, start 4·30 = 120, ±1 za decyzję, wstrzymanie 0 | zgodna |
| Olimpus zima | **jednokrotny wybór**, 30 pytań, 80 min | sesji brak w aplikacji |
| OMJ 2026/27 | test 15 zadań/75 min (3 trafne = 1 pkt), część otwarta 7 zadań/100 min | zgodna |
| LEON 2026/27 | **45 min potwierdzone**; zadania zamknięte i/lub otwarte; 1 pkt, **niektóre za 2 pkt** | 45 min zgodne; brak zadań za 2 pkt i otwartych |
| Puchacz 2025/26 | zakres tematów wg klas; **klucze odpowiedzi niejawne** (nie są publikowane) | czas/liczba zadań zgodne (§5) |

Klucze Olimpusa (zamalowane na czerwono kółka; zliczone automatycznie, kontrola na sesji zimowej: 17/18 kluczy
dokładnie 30 zaznaczeń, 1 × 31): średnio **1,72** poprawnej odpowiedzi na pytanie jesienią i **1,77** wiosną
(SP). Generator offline: **1,83**, rozkład 0/1/2/3/4 poprawnych = 2,3/45,5/23,8/23,4/5,0 % — zbliżony do
oryginału. Do rozważenia: sesja zimowa (jednokrotny wybór), Olimpusek (kl. 1–3; arkusz „zintegrowany” —
nie wyłącznie matematyka) i Logika (26 zadań, 4 poziomy) jako nowe profile.

## 7. Realizacja zaleceń

| # | Zalecenie | Stan |
|---|---|---|
| 2 (LEON) | Rodziny dla kl. 4–8 | **Zrobione.** 50 nowych rodzin (kl. 4: 15, kl. 5: 11, kl. 6: 16, kl. 7: 6, kl. 8: 2) — m.in. procenty, NWW, kąty, objętość, prędkość, skala, równania, liczby całkowite, pola figur, proporcje, średnia, wielokąty, ciąg arytmetyczny, Pitagoras. Kl. 1–3 bez zmian. Udział rodzin z kl. ≥ 4 w pełnym arkuszu: kl. 4 ≈ 44%, kl. 5 ≈ 60%, kl. 6 ≈ 89%, kl. 7–8 ≈ 93–94% (wcześniej kl. 8: 4 z 60). Każda odpowiedź sprawdzona niezależnym wzorem (217 tys. losowań; `web/src/leon-grade-fit.test.js`, `LeonCatalogTest.kt`). |
| 9 | Pojemność banków | **Zrobione.** Zamiast odmowy po 2 arkuszach (OMJ: 4) — rotacja: nowy arkusz zawsze omija poprzedni i tyle wcześniejszych, ile pozwala bank; liczby losowane od nowa. WWW (`offline-rotation.js`) i Android (`OfflineRotation`). Test masowy: każdy konkurs × klasa × etap (43 kombinacje), 25 arkuszy z rzędu w WWW i 15 na Androidzie — poprawne opcje i klucze, arytmetyka wyjaśnień, brak powtórek z poprzedniego arkusza (`offline-mass-generation.test.js`, `OfflineMassGenerationTest.kt`). |
| 10 | LEON kl. 1 — grafiki na Androidzie | **Naprawione.** `elapsed-minutes` podaje godzinę (9:MM), więc obie platformy rysują zegar; `SourceVisualCoverageTest` przechodzi (Gradle bez błędów). |
| 2 (Kangur) | Rodziny dla Beniamina i Kadeta | **Zrobione.** 48 nowych rodzin (Beniamin kl. 5+: 24, Kadet kl. 7+: 24; po 8 na 3/4/5 pkt) — m.in. kąty, bryły, procenty składane, Pitagoras, równania, kombinatoryka, rycerze i kłamcy, reszty z dzielenia. Udział rodzin kl. ≥ 5 w arkuszu: ok. 70% (Beniamin), 73% (Kadet, w tym 28% kl. ≥ 7); reszta to zadania obrazkowe potrzebne do celu grafik. Testy: `web/src/kangur-grade-fit.test.js`. |
| 2 (Alfik) | Rodziny dla kl. 4–8 | **Zrobione.** 48 nowych rodzin (kl. 4–6: 24, kl. 7–8: 24; po 8 na 3/4/5 pkt). Wspólnych rodzin z kl. 1–3 w puli kl. 4–8 zostało 12 z 60 (wcześniej 36), wybrane spośród zadań obrazkowych i trudniejszych; w arkuszu ≥ 18 z 30 zadań to rodziny przypisane do wieku. Testy: `web/src/alfik-grade-fit.test.js`. |
| 3 | OMJ — przewidywalny klucz T/N | **Zrobione.** Każdy z 8 wzorów (TTT…NNN) ma ok. 12,5%, każda pozycja ≈ 50% T; stwierdzenia losowane z 10 rodzajów własności wyniku (równość, porównania, parzystość, podzielność, reszta, suma cyfr, liczba pierwsza, kwadrat). Strategia „stały wzór” daje ≈ 1/8 pełnych trafień zamiast ~70%. Prawdziwość każdego zdania sprawdza niezależny parser (`web/src/omj-tn-key.test.js`, `OMJTrueFalseKeyTest.kt`). |
| 10 (OMJ) | Wyjaśnienie `nt-remainder` | **Naprawione:** reszta zawsze mniejsza od dzielnika („{n} = {a} · {b} + r, r < {b}”). |
| 7 | Odmiana liczebników | **Zrobione.** Poprawiono ~75 szablonów we wszystkich katalogach (Kangur, Alfik, LEON, OMJ, Olimpus) oraz w Puchaczu na obu platformach. Nowy znacznik `{~n|jest|są|jest}` (forma bez liczby) we wszystkich silnikach uzgadnia czasowniki. Test sprawdzający (wspólny słownik `shared/generation/numeral-lexicon.json`, z regułami dopełniacza i miejscownika) przegląda wygenerowane arkusze każdego konkursu: `numeral-agreement.test.js`, `NumeralAgreementTest.kt`. |
| 4, 5 (Puchacz) | Format archiwum, ocena bez AI | **Zrobione.** Wspólny `shared/generation/puchacz.v1.json`: 60 min, odpowiedź liczbowa, punkty zadań 2–12 według etapu i klasy (sumy 36–67). Obie platformy: typ `numeric`, ocena deterministyczna offline (Android nie wymaga już AI). Kl. 3: każdy pełny arkusz ma ułamki i liczby rzymskie (nowe szablony WWW `fraction-of`, `roman-number`). Android: dystraktory po obu stronach wyniku (wcześniej poprawna była zawsze najmniejsza). Testy: `puchacz-format.test.js`, `PuchaczFormatTest.kt`. |
| §6 (Olimpus zima) | Sesja zimowa | **Zrobione.** Regulamin 2026/27: 30 pytań jednokrotnego wyboru A–D, 80 min, start 30 pkt, +1/−1/0 (zakres 0–60). WWW: sesja `zima` (wybór „Sesja” w formularzu), Android: „Sesja zimowa” na ekranie głównym, model `olimpus_winter`. Treści z banku Olimpusa danej klasy, opcje liczbowe po obu stronach wyniku, klucz w różnych pozycjach. Testy: `olimpus-winter.test.js`, `OlimpusWinterTest.kt`, testy masowe obejmują zimę. |
| §6 (Logika) | Olimpus Logika | **Zrobione.** Nowy konkurs `logika` (WWW i Android): kl. 1–8 w 3 poziomach, 26 pytań, 45 min, 4 stwierdzenia A–D z 1–4 prawdziwymi (każdy niepusty wzór równie prawdopodobny), start 104, ±1 za decyzję, maks. 208 — wg regulaminu 2026/27. Bank 48 autorskich zadań logicznych (rycerze i kłamcy, szufladki, ważenie, ciągi, kolejność, kalendarz, zegar), wspólny `shared/generation/logika.v1.json`; arkusz preferuje poziom ucznia i omija poprzedni arkusz, gdy bank pozwala. Testy: `logika.test.js`, `LogikaTest.kt`, testy masowe i odmiany. |
| §6 (LEON) | Zadania za 2 pkt i otwarte | **Zrobione.** Pełny arkusz LEON kończy się trzema zadaniami otwartymi (wpisanie liczby, ocena automatyczna) po 2 pkt — najtrudniejsze rodziny trafiają na koniec; reguła w `leon.v1.json` (`openTasks`), wspólna dla WWW i Androida. Krótkie treningi pozostają zamknięte. Testy: `leon-open-tasks.test.js`, `LeonOpenTasksTest.kt`. |
