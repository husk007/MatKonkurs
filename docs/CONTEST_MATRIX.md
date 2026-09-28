# Macierz konkursów — wersja robocza oparta na arkuszach oficjalnych

Stan analizy: 28.09.2026. Plik `Sources.zip` przekazany w innym czacie nie był dostępny do odczytu w tej sesji (przekracza limit transferu 32 MiB). Poniższe ustalenia pochodzą z **20 pobranych oficjalnych PDF-ów**, a nie z tego ZIP-a. Po uzyskaniu paczki trzeba powtórzyć analizę, rozszerzyć pokrycie i oznaczyć rozbieżności.

Nie umieszczamy PDF-ów ani pełnych treści zadań w repozytorium. Arkusze służą do wyprowadzania cech formatu i mechanizmów rozumowania. Macierz nie jest oficjalnym regulaminem; parametry konkretnej edycji mogą się zmienić.

## Pokrycie materiału

| Konkurs | Zbadana próbka | Pewność ustaleń | Braki |
| --- | --- | --- | --- |
| Kangur | 2025: Żaczek, Maluch, Beniamin, Kadet (4 PDF) | Wysoka dla tych kategorii i rocznika | Inne lata, odpowiedzi/klucze, młodzież poza SP |
| Alfik | 2025: klasy 1–8 (8 PDF) | Wysoka dla struktury testu 2025 | Inne edycje i odpowiedzi |
| LEON | Wiosna 2025: klasy 1–7 (7 PDF) | Średnia; arkusze mają złożony układ graficzny | Klasa 8, regulamin i klucz punktacji |
| Puchacz Piotr | 2024/2025, etap 1, klasa 1 (1 PDF) | Wysoka tylko dla tej kombinacji | Klasy 2–3, etapy 2–3, inne lata |
| OMJ | Brak PDF w pobranej próbce | Niepotwierdzona | Test i zadania otwarte z oficjalnego archiwum |
| Olimpus | Brak PDF w pobranej próbce | Niepotwierdzona | Poziomy 1–3, punktacja, różne roczniki |

## Macierz formatu i generatora

| Konkurs / wariant | Format potwierdzony w próbce | Mechanizmy do kalibracji | Wytyczne dla generatora |
| --- | --- | --- | --- |
| Kangur Żaczek, kl. 2 | 21 pytań, 75 min, po 7 pytań za 3/4/5 pkt, pięć opcji A–E | Czytanie rysunku, figury i układanki, kolejność i proste wnioskowanie, podstawowe rachunki w kontekście | Dla każdej trudności osobny blueprint; znacząca część zadań powinna używać diagramu lub konkretnej reprezentacji; jedna poprawna opcja i cztery wiarygodne dystraktory. |
| Kangur Maluch, kl. 3–4 | 24 pytania, 75 min, po 8 za 3/4/5 pkt, A–E | Rotacje, siatki i bryły, trasy, kombinatoryka, czas i liczby | Zachować progresję 3→4→5 pkt; zadania obrazkowe wymagają jednoznacznego opisu wizualnego, a rozwiązanie nie może zależeć od ozdobnej grafiki. |
| Kangur Beniamin/Kadet, kl. 5–8 | Po 30 pytań, 75 min, po 10 za 3/4/5 pkt, A–E | Geometria, proporcje, wieloetapowe relacje, warianty i niezmienniki | Różnicować mechanizm, a nie jedynie wielkości liczb; oddzielić profile Beniamin (5–6) i Kadet (7–8). |
| Alfik, kl. 1–8 | 75 min, jedna poprawna A–E; brak odpowiedzi 0, błąd = −¼ wartości zadania; sekcje 3/4/5 pkt. W 2025: kl. 1 — 21, kl. 2 — 24, kl. 3 — 27, kl. 4–8 — 30 pytań | Arytmetyka z tekstu, zależności wieku/czasu, własności figur, ciągi, interpretacja jednostek i pułapki logiczne | Dobierać liczbę pytań do klasy; zachować trzy sekcje i negatywną punktację w kodzie; każda odpowiedź alternatywna powinna odpowiadać konkretnemu błędowi rozumowania. |
| LEON, kl. 1–7 w próbce | Zestawy wiosna 2025 mają ok. 25–29 numerowanych zadań; cztery pola odpowiedzi widoczne w arkuszach. Co najmniej jedno zadanie dopuszcza więcej niż jedną prawdziwą opcję. | Szkolne działania i zadania tekstowe, ciągi, cyfry i liczby, miary, figury, porównania | Nie zakładać jednokrotnego wyboru dla całego arkusza; walidować liczbę prawidłowych opcji per zadanie. Nie kodować na sztywno czasu i punktacji przed potwierdzeniem regulaminu. |
| Puchacz Piotr, kl. 1, etap 1 | W badanym arkuszu: 7 zadań otwartych, 60 min, punktacja przy zadaniach: 6, 3, 8, 9, 4, 6, 7 (łącznie 43 pkt) | Dobór monet, wzory, uzupełnianie równości, rozpoznawanie figur, ukryte wartości, wielokrotności | Generator powinien tworzyć podpunkty i rubrykę częściowych punktów, nie tylko jedną liczbę jako odpowiedź; profile etapów i klas trzymać osobno. |
| OMJ | **Nieustalone z materiału** | Hipoteza w projekcie: test T/N i zadania otwarte z uzasadnieniem | Zablokować automatyczne „oficjalne” parametry do czasu analizy oficjalnych arkuszy; w trybie treningowym wymagaj oceny rozumowania, nie samego wyniku. |
| Olimpus | **Nieustalone z materiału** | Hipoteza w projekcie: zadania logiczne dla trzech poziomów klas | Przed przypisaniem liczby pytań, punktacji i typów odpowiedzi pobrać reprezentatywny arkusz i klucz. |

