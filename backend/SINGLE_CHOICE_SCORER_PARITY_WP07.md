# WP-07 — odrzucanie równoważnych opcji jednokrotnego wyboru

## Dlaczego
Istniejący Android `DeterministicScorer.equivalentScalar` uznaje odpowiedzi
równoważne także wtedy, gdy wyglądają inaczej: `5` i `5 cm`,
`5.0` i `5,00`, `5 PLN` i `5 zł`. Serwerowy walidator nowych
arkuszy sprawdzał jedynie widoczną odrębność tekstu. Mógł więc
zaakceptować zestaw z dwiema odpowiedziami, które aktualny klient
punktuje identycznie. Zweryfikowano to na kodzie starego strażnika.

## Zmiana
Tylko dla NOWYCH `single_choice` walidacja przed niezależną weryfikacją
sprawdza parami wszystkie etykiety przez istniejący wspólny helper
`equivalentClientNumericAnswers`. Jeśli dwie odpowiedzi są
nierozróżnialne przy obecnej polityce punktowania Androida, arkusz
jest odrzucany i nie trafia do utrwalenia. Nie zmienia to scorerów
klientów, danych historycznych, schematów v1, Firestore/Room,
wersji profili, reguł, zależności ani Sources. Multi-select pozostaje
punktowany po ID i nie dostaje tego ograniczenia.

## Testy i ograniczenia
Na poprzednim kodzie odtworzono pięć par równoważnych, których guard
nie odrzucał. W izolowanym silniku V8 wykonano **14 przypadków testowych**
z aktualnych dwóch plików `backend/test/`, w tym dwie nowe regresje:
**14/14 PASS**. Moduły produkcyjne były pobrane z GitHub, a kandydat
uzyskano tylko przez opisane zmiany. To NIE jest natywne
`node --test` ani test prawdziwego backendu / Firebase.

Po odtworzeniu pełnego checkoutu uruchom:
```sh
node --test backend/test/single-choice-answer-guard.test.mjs backend/test/structured-answer-guard.test.mjs
node tools/run-offline-tests.mjs
npm --prefix shared test
npm --prefix backend run check
npm --prefix backend test
```
`npm ci` wymaga uprzednio zaufanego, zweryfikowanego
`backend/package-lock.json`; brak tego pliku NIE jest zniesiony.
Osobno wymagane: Firestore Admin Emulator, Auth/App Check,
Vertex/Gemini, próby Android/WWW, monitoring, billing, IAM i odbiór
wdrożenia. GitHub Actions celowo nie uruchamiano (wyczerpany limit).
Cały WP-07 pozostaje PARTIAL.
