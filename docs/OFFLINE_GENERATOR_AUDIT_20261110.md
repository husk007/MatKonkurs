# Audyt generatorów offline względem archiwów konkursów (2026-11-10)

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
