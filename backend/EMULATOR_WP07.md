## WP-07 — wspólne sprawdzenie środowiska przed Admin SDK (2026-11-01)

Zarówno `backend/emulator-tests/firestore-admin.test.mjs`, jak i `attempt-backfill-admin.test.mjs` wymagają teraz dokładnie projektu demo `demo-matkonkurs-backend`, wyłącznie lokalnego `FIRESTORE_EMULATOR_HOST` z portem 1–65535 oraz zgodności obu zmiennych `GCLOUD_PROJECT` i `GOOGLE_CLOUD_PROJECT`, jeżeli są ustawione. Ogólny test Admin wykonuje wspólny helper przed dynamicznym importem Firebase SDK i modułów runtime. Starsza bramka dopuszczała błędny port lub drugą, sprzeczną zmienną projektu. Wymóg dotyczy testów lokalnych; nie jest wdrożeniem, nie zmienia Firestore Rules i nie odblokowuje migracji v1 → v2.

Uruchomione natywnie Node.js 22.16.0: dwa testy wspólnego helpera i odmowy entrypointu (2/2 PASS) oraz trzy kontrole składni PASS na izolowanym zestawie z zastępczym entrypointem. **Nie uruchomiono pełnej suite Admin z Firebase SDK ani prawdziwego emulatora.** Na pełnym checkoutcie powtórz `node --test backend/test/shared-admin-emulator-gate.test.mjs backend/test/attempt-backfill-emulator-gate.test.mjs`, następnie pełną macierz offline i dwa oddzielne przebiegi Emulator Suite po zatwierdzeniu lockfile i `npm ci`. App Check, IAM, stare klienty, backup, migracja, monitoring i zgoda operatora pozostają odrębnymi bramkami. GitHub Actions nie wykonywano (limit). **WP-07 PARTIAL.**

---

## WP-07 — bezpieczne środowisko emulatora i regresje wyścigu transakcji (2026-11-01)

**WP-07 PARTIAL.** Bramka nieaktywnej migracji Admin Firestore odrzuca teraz port TCP poza zakresem 1–65535 oraz rozbieżne wartości `GCLOUD_PROJECT` i `GOOGLE_CLOUD_PROJECT`. Działa bez zależności i przed importem SDK. Zachowano wymóg `demo-matkonkurs-backend` i loopback. Rozszerzono rzeczywistą suite emulatorową o trzy scenariusze: zmiana właściciela po pierwszym odczycie transakcyjnym, zmiana legacy po pierwszym odczycie oraz niespójny `studentId` w dokumencie ucznia. Pierwsze dwa jawnie wymagają ponowienia transakcji i odmowy zapisu. Testy używają wyłącznie fikcyjnych identyfikatorów, nie aktywują backfill i nie zmieniają Rules, schematów, Room, Androida, WWW ani zależności.

**Wykonano:** Node 22.16.0, natywne 6/6 PASS w lokalnym, izolowanym zestawie kontroli bezpiecznego środowiska (w tym uruchomienie procesu bez zależności Firebase) oraz składnia lokalnych plików testowych/helpera. Nie uruchomiono nowych trzech ani wcześniejszych pięciu testów z rzeczywistym Admin SDK: brak pełnego checkoutu, `backend/package-lock.json`, `npm ci` i Firestore Emulator. Brak ośmiu etapów offline, Rules Emulator, Gradle, Vite/browser, usług live, migracji i wdrożenia. GitHub Actions pominięte z uwagi na limit.

**NEXT:** zweryfikować zależności i wygenerować/audytować lockfile w zaufanym środowisku npm; na pełnym checkoutcie wykonać `node tools/run-offline-tests.mjs`, prawdziwy Admin/Rules Emulator oraz nowe scenariusze retry. Przed produkcyjnym backfill nadal: prywatny backup, audyt właścicieli i orphanów, IAM/Auth/App Check, zgodność starszych klientów, monitoring, rollback, ręczna zgoda operatora. Historyczny bezpośredni odczyt `attempts` przez byłego właściciela pozostaje nierozwiązany. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — dodatkowe testy Admin SDK na fikcyjnych wynikach (2026-11-01)

Dodano dedykowany `emulator-tests/attempt-backfill-admin.test.mjs` do istniejącego `npm --prefix backend run test:firestore-emulator`, bez zmiany komendy. Pięć scenariuszy obejmuje transakcyjne create-only `attemptsV2`, obcego/nowego właściciela, zmianę i usunięcie legacy, współbieżny zapis oraz operatorowy adapter odczytu. Test uruchamia się tylko przy projekcie `demo-matkonkurs-backend` i `FIRESTORE_EMULATOR_HOST` wskazującym loopback; weryfikacja odbywa się przed importem Firebase Admin. Każdy przypadek tworzy wyłącznie unikatowe fikcyjne dokumenty, usuwa tylko własne ID. Realny Admin SDK omija Firestore Rules: ten zestaw nie potwierdza bezpieczeństwa klienta ani nie włącza produkcyjnej migracji.

