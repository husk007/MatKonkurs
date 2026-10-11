# Olimpus — audyt źródeł matematycznych sesji jesiennej

Data: 2026-10-11. Zakres klienta MatKonkurs: szkoła podstawowa, klasy 4–8.

## Materiał wejściowy

Użytkownik dostarczył 10 oficjalnych archiwalnych PDF-ów: sesja jesienna 2024 i 2025, po jednym arkuszu dla klas 4, 5, 6, 7 i 8. Każdy plik ma 2 strony i 30 numerowanych zadań z wariantami A–D. Razem: 20 stron i 300 pozycji zadaniowych. Wszystkie 10 SHA-256 są unikalne.

Archiwum jest użyte jako materiał obserwacyjny do poziomu, tematów i reprezentacji. Historyczne treści, ilustracje i klucze nie są bundlowane do aplikacji. Oficjalna strona archiwum sama zaznacza, że zakres historyczny może różnić się od obecnych wymagań.

## Bieżący profil 2026

Bieżące zasady nie są wywnioskowane ze starych PDF-ów. Są przypięte osobno do oficjalnych stron Olimpus 2026: matematyka w sesji jesiennej jest dla klas IV–VIII szkoły podstawowej, pełny test ma 30 pytań i 4 decyzje A–D, przy czym poprawna może być żadna, jedna, kilka albo wszystkie odpowiedzi. Czas matematyki to 80 minut (+10 minut organizacyjnych). Uczeń może wstrzymać się od całego pytania. Każda z czterech decyzji jest oceniana +1 / -1, wstrzymanie od pytania daje 0, a każdy uczestnik zaczyna od 120 punktów; pełny zakres wyniku to 0–240.

Zakres tematyczny 2026 jest kumulatywny. Klasa 4 koncentruje się na arytmetyce liczb naturalnych, systemie rzymskim, praktycznych jednostkach i zagadkach; klasa 5 dodaje podzielność, ułamki i geometrię; klasa 6 liczby całkowite, ułamki, zaokrąglanie, kąty, pola i objętość; klasa 7 liczby wymierne, procenty/promile, geometrię brył oraz drogę-prędkość-czas; klasa 8 potęgi, pierwiastki, notację wykładniczą, algebrę, równania, układ współrzędnych, statystykę i prawdopodobieństwo.

## Implementacja

`olimpus-sources-2026-v1` zawiera 10 abstrakcyjnych rekordów źródłowych, aktualny profil 2026, obecny zakres tematyczny, wagi tematów per klasa i 81 autorskich rodzin zadań. Dla każdej klasy jest co najmniej 60 dostępnych mechanizmów, więc można utworzyć dwa pełne 30-zadaniowe arkusze bez powtarzania konstrukcji. Trzeci pełny arkusz lokalny ma zostać jawnie odrzucony, jeśli pozostaje mniej niż 30 niewykorzystanych rodzin.

Format pytania jest natywnie wielokrotnym wyborem A–D. Bank obejmuje przypadki z 0, 1, 2/3 i 4 poprawnymi decyzjami. `NONE` jest technicznym sentinelem oznaczającym „żadna z A–D”, odrębnym od pustej odpowiedzi oznaczającej oficjalne wstrzymanie się od pytania.

Bank lokalny jest celowo skończonym tekstowym podzbiorem i nie udaje pełnej typografii ani całej warstwy obrazkowej archiwum. AI dostaje wyłącznie abstrakcyjny profil źródłowy i oficjalny zakres; nie dostaje oryginalnych pytań. Osobne wywołanie AI ma ponownie rozwiązać każdą decyzję przed akceptacją arkusza.

## Źródła publiczne

- https://www.olimpus.edu.pl/archiwum-testow
- https://www.olimpus.edu.pl/sesja-jesienna/matematyka
- https://www.olimpus.edu.pl/sesja-jesienna/regulamin
- https://www.olimpus.edu.pl/sesja-jesienna/instrukcja
