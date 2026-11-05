# WP-18A — prywatny upload PDF przez Storage (stan faktyczny, bez deployu)

`backend/src/source-upload.mjs`:

- `issue({ownerUid})` — transakcyjnie (fence konta) zapisuje `sourceUploads/{sha256([ownerUid,uploadId])}`
  (`status:'issued'`, `expiresAt` = cel TTL 24 h) i licznik `sourceUploadQuotaHours` (najwyżej
  `MAX_UPLOAD_URLS_PER_HOUR = 6` na właściciela/godzinę), po czym wydaje **podpisany URL V4 PUT** na
  `privateSourceUploads/{ownerUid}/{uploadId}.pdf`: ważny 10 min, `Content-Type: application/pdf`,
  `x-goog-content-length-range: 1,20971520` oraz podpisany `x-goog-if-generation-match: 0`
  (create-only: nie można nadpisać istniejącego obiektu). Plik nie przechodzi przez Callable.
- `consume({ownerUid, uploadId})` — jednorazowo przełącza rekord na `consumed`, sprawdza metadane obiektu
  (PDF, rozmiar ≤ 20 MiB), pobiera bajty i **próbuje usunąć obiekt także przy odrzuceniu**.
  Błąd usunięcia skutkuje błędem importu (nie jest raportowany sukces); niezależna reguła lifecycle
  pozostaje fallbackiem dla obiektów, których Storage nie pozwolił usunąć.
- `createSourceUploadCallableRuntime` — niezarejestrowany Callable v2 (Auth + App Check):
  `{schemaVersion, action:'issue'}` albo `{schemaVersion, action:'import', requestId, uploadId}`; import
  używa tej samej kwoty 2 importów/godzinę, idempotencji `requestId`, intake `intakePdfFile`, metadanych AI
  i prywatnego szkicu co import URL; błędy neutralne.
- Retencja: brak przechowywania po przetworzeniu; porzucone uploady usuwa reguła cyklu życia
  `storage-lifecycle.json` (prefiks `privateSourceUploads/`, wiek 1 dzień). Storage Rules pozostają
  `deny` dla klientów (podpisany URL autoryzuje podpis konta usługi).

**MANUAL:** `gsutil lifecycle set storage-lifecycle.json gs://<bucket>`, TTL Firestore dla `expiresAt`,
uprawnienie `iam.serviceAccounts.signBlob` dla konta funkcji, CORS bucketu dla PUT z domeny WWW, deploy po
zgodzie właściciela. Testy: `backend/test/source-upload.test.mjs` (OFFLINE, atrapy Storage/Firestore).

**WP-19:** V4 PUT i obaj klienci muszą wysyłać `x-goog-if-generation-match: 0`.
GCS powinien zwracać 412, gdy obiekt istnieje (LIVE niezweryfikowane). URL może
być użyty ponownie po skasowaniu obiektu aż do wygaśnięcia, więc nadal potrzebne
są: limit wydawania, TTL 10 minut, `consume`, lifecycle i CORS dopuszczające nowy nagłówek.

Od WP-19 mechanizm quota dzielony z importem URL ogranicza odzyskiwanie
wygasłego importu do 2 ponowień (3 próby łącznie). Po wyczerpaniu
`sourceImportJobs.attemptCount` Callable zwraca `resource-exhausted` przed
odczytem obiektu Storage / ponownym wywołaniem AI. Nie zmienia to TTL
podpisanego adresu ani możliwości utworzenia nowego importu w limicie godzinnym.