Kontrola faktyczna w tym cyklu: `node --test backend/test/attempt-backfill-emulator-gate.test.mjs` 2/2 PASS, składnia 2/2 PASS, Node 22.16.0. Pięć emulatorowych scenariuszy **nie zostało uruchomionych** (brak pełnego checkoutu, audytowanego `backend/package-lock.json`, zaufanego `npm ci` i działającego emulatora). Po zapewnieniu zależności wykonać `npx --no-install firebase emulators:exec --only firestore --project demo-matkonkurs-backend 'npm --prefix backend run test:firestore-emulator'`, pełny offline runner i osobny Rules Emulator. Przed realnym backfill wymagane backup, audyt ownership/orphan, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback, zgoda operatora. Stary odczyt `attempts` przez dawnych właścicieli pozostaje nierozwiązany. **WP-07 PARTIAL.**

---

## Mandatory authoritative lease probe (2026-10-27)

The trusted generator must recheck `generationJobs` using
`jobs.isActive({ownerUid,requestId,fingerprint,leaseId})` before each
paid model stage. Previously a missing method silently degraded to the
work-budget clock, allowing an unverified claimed job to invoke Gemini.
Now absence of the port, a non-true response, a Firestore SDK error or
budget exhaustion fails closed and leaves the job recoverable, without
persisting `PrivateAnswerKey`. Only a strict boolean `true` permits work.
Unit mocks must supply `isActive` intentionally.

Run after fetching the **full** checkout:
```sh
node --test backend/test/lease-probe.test.mjs backend/test/generation-core.test.mjs
```
The scoped lease helper was tested natively on Node 22.16.0 (8/8 PASS),
and its source/test Git blob SHAs match those tested; modified integration
tests were syntax-parsed but **not** executed against a complete checkout.
The real `backend/emulator-tests/firestore-admin.test.mjs` still needs
a reviewed backend lockfile, `npm ci` and the local demo emulator.
This unit-level improvement is not IAM, Auth/App Check, TTL, or live
Vertex/Gemini acceptance. Actions remain intentionally unused.

---

## WP-07 — nieufne odczyty terminów lease (2026-10-26)

`jobs.isActive`, `jobs.renew` i `jobs.finish` odrzucają aktualnie
`leaseUntil` w przyszłości przekraczający maksymalne 300 sekund od
bieżącego czasu. `jobs.claim` nie zwraca dla takiego stanu bezterminowego
`pending` — odmawia operacji do wyjaśnienia nieprawidłowego rekordu.
Historyczne poprawne, wygasłe daty nadal nadają się do odzyskania.
Pomaga to ochronić kosztowne wywołania Gemini i prywatne answer keys, nie
zmieniając schematu, uprawnień ani czasu lease w poprawnych rekordach.

Testy czystego helpera: Node 22.16.0 10/10 PASS; dwa node --check PASS.
Test rzeczywistego kodu portu w izolowanym V8 z atrapą DB odtworzył
problem poprzedniego main i potwierdził odmowę po poprawce.
Nowe testy `backend/test/firestore-ports.test.mjs` wymagają natywnego
wykonania. Nie uruchomiono realnego Admin SDK ani Firestore Emulator;
brak zweryfikowanego backend lockfile i DNS do npm. Wymagane pozostają
Auth/App Check, Vertex, IAM/billing, TTL, monitoring i odbiór klientów.

---

# WP-07: real Firestore Admin emulator checks (NOT production evidence)

This is a dedicated integration suite for the trusted backend Firestore port in
`backend/emulator-tests/firestore-admin.test.mjs`. It uses the **real**
`firebase-admin` Firestore client against the **local Firestore emulator**;
it is intentionally excluded from the normal `npm --prefix backend test`
command. Unlike the in-memory transaction simulations, the test suite exercises
Admin SDK transaction retry and Firestore Timestamp serialization.

## Scope

Five test cases verify:

1. Six concurrent owner-scoped requests under a cap of two create exactly two
   jobs and one correctly counted and expiring hourly quota document.
2. Retry, parameter conflict and lease recovery cannot double-charge quota,
   slide the fixed `expiresAt`, or let a stale worker finish a job.
3. Two owners sharing a request ID remain isolated in job and quota documents.
4. A successful job stores `PublicTest` in `tests` and the private key
   exclusively in `privateAnswerKeys`; a replay never returns solutions.
5. Corrupt quota data fails closed, without creating a new job.

Each test uses random owner identifiers, a fixed UTC clock and exact document-ID
cleanup. This test checks **Admin SDK persistence**, not authorization by
Firestore Security Rules. Existing `tests/firestore.rules.test.cjs` is the
separate client-rules suite. Neither one proves live Auth/App Check, Gemini
quality or actual Firestore TTL service deletion.

## Run only against the local demo project

Prerequisites: Node.js >=22, Java 21, npm, and the Firebase CLI dependencies
from the repository root. `backend/package.json` pins
`firebase-admin@14.5.0`, `firebase-functions@7.4.0` and
`@google/genai@2.30.0`. At this checkpoint there is **no verified backend
lockfile**; prepare, review and commit it separately in a trusted networked
environment before any deployment. Never invent a lockfile offline.

