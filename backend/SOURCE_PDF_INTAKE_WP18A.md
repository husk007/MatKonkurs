# WP-18A — prywatny intake PDF (backend-only, przyrost 2)

Nowy moduł `backend/src/source-pdf-intake.mjs` obsługuje dwie formy wejścia **wyłącznie wewnątrz zaufanego backendu**:

- `intakePdfFile(Uint8Array)`: kopiuje bajty pliku, ogranicza rozmiar do 20 MiB, sprawdza nagłówek `%PDF-` i wylicza SHA-256.
- `intakePdfHttps(url)`: wymaga HTTPS/443 bez loginu w URL, weryfikuje każdą lokalizację po przekierowaniu (maks. 3), rozwiązuje rekordy A dla każdego hopu, odrzuca każdy rekord niepubliczny, przypina sprawdzony adres w `https.request.lookup`, zachowuje weryfikację TLS/hostname, kontroluje `remoteAddress`, MIME, kodowanie, `Content-Length`, liczbę odebranych bajtów i czas. Na tym etapie połączenia IPv6 są celowo nieobsługiwane (fail-closed), a nie routowane bez walidacji.

Wynik to prywatny obiekt `{bytes,sha256,sizeBytes,mime,originKind}`. **Nie serializować obiektu ani surowych bajtów do klienta, Firestore, logs lub profili konkursowych.** Jedynie po walidacji bajtów wolno przekazać deskryptor `{sha256,sizeBytes,mime,originKind}` do `prepareSourceImportReview()`; PDF i URL pozostają prywatne. Wyjątki z modułu są neutralne, bez URL, treści PDF czy danych ucznia.

**To nie jest uruchomiony import:** brak wystawionego HTTPS/Callable, uwierzytelniania/Auth/App Check, analizy AI, prywatnego szkicu Storage/Firestore, moderacji, potwierdzenia i publikacji. Oba importy nie mają uprawnień zapisu. Przed ekspozycją API konieczne są właścicielskie limity/quota/authorization, kontrola dwóch kont, bezpieczne przechowywanie prywatnych bajtów z retencją i testami IAM/Rules oraz zatwierdzenie operatora. Połączenie z WWW i Androidem jest osobnym przyrostem WP-18A.

Weryfikacja lokalna wyizolowanego modułu na Node 22: `node --test backend/test/source-pdf-intake.test.mjs`; testy sieciowe korzystają z wstrzykniętych atrap DNS i HTTPS, **nie** wykonują prawdziwych zapytań, nie potwierdzają produkcyjnego TLS, App Check, Firebase Emulator ani ochrony infrastruktury sieciowej. Limit 20 MiB to limit pamięci procesu na import, nie quota użytkownika. Brak zmian migracji, schematów publicznych i zależności pakietów. GitHub Actions pozostają wyłączone zgodnie z instrukcją runnera.
