# Audyt warstwy wizualnej konkursów — 2026-10-11

## Cel

Źródłowe konkursy używają nie tylko tekstu. Część zadań opiera rozumowanie na osi
liczbowej, zegarze, tabeli, siatce, figurze, wykresie, układzie patyczków, bryle lub
innym diagramie. Historyczne obrazy i skany nie mogą być kopiowane do banku
treningowego. Klient generuje więc własne, strukturalne `VisualSpec`, a wszystkie
dane niezbędne do rozwiązania pozostają także w treści tekstowej. Dzięki temu brak
renderera nie może zrobić z zadania zagadki z brakującym warunkiem.

## Wynik audytu źródeł

### Alfik
Warstwa wizualna była już obsłużona przed tym pakietem: osobny katalog rodzin,
`AlfikVisualFactory`, renderowanie Android/WWW/PDF i minimalny udział grafik.
Pełny profil wymaga 3 grafik w klasach 1–3 i 2 w klasach 4–8. Pełny korpus ma
znacznie więcej pozycji potencjalnie ilustracyjnych; te nie są automatycznie
traktowane jako dowód, że każda ilustracja jest konieczna do rozwiązania.

### Kangur
12 przejrzanych arkuszy szkoły podstawowej 2023–2025 zawiera 315 pozycji; 234 mają
kontekst wizualny. To nie znaczy, że 234 obrazy są niezbędne — część pełni rolę
ilustracyjną. Bank lokalny wymusza teraz konserwatywne minimum autorskich diagramów:
Żaczek 8, Maluch 10, Beniamin 10, Kadet 9 w pełnym arkuszu. Rodziny wizualne są
preferowane przed tekstowymi, a po wyczerpaniu właściwych nowych rodzin generator
odmawia zamiast udawać reprezentatywność.

### LEON
W ośmiu przejrzanych arkuszach Wiosna 2025 oznaczono osiem pozycji o realnym
ryzyku zależności od grafiki: klasa 1 — 3, klasa 2 — 2, klasa 3 — 1, klasa 6 — 2;
pozostałe klasy — 0. Te liczby są teraz minimalnymi celami pełnego treningu.

### Puchacz Piotr
Arkusze 2026 dla klas 1–3 i etapów 1–3 przejrzano wizualnie. Minimalne cele dla
pełnego treningu, odpowiadające pozycjom, w których diagram/tabela/układ jest
częścią mechanizmu, wynoszą:
- etap 1: klasa 1 — 5, klasa 2 — 6, klasa 3 — 5;
- etap 2: klasa 1 — 5, klasa 2 — 7, klasa 3 — 5;
- etap 3: klasa 1 — 6, klasa 2 — 4, klasa 3 — 2.

Dla klasy 3 nadal istnieje szczegółowa matryca tematów. Dla klas 1–2 ten pakiet
nie udaje, że taka sama pełna matryca tematów już istnieje: przekazuje AI tylko
zweryfikowany wymóg warstwy wizualnej i jawnie opisuje ograniczenie.

### OMJ
Najnowszy kompletny kanoniczny test XXII 2026 oraz najnowszy kompletny zestaw
otwarty XXI 2025 są samowystarczalne tekstowo w zakresie danych potrzebnych do
rozwiązania. Nie wymuszamy więc sztucznej liczby grafik. Wybrane rodziny
geometryczne mogą dostać pomocniczy autorski schemat, ale brak schematu nie może
usunąć warunku zadania.

### Olimpus
Dostarczone arkusze matematyczne 2024–2025 dla klas 4–8 mają wyraźną warstwę
rysunkową: osie, zegary, figury, tabele, wykresy, skale i bryły. Katalog źródłowy
miał już cele 11 / 9 / 10 / 3 / 2 dla klas 4–8, lecz wcześniej były one egzekwowane
tylko w ścieżce AI. Ten pakiet przenosi ten sam wymóg do banku offline.

## Implementacja

Wspólna polityka `SourceVisualPolicy` / `source-visual.js` mapuje rodziny zadań
na bezpieczne typy grafiki. Android i WWW obsługują teraz: `grid`, `clock`,
`number_line`, `polygon` (w tym trapez), `bar_chart`, `table`,
`matchsticks` i `cube_net`. Siatka sześcianu została dodana również do
parsera AI, ekranu Android, WWW i wydruku.

Kangur, LEON, Puchacz i Olimpus dobierają w banku offline rodziny wizualne do
minimalnego celu wynikającego z audytu. Alfik zachowuje istniejący, bardziej
wyspecjalizowany generator grafik. OMJ nie ma sztucznego minimum.

AI Android i WWW stosuje tę samą zasadę: jeżeli profil ma `visualTargetFull > 0`,
arkusz niespełniający proporcjonalnego minimum diagramów jest odrzucany przed
drugą, niezależną weryfikacją. Verifier dostaje także strukturalny opis grafiki.

## Ograniczenie celowe

To jest parytet mechanizmu, nie kopia oprawy graficznej. Zdjęcia, maskotki, mapy,
oryginalne rysunki i układ stron z arkuszy nie są przenoszone. Jeżeli mechanizm
można zapisać jednoznacznie tekstem, tekst pozostaje źródłem prawdy, a diagram jest
drugą reprezentacją tych samych danych. Jeżeli mechanizm jest wizualny, generator
ma dostarczyć obsługiwany `VisualSpec`; nie wolno odwoływać się do nieistniejącego
„rysunku poniżej”.

## Testy wymagane przed merge

- aktualny Android `testDebugUnitTest assembleDebug`;
- pełny zestaw Node/Vite;
- regresja wszystkich konkursów/klas/etapów: pełny arkusz osiąga odpowiedni
  `visualTargetFull`;
- każdy wygenerowany `VisualSpec` przechodzi walidację i renderer WWW;
- stare testy profili Olimpus/LEON muszą odpowiadać aktualnym profilom.
