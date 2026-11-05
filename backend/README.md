# Backend MatKonkurs (`backend/`)

Zaufany generator testów: Firebase Functions v2 Callable (`src/firebase-v2-adapter.mjs`), `firebase-admin` 14.5.0, `@google/genai` 2.30.0. Wymaga Node >= 22. Zakres i status: WP-07 w [`../ROADMAP.md`](../ROADMAP.md) (definicja: [`../docs/ROADMAP_PLATFORM.md`](../docs/ROADMAP_PLATFORM.md)).

## Polecenia

```bash
node tools/run-offline-tests.mjs                 # z katalogu głównego: pełna macierz Node bez npm registry
npm --prefix backend test                        # node --test test/*.test.mjs
npm --prefix backend run check                   # node --check wszystkich modułów
npm --prefix backend run test:firestore-emulator # wymaga Firebase Emulator i zaufanego lockfile
npm --prefix backend run check:lockfile          # preflight backend/package-lock.json
```

Odbiór lokalny i bramki: [`LOCAL_ACCEPTANCE_WP07.md`](LOCAL_ACCEPTANCE_WP07.md). Notatki projektowe poszczególnych guardów: pliki `*_WP07.md` w tym katalogu. Dziennik zmian: [`../docs/ROADMAP_LOG.md`](../docs/ROADMAP_LOG.md).

## Prywatny importer PDF — WP-18A

Moduły backend-only do rozpoznawania metadanych PDF, odczytu szkiców właściciela i komponowania etapów importu są opisane w [`SOURCE_IMPORT_WP18A.md`](SOURCE_IMPORT_WP18A.md). Istnieją nieeksportowane fabryki Callable do importu i właścicielskiego odczytu/korekty/potwierdzenia szkicu, z osobną bramką roli operatora dla publikacji. Nie ma jednak wdrożonego endpointu ani podłączonych klientów. Szczegóły: [`SOURCE_REVIEW_CALLABLE_WP18A.md`](SOURCE_REVIEW_CALLABLE_WP18A.md). Przed użyciem wymagane są testy Auth, App Check, quota, Storage i odbiór ręczny. Kontrakty i model danych pozostają w wersji v1.

## Hourly quota TTL checkpoint (WP-07 PARTIAL)

`src/quota-retention.mjs` computes a fixed expiry for quota counters: end of UTC bucket plus 72 hours. `src/firestore-ports.mjs` writes `expiresAt` on creation and increment. The value is a JavaScript `Date`, suitable for serialization to Firestore Timestamp by Admin SDK. The retention policy itself is **not** enabled by this code; an authorized operator must configure Firestore TTL for `generationQuotaHours.expiresAt`. Historic counters without the field need a reviewed administrative cleanup. No public or private test payload contract, Room schema, Firebase Rules, Secrets, or Sources content was changed. See `QUOTA_WP07.md` for test limitations and manual evidence.

## Firebase Functions v2 Callable and Admin SDK adapter (WP-07 partial)

`src/firebase-v2-adapter.mjs` binds the existing trusted generator service and transactional Firestore ports to Firebase Functions v2 `onCall`, with `enforceAppCheck: true`. The wrapper accepts Firebase's verified `CallableRequest` only; UID and App Check appId must come from `event.auth` and `event.app`, never user JSON. Missing or consumed App Check, missing Auth, invalid request fields and offline mode fail closed. Invalid payload maps to sanitized `HttpsError('invalid-argument')`; internal errors do not disclose backend paths, private answer keys or credentials. The generator keeps the public test and private answer key separate in Firestore.

`src/firebase-runtime.mjs` imports the actual Firebase Admin SDK (`firebase-admin` 14.5.0) and Firebase Functions v2 (`firebase-functions` 7.4.0). Its explicit `createFirebaseGenerationRuntime({planner,writer,verifier})` factory initializes the default Admin app and passes a scoped Admin Firestore database to the adapter. The factory rejects missing model ports *before* initialization. No deployable function is exported. The Gemini planner/writer/answer-blind verifier ports now exist, but installed SDK, Vertex model/region/IAM and live Auth/App Check acceptance are still unverified. `firebase.json` does not register a Functions deployment; do not enable a callable with placeholder model ports. Install declared backend dependencies in a connected, trusted environment before the SDK smoke test/deploy. No service-account key belongs in the repository.

Regression tests: `backend/test/firebase-v2-adapter.test.mjs` covers v2 options, dependency validation, invalid/client-injected fields, missing Auth, missing/consumed App Check, offline rejection and private error sanitization. Isolated local check on Node 22.16.0: 8/8 PASS **with stand-in Firestore, generator service and protocol dependencies**, and `node --check` on the adapter, SDK factory and new test PASS. This is NOT an execution of the full backend suite against the actual checked-out repository, not an SDK-installed test, not Firebase Emulator evidence, not production Auth/App Check verification, and not a deployment. GitHub Actions remain disabled due to the account quota. Before rollout: real model ports, lockfile/dependency installation verification, full tests, Firestore+Functions Emulator, authenticated browser/device App Check acceptance, IAM, deployment review and manual sign-off.

## Firestore Admin SDK emulator regression harness (WP-07 PARTIAL)

Added a dedicated five-case real-Admin-SDK transaction suite at `emulator-tests/firestore-admin.test.mjs`, driven by `npm --prefix backend run test:firestore-emulator`. Unlike the in-memory `test/*.test.mjs` suite, it requires the local Firestore emulator, the `demo-matkonkurs-backend` project ID, a loopback emulator host, and installed `firebase-admin`. It tests concurrent hourly quota, stable Timestamp TTL, idempotency and fencing, owner separation, corrupted quotas and private-key isolation. It never connects to a production project when the emulator variables are absent. See `EMULATOR_WP07.md` for the exact safe command and manual prerequisites.

**Verification status:** new test file passed `node --check` on Node 22.16.0, and its local Git blob SHA matches the file on the review branch. The five real-emulator cases have **NOT** run; no verified backend dependency lockfile or locally installed Firebase SDK was available. Do not count this as Firebase Emulator/real SDK/Auth/App Check evidence or mark WP-07 DONE. Existing isolated mocks and quotas remain their previously reported evidence only. No deployment, client migration, secrets or Sources files are part of this subpackage.
