# MatKonkurs WWW — pierwszy zakres

Responsywna strona treningowa: wybór konkursu i klasy, pięć autorskich zadań w sesji, objaśnienia, lokalna historia oraz odczyt liczby potwierdzonych abstrakcyjnych profili z tej samej kolekcji Firestore `reference_library_v1`, której używa Android. Historia i odpowiedzi zostają w przeglądarce, nie trafiają do Firestore.

## Uruchomienie

```bash
cd web
npm ci
npm test
npm run dev
```

Opcjonalnie skopiuj `.env.example` do `.env.local` i wpisz publiczną konfigurację aplikacji WWW z **tego samego projektu Firebase**. Przy egzekwowaniu App Check dla Firestore ustaw też `VITE_APPCHECK_RECAPTCHA_SITE_KEY` i zarejestruj domenę. Bez tych danych trening działa lokalnie, a biblioteka pokazuje stan konfiguracji. Nigdy nie dodawaj do repozytorium klucza prywatnego konta usługi.

`npm run build` tworzy `dist/`. Hosting i domena produkcyjna nie są tu skonfigurowane.

## Zakres i granice

Zadania WWW są prostymi, autorskimi ćwiczeniami rachunkowo-logicznymi o jednakowej wadze 1 pkt. Nie są pełnymi arkuszami konkursowymi ani odpowiednikiem generatora AI, diagramów, zadań otwartych i szczegółowej punktacji Androida. Nazwy konkursów służą do wyboru kontekstu treningowego. Parametry źródeł i ograniczenia opisuje `docs/CONTEST_MATRIX.md` w PR #7. Firestore udostępnia wspólne abstrakcyjne profile, ale ta wersja WWW tylko je odczytuje i zlicza; nie używa ich jeszcze do kalibracji generatora. Następny pakiet powinien dodać wersjonowany blueprint i sprawdzanie jakości per konkurs, bez publikowania historycznych treści.