## Reguły jakości wspólne dla generatora

1. Profil należy wersjonować według konkursu, klasy/kategorii, etapu i rocznika. Zmiana oficjalnego formatu nie może po cichu zmienić historycznej punktacji.
2. Blueprint ma określać liczbę zadań, wagę punktową, typ odpowiedzi, umiejętność, mechanizm rozumowania, trudność i potrzebę ilustracji. Każdy konkurs wymaga własnej walidacji struktury.
3. Przed publikacją zadania niezależny weryfikator rozwiązuje je bez znajomości wskazanej odpowiedzi; sprawdza jednoznaczność, zakres klasy i zgodność dystraktorów. Dla zadań otwartych sprawdza rubrykę częściowych punktów.
4. Deduplikacja ma porównywać strukturę rozwiązania i charakterystyczne sformułowania, nie tylko hash tekstu. Zmiana samych liczb lub imion w zadaniu referencyjnym nie tworzy zadania oryginalnego.
5. Zadania oparte na obrazie muszą mieć kontrolowany model wizualny i test czytelności na telefonie oraz stronie. Tekst alternatywny opisuje elementy potrzebne do rozwiązania.
6. Trening i pełny arkusz są odrębnymi trybami. Nie oznaczaj krótkiej serii autorskich ćwiczeń jako pełnego arkusza konkursowego.
7. Nie przenoś PDF-ów, pełnych treści poleceń, nazw plików źródłowych ani URL z tokenami do Firestore. Tam trafiają wyłącznie zagregowane, abstrakcyjne profile.

## Plan domknięcia analizy

- Odczytać właściwy `Sources.zip` po dostarczeniu w częściach poniżej 32 MiB albo przez dostępne repozytorium i sporządzić manifest SHA-256, konkurs/rok/klasa/etap.
- Zweryfikować arkusze LEON dla klasy 8 oraz regulamin i klucz odpowiedzi; oddzielić pytania jedno- i wielokrotnego wyboru.
- Dodać oficjalne arkusze Puchacza dla pozostałych klas i etapów, a następnie OMJ i Olimpus.
- Dla każdego profilu zapisać liczebność, rozkład typów, obecność diagramów, etapy rozumowania i poziom pewności. Wpisać tylko zagregowane cechy do seedów.
- Zderzyć ustalenia z `ContestRegistry` i `DeterministicScorer`, następnie wprowadzić poprawki wraz z testami regresji.

Źródła bezpośrednie badanej próbki: [Kangur 2025](https://www.kangur-mat.pl/testy_konkursowe.php), [Alfik 2025](https://jersz.pl/konkurs/alfik-matematyczny/), [LEON — testy próbne](https://www.leon-konkursy.pl/testy-probne/matematyka), [Puchacz Piotr — materiały](https://mathriders.pl/materialy/materialy-junior/zadania-konkursowe-puchacz-piotr/). Dokładne adresy PDF są w `SOURCES.md` z paczki pomocniczej użytkownika; ten plik nie jest częścią repo.
