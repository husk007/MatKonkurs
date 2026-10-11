> **Aktualizacja 11.10.2026:** pełny follow-up odpowiedzi i grafik jest opisany w [ALFIK_COMPLETE_AUDIT_20261011.md](ALFIK_COMPLETE_AUDIT_20261011.md). Matryca runtime ma wersję `alfik-sources-2026-v3`; poniższy tekst pozostaje zapisem wcześniejszego etapu PR #28.

# Alfik — kompletny audyt 110 PDF-ów (10.10.2026)

## Uczciwy zakres analizy

Wczytano **wszystkie strony wszystkich 110 PDF-ów** z przekazanej biblioteki,
zweryfikowano techniczną czytelność i sumy SHA-256, odczytano nagłówki, lata,
rodzaj szkoły, klasy i edycję. Ponumerowano 2904 pozycje w 100 dokumentach
zadaniowych (bez braków numeracji). **To nie oznacza ręcznego rozwiązania
2904 zadań**: pełny przegląd merytoryczny poprzedniego cyklu obejmował 16
arkuszy (456 pozycji); dodatkowe arkusze opisano metodami tekstowymi i
heurystyką słów kluczowych. Pytania obrazkowe, słabe formatowanie i nietypowe
reprezentacje mogą być błędnie otagowane. 285 pytań szkoły podstawowej
oznaczono jako potencjalnie wymagające weryfikacji ilustracji (lista nie jest
wyczerpująca).

## Klasyfikacja dokumentów (na podstawie ich własnych nagłówków)

- **73 arkusze szkoły podstawowej** — 2130 zadań; tylko te tworzą profil kl. 1–8.
- **18 arkuszy ponadpodstawowych** — oddzielne archiwum, nie mieszane do SP.
- **9 arkuszy dawnego gimnazjum** — oddzielne archiwum, nie mieszane do SP.
- **10 kluczy odpowiedzi** — oddzielne archiwum, nie wykorzystywane w kontekście AI.
- **Łącznie: 110 dokumentów, 100 arkuszy / 2904 pozycje + 10 kluczy, bez powielonych bajtowo PDF-ów**.

Klasyfikacji nie należy robić po nazwie folderu: `2016/klasa_2` zawiera
arkusze innych roczników szkolnych; `2025/klasa_2` zawiera także dokumenty
licealne. Oryginały pozostają nietknięte. Osobny, **prywatny** plik ZIP
`Alfik_uporzadkowane_110_PDF.zip` zapisuje pełny, poprawiony układ
`primary/grade-N/edycja`, `secondary/`, `gimnasium/`, `keys/`, oraz prywatną
inwentaryzację SHA-256 i mapowanie starej ścieżki na nową. Te PDF-y i nazwy
plików nie są dodawane do repo, APK, WWW ani do Firestore.

**Klucze odpowiedzi** nie zawsze zawierają czytelną datę lub poziom szkoły.
Przy ich układaniu rocznik odczytano z nazwy/katalogu; nie stanowi to
niezależnej weryfikacji, że każdy klucz pasuje do odpowiedniej edycji.

## Materiały szkoły podstawowej, rzeczywiste liczby zadań

| Klasa | Arkusze | Pozycje zadań | Aktualny profil treningu | Uwagi |
| ---: | ---: | ---: | ---: | --- |
| 1 | 6 | 138 | 21 A–D | 2022: 24; 2025: 21 |
| 2 | 11 | 318 | 24 A–E | historycznie do 30 |
| 3 | 11 | 324 | 27 A–E | historycznie do 30 |
| 4 | 10 | 300 | 30 A–E | 30 w rozpoznanych arkuszach |
| 5 | 10 | 300 | 30 A–E | 30 w rozpoznanych arkuszach |
| 6 | 10 | 300 | 30 A–E | 30 w rozpoznanych arkuszach |
| 7 | 8 | 240 | 30 A–E | 30 w rozpoznanych arkuszach |
| 8 | 7 | 210 | 30 A–E | 30 w rozpoznanych arkuszach |

Obecny format: 75 minut, trzy bloki za 3, 4 i 5 punktów, punkty startowe
równe liczbie zadań, kara za błędną odpowiedź 1/4 wartości; poprawność
regulaminową sezonu 2026/27 ustalono osobno na podstawie oficjalnego
regulaminu (nie poprzez wnioskowanie ze starych PDF-ów).

## Matryca AI

Canonical `shared/generation/alfik.v1.json` i identyczny zasób Android
zawierają **73 abstrakcyjne wpisy źródłowe** z wersjonowaną edycją i SHA-256,
numery zadań o powiązanych (heurystycznie lub ręcznie) umiejętnościach,
statystyczne wystąpienia tematów dla każdej klasy, osobne oznaczenia ryzyka
rysunku oraz **37 wpisów archiwalnych** przechowywanych poza profilem kl. 1–8.

Android i WWW przekazują AI tylko źródła właściwej klasy, zagregowane typy
rozumowania, poziom, listę zagadnień oraz ostrzeżenia o niepotwierdzonych
ilustracjach. Nie przekazują treści historycznych zadań, ich kluczy,
numerowanych odpowiedzi, oryginalnych PDF-ów ani treści banku offline.
Wagi tematów są **liczbą dopasowań słów kluczowych, nie odsetkiem zadań**;
jedno zadanie może trafić do kilku kategorii. Konieczna jest dalsza ręczna
walidacja zadań wizualnych i reprezentatywności trudności.

## Bank offline

Pozostają 108 autorskie rodziny konstrukcji przygotowane w PR #27.
Każda klasa ma **60 dozwolonych rodzin (20 na każdy blok punktowy)**;
nowy dobór per blok promuje domeny występujące w pełnym archiwum
**w obrębie właściwej klasy**, ale karze nadmiar takich samych tematów
wewnątrz arkusza. Kotlin i JavaScript używają identycznej funkcji,
by zachować parytet wyników. Zmiana liczb i imion nie liczy się jako nowa
rodzina. Ostatnie trzy zaakceptowane arkusze są wykluczane.
Przejście z matrycy v1 na v2 zachowuje dotychczasowe klucze historii na
Androidzie i WWW, bo identyfikatory 108 rodzin nie zostały zmienione. Po wyczerpaniu
puli generator odmawia zamiast zwracać powtórki. Gwarancja dotyczy
identyfikatorów konstrukcji, a nie wszystkich równoważnych abstrakcyjnych
algorytmów matematycznych. Nowy zestaw AI ma osobną niezależną kontrolę
rozwiązań, ale jej skuteczności nie potwierdzono w produkcji.

## Status implementacji i wymagane dowody

Ta poprawka przygotowuje pliki **do repozytorium**, ale nie publikuje
na Firebase; użytkownik nie musi jeszcze budować nowego APK/WWW.
Testy Kotlin/JVM i JS obejmują źródła, sortowanie, liczby, deduplikację,
parytet silników i arytmetyczną walidację wygenerowanych zadań.
Pełny Android SDK build, uruchomienie aplikacji i żywych odpowiedzi Gemini
nie zostały wykonane. Pełna ręczna korekta wszystkich 285 wizualnych
pozycji pozostaje osobnym zadaniem.
