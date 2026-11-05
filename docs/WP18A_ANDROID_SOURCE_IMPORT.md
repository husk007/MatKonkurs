# WP-18A — importer prywatnych PDF w ustawieniach Android (bez wdrożenia)

W ekranie Ustawienia, pod kontami opiekuna, dodano osobny panel
AndroidPrivateSourceImportSection. Stary importer PDF do Room i lokalnej
biblioteki nie jest usunięty ani przełączony. Nowy panel nie występuje na
ekranie ucznia. **Domyślnie jest wyłączony** przez
AndroidPrivateSourceImporter.ENABLED = false; nie tworzy wtedy klienta
Functions ani nie inicjuje uploadu. Włączenie tej stałej bez osobnego
przeglądu, wdrożenia backendu i zgody właściciela jest niedozwolone.

## Granice danych i API

- Firebase Auth UID jest sprawdzany przed i po wywołaniach; po zmianie konta
  szkic znika z pamięci panelu i stary wynik nie jest wyświetlany.
  Firebase Functions SDK ma przekazywać App Check, ale egzekwowanie tokenów
  i autoryzacji musi pozostać na serwerze.
- sourceImportV1 przyjmuje schemaVersion, requestId, url. URL wymaga
  HTTPS, bez userinfo i fragmentu; ochrona DNS/SSRF/przekierowań obowiązuje
  niezależnie w backendzie.
- Plik ACTION_OPEN_DOCUMENT jest odczytywany z limitem 20 MiB i
  sprawdzanym nagłówkiem %PDF-. sourceUploadV1 issue zwraca podpisany
  krótkotrwały adres Google Storage. Klient wysyła dokładnie PDF i wymagane
  nagłówki przez PUT (w tym `x-goog-if-generation-match: 0`),
  bez ciasteczek i bez przekierowań. Następnie
  sourceUploadV1 import dostaje UUID requestId i uploadId, nie bajty.
- Odpowiedź jest parsowana przez allowlistę PrivateSourceImportProtocol
  (publicDraft v1); nieznane klucze, sekrety, rubryki i rozwiązania są
  odrzucane. W formularzu można poprawić sześć pól, następnie
  sourceConfirmDraftV1 potwierdza prywatny szkic. Nie ma żadnej operacji
  publikacji w kliencie Android. Publikacja wymaga osobnego operatora.
- PDF, adres źródłowy, adres podpisany, a także szkic nie są trwale
  zapisywane w Room, pamięci ustawień, logach ani współdzielonej bazie
  klienta. UI przechowuje szkic i poprawki tylko w pamięci podczas sesji.
- Nazwy Callable są kontraktami do przyszłego eksportu, nie dowodem
  wdrożenia. Region, IAM, App Check, retencja i CORS muszą zostać
  zatwierdzone z backendem przed aktywacją.

## Weryfikacja i odbiór

Z użyciem kotlinc w kontenerze uruchomiono izolowany smoke test
PrivateSourceImportProtocol (16/16 PASS), obejmujący projekcję odpowiedzi,
wymagany etap OMJ, HTTPS, plik PDF i whitelistę podpisanego uploadu. Dodano
również PrivateSourceImportProtocolTest.kt (4 grupy JUnit), lecz **nie
uruchomiono JUnit/Gradle**. Nie wykonano gradle testDebugUnitTest,
kompilacji Compose, pełnego node tools/run-offline-tests.mjs, Firebase
Emulator, rzeczywistego Storage/Gemini ani testu na urządzeniu. GitHub
Actions celowo pominięto.

**MANUAL przed uruchomieniem:** na pełnym checkoucie z Android SDK/Google
Maven wykonać gradle testDebugUnitTest i gradle assembleDebug; w
izolowanym Firebase Emulator testy dwóch kont dla Rules/Admin/Auth, a także
App Check, limitów uploadu, cofnięcia dostępu w trakcie importu i retencji.
Weryfikować realny PUT do Storage (IAM/signBlob/CORS), HTTPS SSRF, Gemini
i zgodność wersji/nazw Callable. Odbiór UI na fizycznym Androidzie, audyt
prywatności i odrębna zgoda właściciela poprzedzają eksport backendu i
zmianę flagi. Nie ma wdrożenia produkcyjnego.
