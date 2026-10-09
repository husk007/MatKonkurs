# WP-05 — odtwarzalne profile referencyjne

Moduł `src/profile-builder.mjs` łączy prywatny manifest WP-03 lub indeks SHA-256 WP-04 z **osobno zatwierdzonymi, abstrakcyjnymi obserwacjami** opisanymi w `schema/profile-evidence.schema.json`. Nie odczytuje PDF-ów, nie uruchamia AI i nie zapisuje danych w Firebase. Nie wolno konstruować fikcyjnych obserwacji na podstawie samych nazw plików.

Uruchomienie lokalne w zaufanym środowisku:

```bash
node tools/source-importer/src/profiles-cli.mjs /private/source-manifest.json /private/profile-evidence.json --output /private/reference-profiles.json
```

Obserwacje opisują wyłącznie SHA-256, liczbę pytań, identyfikator punktacji, formaty pytań i zagregowane rozkłady trudności, umiejętności, mechanizmów, formatów odpowiedzi i wizualizacji. Pola tekstu zadań, rozwiązań, adresów i ścieżek nie są dopuszczone do schematu. Manifest, dowody analityczne i wygenerowane artefakty pozostają prywatne, poza repozytorium, APK, PWA i publicznym Firestore.

Agregacja dotyczy wyłącznie zweryfikowanych arkuszy typu `test` o zgodnym konkursie, edycji, klasie, kategorii i etapie. Wymagane są domyślnie przynajmniej dwa niezależne hashe z kompletnymi obserwacjami. Niezgodne metadane SHA-256, nieustalona klasa/edycja/kategoria/etap, brak dowodu oraz konflikt punktacji prowadzą do `manual_review`; materiały typu `answer_key` i `solution` nie wchodzą do agregacji. Brak materiałów Olimpus nie jest zastępowany fikcyjnym profilem.

`profileVersion` jest deterministycznym identyfikatorem opartym na kanonicznych hashach i abstrakcyjnych cechach; zmiana korpusu lub dowodów zmienia wersję. `createdAt` jest znacznikiem wygenerowania, a nie składową wersji. Wynik zawiera `profiles`, `qualityGates` i `summary`. Rozkłady cech są względne względem łącznej liczby pytań, a kategorie wieloetykietowe nie muszą sumować się do 1.

CLI kończy się kodem 0 dla gotowych profili bez uwag, 2 dla niepoprawnej składni, 1 dla błędu wejścia i 3, jeśli jakakolwiek grupa wymaga przeglądu albo nie udało się zbudować profilu. Nie wypisuje prywatnych ścieżek w komunikatach błędów.

Weryfikacja syntetyczna: `node --test tools/source-importer/test/*.test.mjs` oraz `node shared/validate-contracts.mjs`. Testy na rzeczywistym prywatnym `Sources.zip`, ręczna kwalifikacja abstrakcyjnych obserwacji, ewentualna moderacja i publikacja profili stanowią **oddzielne, niewykonane działania manualne**. WP-05 nie obejmuje automatycznego wdrożenia Firebase ani prawa klienta do prywatnych źródeł.
