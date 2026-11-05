# WP-18A — prywatny import URL przez Firebase Callable v2 (przyrost agentowy)

**Stan: przygotowane fabryki backendowe, bez eksportu Cloud Function i bez wdrożenia.**
`source-import-callable.mjs` udostępnia kontroler zweryfikowanego Firebase v2 `onCall`;
`source-import-runtime.mjs` łączy go z Admin Firestore, prywatnym szkicem
`PrivateSourceDraft v1`, istniejącym bezpiecznym odbiorem HTTPS i portem
`createSourceMetadataAi({ai})`. Port `ai` jest wymaganym, zaufanym klientem
Google GenAI z ADC/Vertex; nie ma klucza ani inicjalizacji z danych klienta.
Puste/brakujące porty blokują rejestrację. **Żaden z tych plików nie eksportuje
wdrażalnego endpointu.** W szczególności nie uruchomiono funkcji z poziomu UI.

## Granica żądania

Jedyna obecna forma wejścia to URL, nie bajty pliku:

```json
{"schemaVersion":"1.0","requestId":"123e4567-e89b-42d3-a456-426614174000","url":"https://example.org/example.pdf"}
```

Pole `requestId` to UUID v4 wygenerowany przez klienta (w ponowieniach musi
pozostać niezmieniony), `url` musi mieć HTTPS i nie może zawierać userinfo ani
fragmentu. Nie można przekazać `ownerUid`, surowego PDF, klucza odpowiedzi,
gotowej klasyfikacji ani dodatkowych pól. UID pochodzi **wyłącznie** z
`event.auth.uid`; wymagany jest zweryfikowany `event.app.appId`.
`onCall` ma `enforceAppCheck: true`, limit 120 s, 512 MiB i 3 instancje.
Weryfikacja requestu nie zastępuje osobnej kontroli DNS, TLS, SSRF, przekierowań
i 20 MiB w `intakePdfHttps` na *każdym* pobraniu.

## Koszty, odtwarzanie i granica usuwania konta

W Admin Firestore tylko backend zapisuje
`sourceImportJobs/{sha256([uid,requestId])}` i
`sourceImportQuotaHours/{sha256([uid,UTC-hour])}`; identyfikatory i
`fingerprint=sha256([uid,url])` nie ujawniają URL. Rezerwacja jest transakcyjna:
domyślnie maksymalnie **2 nowe żądania na właściciela w godzinie UTC**.
Powtórzenie tego samego requestId+fingerprint zwraca gotowy szkic albo
`aborted` dla trwającej pracy, a inny URL z tym requestId daje konflikt.
Dzierżawa trwa 180 s (> timeout Callable), odzyskanie wygasłej dzierżawy nie
nalicza kolejnego slotu. Od WP-19 backend zapisuje również wewnętrzne
`attemptCount` (początkowo 1). Dopuszcza najwyżej **dwa** odzyskania
wygasłej dzierżawy, czyli **trzy próby wykonania** pod jednym `requestId`.
Następne ponowienie zwraca neutralne `resource-exhausted` przed pobraniem PDF
i wywołaniem AI; licznik godzinowy nie jest zwiększany. Dawne rekordy bez
`attemptCount` interpretowane są jako jedna rozpoczęta próba (bez migracji),
a nieprawidłowy licznik zatrzymuje odzyskiwanie. Dotyczy zarówno URL,
jak i importu Storage. Nowy `requestId` zużywa kolejny slot w limicie
właściciela; nie jest to globalny limit wydatków ani ochrona przed wieloma
kontami, więc monitoring kosztów/alerty i App Check nadal są wymagane. Osobny nowy requestId nadal liczy się do limitu,
nawet gdy źródło ma ten sam SHA; po pobraniu nie powtarza wtedy płatnego
modelowania istniejącego szkicu. Nie ma gwarancji exactly-once wobec awarii
zewnętrznego dostawcy AI.

`accountDeletionJobs/{uid}` jest sprawdzany w tej samej transakcji co
rezerwacja, zakończenie zadania **oraz** utworzenie/potwierdzenie szkicu,
żeby w trakcie analizy AI nowy znacznik usuwania konta zatrzymał zapis.
Zapisanie znacznika nie wykonuje usuwania danych ani nie dowodzi gotowości
WP-09 do produkcyjnego kasowania. Reguły Firestore jawnie zabraniają klientom
odczytu/zapisu obu kolekcji z licznikami i kolekcji szkiców.

Licznik godzinowy otrzymuje pole `expiresAt` ok. 72 h po końcu okna; samo
pole **nie włącza** Firestore TTL. Dla `sourceImportJobs` nie ma jeszcze
polityki retencji (identyfikatory/UID pozostają po stronie serwera).
Przed udostępnieniem funkcji trzeba zatwierdzić TTL, retencję i uwzględnić
te kolekcje w pełnym inwentarzu usuwania konta.

## Odpowiedź i dalsze bramki

Callable oddaje tylko zamkniętą projekcję sześciu metadanych, confidence,
`reviewFields`, SHA-256 i statusu `needs_confirmation`/`confirmed`.
`publishReady` jest zawsze `false`. Nie zwraca źródłowego URL, bajtów
pliku, treści zadań, `correctAnswer`, `solution` ani `rubric`.
Wyjątki Firebase/AI/HTTPS są neutralizowane; brak eksportu drukowania PDF.
Potwierdzenie przez opiekuna nie publikuje automatycznie `referenceProfile`.

Przed prawdziwym użyciem: (1) zaufane `npm ci` oraz uruchomienie pełnych
suit Node, (2) Admin/Rules Emulator na dwóch kontach i App Check,
(3) weryfikacja z prawdziwym Vertex/Google GenAI, IAM i billingiem,
(4) test rzeczywistego HTTPS/SSRF i przerwanych żądań,
(5) retencja/TTL oraz inwentarz usuwania konta,
(6) osobny prywatny upload PDF do Storage zamiast przekazywania 20 MiB przez
Callable, (7) ekran korekty Android + WWW w ustawieniach/narzędziach,
(8) osobna zatwierdzana publikacja tylko oczyszczonego profilu, oraz
(9) zgoda właściciela przed rejestracją/deployem. Działania w Firebase Console,
Rules Emulator, produkcyjne uprawnienia i dane użytkowników **nie** były wykonywane.

Dostępne testy repo: `node --test backend/test/source-import-callable.test.mjs
backend/test/source-import-draft.test.mjs`; syntaktycznie:
`npm --prefix backend run check`. Cały offline runner ma osobną bramkę
`node tools/run-offline-tests.mjs` i nie można zastępować go testami atrap.