```sh
# From the repository root (requires network on initial installation):
npm ci
npm --prefix backend install --package-lock-only --ignore-scripts
npm --prefix backend ci

# The CLI sets FIRESTORE_EMULATOR_HOST for emulators:exec.
# Explicit GCLOUD_PROJECT ensures the test is tied to this disposable demo ID.
GCLOUD_PROJECT=demo-matkonkurs-backend npx firebase emulators:exec \
  --only firestore --project demo-matkonkurs-backend \
  'npm --prefix backend run test:firestore-emulator'
```

The suite **throws immediately** if `FIRESTORE_EMULATOR_HOST` is absent,
not loopback, or if the project ID is not exactly
`demo-matkonkurs-backend`. Do not point it at a production Firebase project.
`firebase.json` already configures Firestore on `127.0.0.1:8080`.

## Acceptance and unresolved gates

Report actual test counts only after running the command above with installed
SDKs and a running emulator. The code being committed has only had Node syntax
validation; **no emulator test has been run in the offline runner**. Before a
backend release also run the complete Node suite, client Security Rules tests,
a Functions v2 Auth/App Check integration, authorized Vertex/Gemini checks,
TTL configuration/backfill review, monitoring/alert acceptance and an Android/WWW
end-to-end review. GitHub Actions remain intentionally unused while the project
quota is exhausted. No private Sources, student data or credentials belong in
fixtures or logs.

## WP-07 — fail-closed Firestore clock in transaction completion (2026-10-26)

The Firestore Admin port previously validated nonnegative integer UTC
milliseconds in claim, renew and isActive, but **not** in jobs.finish.
A negative injected clock could pass the lease comparison and commit a
PublicTest plus PrivateAnswerKey with a timestamp before 1970.
All four operations now share an explicit bounded timestamp guard.
This is a validation change, not a migration or a change to the lease duration.

Evidence at this checkpoint: before the change, an isolated V8 execution of
the actual Firestore port accepted -1 and wrote a private answer key.
After the change, four malformed clocks (-1, fractional, string and an
out-of-range integer) were rejected without a private-key write in the
same isolated in-memory transaction harness. Native Node.js 22.16.0 ran
3/3 tests for the dependency-free clock guard and 2/2 syntax checks.
An additional integration regression is present in
`backend/test/firestore-ports.test.mjs`, but **was not run natively**.

This does NOT provide Firebase Admin SDK or Firestore emulator evidence.
Still required: trusted npm registry, verified backend/package-lock.json,
npm ci, full shared/backend tests and dedicated emulator tests; then
manual Auth/App Check, Vertex, IAM/billing, TTL, monitoring and client review.
GitHub Actions deliberately not run (quota exhausted).

## WP-07 — bound the end of the Firestore lease (2026-10-26)

`jobs.claim` and `jobs.renew` now reject a valid `now` timestamp
when adding `leaseMs` would exceed the accepted JavaScript Date limit.
This affects only lease calculation and prevents a transaction from
persisting an unrepresentable deadline. No collection names, documents
or ownership checks were changed.

Local Node 22.16.0 unit suite: 7/7 PASS for the clock module;
2/2 Node syntax checks PASS. Three scenarios were checked against
the actual updated Firestore port code in an isolated V8 harness with
mocked crypto, contract validation and transaction storage: overflow
on expired claim, overflow on renew, and an ordinary successful renew.
A separate in-memory integration regression was added to
`backend/test/firestore-ports.test.mjs` but was NOT run natively.
A real Firebase Admin SDK/Firestore emulator test remains required
before acceptance or deployment. Do not count V8 as an SDK test.

## WP-07 — Firestore Timestamp bounds, not JavaScript Date bounds (2026-10-27)

The earlier accepted ceiling of `8_640_000_000_000_000` milliseconds was only
JavaScript Date's limit, not Firestore's. Firestore Timestamp ends at
`9999-12-31T23:59:59.999999999Z` (maximum whole millisecond
`253_402_300_799_999`). The backend's epoch-millisecond clocks, stored
leases, and renewal deadlines now fail closed beyond that range; pre-1970
service clocks remain unsupported. The prior section describes historical
checks, not the current ceiling. No document/schema/rules migration.

Official range: https://googleapis.dev/nodejs/firestore/latest/Timestamp.html

Node.js 22.16.0 on a locally reconstructed, dependency-free subset: `node --test backend/test/firestore-clock.test.mjs backend/test/quota-retention.test.mjs` **15/15 PASS**; four `node --check` PASS. Restoring the old upper bound in that subset made the new regression suite fail (12/15 PASS). The tested source and test blobs were matched to the committed Git blob SHA. **Not run:** full checkout/offline matrix, installed Firebase Admin SDK/Emulator, `npm ci`, actual TTL, Vertex/App Check, Android/WWW, or GitHub Actions (quota).
Unreviewed `backend/package-lock.json`, trusted root/backend dependency installation, Firebase Admin/Rules Emulator, IAM, billing, TTL setup/monitoring, live Auth/App Check and Gemini/Vertex, E2E clients and deployment remain outstanding. WP-07 is **PARTIAL**; this is not SDK or production acceptance.
