## WP-07 — plain own-data Firestore claim envelope (2026-11-02)

**PARTIAL.** Claim readers use `node:util.types.isProxy` followed by plain/null-prototype and own enumerable descriptor checks for `state`, `leaseId` and `retryAfterSeconds`. Accessors, Proxies, nonenumerable or inherited fields no longer authorize billable generation or change quota retry hints. The actual Admin port returns plain object literals. Native Node 22 isolated tests: 1/6 new PASS before, 29/29 total PASS after, five syntax checks PASS. Not a full offline run or actual Firebase Emulator/npm install. Production cutover and legacy former-owner reads remain manual gates. WP-07 PARTIAL.

---

## WP-07 — rozwiązania PDF przy częściowym wyniku opisowym (2026-11-02)

**PARTIAL.** Po zakończeniu treningu opisowego bramka eksportu osobno weryfikuje partialCount i wrongCount, w tym spójne flagi partial przy detalach. Odmowa dla aktywnej sesji i niespójnego wyniku pozostaje, starszy format bez partialCount nie zmienia znaczenia. Błąd odtworzony na main, 12/12 izolowanych sprawdzeń JS V8 PASS po naprawie; trzy testy Node dodane, lecz jeszcze nieuruchomione na pełnym checkoutcie. Bez zmian kontraktów, danych, uprawnień, zależności i prywatnych źródeł. NEXT: pełne testy Node i ośmiu etapów offline, lockfile/npm ci, prawdziwy Emulator, testy manualne PDF/Auth/App Check. Luka byłego właściciela w legacy attempts/skillStats pozostaje. WP-07 nie DONE.

---

## WP-07 — czytelne pseudonimy: pełna klasa niewidocznych znaków Unicode (2026-11-02)

**PARTIAL.** Aktywne zapisy WWW/PWA odrzucają teraz nie tylko ręcznie wypisane znaczniki, lecz klasy Unicode `Default_Ignorable_Code_Point` i `Cf` (plus znaki kontrolne/separatory). Dozwolone są prawidłowe emoji ZWJ i selektory prezentacji emoji/keycap. Zewnętrzny BOM jest odrzucany przed `trim`. Student v1, Firestore Rules, Android, Room i dane pozostają bez zmian; ograniczenie nie jest regułą serwerową. Izolowane natywne Node 22: 4/4 regresje PASS i dwie kontrole składni PASS. Nie wykonano pełnych testów WWW/offline, npm lock/ci, emulatorów ani manualnego odbioru. Luka dawnego właściciela w legacy `attempts`/`skillStats` pozostaje otwarta. NEXT: pełna macierz, zweryfikowany lockfile/emulatory, kompatybilność starszych klientów, backup, IAM/App Check, monitoring/rollback i zgoda operatora. WP-07 nie DONE.

---

## WP-07 — Proxy boundary in offline runner environment (2026-11-02)

**PARTIAL.** The Node offline child-environment filter now refuses Proxy and revoked Proxy input before descriptor/ownKeys reflection. Proxy traps cannot execute while filtering credentials; ordinary process.env and plain/null-prototype inputs are unchanged. New isolated Node 22 regression: 1/4 new tests PASS before, 4/4 new tests and 14/14 combined existing/new tests PASS after; 2 syntax checks PASS. This is not a full checkout offline matrix, security sandbox, reviewed backend lock/npm ci, Emulator Suite or manual evidence. No schema, rules, client, private source, or production data change. Direct former-owner reads of legacy attempts and skillStats remain unresolved; backup, ownership audit, older-client compatibility, IAM/Auth/App Check, monitoring/rollback and explicit operator approval remain mandatory. **WP-07 NOT DONE.**

---

## WP-07 — fail-closed report descriptors in Admin migration preflight (2026-11-02)

**PARTIAL.** The operator-only aggregate summary now rejects Proxy-backed top-level or nested inventory reports before descriptor/prototype reflection, and refuses hidden (non-enumerable) required fields. Normal plain/null-prototype counters, orphan detection, and unconditional `manualApprovalRequired:true` remain unchanged. This does not change Firestore, Room, clients, rules, schemas, private sources, credentials or live data. An isolated Node 22 reproduction found 1/4 baseline passing cases; after the change 5/5 native regression tests plus 2 syntax checks passed, with SHA-matched GitHub blobs. Full offline matrix, reviewed backend lock/npm ci, real Rules/Admin Emulator and operator evidence are still absent. Former-owner reads of legacy `attempts` and `skillStats` remain possible under old rules. NEXT: full-checkout suites, emulator, backup/owner-orphan audit, older-client compatibility, IAM/Auth/App Check, rollback and explicit manual approval. WP-07 not DONE.

---

## WP-07 — combined Admin preflight includes legacy skillStats (2026-11-02)

**PARTIAL.** The operator-only `inspectAttemptMigrationAdminPreflight({db})` now runs all four existing read-only inventories in sequence: legacy Attempt v1, Attempt v2, mirror coverage and legacy `skillStats` ownership. The pure summary requires the fourth report and rejects mismatched counts, false review flags, missing reports and accessors. Its aggregate-only output adds `scannedSkillStats`, `linkedSkillStats`, `missingStudentsSkillStats`, `ownerMismatchSkillStats`. A clean attempt mirror cannot hide missing/transferred pupils in skill statistics. There is no database/Room schema change or Firestore Rules, client, source material, SDK, dependency or deploy change.

Actual checks: Node.js 22.16.0 native isolated summary suite **14/14 PASS**, two syntax checks **PASS**, SHA-identical GitHub blob copies; 14 integration cases in a V8 adapted graph of the real Admin audit modules **14/14 PASS**, but not native Node/SDK. Full checkout offline matrix, backend lockfile/npm ci, real Firebase Admin/Rules Emulator and manual operator evidence remain unexecuted. No production data were accessed. Sequential scans remain non-transactional; a false `reviewRequired` never overrides `manualApprovalRequired:true`. Existing legacy Firestore Rules still permit former-owner direct reads. NEXT: full local acceptance, Emulator Suite, private backup/current ownership and orphan audit, older-client and IAM/Auth/App Check tests, monitoring/rollback and manual authorization. **WP-07 not DONE.**

---

## WP-07 — aggregate-only legacy skillStats ownership inventory (2026-11-02)

**PARTIAL.** A new inert, operator-only Admin Firestore audit covers `skillStats/{statId}`, which the existing Attempt v1/v2 inventories did not inspect. `inspectLegacySkillStatsAdminInventory({db})` compares the old envelope owner to the student's current parent, counting linked, missing and transferred records without returning IDs, skill details or raw SDK errors. It uses unfiltered collection scans, pre/post counts, two complete document-revision passes and a second student-parent revision check. These are best-effort concurrency checks, **not** a transactionally consistent backup or authorization to migrate/delete. No SDK initialization, writes, Rules, Android/WWW or schema changes.

Actual local verification: Node.js 22.16.0, **9/9 native helper tests PASS**, **2/2 syntax checks PASS**, using an isolated reconstructed operator-options helper; both new GitHub blobs match the locally tested files. Full eight-stage checkout, reviewed backend lockfile/npm ci, real Firebase SDK/Admin/Rules Emulator, live data and production approval were **not** performed; Actions skipped (quota). Before any change to legacy read permissions: full private backup, current-owner/orphan audit, older-client compatibility, IAM/Auth/App Check, monitoring/rollback and manual authorization. Old-owner direct legacy `attempts` and `skillStats` reads remain permitted by current Rules; **WP-07 NOT DONE.**

---
## WP-07 — shared chronology for primary and fallback legacy history (2026-11-02)

**PARTIAL.** The active primary Firestore read already ordered valid RFC3339 instants correctly, while the index-error pagination fallback sorted timestamp strings. A common dependency-free helper now uses absolute UTC and fractional precision in both paths, keeping undated archived rows last; existing ownership and session fences remain. Five isolated native Node 22 helper tests and two syntax checks PASS. Two new fallback integration regressions were added but NOT run on the complete checkout (DNS); eight-stage offline matrix, reviewed backend lock/npm ci, real SDK/Emulators, Android/browser and Actions (quota) remain pending. No Rules/data/schema/Room/private Sources/deploy changes; former-owner direct legacy reads remain unresolved. NEXT: trusted full Node/offline suite, demo Emulators and manual owner/orphan, backup, App Check, old-client and rollback/approval gates. WP-07 not DONE.

---

## WP-07 — active legacy owner query no longer omits pre-versioned missing dates (2026-11-02)

**PARTIAL.** Active WWW/PWA history previously sorted its Firestore query by optional `payload.completedAt`, making Firestore exclude pre-versioned attempts without that field before the existing snapshot/500-row checks. The owner-only server read now bounds at 501, verifies every snapshot, sorts by validated chronological instant in memory and puts undated legacy attempts last. Current-pupil ownership and session guards stay intact. Focused native Node 22 on isolated helper tests: 5/5 PASS and two syntax checks, with substitute modules for snapshot/date validation; not a full-checkout test or SDK/Emulator evidence. No schema, rules, stored data, Android, dependency, Sources or deployment changes. Former-owner direct legacy reads persist in Rules. NEXT: trusted full offline runner, reviewed backend lockfile/npm ci, actual demo Admin/Rules Emulator; manual backup, owner/orphan audit, older-client compatibility, IAM/Auth/App Check, monitoring, rollback and approval. WP-07 not DONE.

---

## WP-07 — no secret getter evaluation in offline test environment (2026-11-02)

**PARTIAL.** The Node offline child environment previously enumerated values before filtering keys; a rejected `NPM_TOKEN` accessor could still execute, and an allowlisted PATH getter could supply untrusted data. It now inspects own enumerable property descriptors, ignores rejected keys without reading their values, and rejects accessors on allowed host/locale keys. Native Node 22 isolated subset: 10/10 tests and two syntax checks pass (old 6 + four new cases; pre-fix two new regressions failed). This is not a sandbox or a full-checkout/emulator/CI claim. No dependencies, Firestore Rules, database schema, Android/Web runtime or private source content changed. NEXT: complete offline matrix, reviewed backend lock/npm ci, demo Admin/Rules Emulator and manual production gates; former-owner legacy read remains unresolved. **WP-07 remains PARTIAL.**

---

## WP-07 — complete multi-pupil page budgets for staged history reads (2026-11-02)

**PARTIAL.** The inactive composed v1/v2 history reader capped each source at 100 pages even though a verified owner may have up to 200 current pupils. A realistic case with 101 pupils holding one mirrored result each failed after 100 legacy pages despite only 101 records. The prepared SDK adapter now derives a bounded per-source page budget from its server-confirmed roster and page size: `ceil(10000 / pageSize) + pupilCount + 1`. The coordinator validates this budget (at most 10201) and retains the old 100-page default for generic independent callers. Independent 10k-document limits, single-use cursors, no partial return on failure and owner/session checks remain intact.

**Actual checks:** reproduced the old 100-page rejection with 101 legacy/v2 pupils in an isolated JavaScript V8 harness; after the change, both sources yielded 101/101 and invalid budgets failed before SDK callbacks while the generic 100-page limit still refused endless scans. The two actual GitHub test modules ran in an adapted V8 `node:test`/`assert` harness (**26/26 PASS**). Added native Node regression cases but did **not** execute native Node against a trusted full checkout, the complete offline matrix, Firebase SDK/Emulator, npm ci, Android, browser or Actions (quota). DNS still prevents direct Git checkout. No active client, Rules/index/schema, dependency, private Sources, data or production rollout change. Former-owner direct legacy reads remain a server-side gap. NEXT: trusted full-checkout Node tests, eight-stage offline suite, audited backend lockfile/npm ci, actual demo Rules/Admin Emulator, backup and owner/orphan audit, IAM/Auth/App Check, legacy client compatibility, monitoring, rollback and operator approval. **WP-07 not DONE.**

---

## WP-07 — opt-in composed current-pupil legacy reader (2026-11-01)

**PARTIAL.** The prepared, non-active `collectValidatedOwnerAttemptHistory` now forwards an explicit `legacyReadScope:'current-students'` to its existing server-only SDK adapter instead of silently using the default owner-wide legacy query. Default `all-owner` remains compatible, invalid scopes fail closed, and existing final ownership-roster confirmation is retained. Added integration regressions for transferred/deleted students, multi-pupil pagination, mirrored v2 documents and roster changes. This is a read-only, opt-in preparation; active `firebase.js`, Android/Room, Firestore Rules, indexes, schemas, private Sources and production records do not change. A focused V8 wrapper test reproduced the missing forwarding; the proposed wrapper passed the scope/roster/invalid-input probes. Additionally **22/22 tests PASS** from the actual updated GitHub test file and production modules in a V8 adapter for imports, node:test and simplified assertions. This is **not native node --test**, the full offline suite, Firebase SDK or Rules Emulator. The new native Node/Firebase checks remain pending without full checkout and dependencies. NEXT: native Node suites, full offline runner, audited backend lockfile/npm ci and actual Rules/Admin Emulator, then manual backup, owner/orphan audit, Auth/IAM/App Check, old-client compatibility, monitoring, rollback and approval. Former-owner direct access through legacy Rules is still unresolved. **WP-07 not DONE.**

---

## WP-07 — staged per-current-pupil legacy query for future Rules cutover (2026-11-01)

**PARTIAL.** The inactive WWW/PWA `prepareOwnerAttemptSdkPageReaders` now optionally builds server-only, owner-plus-current-pupil filtered legacy queries via `legacyReadScope:'current-students'`; cursor pagination stays per pupil, with same-owner transferred/deleted pupils excluded and checked against the confirmed roster. A new `attempts` composite index covers the proposed owner/student filters. The default owner-only mode, active `firebase.js`, Firestore Rules, Android/Room, schemas, backend and all live data are unchanged. The new client query **does not itself fix** direct former-owner SDK access: the legacy `allow read` still trusts archived `ownerUserId`.

Actually run: Node.js 22.16.0 native focused existing and new tests **28/28 PASS**, syntax **2/2 PASS**, on a reconstructed SHA-matched source subset. Not run: full eight-stage offline suite, real Firebase SDK/Admin/Rules Emulator, npm ci and audited backend lockfile, Gradle, browser, live rollout or Actions (quota). Before any opt-in activation or Rules tightening, prove index and query authorization in Emulator (including older clients, transferred/deleted profiles), review missing/orphaned legacy records, backup, IAM/Auth/App Check, monitoring/rollback and obtain manual approval. **WP-07 not DONE.**

---

## WP-07 — immutable student identity in legacy skill stats (2026-11-01)

**PARTIAL.** The previous `skillStats/{statId}` update rule permitted a parent who owns two pupils to rewrite an existing skill record's `payload.studentId` to the other pupil. The rule now preserves the old pupil ID on all updates, including overwrite-style `set`, while retaining normal corrections for the same pupil. Added a static regression for both legacy attempts and skill stats, plus a prepared Rules Emulator regression for a same-owner two-pupil case. No schema, Room, Android, WWW, backend dependencies, or production data changed.

Evidence: the actual GitHub static suite evaluated against the actual GitHub rules and required fixture files in an isolated JavaScript V8 adapter, 10/11 before, **11/11 PASS** after; edited CJS files parsed. Real Node full-checkout suite and Firebase Emulator **NOT RUN**. No production rules deployment, Actions, backend lockfile, npm ci, or migration. Old-owner direct legacy reads are still unresolved. NEXT: trusted full checkout and native suite, real local Rules Emulator, audit of old clients and existing data, manual approval/deploy/rollback plus backup, IAM/Auth/App Check, ownership audit and monitoring. **WP-07 not DONE.**

---

## WP-07 — explicit locale allowlist for offline Node children (2026-11-01)

**PARTIAL.** The offline runner previously forwarded arbitrary LC_* variables (including possible LC_API_TOKEN or LC_FIREBASE_KEY values) to its child test processes. The filter now permits only standard POSIX/glibc locale categories and existing basic host keys. This is defense in depth, not a filesystem/network sandbox, and does not change production services, schemas, Firestore Rules, Android, web, child records, private Sources or dependencies.

Actual verification: Node 22.16.0 isolated two-file subset with matching Git blob SHAs; two new tests reproduced the leak before patch, then 6/6 native tests PASS and 2/2 syntax checks PASS. Not run: full checkout/eight-stage runner, trusted backend/package-lock.json and npm ci, Firebase Admin/Rules Emulator, Android/WWW, live services or GitHub Actions (quota). Former-owner direct legacy reads, backup/current-owner-orphan audit, IAM/Auth/App Check, older-client compatibility, monitoring/rollback and manual acceptance remain outstanding. **WP-07 not DONE.**

---

## WP-07 — fail-closed Firestore Rules Emulator invocation (2026-11-01)

**PARTIAL.** The client Rules test suite clears all emulator Firestore documents between tests. The previous check only required a nonempty `FIRESTORE_EMULATOR_HOST`, which did not reject remote hosts, invalid ports or conflicting project variables. A dependency-free CJS guard now requires `demo-matkonkurs-rules` via the explicit project environment, checks all supplied project ID variables and a loopback endpoint with TCP port 1–65535, and executes before loading the Rules SDK. The preflight test is now included in the eight-stage offline runner. No Rules, backend SDK dependencies, migrations or production data were changed.

Actual verification: Node.js 22.16.0, 2/2 native preflight tests and 3 syntax checks PASS in an isolated reconstruction. The spawned suite used a stand-in with the same patched bootstrap, NOT the complete Rules suite or a real Firebase Emulator. Still required: full checkout/offline runner, audited backend lockfile and npm ci, actual Admin and Rules Emulator runs, manual Auth/App Check/IAM, owner/orphan and backup audit, legacy client compatibility, monitoring/rollback, deployment approval. Old-owner legacy direct reads are unresolved; WP-07 not DONE.

---

## WP-07 — shared demo-only gate for Firestore Admin emulator suites (2026-11-01)

**PARTIAL.** The general Admin emulator suite now uses the same dependency-free, fail-closed project/loopback/port policy as the inactive attempt-backfill Admin suite. Previously the general suite allowed a contradictory `GOOGLE_CLOUD_PROJECT` and a loopback host with TCP port 0 or greater than 65535. It now validates both project environment variables, restricts the port to 1–65535 and refuses before importing local backend runtime modules or the Firebase Admin SDK. Existing backfill gate behavior is preserved; no production service, Rules, schema, dependency, user data or migration is changed.

Actual evidence: Node.js 22.16.0, 2/2 focused tests and 3/3 syntax checks on a reconstructed subset (the general entrypoint was a lightweight stand-in after its gate), not a full-checkout run or SDK/emulator test. GitHub Actions skipped (quota). NEXT: reviewed `backend/package-lock.json` and `npm ci`, complete eight-stage offline suite, true Admin/Rules Emulator on demo projects, followed by separate manual Auth/App Check, IAM/billing/TTL/monitoring, old-client compatibility, backup/owner-orphan audit, rollback and deployment approval. Former-owner direct legacy reads remain unresolved. **WP-07 not DONE.**

---

## WP-07 — serializacja konfliktów w testach Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Poprawiono przygotowane, ale jeszcze niewykonane testy konkurencyjnej zmiany właściciela ucznia i edycji legacy. Poprzedni test wykonywał i oczekiwał na zewnętrzny zapis **wewnątrz** transakcji po `tx.get()`, co przy pesymistycznej blokadzie odczytu Firestore mogło zakleszczyć suite. Nowe scenariusze rozpoczynają pisanie równolegle **poza** transakcją i sprawdzają dwa legalne porządki serializacji: odmowę stworzenia kopii po zmianie źródła/właściciela albo utworzenie niezmiennej kopii **przed** zmianą. Używają precyzji nanosekund `createTime/updateTime`, wymagają neutralnej odmowy przy braku kopii, zachowują fikcyjne dane, ograniczone sprzątanie i bramkę demo projektu. Nie deklarują deterministycznej liczby retry; to nie jest dowód testu emulatorowego.

**Wykonane:** Node.js 22.16.0, 9/9 natywnych testów nowego helpera serializacji PASS, 2/2 kontrole składni helpera i testów PASS na odtworzonym lokalnie podzbiorze. Pełne testy `backend/emulator-tests/*.test.mjs` **nieuruchomione**: brak kompletnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i Firebase Emulator. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, Rules Emulator, Android/WWW, usług live, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** pełny checkout, audyt lockfile i `npm ci`, lokalna macierz offline oraz rzeczywiste testy Admin/Rules Emulator, w tym obserwacja obu możliwych kolejności zapisu. Bezpośredni odczyt legacy przez dawnego właściciela nadal nie jest rozwiązany. Przed wdrożeniem wymagane: backup, audyt bieżącej własności/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — real Admin SDK emulator regression fixtures prepared (2026-11-01)

**PARTIAL.** Added five SDK-backed, demo-project-only Firestore emulator cases for the inert transactional v1-to-v2 backfill (create-only conflict, owner transfer, legacy mutation/deletion, concurrent writes, and the read bridge). A fail-closed environment check executes before any SDK/backfill imports; two dependency-free Node regression cases verify rejection of absent or unsafe emulator configuration. Native Node.js 22.16.0 local subset: 2/2 guard tests PASS and 2/2 syntax checks PASS. The five actual emulator scenarios remain **unexecuted** due to missing reviewed backend lockfile, npm installation and emulator/complete checkout. No client, schema, Rules, Room, private Sources, production data or deployment changes. Continue with full offline suites, audited dependencies, Admin/Rules Emulator tests, backup/current-owner-and-orphan audit, IAM/Auth/App Check, old client compatibility, monitoring/rollback and manual operator acceptance. Former-owner direct legacy reads remain unresolved. **WP-07 not DONE.**

---

## WP-07 — atomic Student v1 identity check (2026-11-01)

**PARTIAL.** The inert privileged backfill transaction now checks current `students/{studentId}.studentId` matches the target parent path and current `ownerUserId` matches the legacy attempt owner. Both must be own data properties; accessor and Proxy inputs fail closed. Previously matching owner UID alone was insufficient. Additional ordinary Student v1 fields remain supported. Focused native Node 22 regression and prior transaction tests: **13/13 PASS**, syntax **3/3 PASS** on a reconstructed subset with a simplified WWW identity-path helper; not the full repository or Firebase SDK/Emulator. No data, schema, Rules, Room or dependencies changed. NEXT: full offline suites and SDK/Rules emulators, backend dependency lock/install validation and manual owner/orphan audit, backup, old-client compatibility, IAM/App Check, monitoring/rollback and explicit operator approval. Former-owner legacy direct reads remain unresolved. **WP-07 not DONE.**

---

## WP-07 — inert Admin backfill read bridge to atomic writer (2026-11-01)

**PARTIAL.** createOwnerFencedAdminBackfillAdapter({db}) supplies getLegacy/getStudentOwner/getV2 with strict canonical Firestore snapshot/path checks and createV2 bound to createAtomicOwnerFencedV2Writer(db). Constructor does nothing on import and performs no network/write before explicit method calls. V2 existence queries do not return private payloads. Tests on an isolated reconstructed Node 22 subset: 10/10 PASS with fake Firestore, 2/2 syntax checks; both new files match tested Git blob SHA, but existing dependencies were reconstructed rather than fully checked out. No real Firebase SDK/Rules Emulator, npm ci/verified lockfile, full offline suites, Android/Web build, live deployment or GitHub Actions (quota).

**NEXT:** full offline/SDK tests, fake-account Admin/Rules Emulator with retry/transfer race, verified backend lockfile and npm ci, then separate owner/orphan audit, backup, IAM/Auth/App Check, legacy-client compatibility, monitoring/rollback and operator approval. Legacy direct reads by former owners remain unresolved. No schema, Room, Rules, private Sources or user data changed. **WP-07 not DONE.**

---

## WP-07 — transactional owner-fenced create-only adapter (2026-11-01)

**PARTIAL.** Prepared `tools/attempt-backfill/atomic-owner-fenced-create.mjs` for operator-only v1 → v2 copying. A single Firestore Admin transaction reads the current `students/{studentId}` owner, unchanged legacy `attempts/{attemptId}`, and absent `attemptsV2` target before `transaction.create`. The earlier nontransactional adapter contract is retained for tests but must not be used for production migration. This is not a production backfill, a Rules deployment, an active client v2 switch or a repair of former-owner direct legacy reads.

Actual evidence: **7/7 native Node 22 tests using a fake transaction PASS**, 2 syntax checks PASS; imported WWW modules match `main` Git blob SHAs. No full checkout/offline matrix, Firebase Admin/Rules Emulator, trusted backend lockfile/npm ci, Gradle, browser/live tests or GitHub Actions (quota). NEXT: emulator race/parent/source/target validation with synthetic accounts, full eight-stage offline matrix, dependency audit, manual backup/current-owner-orphan audit, IAM/Auth/App Check, old-client compatibility, monitoring/rollback and explicit approval. WP-07 remains PARTIAL.

---

## WP-07 — bezpieczne kolekcje wejściowe create-only (2026-11-01)

**PARTIAL.** `readBackfillEntryOptions` odrzuca niegęste, zmodyfikowane lub większe niż 10 000 elementów prywatne tablice `legacyDocuments` i `existingV2Documents` zanim operatorowy backfill użyje `Array.map` albo adaptera SDK. Własne akcesory na indeksach nie są wykonywane, niestandardowe iteratory/dodatkowe pola/symbole i prototypy są odrzucane; Proxy nie jest sandboxem. Błąd API migracji pozostaje neutralny. Nowe natywne testy jednostkowe Node 22 na podzbiorze o zgodnych Git blob SHA: 2/8 PASS przed, 16/16 PASS po wraz z istniejącymi testami helpera; 3 kontrole składni PASS. Dwa dopisane testy integracyjne nie zostały uruchomione. Bez produkcyjnych odczytów/zapisów, zmiany reguł, schematu lub zależności. Cały runner offline i Firebase Emulator nieuruchomione (brak pełnego checkoutu/DNS); backend lockfile i `npm ci` nadal wymagają zaufanego npm. Pozostają backup, audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. Odczyt legacy przez dawnego właściciela nadal otwarty. **WP-07 nie DONE.**

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

**WP-07 PARTIAL.** Operatorski, nieaktywny `copyLegacyAttemptsCreateOnly` odrzuca teraz arytmetycznie sprzeczne `startPoints/earnedPoints/totalPoints` zarówno w planie, jak i przy ponownych odczytach przed `create`. 32/32 testy w izolowanej adaptacji V8 (31/32 przed poprawką), bez natywnego Node i Firebase Emulator; Nie wykonano pełnego checkoutu ani 8-etapowego runnera offline (DNS github.com), natywnych testów Node repo, backend/package-lock.json (brak), npm ci, Firebase Admin/Rules Emulator, Gradle, Vite/przeglądarki ani produkcyjnej migracji. GitHub Actions pominięto ze względu na limit. Przed migracją wymagane: backup, audyt aktualnej własności uczniów i osieroconych dokumentów, IAM/Auth/App Check, Rules/Admin Emulator na fikcyjnych kontach, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. Bez zatwierdzenia nie włączać zapisu v2 ani nie usuwać legacy. Nie włączać migracji ani nie uznawać WP za DONE.

---

## WP-07 — automatic discovery of offline operator regressions (2026-10-31)

**PARTIAL.** The offline runner now retains its mandatory historical regression list and automatically discovers newly added `*.test.mjs` files directly under `tools/` and `tools/attempt-backfill/`. Missing mandatory tests or missing/empty tool directories fail precheck; Firebase SDK/emulator tests remain separate. Node 22 focused tests on the new discovery module: **3/3 PASS**, two syntax checks PASS. Runner integration tests have been added but not run against the complete repository because checkout DNS is unavailable. No backend lockfile/npm install, Firebase Emulator, data migration, Rules deployment, IAM/App Check or other manual evidence. Actions skipped (quota). **WP-07 not DONE.**

---

## WP-07 — active legacy public Attempt v1 shape gate (2026-10-31)

**PARTIAL.** The active web history now checks types and bounds of every present public field after the Firestore envelope is detached; a row claiming `schemaVersion:'1.0'` must also be complete, have coherent scoring/counts and valid ranking compatibility fields. Older partial history without a declared version remains compatible but is not accepted as complete v1 evidence. Any invalid row refuses the whole remote page and preserves local history. Actual native Node 22 tests on a reconstructed six-file subset with GitHub-matching blob SHAs: both focused helper and active page suites **18/18 PASS**, six syntax checks PASS. This is not the complete checkout or full offline matrix. No schemas, Firestore Rules, Room, dependencies, private Sources, production data or deploy changed. NEXT: full Node/offline matrix, audited backend lockfile, Firebase Rules/Admin Emulator on fictitious accounts, and separate manual ownership, compatibility and rollout approvals. Legacy server read permissions remain unresolved. **WP-07 not DONE.**

---

## WP-07 — read-only mirror coverage inventory (2026-10-30)

**PARTIAL.** Added an operator-only, aggregate-only legacy/v2 mirror comparator using unfiltered Admin SDK streams and the composite pupil/attempt identity. It detects missing copies, different payloads and orphaned versioned records without writes or leaking child identifiers. Double enumerations and revision/count checks are not a transaction or parental entitlement check. Native Node 22 isolated tests: **9/9 PASS**, syntax: **2/2 PASS**; no complete checkout, Firestore Emulator, npm install, production data or rollout. Existing backend lockfile and manual acceptance gates remain outstanding. Next: offline matrix, verified dependencies, Admin/Rules Emulator, separate parent ownership audit and controlled migration approvals.

---

## WP-07 — active web history pages require committed server data (2026-10-30)

**PARTIAL.** Active legacy WWW/PWA history now uses `getDocsFromServer` for indexed and fallback pages and rejects query/document snapshots with cache, pending writes or missing confirmation metadata before inspecting any row. It also refuses inconsistent document paths, owners and Attempt IDs; the existing current-student roster gate still applies. This is an active client safeguard only: legacy Firestore Rules, older clients, v2 migration, backend, and live data remain unchanged. Native Node 22.16.0 focused tests **7/7 PASS** and two syntax checks **PASS** on a SHA-matched isolated subset; static branch integration inspection **PASS**. No full checkout/offline matrix, trusted backend lockfile, npm ci, Firebase SDK/emulators, Gradle, Vite, production deploy or manual acceptance. Actions skipped due quota. Next: emulator tests, owner-rule strategy for old clients, verified lockfile and full regression matrix, then backup/IAM/Auth/App Check/rollout/rollback approvals. **WP-07 is not DONE.**

---

## WP-07 — active legacy history owner-roster guard (2026-10-30)

**PARTIAL.** The live WWW/PWA legacy `loadHistory` now requires two server-confirmed owner-scoped `students` snapshots and validates every returned attempt's `studentId` against the original roster. Missing/transferred pupils, added/replaced children, cached/pending snapshots and account changes fail closed without replacing local/pending history. The adapter remains on legacy `attempts` and does not enable the prepared v2 dual-read. Native Node 22 isolated helper tests **8/8 PASS**, syntax checks **2/2 PASS**; full repo/integration tests, SDK/emulators and manual acceptance not run. GitHub Actions skipped due quota.

**Remaining server gap:** legacy Firestore Rules still allow reads based on historical `ownerUserId`. This client-only guard does not protect old clients or direct SDK reads. Adding a per-pupil Rules condition may invalidate owner-wide queries; migration/Rules strategy needs explicit emulator compatibility tests and operator approval. No live data, schema, Room or dependency changes. NEXT: complete Node offline tests, verified backend lockfile, Firebase Rules/Admin Emulator, private orphan audit and manual backup/IAM/Auth/App Check/rollout/rollback gates. WP-07 is **not DONE**.

---

## WP-07 — bieżący właściciel musi posiadać każdego ucznia z historii (2026-10-30)

**PARTIAL, przygotowane bez aktywacji.** Skomponowany czytnik v1/v2 waliduje znormalizowane `studentId` wobec początkowej oraz końcowej serwerowej listy uczniów właściciela. Sam archiwalny `ownerUserId` nie daje prawa do wyniku po usunięciu lub przeniesieniu ucznia. Brak członkostwa blokuje cały odczyt, nigdy nie zmienia ani nie kasuje danych. 35/35 adaptowanych callbacków V8 PASS, wcześniej 33/35; brak natywnego Node/Emulator i manualnego evidence. Dalej: pełna macierz offline, backend lockfile/SDK, fikcyjny Rules Emulator i bramki migracji; WP-07 nie jest DONE.

---

## WP-07 — końcowy odczyt listy uczniów podczas przygotowanego dual-read (2026-10-30)

**PARTIAL.** Nieużywany przez aplikację adapter właściciela pobiera ponownie `students` po stronicowanych odczytach historii. Weryfikuje identyczny zestaw uczniów, powiązanie ownera, sesję i serwerowe metadane zatwierdzenia; odrzuca usunięcie, zmianę ownera, dodanie albo zamianę ucznia w trakcie odczytu. Nie jest to transakcyjny Firestore snapshot i nie upoważnia do migracji. Brak zmian schematu, Rules, Room, zależności i aktywnego odczytu. **64/64 adaptowanych testów V8 PASS**, 4 sondy starej/nowej wersji; brak natywnego pełnego Node, Firebase Admin/Rules Emulator, zaufanego `backend/package-lock.json`, `npm ci`, live oraz manualnych bramek. GitHub Actions pominięto (limit). **NEXT:** pełna macierz offline, fikcyjny emulator, ręczny audyt/backup/IAM/Rules/App Check, zgodność starych klientów i rollback. WP-07 pozostaje PARTIAL.

---

## WP-07 — revision-confirmed Attempt v2 inventory (2026-10-30)

**PARTIAL.** The operator-only Admin SDK inventory now requires two complete collection-group streams with identical document paths and Firestore `updateTime` metadata, in addition to counts before and after. This detects edits and equal-count replacements observed between reads, but is not a transactional snapshot and doubles scan reads. No writes, schema changes, live migration or client activation. Actual verification: 12/12 adapted V8 test callbacks plus 10/10 focused probes; no native full-repo Node, real SDK, emulator, verified backend lockfile or manual gates. GitHub Actions skipped due quota. Continue WP-07 acceptance using `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

## WP-07 — create-only backfill odrzuca niespójne archiwalne wyniki (2026-10-30)

**PARTIAL.** Operator-only biblioteka backfill korzysta teraz ze wspólnego `isCoherentAttemptScore` również podczas preflightu i ponownego odczytu: fałszywy procent, `maxPoints=0` lub nadwyżka punktów nie przechodzą do magazynu v2. Akceptowane są zachowane zaokrąglenia i ujemne punkty po karach przy 0%. Nie ma deployu, zmiany reguł, danych lub nowych zależności. Natywne testy Node 22.16.0: 16/16 PASS w odtworzonym podzbiorze; brak pełnego offline runnera, Firebase Emulator i manualnego evidence. `backend/package-lock.json` nadal wymaga przeglądu/utworzenia po dostępie do zaufanego npm. GitHub Actions pominięto. Szczegóły: `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

## WP-07 — owner-scoped Firestore SDK pagination adapter prepared, not enabled (2026-10-30)

**PARTIAL.** The new `web/src/attempt-firestore-pages.js` injects existing modular Firestore SDK operations, uses server-only reads, owner-scoped student and attempt queries, document-ID pagination with a +1 sentinel, bounded student enumeration and opaque single-use cursors. Versioned attempts are queried only under validated student paths, never with an unrestricted collection-group query. Late Auth responses, cache reads, malformed results and SDK errors fail closed. Raw records are not trusted until the existing dual-read reconciler validates their envelopes. No live Firebase/SDK call, client activation, migration, source upload or Rules deployment occurred. No additional packages or lockfile updates.

Focused Node 22.16.0 tests on a reconstructed SHA-matched subset: **13/13 new SDK-stub tests and 11/11 existing coordinator tests PASS**, plus **2/2** syntax checks. This is not a browser, real SDK, Rules Emulator, full offline matrix or end-to-end result. Backend lockfile and manual WP-07 gates remain outstanding; Actions skipped intentionally due quota. See `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---

## WP-07 — create-only backfill library prepared, not executed (2026-10-29)

**PARTIAL.** The new operator-only `tools/attempt-backfill/create-only.mjs` follows the previous Attempt v2 path preflight. It defaults to dry-run counters, rejects unexpected/private fields and foreign student ownership, re-reads and compares legacy source, and relies solely on a documented atomic create-if-absent adapter after explicit operator acknowledgements. Those acknowledgements are **not independently verified evidence**. No production Admin SDK adapter, backfill, rules deploy, client switch, contract migration or child data has been run.

Actually verified: Node.js 22.16.0 focused synthetic tests **13/13 PASS** in an isolated checkout subset with matching blob SHAs, two module/test syntax checks. Added test to the existing eight-stage offline matrix, but the full matrix, Firebase emulators, dependency installs, Gradle, browser and cloud acceptance were NOT run due checkout DNS. Actions intentionally skipped due quota. Keep WP-07 PARTIAL. NEXT: full checkout, emulator/manual security gates and reviewed backend lockfile, then controlled nonproduction migration, dual-read and rollback. See `docs/ATTEMPT_STORAGE_V2_WP07.md`.

---
## WP-07 — student-scoped Attempt v2 storage preparation (2026-10-29)

**PARTIAL.** A future noncolliding location `students/{studentId}/attemptsV2/{attemptId}` now has owner/student/attempt-bound Firestore Rules and a read-only migration preflight helper with isolated Node tests. Payload remains Attempt v1. Existing `attempts/{attemptId}` writes/reads and Android Room are unchanged; no backfill, client rollout, Rules deployment, npm install or Firebase Emulator acceptance has occurred. The full migration, dual-read, old-client strategy and rollback are specified in `docs/ATTEMPT_STORAGE_V2_WP07.md`. Node 22 isolated helper test 8/8 PASS, syntax 2/2 PASS; Rules Emulator tests committed but not run. Keep WP-07 PARTIAL and all prior dependencies/manual gates intact; Actions intentionally skipped (quota).

---

## WP-07 — fail-closed collisions of legacy attempt IDs (2026-10-29)

**PARTIAL.** After the local two-part history identity fix, Firestore still persists `attempts/{attemptId}`. To prevent one parent's second pupil from silently overwriting the first, Firestore Rules now require `payload.studentId` to remain unchanged on update. WWW/PWA synchronization acknowledgments and deletion filter by (studentId, attemptId); a read-and-delete transaction checks the stored pupil identity and retries on concurrent edits. Save errors leave the local pending copy intact. This is a compatibility safety gate, **not** a schema migration and **not** a solution allowing two colliding IDs to coexist remotely. Future versioned document IDs and a non-destructive migration must be designed and tested with old clients. No changes to Room, Sources/PDF, private answer keys, child personal data or npm dependencies.

Executed: reconstructed Node 22 focused unit test **7/7 PASS**, helper/test syntax **2/2 PASS**. New complete WWW/Rules regression suites, full offline suite, npm ci, Firebase emulator, Android/WWW browser and live cloud gates remain unexecuted. GitHub Actions deliberately skipped due quota. Backend lockfile and manual security/production evidence remain outstanding. **WP-07 is not DONE.**

---

## WP-07 — history merge integrity across student profiles (2026-10-29)

**PARTIAL.** WWW/PWA local history deduplication now uses the student ID together with the attempt ID instead of discarding a second pupil's colliding entry. When local and remote copies of one pupil's attempt disagree, the score arithmetic already required for archived statistics decides precedence; coherent wins over contradictory percentages, with local precedence retained on ties. Invalid unique entries remain recoverable. No Attempt v1/Firestore/Room migration or permission changes, and this is **not** a guarantee against document-path ID collisions in Firestore. Focused native Node 22 tests on reconstructed helper: 7/7 PASS, 2/2 syntax; whole checkout/SDK/emulators/Gradle and manual acceptance remain missing. Actions deliberately skipped. **WP-07 not DONE.**

---

## WP-07 — trustworthy archived WWW statistics (2026-10-29)

**PARTIAL.** A finite but inconsistent percentage in restored local/remote history (for example 2/10 points and 99%) previously inflated the average/best result despite the score text being escaped. A shared SDK-free guard now verifies the percentage against the legacy scoring formula with a 0.5-point rounding tolerance, rejects zero maxima and unsafe types, and computes aggregate statistics from trusted percentages only. Corrupt records are preserved and counted as archived sheets, but excluded from averages; the UI warns instead of silently showing false performance. With no valid score the average/best display is a dash, not a fabricated 0%. No schema, Room, Firestore Rules, private answer key, Sources/PDF, dependency or child-data changes.

Executed: Node 22.16.0 reconstructed focused test suite **12/12 PASS**, syntax **2/2 PASS**, exact helper blob matched GitHub; source-level V8 syntax parse of four updated branch files **4/4 PASS** (imports removed for parse-only). This is not a full checkout test or browser execution. Still missing: complete eight-stage offline suite, reviewed `backend/package-lock.json`, controlled npm installs, Firebase Admin/Rules Emulators, Android/WWW/PWA and live Auth/App Check/Gemini/Vertex plus manual IAM/billing/TTL/monitoring/deployment evidence. GitHub Actions skipped due quota. **Do not mark WP-07 DONE.**

---

## WP-07 — safe display of archived web scores (2026-10-29)

**PARTIAL.** Legacy history may contain locally restored, malformed point fields. The web history view previously inserted `totalPoints`/`maxPoints` directly into `innerHTML`. The SDK-free `presentHistoryScore` now accepts only finite numeric scores/percentages and emits a neutral label for invalid data; the UI escapes the label, while local records are retained rather than dropped. The completed-result heading escapes its numeric fields too. Native isolated Node 22 helper tests: **7/7 PASS**, syntax checks **2/2 PASS**. No full browser/Android/SDK/emulator/npm/production acceptance, no changed schemas, rules, private answer keys, child data, or Sources/PDF. GitHub Actions skipped due quota. **NEXT:** full offline suite, verified backend lockfile, controlled npm installs, Firebase Emulator and manual cloud/client gates; not DONE.

---

## WP-07 — Firestore client operations isolated across account changes (2026-10-29)

**PARTIAL.** The WWW client now fences account-bound student reads, ranking reads and profile/attempt mutations on the same Firebase Auth user object before and after awaited SDK operations, with a second guard between a record read and a dependent write/delete. The history callback also uses the original Auth user identity rather than only UID, rejecting stale results after sign-out/re-login on the same UID. A stale operation rejects with `session/changed`. No new schema, rule, migration, child data or source material is introduced; the client-side fence cannot replace Firestore Rules or cancel an already sent request. Native Node 22 focused guard tests 6/6 PASS; no full Firebase SDK, browser, emulator or live acceptance. Actions skipped (quota). **NEXT:** complete WP-07 acceptance and verified backend lockfile. Not DONE.

---

## WP-07 — WWW account-change fence for indexed history (2026-10-29)

**PARTIAL.** Indexed history reads now check the active account before starting and after the awaited result; delayed index failures cannot flip the fallback mode after logout. Owner-only pagination retains its existing per-page checks. A stale result is rejected with `session/changed`. Added five `cloud-utils-account-switch.test.js` cases. Actual checks: 6/6 targeted V8 probes, 24/24 adapted callbacks across three regression suites; no native Node full checkout, Firebase emulator, npm install, browser, Gradle or deployment due local DNS. No schema, rules, contract, child data, private source or answer-key change; Actions skipped (quota). **NEXT:** full checkout / offline suites / reviewed backend lockfile and complete manual WP-07 gates. Not DONE.

---

## WP-07 — web SDK error accessor hardening (2026-10-29)

**PARTIAL.** `cloud-utils` fails closed on throwing/revoked/volatile provider error metadata, without coercing untrusted objects to strings. Indexed history fallback still requires genuine Firestore index evidence; known Auth/App Check guidance is static. Original module and two regression suites from the branch: 15/15 focused checks and 19/19 adapted V8 callbacks PASS; no native full-checkout Node, emulator, dependency install, Android or browser evidence. Manual IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex and deployment still pending; backend lockfile remains unreviewed. Actions skipped (quota). No schema/rules/private Sources/answer-key changes. **NEXT:** native `node --test web/src/cloud-utils.test.js web/src/cloud-utils-accessors.test.js`, eight-stage offline matrix, reviewed backend lockfile and full WP-07 gates. Do not mark DONE.

---

## WP-07 — visual label semantic integrity for Android and WWW (2026-10-29)

**PARTIAL.** Both clients now reject non-text labels, dropped unknown polygon sides, blank required chart/table headings and misleading axis point names (including prototype-like keys). Finite numeric table cells and optional blank cube face captions remain supported. Current shared schemas, Room/Firestore and answer-key separation are unchanged. V8 adapted web regression **9/9 PASS**; Kotlin helper compiled against stubs, **not** full Android/Gradle. Full checkout tests, audited backend lockfile, installs, emulators and manual Firebase/Vertex/client acceptance remain pending. Actions skipped due quota. **NEXT:** complete WP-07 validation; do not mark DONE.

---

## WP-07 — nieprawidłowe opcjonalne pola grafik Android/WWW (2026-10-29)

**WP-07 PARTIAL.** Wygenerowany model mógł przesłać np. `filledCells: {}`, `points: []`, `labels: "tekst"` albo `faceLabels: null`. Android i WWW cicho zastępowały takie *obecne, lecz niepoprawne* struktury pustymi listami/mapami; uczeń mógł otrzymać niekompletny rysunek. Oba parsery odrzucają teraz niepoprawny typ obecnego pola. Całkowite pominięcie pola nadal daje dotychczasowy pusty domyślny zbiór; poprawne dane zachowują wynik. Renderer WWW odrzuca też niepoprawny, nienullowy payload `false` / `0` / pusty tekst zamiast po cichu ukrywać rysunek. Poprawne `null` / brak grafiki nadal są dozwolone. Bez migracji, zmian kontraktów, Room/Firestore/Rules, zależności, danych dzieci i prywatnych Sources/PDF.

**Faktyczne kontrole:** na bajtach `web/src/visual.js` z GitHub, po modyfikacji w V8: 11/11 wadliwych payloadów odrzuconych, 10/10 poprawnych/nieobecnych zachowań i 8/8 renderów; poprzednio 8/8 wadliwych kolekcji akceptowano oraz 3/3 błędne falsy payloady pomijano. Fragment składni czterech Kotlinowych bramek `?: if (...) throw ... else ...` skompilowano `kotlinc` na atrapach klas JSONObject, **nie** jest to kompilacja modułu Android. Testy Node i JUnit zostały zapisane, ale pełnego checkoutu nie udało się pobrać (DNS), więc natywnych testów Node, Gradle i emulatora **nie wykonano**. GitHub Actions celowo pominięte (limit).

**NEXT:** pełny checkout, `node --test web/src/visual.test.js web/src/source-visual.test.js`, `node tools/run-offline-tests.mjs`, `gradle --no-daemon testDebugUnitTest`, zweryfikowany `backend/package-lock.json`, `npm ci`, Firebase Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA oraz wdrożenie. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — fail-closed WWW visual numeric inputs (2026-10-29)

**PARTIAL.** Legacy WWW diagram normalization refuses missing/null/boolean/empty/object numeric coordinates and rejects malformed explicitly supplied chart `yMax` instead of inventing zero or a fallback scale. Correct numbers and decimal numeric strings retain their prior meaning. Five Node regressions are checked into `web/src/visual.test.js`; 31/31 focused V8 probes passed on the edited module. Native full-checkout Node, npm, Firebase Emulators, browser, Android and live services were not run (DNS). No schemas, persistence, rules, dependencies or private reference PDFs changed. Actions skipped (quota). NEXT: trusted full checkout and WP-07 acceptance including reviewed backend lockfile, emulator and manual cloud/client evidence. **WP-07 is not DONE.**

---

## WP-07 — web errors without provider diagnostic leakage (2026-10-29)

Status **PARTIAL**. User-visible web error mapping no longer forwards untrusted SDK messages, synthetic index-fallback messages, arbitrary AI error codes or inherited JavaScript object properties. Known Firebase/Auth/App Check scenarios retain static support hints; unknown diagnostics fail to a neutral message without source paths, tokens or student identifiers. This change does not affect Firebase rules, data ownership, schemas or dependencies.

Verification: 12/12 focused V8 probes against the edited production module. The native `web/src/cloud-utils.test.js` regression was committed but not run on a full checkout. Actions intentionally skipped (quota). Still required: complete Node/offline suites, reviewed backend lockfile, controlled npm installation, both Firebase Emulators, production security/IAM/billing/monitoring/App Check/Gemini/Vertex and Android/WWW/PWA acceptance. WP-07 is NOT DONE.

---

## WP-07 — legacy WWW history export completion integrity (2026-10-29)

**PARTIAL.** `web/src/completed-attempt-guard.js` verifies a saved
completed session against a second deterministic `evaluateExam` pass
before `toAttempt` exports any offline history. It checks bounded
timestamps, current question IDs and point maxima, detailed saved
answers/flags/points, totals, counts and percentages. Active sessions
and corrupt completions do not produce history records. `finishSession`
validates before committing; restore re-scores from locally saved
answers without deleting them. All exported attempts remain
`rankingEligible:false`. This is a local integrity guard, **not**
trusted backend proof or isolation of `PrivateAnswerKey`.

Node.js 22.16.0 checks actually executed: 6/6 native guard regressions,
2/2 reconstructed `session.js` integration with synthetic dependencies,
3/3 syntax checks, SHA match of three production/tested GitHub blobs.
Full checkout tests, reviewed backend npm lockfile, npm ci, Firebase
emulators, browser/Android and live cloud acceptance not run. GitHub
Actions skipped (quota). No new packages, data schemas, Firestore
Rules, Room migration, child data or private Sources/PDF exposure.

**NEXT:** full checkout web tests and eight-stage offline matrix,
trusted backend lockfile, controlled install, emulator and manual
security/deployment acceptance. **WP-07 not DONE.**

---

## WP-07 — print scorer consistency gate (2026-10-29)

**PARTIAL.** Legacy WWW solution export now requires internally
consistent `evaluateExam` totals, percentage, item counters and
per-question IDs/flags/points, not only completion timestamps.
Negative quarter penalties and partial decision scoring remain valid;
ordinary paper print still excludes answers. This is not server-side
answer-key isolation or an authoritative completion receipt.
Targeted Node 22 test: **7/7 PASS**; syntax **2/2 PASS** with
a `visual:null` renderer double. Full repo/offline matrix,
root/backend npm ci, Firebase emulators, live services and
manual Android/WWW/PWA acceptance were not run. GitHub Actions
skipped due to exhausted quota. No schema/dependency/rules changes.
**NEXT:** full checkout, eight-stage offline suite, trusted backend
lockfile and complete local/manual WP-07 acceptance.

---

## WP-07 — bezpieczna interpolacja metadanych w wydruku WWW (2026-10-29)

**PARTIAL.** `web/src/print.js` koduje teraz `profile.grade` i `question.points` przed interpolacją w HTML dokumentu `window.open/document.write`. Pozostałe pola tekstowe miały już `escapeHtml`, wizualizacje zachowują odrębną walidację. Test regresyjny symuluje wstrzyknięcie aktywnych znaczników w obu trybach wydruku. Granica aktywnych/ukończonych sesji nie uległa zmianie; lokalny legacy klient nadal przechowuje klucz odpowiedzi.

Wykonano rzeczywiste `node --test web/src/print.test.js` na identycznych GitHub-blobach w Node 22.16.0 (**4/4 PASS**) i `node --check` (**2/2 PASS**) z atrapą `visual.js` dla `visual:null`. Pełny checkout, npm ci, Vite/Chromium, Firebase Emulator, Gradle, live Auth/App Check/Gemini/Vertex i manualne IAM/billing/TTL/monitoring/wdrożenie **nie zostały wykonane**. Zaufany `backend/package-lock.json` nadal niezatwierdzony, Actions pominięte (limit). Nie modyfikowano kontraktów, schematów, Room, reguł, zależności i poufnych źródeł.

**NEXT:** pełna macierz offline na checkoutcie, audyt backend lockfile, kontrolowane instalacje, Firebase Emulator, rzeczywisty eksport w przeglądarce i manualny odbiór. **WP-07 nadal PARTIAL.**

---

## WP-07 — browser JavaScript and local CommonJS syntax checks (2026-10-28)

**WP-07: PARTIAL.** The existing seventh offline stage now parses
`.mjs`, `.js` and `.cjs` files in backend/shared/importer plus
`web/src`, the Vite config, local Firebase certificate tooling and
`tests`. Critical files are required. Node `--check` does not execute
modules, resolve imports or replace browser/Gradle/SDK tests.

Executed: Node 22.16.0, exact GitHub-blob-identical local module/test
copies, **6/6 tests PASS**, **2/2 syntax checks PASS**. Two intentionally
broken JS/CJS fixtures were detected. Not executed: full checkout
seven-stage matrix, dependency installs, Firebase emulators, live
services, Android/WWW/PWA acceptance or deployment. The trusted
`backend/package-lock.json` and manual IAM/billing/TTL/monitoring,
Auth/App Check/Gemini/Vertex evidence are still missing. Actions skipped.
**NEXT:** full offline matrix, reviewed backend lock, controlled installs,
emulators and manual gates. **Do not mark WP-07 DONE.**

---

## WP-07 — offline syntax coverage without Firebase SDK (2026-10-28)

**PARTIAL.** The dependency-free offline matrix now includes a seventh
stage parsing backend production and emulator-test entry points, shared
contracts, tools and the Sources importer with native Node `--check`.
A complete checkout is required for the actual matrix. The syntax
stage never imports Firebase/GenAI or executes tested source files;
it does not replace npm dependencies, runtime tests or Firebase emulators.

Native Node.js 22.16.0 executed **15/15 focused regressions PASS**
and **4/4 syntax checks PASS** on four byte-identical committed blobs.
The synthetic seven-stage matrix passed **7/7**, while an injected
syntax error correctly resulted in **6/7** with a failure report. The focused fixture catches malformed modules, absent
targets and inherited startup-code environment values. This is not
evidence for full source coverage on a real checkout, root/backend
`npm ci`, Firebase Admin/Rules Emulator, real App Check/Vertex/Gemini
or Android/WWW/PWA integration. No data, schema, package versions,
rules, Room or private Sources/PDF changed. Actions intentionally skipped.

**NEXT:** recover full checkout and run `node tools/run-offline-tests.mjs`
(7 groups), audit trusted `backend/package-lock.json`, install dependencies,
run local Firebase emulators, then complete manual IAM/billing/TTL/
monitoring/cloud/client/deployment acceptance. **WP-07 remains PARTIAL.**

---

## WP-07 — klucze uzasadnień dystraktorów (2026-10-28)

**PARTIAL.** Walidatory private answer key i pisarza Gemini odrzucają
nazwy pól prototypowych i prywatnych (`__proto__`, `sourceText`),
niewidoczne znaki oraz duplikaty `A/a` lub `A/Ａ` po NFKC.
Przed poprawką 5 błędnych map przechodziło, po poprawce 18/18
izolowanych prób V8 PASS. Regresje Node dodane, ale pełnego
checkoutu i macierzy nie uruchomiono (DNS GitHub). Bez zmian
kontraktu v1, scoringu, zależności, Firestore/Room/Rules
i prywatnych Sources/PDF. GitHub Actions pominięto (limit).
Wymagane: zatwierdzony `backend/package-lock.json`, root/backend
`npm ci`, oba Firebase Emulatory, manualne IAM/billing/TTL/monitoring,
Auth/App Check/Vertex/Gemini, Android/WWW/PWA i deploy.
**NEXT:** pełny checkout, macierz offline, przegląd lockfile, instalacje
i emulatory, następnie manualny odbiór. **WP-07 nadal PARTIAL.**
Dokument: `backend/PRIVATE_REASON_KEYS_WP07.md`.

---

## WP-07 — spójny werdykt niezależnej weryfikacji w partiach (2026-10-28)

**PARTIAL.** Adapter Gemini odrzuca od razu `qualityPassed: true`,
jeżeli choć jedna odpowiedź ma `mathChecked` albo `visualGrounded`
inne niż `true`. Wcześniej taki sprzeczny wynik przechodził do
kolejnej, płatnej partii weryfikatora; dopiero rdzeń odrzucał arkusz.
Werdykt negatywny nadal zatrzymuje dalsze partie. Nie zmieniono
kontraktów, modeli, Firebase, klientów ani prywatnego answer key.
Odtworzono błąd na oryginalnym adapterze (2 wywołania mimo fałszywej
kontroli), przetestowano helper natywnie (Node 22, 4/4 PASS,
2/2 składnia), a zmieniony adapter w V8 z mockiem modelu
odrzucił dwa przypadki po pierwszej partii; poprawny nadal działa.
Pełne testy integracyjne (dodane do repo) pozostają niewykonane
na kompletnym checkoutcie, podobnie jak npm ci i oba emulatory.
Brakuje zatwierdzonego backend/package-lock.json. Manualne bramki
IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex/Android/WWW
i wdrożenie bez zmian. GitHub Actions pominięto (limit).
Dokument: `backend/VERIFIER_CHECK_CONSISTENCY_WP07.md`.
**NEXT:** pełny odbiór WP-07, nie oznaczać DONE.

---

## WP-07 — shared PublicTest math notation parity (2026-10-28)

**PARTIAL.** The shared PublicTest visible-choice guard previously
used NFKC, collapsing mathematically distinct `x²/x2` and
`H₂O/H2O` options even when the backend writer accepted them.
It now matches the backend's NFC + fullwidth ASCII folding semantics.
Fullwidth/case/spacing/invisible duplicates and NFKC-canonical option
**IDs** remain guarded. This is a runtime semantic correction, not
a v1 schema, scoring, Firestore/Room, permissions, dependency or data
migration. Private answer keys and Sources/PDF stay isolated.

Native Node 22.16.0 on SHA-identical reconstructed helper/test files:
**7/7 focused tests PASS, 3/3 syntax PASS**. Five previous false
duplicate judgments reproduced in V8; full generator-protocol
integration regression committed but **not run** on a full checkout.
Missing full offline matrix, trusted backend lockfile, npm ci, both
Firebase emulators, live Auth/App Check/Gemini/Vertex and manual
cloud/client/deployment acceptance; Actions skipped (quota).
**NEXT:** complete WP-07 local and manual gates. Do not mark DONE.

---

## WP-07 — approved answerFormat distribution mass (2026-10-28)

**PARTIAL.** Approved WP-05 featureDistributions.answerFormats now requires a nonempty distribution with total weight 1, allowing six-decimal rounding of source counts. Skills, mechanisms and visualElements remain multi-label and are not forced to sum to 1. The optional distribution family remains optional; no schema/Room/Firestore/contract/version change. Existing invalid approved records need Admin-side review rather than silent rewrite.

Native reconstructed Node 22.16.0 targeted tests: baseline 1/3 PASS, fixed 3/3 PASS; syntax 2/2 PASS. Full checkout, lockfile npm ci, Firebase emulators, live cloud and Android/WWW acceptance not run. GitHub Actions skipped (quota); WP-07 remains PARTIAL. NEXT: complete full local acceptance and manual gates.

---

## WP-07 — reject markup-like numeric answer payloads (2026-10-28)

**PARTIAL.** A new-generation numeric private answer or independent blind-verifier response must not qualify merely because a numeric prefix precedes HTML-like markers, code delimiters, @/# labels or pictographs. The shared backend lexical guard now rejects such inputs while allowing ordinary quantities, units, math punctuation and symbolic constants. This is neither an HTML sanitizer nor a mathematical proof; legacy client scoring and stored attempts are unchanged.

Actually run: Node.js 22.16.0 focused native regression **2/2 PASS**, two syntax checks **2/2 PASS** and 29 targeted JS probes. Complete checkout offline suite, trusted backend lockfile, npm ci, Firebase Admin/Rules Emulator and manual cloud/client acceptance **not run**; Actions skipped (quota). No schema, dependency, Firebase rules, Room, child data or private Sources/PDF change. **NEXT:** complete WP-07 local and manual acceptance. **Do not mark DONE.**

---

## WP-07 — npm NODE_ENV/NODE_PATH preflight (2026-10-28)

**PARTIAL.** Before root/backend npm ci, the existing execution guard
now rejects nonempty NODE_ENV or NODE_PATH in any casing. Production
NODE_ENV causes npm to omit devDependencies (including root Firebase
test tools); NODE_PATH can change Node module resolution. Existing
npm configuration and Node loader/TLS gates remain unchanged. No
dependency versions, data contracts, Android/WWW, Firestore/Room/Rules,
secrets or private source PDFs changed.

Node.js 22.16.0 focused regression: **9/11 PASS before**
(two reproduced failures), **11/11 PASS after** and **2/2 syntax PASS**;
native npm config lookup confirmed production omits dev packages.
No full checkout, npm ci, installed package tests, emulators, live SDK,
manual deployment/clients or GitHub Actions (quota) were run.
Still missing trusted backend/package-lock.json.
**NEXT:** full offline matrix, reviewed backend lockfile, npm ci,
Firebase Admin/Rules Emulator and manual cloud/client acceptance.
Do not mark WP-07 DONE.

---

## WP-07 — minimal offline test subprocess environment (2026-10-28)

**PARTIAL.** All six offline suites now receive only an allowlist of basic
host/locale/Java/terminal settings; inherited credentials, npm configuration,
proxy settings and home-directory hints are not forwarded. The parent process
and operating-system filesystem/network access remain outside this control.
Native Node 22.16.0 isolated helper tests: **4/4 PASS**, syntax **2/2 PASS**,
including a real subprocess. The complete checkout matrix and runner integration
tests were **not run**, nor were npm ci, Firebase emulators or live/manual
cloud and client checks. Actions skipped (quota). **NEXT:** WP-07 acceptance.

---

## WP-07 — isolated Node startup environment for offline test children (2026-10-28)

**PARTIAL.** The six offline regression commands no longer inherit any
`NODE_*` variable, including `NODE_OPTIONS`, `NODE_PATH`,
`NODE_ENV` and `NODE_TEST_CONTEXT`. This prevents ambient loader hooks
from silently changing child test execution, but does **not** sandbox
test code or protect a parent Node process that started with unsafe flags.
On the reconstructed runner and two new focused tests, native Node 22.16.0
reported **2/2 PASS**, and both syntax checks passed. Full checkout
regressions, reviewed backend lockfile, npm ci, Firebase emulators and
manual cloud/client evidence were not executed. Actions intentionally
skipped (quota). **NEXT:** finish WP-07 acceptance gates.

---

## WP-07 — hidden Unicode numeric key preflight (2026-10-28)

**PARTIAL.** New numeric answers are rejected if they contain
Default_Ignorable_Code_Point or nonrendering C0/C1/DEL controls
(other than TAB/LF/CR); writer and blind verifier both enforce the same
preflight. Historical scores, schema v1, Room, Firestore Rules, dependencies
and private Sources/PDF remain unchanged. Focused native Node 22.16.0
on reconstructed helper/tests: **9/9 PASS**, syntax **2/2 PASS**;
V8 probes on actual GitHub helper code: 20/20 post-change PASS.
Full checkout integration tests, audited backend lockfile, `npm ci`,
Firebase Emulators, live Auth/App Check/Gemini/Vertex and manual client
acceptance are **not** done. GitHub Actions skipped due quota.
**NEXT:** complete WP-07 offline, dependency, emulator and manual gates.

---

## WP-07 — malformed numeric interior operands (2026-10-28)

**PARTIAL.** The server-side preflight for newly generated numeric keys
and independent verifier answers now rejects incompatible adjacent
operators and ordinary multi-letter prose after an operator, without
changing legacy Android/WWW scoring or any shared schema. Unary signs,
symbolic operands, function notation, units and coordinates remain allowed.
This is lexical filtering, not mathematical evaluation.

Actual verification on a reconstructed four-file Node.js 22.16.0
subset: **12/12 focused tests PASS**, **4/4 syntax PASS**.
Integration regression cases were committed but not run against a full
checkout. `backend/package-lock.json`, full offline matrix, `npm ci`,
Firebase emulators and manual cloud/client gates remain outstanding;
GitHub Actions intentionally skipped (quota). See
`backend/NUMERIC_CONTENT_WP07.md`. **NEXT:** WP-07 acceptance.

---

## WP-07 — minimal demo emulator process environment (2026-10-28)

**WP-07 PARTIAL.** Both local demo Firestore commands now receive
only OS/locale/Java essentials and pinned demo-project IDs, followed
by isolated HOME/XDG settings. Arbitrary inherited credentials,
npm_config_*, NODE_OPTIONS and proxy secrets are not forwarded.
This is defense-in-depth, not a network sandbox, executable provenance
validation or live Firebase acceptance. Native Node.js 22.16.0 on
exact new helper/test source: **5/5 PASS**, syntax **2/2 PASS**.
Updated runner integration tests are committed but not executed
on a full checkout. Full offline suite, audited backend lockfile,
npm ci, both emulators and manual cloud/client gates remain open;
Actions skipped (quota). See backend/LOCAL_ACCEPTANCE_WP07.md.
NEXT: WP-07 acceptance.

---

## WP-07 — trailing operator preflight for new numeric answers (2026-10-28)

**PARTIAL.** The generation-time numeric key and independent
verification reject unfinished trailing arithmetic operators
(e.g. `5+`, `5/`, `x=5=`) without changing persisted scoring,
clients, schema versions, Rules, Room, dependencies or private Sources.
Node.js 22.16.0 targeted original+new helper tests **9/9 PASS**,
two syntax checks PASS; writer/verifier integration regressions were
committed but not executed on a full checkout. No reviewed backend
lockfile, `npm ci`, Firebase Emulator, live cloud, devices or manual
acceptance. GitHub Actions intentionally not invoked (quota).
Details: `backend/NUMERIC_CONTENT_WP07.md`. **NEXT:** full
WP-07 offline/lockfile/emulator and manual gates.

---

## WP-07 — balanced numeric answer delimiters (2026-10-28)

**PARTIAL.** Fresh numeric keys and blind-verifier decisions reject
unclosed, extra or cross-matched () / [] delimiters without changing
legacy Android/WWW scoring, contracts, Firestore/Room or private Sources.
Native Node.js 22.16.0 on SHA-identical helper/test: **7/7 PASS**,
syntax **2/2 PASS**; integrated regression tests are committed but not
run on a full checkout. No npm ci, backend lockfile, Firebase Emulator,
live SDK, Android build or manual acceptance. GitHub Actions skipped
(quota). See backend/NUMERIC_CONTENT_WP07.md.
**NEXT:** complete WP-07 offline/dependency/emulator and manual gates.

---

## WP-07 — cyfry ukryte w tekście nie potwierdzają odpowiedzi numeric (2026-10-28)

**WP-07 PARTIAL.** Nowy generator odrzuca odpowiedzi typu `owoc5`,
`wynik to 2` czy `abc=5` jako prywatny klucz `numeric` oraz jako
zgodną odpowiedź blind verifier, mimo że historyczny skorer porównywał
identyczne teksty. Wymagana jest liczba lub prosty zapis matematyczny na
początku albo przypisanie jednej zmiennej (np. `x=5`). Zachowano
ułamki, współrzędne, pierwiastki, stałe i jednostki. Jest to tylko
konserwatywny filtr leksykalny, nie dowód poprawności matematycznej.
Bez zmiany historycznej punktacji, zależności, schematów, Room,
Firestore Rules, uprawnień i prywatnych Sources/PDF.

**Wykonano:** natywny Node.js 22.16.0 na dokładnych kopiach helpera
i testu: 4/5 PASS przed zmianą (nowa regresja FAIL), **5/5 PASS** po,
`node --check` **2/2 PASS**; blob SHA zgodne z GitHub. Dodano testy
integracyjne writera i blind verifier, **nie wykonano** ich na pełnym
checkoutcie. Brak `npm ci`, pełnej macierzy offline, emulatorów,
live Gemini/Vertex oraz ręcznej akceptacji; GitHub Actions pominięto
(limit). Dokument: `backend/NUMERIC_CONTENT_WP07.md`.

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
zweryfikowany `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator i ręczne IAM/billing/TTL/monitoring,
Auth/App Check, Android/WWW/PWA oraz wdrożenie.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — odpowiedzi numeric wymagają wartości liczbowej (2026-10-28)

**WP-07 PARTIAL.** Writer nie przyjmuje słownego `owoc` jako
prywatnego klucza pytania `numeric`; blind verifier nie uznaje
`owoc`/`OWOC` za poprawne wyłącznie dlatego, że stary scorer
traktuje je jako ten sam tekst. Wymagana jest cyfra albo samodzielna
stała symboliczna. Bez zmian historycznej punktacji, schematów,
Firebase/Room, zależności oraz prywatnych źródeł.

Wykonano: natywne testy nowego helpera Node.js 22.16.0 **3/3 PASS**,
jego `node --check` **2/2 PASS** i ukierunkowane izolowane próby V8.
Testy integracyjne dodano, **nie uruchomiono** na pełnym checkoutcie.
Nie przeprowadzono pełnej macierzy offline, `npm ci`, emulatorów,
rzeczywistych Gemini/Vertex/Auth/App Check i manualnej akceptacji;
GitHub Actions celowo pominięto (limit).

**NEXT:** pełny checkout i `node tools/run-offline-tests.mjs`,
audyt `backend/package-lock.json`, root/backend `npm ci`,
Firebase Admin/Rules Emulator, następnie ręczne IAM/billing/TTL/
monitoring/klienci Android/WWW/PWA/deploy.
Dokument: `backend/NUMERIC_CONTENT_WP07.md`.
**Nie oznaczać WP-07 jako DONE.**

---

## WP-07 — nie pomijać jednostek w niezależnej weryfikacji (2026-10-28)

**PARTIAL.** Nowy backendowy guard odmawia dopasowania
`5 cm` z `5` podczas generowania `numeric`/`single_choice`
i dopasowania prywatnego klucza nowego pytania. Jednostka i jej
brak nie dowodzą tej samej odpowiedzi. Aliasy tej samej jednostki
oraz ID opcji zachowano. Historyczna punktacja Android/WWW,
wersje kontraktów i Firestore/Room bez zmian. Node helper 3/3 PASS,
składnia 2/2; V8 34/34 z ręcznym harness (brak natywnej pełnej
suity). Pełne testy, lockfile, emulatory oraz ręczny odbiór
chmury/klientów nadal wymagane. Patrz
`backend/UNIT_PRESENCE_WP07.md`. NEXT: pełna macierz WP-07,
audyt lockfile/npm, emulatory i manualne bramki.

---

## WP-07 — parity lokalnego testu runnera z izolacją HOME (2026-10-28)

**PARTIAL.** Po wprowadzeniu izolowanego HOME w demonstracyjnych
procesach Firebase wcześniejszy test runnera nadal wymagał zwykłego
HOME i odrzucał kontrolowane `CLOUDSDK_CONFIG`. Poprawiono regresję
tak, aby sprawdzała izolowane ścieżki HOME/USERPROFILE/APPDATA/XDG,
prawidłowy katalog gcloud, usuwanie dwóch odrębnych katalogów po teście
oraz filtrowanie wyłącznie odziedziczonych zmiennych chmurowych.
Bez zmiany rzeczywistego runnera, dependency graph i schematów.

Native Node 22.16.0 na SHA-zgodnym podzbiorze repo: przed zmianą
10/11 testów PASS (stary test FAIL), po zmianie **11/11 PASS**,
cztery kontrole składni PASS. Pełna offline suite, `npm ci`,
Firebase Admin/Rules Emulator, realne usługi, Android/WWW/PWA
i manualny odbiór **nie wykonane**; GitHub Actions pominięte.
Wymagany nadal zatwierdzony `backend/package-lock.json`.
**NEXT:** full checkout/offline matrix, audited locks, installed SDK,
emulators and cloud/client gates. WP-07 pozostaje **PARTIAL**.

---

## WP-07 — przypięcie poleceń Firebase Emulator (2026-10-28)

**WP-07 PARTIAL.** Po izolacji zmiennych i HOME runner lokalnego odbioru
weryfikuje również rzeczywiste argumenty obu poleceń Firebase CLI.
Akceptowane są wyłącznie dwa znane wywołania `npx --no-install firebase
emulators:exec --only firestore` z właściwym projektem `demo-*` i
odpowiednim skryptem testowym. Zmienione `--project`, powtórzone flagi,
inny podproces, deploy i próba instalowania CLI są odrzucane przed spawn.
Komunikat nie wypisuje argumentów potencjalnie zawierających sekrety.

**Faktycznie wykonano:** Node.js 22.16.0, nowe testy helpera **6/6 PASS**,
kontrole składni helpera i testu **2/2 PASS**. Dodano test integracyjny
runnera i włączono helper do macierzy offline; bez pełnego checkoutu nie
uruchomiono tych integracji natywnie. Nie wykonano `npm ci`, rzeczywistych
emulatorów, live SDK, Android/WWW/PWA ani Actions (limit). Bez zmian
zależności, schematów, Rules, Room, sekretów i Sources/PDF.

**NEXT:** kompletny checkout i macierz offline, zweryfikowany
`backend/package-lock.json`, kontrolowane root/backend `npm ci`, Admin/Rules
Emulator, manualne IAM/billing/TTL/monitoring/Auth/App Check/Gemini/Vertex,
integracja klientów i wdrożenie. Szczegóły: `backend/LOCAL_ACCEPTANCE_WP07.md`.
**Nie oznaczać WP-07 DONE.**

---

## WP-07 — odseparowane HOME dla demonstracyjnych emulatorów (2026-10-28)

**Status całego WP-07: PARTIAL.** Dwie demonstracyjne bramki Firebase Emulator używają oddzielnych tymczasowych HOME i ustawień konfiguracji gcloud/Firebase/XDG, aby nie dziedziczyć lokalnych plików ADC i sesji CLI. Katalog jest usuwany po zakończeniu lub błędzie. Inne bramki zachowują zwykłe HOME. Projekt pozostaje demo-only. Cache binariów emulatora może wymagać ponownego przygotowania; izolacja nie blokuje ruchu sieciowego ani nie jest odbiorem prawdziwego Admin SDK, Auth/App Check czy IAM.

**Testy wykonane:** nowy helper + test w Node.js 22.16.0 — 3/3 PASS, 2/2 kontrole składni PASS, z rzeczywistym potomnym Node i syntetycznym ADC. Testy integracyjne runnera zapisane, lecz nie wykonane na pełnym checkoutcie. Nie wykonano npm ci, Firebase Emulator, Actions (limit), Android/WWW ani usług live. Brakuje audytowanego backend/package-lock.json. Następne: pełna macierz, lockfile/npm, emulatory i manualny odbiór.

---

## WP-07 — demo-only emulator child environment (2026-10-28)

**PARTIAL.** The WP-07 local acceptance runner now strips inherited
Google/gcloud, Firebase, Firestore, Gemini/Vertex and App Check environment
variables (case-insensitively) before its two demo emulator subprocesses.
It pins GCLOUD_PROJECT, GOOGLE_CLOUD_PROJECT and GCP_PROJECT to the
step's `demo-*` project and rejects a non-demo project. This avoids
carrying stale credential, quota-project or remote-emulator variables
from a developer shell into Firebase CLI. It does not alter the host
environment or require new dependencies.

**Native checks:** on SHA-matched reconstructed source and tests,
Node.js 22.16.0 **9/9 PASS** and two syntax checks PASS (new regressions
were FAIL before the fix). No full checkout/offline suite, npm ci,
Firebase Emulator, live SDK or Android/WWW tests were performed; no
GitHub Actions (quota). Filesystem ADC, proxies and real network calls
remain separate manual security gates. WP-07 is **PARTIAL**.
NEXT: reviewed backend lockfile, full offline matrix, controlled installs,
emulators and cloud/client acceptance. See `backend/LOCAL_ACCEPTANCE_WP07.md`.

---

## WP-07 — spacje między oznaczonymi decyzjami OMJ (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier akceptuje trzy jawne,
rozdzielone spacjami, przecinkami lub średnikami decyzje `a:T b:N c:T`.
Nie dopuszcza pominiętych etykiet, zlepionych tokenów ani nadmiarowych
decyzji. Android i klientowy scoring, PrivateAnswerKey v1, Firestore,
Room oraz Sources pozostają bez zmian. Prywatny klucz nie trafia do
weryfikatora. Na odtworzonym module Node.js 22.16.0: 5/5 PASS
i `node --check` PASS. Testów na pełnym checkoutcie nie wykonano;
Actions pominięto. Pełna dokumentacja i otwarte bramki:
`backend/OMJ_WHITESPACE_VERIFIER_WP07.md`. **WP-07 nie jest DONE.**

---

## WP-07 — nie utożsamiać 5% i 5 w nowym generatorze (2026-10-27)

**WP-07 PARTIAL.** Historyczny skorer Android i shared traktuje brak
jednostki jako dopuszczalny także przy procencie, przez co `5%` jest
równoważne `5`; matematycznie to różne wartości. Nowa bramka backendu
odrzuca procentowy klucz w `numeric`, natomiast `single_choice`
nadal dopuszcza procentowe opcje z jednoznacznym kluczem ID lub zapisem
procentowym. Weryfikator niezależny nie akceptuje jednostkowego `5`
zamiast `5%`. Zachowana jest odmowa generowania pary `5` / `5%`
w jednym single_choice wobec obecnej punktacji klientów.
Bez zmiany schematów v1, Room, Firestore, zależności, Scores, Sources/PDF
ani sekretów. Wersjonowanie nowej punktacji klientów pozostaje osobne.

**Rzeczywista weryfikacja:** odtworzenie błędu w starym kodzie,
3/3 natywne testy Node nowego helpera i 2/2 składnia na lokalnym podzbiorze;
ukierunkowane próby V8 zmodyfikowanych modułów przeprowadzono izolowanie.
Nowe regresje integracyjne zapisano, lecz nie uruchomiono na pełnym checkoutcie;
Actions celowo pominięto (limit).

**NEXT:** pełna macierz offline na checkoutcie, zaufany
`backend/package-lock.json`, kontrolowane npm ci, Firebase Admin/Rules
Emulator i manualne IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex
oraz Android/WWW/PWA z wersjonowaną punktacją. Dokumentacja:
`backend/PERCENTAGE_SCALAR_GUARD_WP07.md`. **Nie oznaczać DONE.**

---

## WP-07 — factorial-like numeric answer ambiguity (2026-10-27)

**PARTIAL.** Legacy Android scalar scoring (and its shared parity helper)
treats `5!` as `5`, though factorial five is 120. Before new backend
generation is accepted, the writer/core now reject numeric keys and
single-choice keys/options ending in an ambiguous numeric bang (including
optional units); the answer-blind verifier fails closed on matching outputs.
This does not modify clients, historical tests, v1 contracts, persistent
scores, Firebase Rules/Room, dependencies, Sources/PDF or secrets.
Factorial notation in question prompts and worked solutions is still allowed.

**Verified:** baseline false match reproduced; native Node.js 22.16.0
3/3 new helper tests and 2/2 syntax checks PASS on Git blob-identical
reconstructed files; integrated V8 probes on the actual branch 62/62 PASS.
Committed generator/verifier regressions remain unexecuted natively on a
complete checkout. GitHub Actions skipped (quota).

**NEXT:** full checkout/offline suite, trusted backend/package-lock.json,
controlled root/backend npm ci and Firebase Emulator; manual IAM/billing,
TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, scoring
migration for historical cases and deployment. See
`backend/FACTORIAL_SCALAR_GUARD_WP07.md`. **WP-07 remains PARTIAL.**

---

## WP-07 — math-preserving visible answer signatures (2026-10-27)

**WP-07 PARTIAL.** The generation-time visible-text duplicate guard now keeps mathematically meaningful superscripts, subscripts and fractions distinct (`x²/x2`, `H₂O/H2O`, `½/1/2`) by using NFC rather than NFKC. Narrow fullwidth ASCII folding still catches visually identical `５/5`, while case/whitespace and default-ignorable folding preserve previous duplicate checks. Answer identifiers retain the stricter NFKC policy. Public/private contracts, persistent data and scores are unchanged.

Focused native Node.js 22.16.0: 17/17 test cases PASS on a reconstructed 15+2 test set and 2/2 syntax checks PASS. Production blob SHA matched GitHub; reconstructed test file SHA did not, and the full offline checkout/emulator suite was **not run**. Actions not invoked (quota). Missing backend lockfile review, `npm ci`, Firebase Emulator, IAM/billing/TTL/monitoring, Auth/App Check, live Gemini/Vertex, Android/WWW/PWA, privacy audit and deployment acceptance. See `backend/MATH_NOTATION_VISIBLE_CHOICES_WP07.md`. **Overall WP-07 remains PARTIAL.**

## WP-07 — canonical approved cohort identifiers (2026-10-27)

**PARTIAL.** The generator preflight now rejects non-NFKC spelling variants and ambiguous whitespace in approved `profileVersion`, `scoringModel` and optional `rubricVersion` identifiers. These keys determine ranking/scoring cohorts, so normalization must **not** silently rewrite existing Firestore records. The check still accepts precomposed Polish text and single ordinary spaces. No change to mathematical answers, shared schema v1, Firestore Rules, Room, dependencies or private source content. On a SHA-matched locally reconstructed pair of files, native Node 22.16.0 test evidence was 4/4 PASS (new regression failed before the change) and two syntax checks passed. Full checkout, backend lockfile/npm ci, Firebase emulators, live IAM/Vertex/Auth/App Check and client acceptance remain unverified (Actions skipped due quota). Manual audit and explicit administrator migration decisions are required for pre-existing noncanonical profile IDs. **NEXT:** full WP-07 offline/lockfile/emulator and manual gates. See `backend/APPROVED_IDENTIFIERS_WP07.md`.

---

## WP-07 — reject inherited Firestore claim lease tokens (2026-10-27)

**WP-07 PARTIAL.** The generation core accepts only own `leaseId` fields
on trusted `jobs.claim` results. Prototype-provided tokens never authorize
a model stage, even with a faulty positive authoritative probe. The bounded
token is read once; throwing accessors and revoked Proxies fail closed.
No contract, schema, Rules, Room, dependencies, private Sources or keys
changed. Added unit and generator-boundary regressions; 15 isolated V8
assertions PASS, but native full-checkout tests, npm ci, Firebase Emulator
and live cloud/client/manual evidence are still missing (Actions skipped).
NEXT: complete WP-07 offline/lockfile/emulator acceptance and manual gates.

---

## WP-07 — bounded retry hint from quota claim (2026-10-27)

**WP-07 PARTIAL.** A trusted jobs.claim adapter with rate_limited state
can expose a throwing, inherited, changing or malformed retryAfterSeconds.
The generator now reads the own hint once and falls back to 3600 seconds;
valid 1..3600 values are unchanged. The rate-limit rejection never starts
Gemini or finalizes a generation job. No schema, Firestore Rules, Room,
contract v1, dependency, child data, secret or Sources/PDF change.

**Executed:** Node.js 22.16.0, 7/7 native isolated claim-state tests,
2/2 syntax checks PASS; generator integration regression added but not
run natively in a complete checkout. GitHub Actions skipped (quota).
**Missing:** full offline matrix on checkout, reviewed backend/package-lock.json,
root/backend npm ci, Firebase Admin/Rules Emulator, IAM/billing/TTL/monitoring,
Auth/App Check, live Gemini/Vertex, Android/WWW/PWA and deploy evidence.
**NEXT:** full checkout offline tests, trusted lockfile review, controlled
npm ci and emulator acceptance, then manual cloud/client gates.
No whole-WP DONE claim. Details: backend/LEASE_CLAIM_WP07.md.

---

## WP-07 — spójny odczyt stanu zlecenia Firestore (2026-10-27)

**WP-07 PARTIAL.** Generator odczytuje `claim.state` dokładnie raz
i odmawia płatnego generowania po błędnym, zmiennym, nieznanym lub
rzucającym wyjątek stanie adaptera. Poprzednia ścieżka odczytywała
ten sam getter pięć razy, przez co specjalnie spreparowany
`unknown -> claimed` mógł zezwolić na model AI. Bez zmian
Firebase Rules, Firestore/Room schema v1, kontraktów, zależności,
danych dzieci, prywatnych Sources/PDF i sekretów.

**Wykonano:** Node.js 22.16.0, 4/4 natywne testy helpera
na odtworzonym module i 2/2 kontrole składni PASS.
Odtworzono poprzedni błąd w starym dispatcherze.
Dodano 3 regresje integracyjne, lecz nie uruchomiono ich natywnie
na pełnym checkoutcie. Actions pominięto z powodu limitu.

**Niewykonane / NEXT:** `node tools/run-offline-tests.mjs`
na pełnym checkoutcie, zaufany `backend/package-lock.json` (brak),
root/backend `npm ci`, Firebase Emulator, IAM/billing/TTL/
monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA, deploy.
Szczegóły: `backend/LEASE_CLAIM_WP07.md`. **WP-07 nie jest DONE.**

---

## WP-07 — Firestore claim lease token fail-closed (2026-10-27)

**WP-07 PARTIAL.** The trusted generation core rejects a claimed Firestore job
without a bounded, nonempty ASCII lease identifier (letters/digits/_/-,
maximum 128 characters). A throwing, absent, invisible or malformed lease
token stops before profile reads or paid Gemini stages. The token is read
exactly once then reused for heartbeat renew, authoritative isActive probe
and finish. A separate probe guard refuses to call a faulty isActive port
when no valid token exists. The real Admin adapter still creates random UUIDs
and validates owner/request/fingerprint/lease against Firestore.
No changes to schema v1, Rules, Room, dependencies or private Sources/PDF.

**Executed:** Node.js 22.16.0: 9/9 lease-probe unit tests PASS on
locally reconstructed source, syntax PASS; baseline reproduced incorrect
acceptance of missing token with an always-true test port. Two new
integration regressions are committed to generation-core.test.mjs but
**were not run natively on a full checkout**. No npm ci, full backend/shared
suite, Firebase Admin/Rules Emulator, live Gemini/Vertex or device tests.
GitHub Actions intentionally skipped (quota).

**Manual / NEXT:** obtain and review backend/package-lock.json; run full
node tools/run-offline-tests.mjs on authorized checkout, then reviewed
root/backend npm ci, Firebase emulators and IAM/billing/TTL/monitoring,
Auth/App Check, data audits, Android/WWW/PWA and deployment acceptance.
Documentation: backend/LEASE_CLAIM_WP07.md. **WP-07 is not DONE.**

---

## WP-07 — niewidoczne znaki w zatwierdzonych identyfikatorach wersji (2026-10-27)

**Cały WP-07: PARTIAL.** Zatwierdzone pola `profileVersion`,
`scoringModel` i opcjonalne `rubricVersion` mogą wyznaczać odrębne
kohorty wyników mimo identycznego wyglądu. Wcześniej `pin()` w
`generation-core` dopuszczał np. U+200B w nazwie profilu/modelu
oraz DEL/C1 w wersji rubryki. Nowy `backend/src/approved-identifier-guard.mjs`
odrzuca C0, DEL, C1 i Unicode Default_Ignorable_Code_Point przed
wywołaniem płatnego modelu. Dotyczy też sytuacji, w której wersja żądania
dokładnie odpowiada skażonej wersji w zatwierdzonym profilu. Dozwolone
widoczne polskie znaki i poprawne dotychczasowe wersje zachowano.
Brak migracji dokumentów, schematu v1, Room, Firestore Rules, zależności
lub publikacji prywatnych Sources/PDF.

**Kontrole lokalne:** natywny Node.js 22.16.0 na odtworzonym helperze:
3/3 testy PASS (w tym 18 odrzucanych znaków), `node --check` 2/2 PASS.
Do `generation-core.test.mjs` dodano integracyjne regresje odmowy
przed planowaniem, ale **nie uruchomiono ich** na pełnym checkoutcie.
Nie uruchomiono GitHub Actions (brak limitu). Nie potwierdzono
`backend/package-lock.json`, root/backend `npm ci`, pełnych testów
backend/shared, Firebase Emulator ani wdrożenia/live Gemini/Vertex.

**Manual:** audyt istniejących ReferenceProfile i decyzja administratora
o poprawie wersji bez nadpisywania pochodzenia historycznych wyników;
IAM/billing/TTL/monitoring, Auth/App Check, Android/WWW/PWA, emulatory
i wdrożenie. Dokumentacja: `backend/APPROVED_IDENTIFIERS_WP07.md`.
**NEXT:** pełny checkout + macierz offline, zatwierdzony backend lockfile,
kontrolowane instalacje i Firebase Emulator; potem ręczne bramki.
**WP-07 nie jest DONE.**

---

## WP-07 — OMJ independent verifier: logical truth aliases (2026-10-27)

**PARTIAL.** The independent server verifier may express publicly visible
OMJ statement decisions as `TAK/NIE`, `P/F` or `TRUE/FALSE` instead of
the writer's canonical `T/N`. Server-only
`canonicalOmjStatementAnswer` resolves bounded Android-compatible aliases
only with exactly one explicitly labelled decision for a/b/c; missing,
duplicate, unknown, extra and unlabeled entries are rejected. The writer
and PrivateAnswerKey v1 still require canonical T/N; no answer key reaches
the verifier or active Android/WWW clients. No schema, Firestore, Room,
source library, package dependency or scoring changes.

Executed: Node 22.16.0 4/4 native parser tests and 2/2 syntax checks PASS
on Git SHA-matched new files; isolated V8 integration ran all nine current
`answer-equivalence` tests (80/80 assertions PASS) from GitHub source.
Not run: full checkout/native backend suite, `npm ci`, Firebase Emulator,
live Gemini/Vertex, Android/WWW and cloud acceptance. Actions skipped
(quota). Documentation: `backend/OMJ_BLIND_VERIFIER_ALIASES_WP07.md`.
**NEXT:** reviewed backend lockfile, full offline suite on checkout,
controlled installs/emulators, then IAM/billing/TTL/Auth/App Check and
client/deployment evidence. Whole WP-07 remains **PARTIAL**.

---

## WP-07 — niezależna weryfikacja: nie scalać wykładników z cyframi (2026-10-27)

**WP-07 PARTIAL.** Backendowy blind verifier dla `short_text` i
`open_reasoning` używał Unicode NFKC, przez co uznawał `x²` za `x2`,
`m²` za `m2`, a `５` za `5`. Takie odpowiedzi matematycznie nie muszą
być równoważne. Usunięto NFKC z tekstowego porównania używanego wyłącznie
do przyjęcia nowych wygenerowanych arkuszy. Zachowano tolerancję wielkości
liter i odstępów. Format `numeric` korzysta nadal z odrębnego,
konserwatywnego porównania liczbowego. Scoring Android/WWW, istniejące
PrivateAnswerKey, schemat v1, Firestore, Room, Sources/PDF i zależności bez zmian.
To bramka zgodności tekstu, **nie** dowód matematyczny ani produkcyjne
potwierdzenie ocen AI.

**Rzeczywiste kontrole:** 18/18 ukierunkowanych asercji w izolowanym
JavaScript V8 na pełnym kodzie modułu z naniesioną zmianą; na poprzednim
`main` 12/12 przypadków rozbieżności z NFKC dawało niebezpieczną
akceptację. Do repo dodano regresję Node, ale pełnej natywnej suity
na checkoutcie nie wykonano. GitHub Actions celowo pominięto (limit).

**Niewykonane / manual:** natywna pełna macierz Node, zweryfikowany
`backend/package-lock.json`, `npm ci`, Firebase Admin/Rules Emulator,
realne Vertex/Gemini, IAM/billing/TTL/monitoring/Auth/App Check,
audyt wcześniejszych danych, Android/WWW/PWA oraz wdrożenie.
**NEXT:** pełny checkout + offline suite, zatwierdzone lockfile i
instalacja, emulatory i ręczny odbiór. WP-07 nadal **PARTIAL**.

---

## WP-07 — aliasy litery odpowiedzi single_choice zgodne z Androidem (2026-10-27)

**Cały WP-07: PARTIAL.** Android `DeterministicScorer.extractOptionLetter` odczytuje
`A`, `odp. A`, `Odpowiedź A`, `opcja A`, `[A]` i `A)`. Serwerowy
writer guard, blind verifier i wspólny walidator PrivateAnswerKey
wcześniej odrzucały wiele takich poprawnych wariantów. Dodano wspólną
funkcję `shared/option-letter-alias.mjs` i regresje wszystkich trzech
granic. Dalej wymagane jest dokładnie jedno dopasowanie do widocznej
opcji; konflikt z tekstem innej opcji, ukryte znaki, pełnoszerokie
litery i listy kilku odpowiedzi nie przechodzą. Nie zmieniono
punktacji klientów, schema v1, Room, Firestore, zależności ani prywatnych Sources/PDF.

**Faktycznie wykonano:** Node.js 22.16.0 — 2/2 natywne testy
nowego helpera i `node --check` PASS; 39/39 izolowanych asercji
V8 na dokładnym kodzie istniejących modułów z nowymi modyfikacjami
PASS (przed zmianą wszystkie trzy odrzucały `Odp. A`).
Pełne testy Node w checkoutcie, `npm ci`, Firebase Emulator,
Gradle, Gemini/Vertex i odbiór Android/WWW nie zostały wykonane.
GitHub Actions celowo pominięte (limit). Manualnie nadal: IAM,
billing, TTL/monitoring, Auth/App Check, kontrola kosztów,
wdrożenie oraz audyt istniejących danych.

**NEXT:** pełny checkout i macierz offline, sprawdzony
`backend/package-lock.json`, kontrolowane `npm ci`,
Firebase Admin/Rules Emulator oraz odbiór klientów i usług live.
WP-07 pozostaje PARTIAL.

---

## WP-07 — deny read access to unapproved reference profiles (2026-10-27)

**WP-07 PARTIAL.** The client-readable `referenceProfiles` collection
now exposes documents only when `resource.data.approved == true`.
Unreviewed/draft records are invisible to authenticated and anonymous
client SDKs; Admin SDK may still access them. This is a read boundary,
not evidence that approved payloads are safe, nor a change to backend
approval logic. Clients listing profiles must query
`where('approved', '==', true)` because Rules are not result filters.
`reference_library_v1`, Firestore schema v1, private Sources/PDF,
Room and ranking/answer-key boundaries are unchanged.

**Checks:** targeted static V8 tests against the complete modified
rule/config files; baseline and after-state reported in PR. A Firebase
Rules Emulator regression was added but **not executed**. No `npm ci`,
Firebase deployment, live Auth/App Check or Android/WWW integration
performed; GitHub Actions intentionally skipped (quota).
**Manual:** review current referenceProfiles documents, client queries,
run emulator and deploy rules in an authorized project.
**NEXT:** full checkout offline matrix, reviewed backend lockfile,
root/backend `npm ci`, Admin/Rules emulators and remaining cloud/client
acceptance. WP-07 remains **PARTIAL**, not DONE.

---

## WP-07: prevent client-attested ranking eligibility (2026-10-27)

**PARTIAL.** Owner-scoped client writes to `attempts` must carry
`payload.rankingEligible=false`. Client SDKs cannot promote their own
scores to ranking candidates or update an existing eligible attempt. Owner-initiated deletion remains allowed.
Server/Admin may store eligible attempts only after separately established
verification; old `rankingEligible=true` values are **not proof** of
backend verification and require provenance audit. Public tests/private
answer keys, Firestore collection names, schema v1, Room, private Sources
and child identifiers are unchanged.

The committed static security suite passed 6/6 in a JS V8 harness using
the exact repository file contents, with the two protections absent on
the previous main. The new Firestore Rules emulator regression has **not**
been executed; neither `npm ci`, real Auth/App Check nor deployment
occurred. Manual Rules deployment, migration/provenance evaluation and
client compatibility review remain outstanding; Actions skipped (quota).
**NEXT:** full offline checkout, trusted backend lockfile, root/backend
install, emulator suites and manual production gates. WP-07 stays PARTIAL.

---

## WP-07: Firestore Timestamp upper bound for leases and TTL (2026-10-27)

**PARTIAL.** The operational Firestore lease and quota retention guards now
use the actual Firestore Timestamp millisecond ceiling
(`253_402_300_799_999`, end of year 9999), not JavaScript Date's larger
limit. Expired/stored lease validation, extension, clock preflight and
quota TTL share the bound. No change to 72-hour retention, schemas,
Firestore/Storage Rules, dependencies, Android/WWW or private sources.

Node.js 22.16.0 on a locally reconstructed, dependency-free subset: `node --test backend/test/firestore-clock.test.mjs backend/test/quota-retention.test.mjs` **15/15 PASS**; four `node --check` PASS. Restoring the old upper bound in that subset made the new regression suite fail (12/15 PASS). The tested source and test blobs were matched to the committed Git blob SHA. **Not run:** full checkout/offline matrix, installed Firebase Admin SDK/Emulator, `npm ci`, actual TTL, Vertex/App Check, Android/WWW, or GitHub Actions (quota).
Unreviewed `backend/package-lock.json`, trusted root/backend dependency installation, Firebase Admin/Rules Emulator, IAM, billing, TTL setup/monitoring, live Auth/App Check and Gemini/Vertex, E2E clients and deployment remain outstanding. WP-07 is **PARTIAL**; this is not SDK or production acceptance.
Next: complete offline checkout matrix, reviewed backend lockfile, controlled
`npm ci`, Firebase Admin/Rules Emulator and manual cloud/client acceptance.

---

## WP-07: require completed Gemini candidate (2026-10-27)

**PARTIAL.** The planner, writer, and answer-blind verifier now use a shared
server-only response gate that requires exactly one GenAI candidate with
`finishReason === 'STOP'` before parsing a bounded JSON object. Previously
missing `candidates` were accepted when `response.text` held valid JSON.
No source documents or private answer keys are exposed to the verifier.

A baseline V8 reproduction confirmed the old bypass. The newly committed
isolated parser/test blobs passed Node 22.16.0 **5/5 tests** and **2/2**
syntax checks; exact modified model-port code in V8 with dependency stubs
rejected five noncomplete candidates and accepted one STOP example. The
full integration test was committed but not run on a full checkout.
Backend lockfile, `npm ci`, Firebase Emulator, live model, Auth/App Check,
IAM/billing/TTL/monitoring and Android/WWW evidence remain open; GitHub
Actions intentionally skipped. Details: `backend/MODEL_COMPLETION_WP07.md`.
WP-07 remains **PARTIAL**. Next: full offline checkout tests, audited
backend lockfile, controlled install/emulators, then manual gates.

---

### WP-07: authoritative lease probe is mandatory before paid model calls (2026-10-27)

**PARTIAL.** The generation core no longer accepts a missing `jobs.isActive`
method as an active Firestore lease. An extracted dependency-free probe now
requires strict `true` from the owner/request/lease-scoped check, and a
still-valid work budget after its asynchronous read. Errors, missing ports
and ambiguous values fail closed. This keeps unverified workers from
starting billable AI and from writing private keys. Test fixtures explicitly
implement the port; a separate integration regression covers its absence.

Local Node 22.16.0: 8/8 focused helper tests and 2/2 syntax checks PASS;
JS V8 parse of modified core and integration test PASS. Full native
backend/shared suites, real Firebase Emulator, trusted backend lockfile,
`npm ci`, live cloud and Android/WWW acceptance were **not run**.
No schema, dependency versions, Firestore Rules, Room, private Sources
or secrets changed. Actions deliberately skipped. See
`backend/EMULATOR_WP07.md`. WP-07 remains PARTIAL.

### WP-07: npm environment/install preflight before npm ci (2026-10-27)

Status **PARTIAL**. The full local acceptance plan now includes an explicit
dependency-free environment gate between lockfile audits and npm installation.
It rejects environment npm_config overrides, Node execution/TLS overrides
and default user/global npmrc files without logging values. Scope is local
supply-chain hardening, not trusted npm install or Firebase acceptance.
Node 22 focused local tests 24/24 PASS and six syntax checks PASS on
SHA-identical copies; inherited NODE_EXTRA_CA_CERTS was detected.
No complete checkout/npm ci/SDK/Emulator/live gates; no dependency or data
changes. Actions skipped. See `backend/LOCAL_ACCEPTANCE_WP07.md`.

### WP-07: reject backend npmrc registry/install overrides (2026-10-26)

**PARTIAL.** The backend `check:lockfile` gate now rejects a local
`backend/.npmrc`, including an empty file, before `npm ci`.
Previously only `npm-shrinkwrap.json` was rejected at this filesystem
boundary. This closes the backend-specific gap left after the root
`.npmrc` protection. No package, version, schema, client, Firebase
rule, private source or secret changes.

Native Node.js 22.16.0 on two SHA-matched reconstructed files:
the old behavior failed both new tests (4/6 PASS), then **6/6 PASS**
with the fix; syntax **2/2 PASS**. Not a full checkout or a
complete backend test suite. A reviewed backend lockfile, trusted npm
registry, `npm ci`, Firebase Emulators, production/cloud and
Android/WWW acceptance remain outstanding. User/global/environment
npm configuration still requires separate review. Actions skipped
under exhausted quota; WP-07 remains PARTIAL.

---

### WP-07: backend npm lock source markers (2026-10-26)

**PARTIAL.** Backend lockfile v3 validator now rejects any `link`,
`inBundle` or `bundled` key in root or installed package records, even
when the value is false and tarball/SRI metadata is valid. This closes
the backend parity gap after root-lock preflight hardening. Native Node
22.16.0 on a SHA-matched reconstructed subset: **19/19 PASS**
(13 new marker tests, six existing install-surface tests); three syntax
checks PASS. Original code accepted 12 invalid cases. No real backend
lockfile, full checkout, npm ci, Firebase Emulator, live IAM/App Check/
Gemini, Android or web acceptance; Actions intentionally skipped.
See `backend/LOCAL_ACCEPTANCE_WP07.md`. **NEXT:** trusted backend
lockfile and complete offline/full test gates; WP-07 is not DONE.

---

### WP-07: root lock link and bundled-source flags (2026-10-26)

**PARTIAL.** Root `package-lock.json` now fails preflight if any package
record, including the root, declares `link`, `inBundle` or `bundled`.
The previous validator accepted all three markers alongside canonical
registry URLs and SRI; 12 mutated cases now fail in isolated V8 while the
real 762-package lock still passes. The new Node regression was not run on
a full checkout. Both `npm ci` checks, the missing reviewed backend lockfile,
Firebase emulator and production IAM/TTL/App Check/Vertex/Android/WWW
evidence remain outstanding. GitHub Actions intentionally skipped.
Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

### WP-07: root transitive npm selector provenance (2026-10-26)

**PARTIAL.** The root install preflight now rejects malformed transitive npm
package names and selectors for local files, git, workspaces, remote URLs and
nested/malicious aliases across dependencies/optionalDependencies/peerDependencies.
Ordinary registry ranges/tags and four reviewed npm aliases remain supported.
The checked-in lock (762 packages, 1396 selectors) passed isolated V8 checks;
14 focused old/new mutation probes passed. Native tests on the complete
checkout, a trusted backend lockfile, npm ci, SDK/emulators and manual
cloud/device acceptance remain outstanding. Actions intentionally skipped.
Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

### WP-07: root npm lock transitive registry provenance (2026-10-26)

**Dodatkowa weryfikacja natywna:** Node.js 22.16.0 na lokalnie
odtworzonych dwoch zmienionych plikach o blob SHA identycznych
z GitHub: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` obu plikow **2/2 PASS**.
Nie jest to pelny checkout ani test zainstalowanych SDK.

**PARTIAL.** The root Firebase test-tool dependency preflight now checks
all 762 lockfile entries for registry.npmjs.org tarball/version provenance,
sha512 integrity metadata, valid nested node_modules paths and explicitly
declared npm aliases. The actual current lockfile passed in isolated V8,
including seven focused mutation scenarios; full native checkout tests,
verified backend lockfile/npm ci, Firebase Emulator and IAM/billing/TTL/
monitoring/App Check/Vertex/Android/WWW evidence remain outstanding.
Actions deliberately skipped. See `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

### WP-07: root npm install-surface preflight (2026-10-26)

**PARTIAL.** Root Firestore test-tooling now has an independent
dependency-free preflight before its `npm ci`. It detects shadow
`npm-shrinkwrap.json` and root `.npmrc`, unreviewed npm resolution
policies and lifecycle scripts, and direct dependency/lockfile drift.
The local full acceptance workflow now has ten gates; the six offline
suites incorporate regression checks for the root guard and runner.
Node 22.16.0 verified **19/19** tool tests and **6/6** syntax checks
on a SHA-matched reconstructed subset, not the full checkout.
No package installation or SDK/emulator/live Firebase acceptance occurred.
Backend lockfile, trusted registry and IAM/billing/TTL/monitoring,
Auth/App Check/Vertex and Android/WWW evidence remain outstanding.
GitHub Actions skipped. Details: `backend/ROOT_INSTALL_PREFLIGHT_WP07.md`.

# ROADMAP — MatKonkurs: Android + WWW + shared backend

Roadmapa prowadzi projekt od obecnego Androida i pierwszego WWW do jednej platformy z dwoma klientami, wspólnymi kontraktami i backendem. Dokumentacja implementacyjna może jeszcze opisywać starszy stan lokalny; ten plan wyznacza migrację docelową.

## Statusy

- `TODO` — gotowy do realizacji po spełnieniu zależności,
- `PARTIAL` — część zakresu istnieje, ale kryteria nie są spełnione,
- `MANUAL` — wymaga działania właściciela/konsoli niedostępnej runnerowi,
- `BLOCKED` — rzeczywista blokada techniczna lub zewnętrzna,
- `ONGOING` — proces ciągły,
- `DEFERRED` — świadomie odłożony,
- `DONE` — kryteria spełnione i zmiana znajduje się w `main`.

Runner realizuje dokładnie jeden wykonalny WP na cykl.

## Niezbywalne wymagania produktu

Roadmapa ma zachować nie tylko architekturę, ale też funkcje wynikające z ustaleń produktu:
- Android i WWW korzystają ze wspólnej podstawowej bazy i tych samych wersjonowanych profili konkursów,
- test można rozwiązywać na ekranie oraz przygotować do druku/eksportu PDF,
- wynik zawiera wyjaśnienia, historię i analizę postępów,
- ranking jest porównywalny co najmniej w obrębie konkursu i klasy/kategorii, z pełnym compatibility key,
- nowe arkusze referencyjne można dodać z lokalnego PDF lub bezpośredniego HTTPS URL; funkcja administracyjna/importowa nie zajmuje głównego ekranu i jest dostępna z ustawień/narzędzi,
- AI rozpoznaje metadane importowanego arkusza (konkurs, etap, klasa/kategoria, edycja/rok) i przy niskiej pewności wymaga potwierdzenia zamiast zgadywać,
- AI „Mistrz Gry” po zakończeniu próby może tłumaczyć błędy, naprowadzać i proponować dalszy trening bez ujawniania answer key podczas aktywnego testu,
- funkcje użytkowe Androida nie mogą zniknąć podczas migracji do wspólnego backendu; WWW ma osiągnąć funkcjonalną zgodność tam, gdzie funkcja ma sens na obu klientach.

Każdy audyt ROADMAP powinien sprawdzać te wymagania w obie strony: wymaganie -> WP oraz istniejąca funkcja -> zachowanie/migracja w WP.

## Stan wejściowy po audycie WP-00

W `main` istnieją:
- Android w `app/`,
- profile konkursów, deterministyczna punktacja, wieloetapowy `GeminiExamService` i fallback offline,
- Room v3: attempts, skill_stats, reference_sheets,
- import/analiza PDF, SHA-256 i Firestore `reference_library_v1`,
- Android App Check, Firestore Rules i testy emulatorowe,
- macierz konkursów w `docs/CONTEST_MATRIX.md`,
- pierwszy klient WWW w `web/` oparty na Vite: lokalny trening, historia przeglądarkowa i odczyt `reference_library_v1`,
- poprawki jakości generatora: unikalność opcji oraz podstawowe bramki językowe.

Nie istnieją jeszcze jako wspólna warstwa platformy:
- `backend/`,
- `shared/`,
- `tools/source-importer/`,
- centralny generator/scorer backendowy,
- wspólne konta/profile uczniów,
- synchronizacja historii/wyników/statystyk Android ↔ WWW,
- serwerowe oddzielenie publicznego testu od prywatnego answer key.

Dostarczona biblioteka Sources obejmuje Alfik, Kangur, LEON, OMJ i Puchacza Piotra; Olimpus może początkowo nie mieć lokalnych PDF-ów. PDF-y pozostają prywatnymi materiałami referencyjnymi.

---

## WP-00 — Bootstrap shared-platform i inwentaryzacja

Status: **DONE**

Cel: ustanowić nadrzędne zasady pracy oraz jedną roadmapę Android + WWW + backend, zgodną z faktycznym stanem `main`.

Zakres:
- aktualizacja `AGENTS.md`,
- zastąpienie starej roadmapy planem WP-00…WP-22,
- inwentaryzacja istniejących elementów Android/Firebase/WWW,
- jawne wskazanie brakujących backend/shared/importer,
- zasady jednego WP na cykl, bezpieczeństwa, PR/merge i pomijania niedostępnego CI.

Kryteria akceptacji:
- AGENTS definiuje workflow runnera i architekturę docelową,
- ROADMAP ma statusy, zależności i kryteria dla WP-00…WP-22,
- istniejące WWW i Android są opisane jako stan przejściowy, bez fikcyjnej migracji do shared backend,
- dokumenty są scalone do `main`.

Zależności: brak.

Evidence: zakres WP-00 scalony do `main` w PR #11 (`docs/wp-00-shared-platform-bootstrap`).

NEXT po merge: **WP-01**.

---

## WP-01 — Wspólne kontrakty danych i wersjonowanie profili

Status: **DONE**

Cel: zdefiniować jeden kanoniczny kontrakt używany przez Android, WWW i backend.

Zakres:
- `shared/` z neutralnymi schematami,
- identyfikatory konkursu, edycji, klasy/kategorii, etapu i formatu,
- `profileVersion`, `schemaVersion`, `scoringModel`,
- publiczny format testu bez odpowiedzi,
- prywatny answer key/rubric,
- kontrakty Student, Attempt, SkillStat, ReferenceProfile,
- ranking compatibility key,
- fixture'y migracyjne z obecnych modeli Android/WWW.

Kryteria akceptacji:
- publiczny test nie zawiera answer key/solution/rubric,
- ranking ma pełny klucz porównywalności,
- schematy są wersjonowane i opisane,
- istnieje automatyczna lub statyczna walidacja przykładowych payloadów.

Zależności: WP-00.

Evidence: `shared/contracts/v1`, `shared/fixtures/v1`, `shared/README.md` oraz `shared/validate-contracts.mjs`. Statyczna weryfikacja kontraktów przeszła; ten commit domyka WP-01 wraz z merge do `main`.

---

## WP-02 — Docelowy model Firestore/Storage i reguły dostępu

Status: **DONE**

Cel: rozszerzyć obecną wspólną bibliotekę do bezpiecznej bazy całej platformy.

Już istnieje: `reference_library_v1`, część Rules, Android App Check i testy emulatorowe.

Do wykonania:
- users/students/tests/attempts/skillStats/ranking,
- wersjonowane contest/reference profiles,
- prywatne answer keys,
- prywatne metadane źródeł,
- Storage tylko dla backend/admin,
- least privilege, indeksy i testy reguł.

Kryteria akceptacji:
- model odpowiada WP-01,
- klient nie czyta cudzych danych ani answer key,
- PDF-y nie są publiczne,
- reguły mają automatyczną weryfikację.

Zależności: WP-01.

Evidence: `firestore.rules`, `storage.rules`, `firestore.indexes.json`, rozszerzone `tests/firestore.rules.test.cjs` oraz `tests/security-model.static.test.cjs`. Model obejmuje owner-scoped users/students/attempts/skillStats, backend-only tests/privateAnswerKeys/sourceMetadata, wersjonowane profile i backend-write-only rankingi. Statyczna walidacja struktury/reguł/indeksów przeszła. Test emulatorowy został zaktualizowany, ale w tym środowisku nie został uruchomiony z powodu lokalnego błędu DNS checkoutu; GitHub Actions nie są gate'em. Produkcyjny deploy Firestore/Storage Rules i indeksów pozostaje manualnym gate'em.

NEXT po merge: **WP-03**.

---

## WP-03 — Manifest i importer biblioteki Sources

Status: **DONE**

Cel: zamienić prywatny korpus PDF w kontrolowane wejście dla profili bez publikowania treści arkuszy.

Zakres: `tools/source-importer/`, skan struktury, contest/season/grade/stage/documentType, MIME, rozmiar, SHA-256, schemaVersion, manifest JSON, dry-run i opcjonalny upload do prywatnego Storage.

Kryteria akceptacji:
- reprezentatywne ścieżki Alfik/Kangur/LEON/OMJ/Puchacz są rozpoznawane,
- brak Olimpus nie jest błędem,
- dry-run nie modyfikuje Firebase,
- nieznane pliki są raportowane, nie zgadywane.

Zależności: WP-01.

Evidence: `tools/source-importer/` zawiera wersjonowany manifest/schema, rozpoznawanie konkursu/sezonu/klasy-etapu/typu dokumentu, MIME, rozmiar i SHA-256, dry-run oraz opcjonalny upload do prywatnego Storage. Testy `node --test tools/source-importer/test/*.test.mjs`: 9/9 PASS. Syntetyczny dry-run rozpoznał reprezentatywne ścieżki Alfik/Kangur/LEON/OMJ/Puchacz, brak Olimpus nie powoduje błędu, unknown files są raportowane, a dry-run nie inicjalizuje uploadu. Pełny dry-run na prywatnym `Sources.zip` pozostaje manualnym evidence, bo korpus nie jest dostępny w środowisku runnera.

NEXT po merge: **WP-04**.

---

## WP-04 — Indeksowanie metadanych i deduplikacja SHA-256

Status: **DONE**

Cel: kanonicznie identyfikować źródła i nie analizować tego samego pliku wielokrotnie.

Już istnieje: SHA-256 w androidowym imporcie i `reference_sheets`.

Do wykonania: wspólny indeks manifestu, canonical document ID, deduplikacja przed uploadem/analizą, raport konfliktów metadanych i idempotentny import.

Kryteria akceptacji:
- drugi import nie tworzy duplikatów,
- jeden SHA ma jeden rekord kanoniczny,
- konflikt metadanych jest jawny.

Zależności: WP-03.

Evidence: `tools/source-importer/src/indexer.mjs` buduje kanoniczny indeks według SHA-256 z `documentId = sha256`, zwija powtórne wystąpienia i raportuje konflikty metadanych. Import przed zapisem używa indeksu, pomija rekordy konfliktowe i sprawdza, czy kanoniczny obiekt już istnieje, dzięki czemu ponowny import nie tworzy duplikatów. Schemat indeksu: `tools/source-importer/schema/source-index.schema.json`. Weryfikacja: `node --test tools/source-importer/test/*.test.mjs` — 14/14 PASS; `node --check` dla indexer/scanner/uploader — PASS. Pełny przebieg na lokalnym `Sources.zip` pozostaje manualnym evidence, ponieważ korpus nie jest dostępny w środowisku runnera.

NEXT po merge: **WP-05**.

---

## WP-05 — Wersjonowane referenceProfiles z cech materiałów

Status: **DONE**

Cel: budować profile konkursów z abstrakcyjnych cech korpusu, nie z treści zadań.

Już istnieje: analiza PDF/generationProfile w Androidzie i wspólna biblioteka abstrakcyjnych profili.

Do wykonania: agregacja wielu dokumentów, provenance przez hashe/metadane, wersjonowanie, rozkład trudności/skills/mechanizmów/formatów/wizualizacji oraz quality gates.

Kryteria akceptacji:
- profil można odtworzyć z manifestu,
- zmiana korpusu tworzy nową wersję,
- profil nie zawiera reprodukcji źródłowych zadań.

Zależności: WP-04.

Evidence przed merge: `tools/source-importer/src/profile-builder.mjs`, `profiles-cli.mjs`, `schema/profile-evidence.schema.json`, rozszerzony `shared/contracts/v1/reference-profile.schema.json`, dokumentacja `README-WP05.md` oraz `test/profile-builder.test.mjs`. Weryfikacja lokalna na plikach zgodnych z bieżącym branchem: `node --test tools/source-importer/test/profile-builder.test.mjs` — 14/14 PASS; `node --check` dla profile-builder/profiles-cli/indexer — PASS; syntetyczny smoke CLI — PASS, stabilność profileVersion — PASS, brak prywatnych ścieżek w wyniku — PASS. Pełna walidacja na rzeczywistym prywatnym `Sources.zip` pozostaje niewykonanym krokiem manualnym.

Evidence scalone do `main` w PR #18. Pełna walidacja na rzeczywistym prywatnym `Sources.zip` pozostaje osobnym, niewykonanym krokiem manualnym i nie jest deklarowana jako wykonana.

---

## WP-06 — Wspólny kontrakt backendu generatora

Status: **DONE**

Cel: jeden interfejs generatora dla Android i WWW.

Zakres: request/response WP-01, contest/edition/grade/category/stage/mode/difficulty/profileVersion, generatorVersion, błędy, retry semantics i kontrakt online/offline.

Kryteria akceptacji:
- oba klienty mogą użyć tego samego API,
- publiczna odpowiedź nie zawiera answer key,
- kontrakt ma testy.

Zależności: WP-01, WP-05.

Evidence: wspólny kontrakt request/response, walidator, fixture'y, manifest i dokumentacja zostały scalone do `main` w PR #45 (merge `d436d6d23c412414214ac307af37649c1f2eda3b`). Wcześniejsza weryfikacja gałęzi: 13/13 testów regresyjnych PASS, `node --check` PASS i walidacja schematów/fixture'ów PASS. Pełna integracja Android/WWW/backend, Firebase/App Check i prywatny `Sources.zip` pozostają osobnymi niewykonanymi gate'ami i nie są deklarowane jako evidence WP-06.

---

## WP-07 — Backend generowania z Firebase AI Logic / Gemini

### WP-07: conservative symbolic numeric answers (2026-10-28)

**PARTIAL.** New generator-side numeric preflight now recognizes bounded
radicals `√(2)`, `√(π)`, `x=√(2)` and simple mathematical constants
`x=π`, `π+e`, without accepting prose suffixes or arbitrary expressions.
It is applied by the existing writer key guard and blind verifier while
preserving the private answer key boundary, legacy scorer and v1 contracts.
Native Node 22 focused subset: 13/13 PASS on SHA-checked source/tests;
full checkout, backend lockfile, npm ci, emulators and manual gates pending.
Actions skipped (quota). See `backend/NUMERIC_CONTENT_WP07.md`.



### WP-07: reproducible local acceptance gate (2026-10-26)

**PARTIAL.** `tools/verify-wp07-local.mjs` explicitly separates dependency-free
offline suites from a fail-fast local SDK/Firestore emulator and client Rules
acceptance procedure. The latter demands an operator-reviewed root and backend
lockfile, starts with the backend lock preflight, then separate root/backend
`npm ci`, Node suites, Admin emulator and Security Rules emulator restricted
to local demo projects. Nothing deploys or starts Actions.
Local runner unit tests passed 6/6 on Node 22.16.0; two syntax checks passed;
only synthetic fixtures were executed, **not the full checkout suites**.
No trusted backend lockfile or live SDK/emulator/cloud evidence exists yet.
Manual IAM/billing/TTL/monitoring, Auth/App Check/Vertex, performance,
deployment and Android/WWW testing stay open. See
`backend/LOCAL_ACCEPTANCE_WP07.md` and `ROADMAP.md`.


### WP-07: validation of registry dependency names in npm lock (2026-10-26)

Status: **PARTIAL**. The offline preflight now rejects path-like or malformed
dependency identifiers in transitive selectors, root manifest dependencies and
installed `node_modules` paths. Legacy mixed-case and valid scoped npm names
remain supported; no dependency or schema migration. Real source/test content
passed 14/14 isolated V8 scenarios with Node API stubs; 3/3 native Node tests
covered only a copied helper, not the full checkout. npm lockfile/install,
full backend/shared and emulator suites, Vertex/Auth/App Check, IAM/billing,
TTL/monitoring/deploy and Android/WWW manual evidence remain open. Actions
intentionally skipped. Details and next steps: `ROADMAP.md`.


### WP-07: blind single-choice verifier / Android scalar parity (2026-10-26)

The backend independent verifier previously compared single-choice
answer text literally, rejecting Android-equivalent numeric spellings
(e.g. `5 cm` vs `5cm`). Option resolution now reuses the
existing conservative client numeric comparator, but accepts a match
only when exactly one displayed option resolves. Different explicit
units, Unicode lookalikes, expressions and legacy colliding options
still fail closed. The verifier still sees PublicTest only; private
keys remain server-side. New generation only: no v1 schema,
persisted Firestore/Room, security rules, SDK packages or Sources
are changed.

Native Node.js 22 focused tests on SHA-matched reconstructed source:
baseline regression 5/6 (expected prior failure), candidate 10/10
PASS with 3 syntax checks PASS. Full checkout offline matrix,
trusted npm lockfile/npm ci, backend/shared/Firestore Emulator,
live Auth/App Check/Vertex, IAM/billing/TTL, monitoring, deploy
and Android/WWW acceptance remain outstanding. DNS npm EAI_AGAIN;
Actions skipped under quota. Entire WP-07 remains PARTIAL.

### WP-07: one authoritative npm lockfile and reviewed root resolution (2026-10-26)

The offline backend lock audit now rejects a shadowing `npm-shrinkwrap.json`
and root `overrides`, `workspaces`, `packageExtensions` in both package
manifest and lock metadata. This prevents a reviewed `package-lock.json`
from silently diverging from npm's chosen resolution inputs. Scoped tests:
4/4 Node.js PASS and 2/2 syntax PASS on committed source/test blobs.
No verified backend lockfile or npm ci/full backend/shared suite/Firestore
Emulator has been completed (npm DNS EAI_AGAIN). IAM, billing, TTL, live
Auth/App Check/Vertex, monitoring, deploy and Android/WWW remain manual.
Actions skipped due quota; **entire WP-07 remains PARTIAL**.

### WP-07: root dependency/lifecycle allowlist before installing (2026-10-26)

Checkpoint **PARTIAL**. Offline backend lock audit also rejects
unreviewed root dev/optional/peer/bundled dependency sections in either
package.json or lockfile root, and rejects backend root install/package
lifecycle scripts. No versions or backend runtime behavior change.
Dependency-free native Node 22 tests: 15/15 PASS (nine earlier
regressions, six new); four syntax checks PASS.
This is not a transitive lifecycle-script audit, real npm install,
tarball verification or emulator evidence. npm registry DNS remains
unavailable. Remaining: trusted lockfile, npm ci, full tests, Firebase
Admin Emulator, live Auth/App Check/Vertex and manual deployment gates.
Actions skipped under quota.


Checkpoint 2026-10-26 (work budget includes Firestore claim): The
100-second monotonic paid-work limit now begins at trusted request entry
before the request fingerprint, Firestore claim and profile lookup.
Previously slow claims could permit paid model calls near Callable's
120-second hard timeout. Once the deadline is reached, a clock reading
is invalid, time goes backwards or the clock throws, the budget latches
closed. An existing in-flight provider request is not cancelled.
Focused native Node budget tests 8/8 PASS; two new core regression
tests committed but not natively executed. A verified npm lockfile,
`npm ci`, full backend/shared tests, real Emulator/SDK, Gemini latency
and cost, Auth/App Check, TTL, monitoring, IAM and clients remain open.
Actions intentionally skipped. WP-07 stays PARTIAL.

Checkpoint 2026-10-26 (monotonic Callable work budget): the trusted core
stops starting additional paid AI calls at a 100-second elapsed cutoff
within the existing 120-second Callable deadline. It rechecks after slow
Firestore lease probes and before writer/verifier batches, returning a
transient protocol error without committing partial papers. Existing
lease enforcement remains authoritative; in-flight provider calls are not
cancelled. Native focused Node 22 tests 6/6 PASS; three core integration
regressions committed but not natively executed. Full backend/shared,
trusted lockfile/npm ci, Firebase Emulator, live Vertex latency/cost,
Auth/App Check, IAM/billing/TTL/monitoring and Android/WWW acceptance
remain open. Actions skipped due quota. WP-07 PARTIAL.

Checkpoint 2026-10-25 (Callable SDK exception metadata):
The Functions v2 catch boundary now inspects `error.code` defensively,
so a throwing property getter or revoked SDK Proxy cannot bypass the
sanitized `HttpsError('internal', ...)` or privacy-safe `INTERNAL`
telemetry. Native dependency-free Node 22.16.0 classifier tests 6/6
PASS and syntax checks 2/2 PASS; two synthetic adapter regressions
committed but not executed. Full backend/shared, trusted npm lockfile,
Firebase Admin Emulator, live Auth/App Check/Vertex, IAM/billing/TTL,
monitoring and Android/WWW acceptance still missing (npm DNS EAI_AGAIN).
No API/schema/Room/Firestore Rules/dependency changes; Actions skipped.
Entire WP-07: PARTIAL.


Checkpoint 2026-10-25 (bounded Gemini writer batches): Up to 50 blueprint
slots are preflighted as at most ten sequential writer calls of five questions
each (and <=40k input characters per call). Writer rejects malformed batches,
never exposes a partial paper, preserves ordering, and checks authoritative
Firestore lease before each paid chunk. Independent verifier remains mandatory.
No schema/DB/rules/Room/SDK migration. Focused standalone native Node 22 tests
6/6 PASS; isolated V8 model adapter 12 questions in chunks 5+5+2 and stale-lease
check PASS. Added integrated regressions are not native test evidence. More
provider calls per generation may breach existing 120-second Callable budget:
manual latency/cost acceptance is required. Full native suites, audited backend
lockfile, SDK/Firestore Emulator, Vertex/IAM/billing, Auth/App Check, TTL,
monitoring, deployment and Android/WWW E2E are still open. Actions skipped.
Entire WP-07: PARTIAL.



Checkpoint 2026-10-25 (shared PrivateAnswerKey scorer shape):
The shared private-key validator now binds newly persisted answers to their
public choice/statement formats, even if a writer bypasses the trusted backend
preflight. Single-choice must uniquely resolve to an ID or text, multi-select
must select unique existing A-E IDs (Olimpus NONE only with A-D), and OMJ
requires one T/N decision per a/b/c. Numeric and open reasoning still need
independent mathematical verification. No schema v1, persisted history,
Firestore/Room, Rules, dependency or private-source migration. Focused native
Node 22 guard tests 4/4 PASS, isolated V8 full contract 16/16 PASS; the full
native suites/Emulator, verified npm lockfile, Auth/App Check/Vertex, IAM,
billing, TTL, monitoring and client acceptance remain open. Actions skipped.
Entire WP-07: PARTIAL.


Checkpoint 2026-10-25 (shared PrivateAnswerKey readable fields):
The final shared `assertPrivateAnswerKey` guard now rejects invisible-only
correctAnswer/solution/rubric and unreadable or bidi-controlled distractor
explanations before a backend writer can persist them. This matches the
existing dependency-free shared visible-text policy while keeping post-test
solutions separate from active PublicTest. No v1 schema/Firestore/Room/Rules,
SDK dependencies or Sources are changed. Baseline acceptance was reproduced;
six focused candidate cases in isolated V8 PASS; native shared guard focus
2/2 PASS on a SHA-matched file. New shared integrated regression tests are
committed but not run natively. Full shared/backend npm tests, trusted
lockfile, Firebase Admin Emulator, IAM/billing/TTL/monitoring, Auth/App
Check/Vertex, controlled deploy and clients remain open; Actions skipped.
Entire WP-07: PARTIAL.

Checkpoint 2026-10-25 (readable blind-verifier reasoning):
Both Gemini's verifier adapter and the trusted core now require readable
independent `reasoning`, rejecting invisible-only or control/bidi-marked
output before a new answer key can be saved. The model never receives the
private key. Old acceptance reproduced in isolated JS V8; five focused
new-function cases per layer PASS. Integration regressions added but not
run natively; the whole WP-07 remains PARTIAL. npm registry DNS EAI_AGAIN,
verified backend lockfile, full native tests, Firestore Emulator, IAM/billing,
TTL, monitoring, real Auth/App Check/Vertex, controlled deploy and Android/WWW
acceptance remain unresolved. Actions skipped because the quota is exhausted.

Checkpoint 2026-10-25 (blind independent answer agreement): backend
verifier compares the resolved single-choice option, unordered multi-choice
A-E selections (Olimpus NONE only with four A-D options), and per-ID a/b/c
OMJ T/N decisions. The independent model still receives only PublicTest.
Real disagreements and malformed keys are rejected; no changes to stored v1
keys, schema, rules, Room or dependency versions. New dependency-free
native Node 22 tests: 4/4 PASS, source/test syntax 2/2 PASS with SHA-matched
GitHub files. Integrated core regressions committed but not natively run.
Full backend/shared, verified npm lockfile, Firestore Admin Emulator, live
Auth/App Check/Vertex, Android/WWW, cloud TTL/monitoring, IAM/billing and
deploy remain outstanding. WP-07 PARTIAL; Actions intentionally skipped.

Checkpoint 2026-10-25 (canonical option/statement IDs):
Both trusted core and Gemini now reject new alternatives whose IDs collide
under NFKC/trim/case normalization or carry hidden/control marks, before paid
independent verification. Applies to choices and true/false statements only
during new generation; no persisted schema, Room or Firestore Rules migration.
Node 22 native focused guard tests 4/4 PASS; full backend/SDK/Emulator and
integration regressions still require execution. Verified backend lockfile,
Auth/App Check, Vertex IAM/billing, TTL, monitoring and client acceptance
remain open. WP-07 PARTIAL; Actions intentionally skipped.


Checkpoint 2026-10-25 (single-choice answer-key coherence): Gemini and trusted
core now require a newly generated single-choice private answer to match exactly
one public option ID or visible text. Invalid/ambiguous answers are rejected
before independent billable verification; other formats and historical v1 keys
remain unchanged. Native isolated helper tests: 7/7 PASS on Node 22.16.0;
integration regressions added but not run natively. npm registry EAI_AGAIN,
verified backend lockfile, full backend/shared, Firebase Emulator/SDK, live
Auth/App Check/Vertex, deployment and Android/WWW evidence remain open.
WP-07 stays PARTIAL; Actions intentionally skipped (exhausted quota).


Checkpoint 2026-10-25 (invisible-only public headings/prompts):
`hasSafeStudentVisibleText` now rejects generated public strings whose
only non-whitespace characters are Unicode default-ignorables, e.g. U+200B.
This closes an empty-rendered prompt/title/instruction gap without changing
persisted v1 schemas or source publication policy; Gemini and generator core
already share this gate. Native Node 22.16.0: 13/13 focused unit tests PASS,
two syntax checks PASS on SHA-matched branch files. Full native backend,
verified npm lockfile, Firebase Emulator/SDK, live Auth/App Check/Vertex,
deployment and Android/WWW acceptance remain unverified. Actions skipped.
WP-07 remains PARTIAL.


Checkpoint 2026-10-25 (student-visible control marks): the existing
choice/statement C0/C1/DEL/bidirectional-control guard now also covers
approved title/instructions, blueprint labels, prompts and subskills.
The Gemini verifier preflights all public question prompts before billing;
a separate trusted generator core repeats checks for alternate writers.
No schema migration, Sources exposure or new dependencies. Focused native
helper tests 12/12 PASS; integrated native backend and Firebase Emulator,
lockfile, Auth/App Check, Vertex and deployment remain outstanding.
WP-07 remains PARTIAL and Actions are intentionally skipped (quota).


Checkpoint 2026-10-25 (non-rendering answer controls): generation-time
choice/statement guard now rejects C0/C1/DEL non-printing controls and
explicit bidirectional text controls even if all choice signatures differ.
Old main admitted `5<U+0000>` and `5<U+202E>`. It preserves TAB/LF/CR,
Polish text and emoji ZWJ sequences. Native Node 22.16.0 focused helper
suite **10/10 PASS** and syntax checks passed against Git-blob-matched
copies. Full backend with dependencies, npm lockfile, Firestore Emulator,
live Auth/App Check/Vertex, Android/WWW and deployment remain unverified.
WP-07 stays PARTIAL; GitHub Actions skipped (exhausted quota).


Checkpoint 2026-10-24 (invisible answer-option aliases): the shared
Gemini/core generation-time guard now compares choices after removing
Unicode Default_Ignorable_Code_Point marks; it also rejects options whose
canonical visible text becomes empty. The existing NFKC/case/whitespace
deduplication remains in force. This closes a gap where `5` and
`5<U+200B>` passed as separate displayed answers. Native Node 22.16.0
helper tests: 8/8 PASS, and two syntax checks PASS on SHA-matching local
copies. Integrated adapter/core tests, full suite, npm lockfile, Firebase
Emulator, live Auth/App Check/Vertex and deployment are unverified. No
persisted schema, rules, migrations, private Sources or dependency changes.
WP-07 stays PARTIAL; GitHub Actions intentionally skipped.

Checkpoint 2026-10-24 (distinct visible answer choices): generation-time
quality guard now rejects duplicate displayed option or statement texts
after Unicode NFKC, lowercasing and whitespace folding. It is checked by
both trusted core and Gemini writer adapter, preventing ambiguous generated
papers (e.g. A=5, B= ５) even when IDs differ. The persisted PublicTest v1
contract remains backward compatible; no migration of existing tests.
Old adapter accepted the duplicate. Standalone helper: 5/5 native Node
22.16.0 PASS plus syntax checks. Focused V8 checks passed on candidate
core/adapter; integration regressions added but not executed natively.
Full backend suite, verified lockfile, Firebase Emulator, live Vertex,
Auth/App Check and deployment gates remain outstanding. Actions skipped.
WP-07 stays PARTIAL.



Checkpoint 2026-10-24 (Gemini/core tuple parity): PR #85 fixed
delimiter collisions in generator-core, but the Gemini adapter's planner/writer
still joined skill/mechanism/format with a literal pipe. A single imported
tuple-signature helper now prevents this false duplicate at both boundaries,
preserving canonical duplicate detection and without changing contracts,
dependencies or private Sources. Before the change, the current main adapter
rejected the two distinct delimiter-bearing slots. The patched adapter passed
4/4 focused checks in isolated V8 using a model stub; the helper passed
3/3 native Node 22.16.0 tests and syntax checks. The new integrated adapter
regression is committed but not natively run; full backend, Firebase Emulator,
npm lockfile, Auth/App Check, Vertex and production gates remain pending.
WP-07 stays PARTIAL. GitHub Actions intentionally skipped.

Checkpoint 2026-10-24 (invisible ReferenceProfile labels): approved
abstract feature lists and optional distribution keys reject Unicode
`Default_Ignorable_Code_Point` marks. An invisible U+200B suffix or bidi
override U+202E could previously bypass canonical uniqueness and reach
paid AI stages under a falsely distinct feature label. Legitimate accented
or non-Latin labels are still permitted. Targeted native Node 22.16.0
4/4 smoke tests PASS against a Git-blob-identical patched module (including
56 negative variations), and 7/7 committed test callbacks PASS in isolated
V8 only. The complete committed Node suite, dependency lockfile, Firebase
Emulator, live SDKs and manual cloud gates were not executed. No schema
version, Firestore Rules, Room, dependency or Sources change; existing
invalid approved profiles require review/reapproval. WP-07 remains PARTIAL.


Status: **PARTIAL**

Checkpoint 2026-10-24 (canonical feature label uniqueness): approved WP-05
feature lists cannot contain equivalent labels disguised with casing,
whitespace, or Unicode compatibility forms. NFKC + trim + lowercase +
whitespace folding prevents double-counting in each family; exact
list-to-weight-key matching remains required. Previously a profile
with `arithmetic` and `ARITHMETIC` passed preflight. Native Node
22.16.0 focused tests **6/6 PASS** and source/test syntax checks PASS
on byte-identical GitHub blobs. SchemaVersion v1, Room, Rules, Sources,
dependencies and secrets unchanged. Existing invalid profiles must
be reviewed and reapproved. The complete backend suite, verified
backend lockfile, Firebase Emulator, Auth/App Check, real Gemini and
production acceptance are still pending; Actions intentionally skipped.
WP-07 remains PARTIAL.

Checkpoint 2026-10-24 (reference distribution coherence): approved
WP-05 `features` must use exactly easy/medium/hard frequencies summing
to 1 within six-decimal rounding tolerance; optional weighted maps must
match each declared feature label precisely, with no duplicate labels.
This prevents unreviewed or malformed aggregate labels from entering
the paid Gemini model context. No schemaVersion bump: server-side
quality gate for approved v1 reference profiles, with correction and
reapproval required for inconsistent existing documents. Native
Node.js 22.16.0 tests: **5/5 PASS** and two `node --check` PASS on files
whose Git blob SHAs matched the tested copies. Full backend/npm lockfile,
Admin SDK/Emulator, real Auth/App Check/Vertex and client E2E remain
unverified; Actions skipped due quota. WP-07 remains PARTIAL.

Checkpoint 2026-10-24 (ReferenceProfile v1 features preflight): backend odrzuca
zatwierdzone profile o dodatkowych lub błędnie typowanych rodzinach `features`
zanim model otrzyma ich treść. Zgodność z istniejącym schematem v1;
brak zmiany wersji danych. Natywnie wykonano 3/3 testy samego walidatora;
pełne testy Node/SDK/Emulator i wdrożenie nadal pozostają otwarte.

Checkpoint 2026-10-24 (visual answer aliases): Runtime PublicTest
validation and Gemini model boundaries now reject answer-like names such as
`visual.answer`, `correct_option`, `correctIndex`, `isCorrect`,
`solutionText`, including normalized variants. An answer hint inside
visual metadata previously passed to the independent verifier.
Three added regression callbacks passed in an isolated V8 harness
(16/16 field aliases, writer output rejection and verifier zero-call
preflight), but the full Node suite, installed SDK, Firestore Emulator,
live provider and device acceptance have **not** been run. Ordinary
labels may still semantically reveal answers, requiring human review.
No schemaVersion bump, dependency change, Firestore Rules or Room migration.
WP-07 remains PARTIAL pending verified lockfile, integration tests and
manual cloud acceptance.


Checkpoint 2026-10-24 (additive maximum scoring): approved
Firestore `policy` is checked before any paid Gemini stage for a
positive, finite and bounded maximum equal to `startPoints + sum(points)`,
with 1e-7 tolerance for fractional arithmetic. Rejecting zero or
inconsistent point totals prevents incoherent percentages and rankings.
Six dependency-free Node unit tests were run natively (6/6 PASS);
two generator-core integration regressions remain unexecuted natively.
No public schema or existing contest penalty rules changed, and
WP-07 remains PARTIAL pending lockfile, full suite, emulator and live gates.

Checkpoint 2026-10-24 (autorytatywny lease read): zaufany port Firestore
`jobs.isActive` weryfikuje owner/fingerprint/token/status/termin dzierżawy
przez odczyt dokumentu przed kolejnym wywołaniem modelu, w tym między
partiami Gemini verifier. Nieudany odczyt lub wygasły/przejęty lease
zatrzymuje płatne wywołania, bez zapisu prywatnych odpowiedzi.
Obecny heartbeat i końcowe fencing pozostają. Jest to zabezpieczenie
częściowe; nie stanowi dowodu wykonania rzeczywistych transakcji
w Firebase Emulator. Weryfikacja izolowana V8: 5/5 kontroli rdzenia
i 5/5 metod portu PASS; brak natywnych testów Node/SDK/emulatora,
zweryfikowanego backend lockfile i odbioru kosztów dodatkowych odczytów.
WP-07 pozostaje PARTIAL.


Checkpoint (2026-10-24): Gemini verifier dzieli dluzsze PublicTest po calych
pytaniach na maksymalnie osiem wywolan do 40 000 znakow kazde. Weryfikuje
caly publiczny payload pod katem prywatnych pol przed pierwszym wywolaniem;
negatywna partia przerywa dalsza weryfikacje. Krótkie arkusze pozostaja
jednowywolaniowe. Jest to podpakiet WP-07 PARTIAL, a nie dowod dzialania
prawdziwego Gemini: 24/24 callbackow testowych w izolowanym V8, brak natywnego Node,
SDK, Firebase Emulator, lockfile i bramek manualnych. Potencjalny wzrost
liczby platnych wywolan wymaga odrebnego zaakceptowania kosztow. Nie zmieniono
PublicTest/PrivateAnswerKey ani praw dostepu.


Checkpoint 2026-10-24 (identifier typing): the shared request guard now
rejects non-string requestId/contestId before regex matching. Numeric request
IDs could previously pass JavaScript coercion despite violating the v1 JSON
Schema. Affected Callable requests fail before generator invocation. Native
Node/SDK/Emulator acceptance and the backend lockfile remain outstanding.

Checkpoint 2026-10-24: PublicTest v1 ma sumaryczny limit 600 000 bajtów
UTF-8 przed weryfikatorem i zapisem Firestore. Per-pytanie limity
wcześniej pozwalały na dokumenty przekraczające 1 MiB, co mogło
powodować niedziałające transakcje i kosztowne retry. Dodano regresje
shared, generatora oraz portu Firestore. Native Node i Emulator
nieuruchomione; lockfile oraz ręczne bramki pozostają otwarte.


Cel: przenieść generowanie uprzywilejowane z klienta do wspólnego backendu.

Już istnieje: wieloetapowy `GeminiExamService` po stronie Androida.

Do wykonania: `backend/`, pipeline blueprint/generation/validation/verification, pobranie referenceProfile, zapis testu według kontraktu, kontrolowany fallback.

Kryteria akceptacji:
- backend generuje test zgodny z profilem,
- klient nie potrzebuje dostępu do prywatnych źródeł,
- brak sekretów w repo.

Zależności: WP-06.

Evidence (fundament objęty PR #47): `backend/src/generation-core.mjs`, `backend/src/firestore-ports.mjs`, `backend/src/callable-boundary.mjs`, wspólny kontrakt WP-06, testy i `backend/README.md`. Node.js 22.16.0 dnia 2026-10-19: `node --test backend/test/*.test.mjs` **19/19 PASS** (5 generator, 6 transakcyjny symulator Firestore, 8 syntetyczne zdarzenia Callable); `node --check` PASS. Siedem blob SHA lokalnie testowanych plików zgodnych z gałęzią. Firebase Emulator, produkcyjne Auth/App Check, Firebase Admin SDK/Gemini, abuse limits, wdrożenie i Android/WWW nie zostały wykonane. To tylko fundament, nie zintegrowany backend; WP-07 pozostaje PARTIAL także po merge.

Dodatkowy podpakiet WP-07 (limit godzinowy, gałąź `feature/wp-07-atomic-hourly-quota-20261019`): `backend/src/firestore-ports.mjs` nalicza atomowo nowe zlecenia na identyfikator właściciela i godzinę UTC (domyślnie 8, konfigurowalny pułap 1–240). Idempotentny replay, konflikt parametrów i odzyskanie wygasłego lease nie naliczają dodatkowego zlecenia. Po przekroczeniu limitu serwis zwraca kontraktowe `RATE_LIMITED` z `retryAfterSeconds` przed wywołaniem AI; zapis w `generationQuotaHours` jest dostępny tylko backendowi dzięki domyślnej odmowie w Firestore Rules. Szczegóły: `backend/QUOTA_WP07.md`.

Dowody ograniczone: na gałęzi znajdują się 27 przypadków Node (6 generator, 13 Firestore na symulatorze, 8 Callable na syntetycznych zdarzeniach); siedem dodatkowych przypadków quota uzyskało wcześniej 7/7 PASS w lokalnym teście z symulatorem z dnia 2026-10-21. W bieżącej kontroli wykonano 19/19 kontroli statycznych kodu, kontraktu i reguł; nie uruchomiono pełnych 27 testów Node na aktualnym checkout, Firebase Emulator, Admin SDK, prawdziwego Auth/App Check ani Gemini. Actions celowo pominięto z powodu limitu. Podpakiet może zostać scalony oddzielnie, lecz cały WP-07 pozostaje PARTIAL do integracji i testów live. Dalsze zależności: Admin SDK i Callable z uwierzytelnieniem/App Check, rzeczywisty adapter Gemini, retencja TTL i alertowanie, emulatorowa weryfikacja transakcji, wdrożenie, Android/WWW. Nie twierdzić, że manualne dowody zostały wykonane.


---

### WP-07: retencja godzinowych liczników generowania (samodzielny podpakiet)

Zaufany port Firestore zapisuje pole `expiresAt` w `generationQuotaHours` jako natywną datę przekazywaną do Firestore Admin SDK (Timestamp). Termin jest niezmienny: koniec godziny UTC plus 72 godziny. Przyrost licznika uzupełnia to pole także w starszym dokumencie z aktywnej godziny. Retry, odzyskanie wygasłego lease i rate-limit nie przedłużają retencji. Nowe testy obejmują deterministyczny czas wygaśnięcia oraz scenariusze transakcyjne na symulatorze Firestore; nie stanowią dowodu działania Firebase Emulator ani środowiska produkcyjnego.

Wdrożenie wymaga osobnej, ręcznej konfiguracji polityki Firestore TTL dla `generationQuotaHours.expiresAt`, weryfikacji starszych rekordów i zatwierdzonej procedury ich ewentualnego sprzątania. Usunięcie po TTL jest asynchroniczne. Podpakiet nie modyfikuje publicznych kontraktów, Room, Security Rules, materiałów Sources ani danych uczniów. Cały WP-07 pozostaje **PARTIAL**: nadal potrzebne są adaptery Firebase Admin SDK / Callable Auth i App Check / Gemini, monitoring nadużyć, testy emulatorowe i end-to-end, wdrożenie oraz potwierdzenia manualne. GitHub Actions są pomijane do odwołania ze względu na limit.

---

### WP-07: Firebase Functions v2 Callable / Admin SDK adapter (samodzielny podpakiet)

W `backend/src/firebase-v2-adapter.mjs` przygotowano połączenie dotychczasowych zaufanych portów Firestore i generatora z transportem `firebase-functions/v2/https.onCall`, wymuszając `enforceAppCheck: true`. Weryfikowana przez Firebase tożsamość konta i App Check pochodzą wyłącznie z kontekstu Callable; błędne lub podrobione pola wejściowe są odrzucane, a wyjątki nie ujawniają danych wewnętrznych. `backend/src/firebase-runtime.mjs` udostępnia fabrykę opartą na prawdziwych importach Admin SDK i Functions v2, wymagającą dostarczenia zaufanych adapterów planowania, pisania i niezależnej weryfikacji. Pakiet nie eksportuje jeszcze wdrażalnej funkcji, nie dodaje sekretów i nie zmienia reguł ani schematów.

Testy adaptera: 8/8 PASS na Node 22.16.0 przy użyciu atrap zależności; kontrola składni nowych modułów PASS. Wciąż nie przeprowadzono testów z zainstalowanymi Firebase SDK, całego backendu, Emulator Suite, rzeczywistego Auth/App Check ani AI. Brak gotowych adapterów Gemini, testów live, deployu, monitoringu i zatwierdzonych bramek ręcznych. Nie oznaczać WP-07 DONE. Actions pominięte zgodnie z limitem konta.



### WP-07: Gemini model ports / optional Vertex ADC runtime (2026-10-23)

Status całego WP-07: **PARTIAL**. Dostarczono serwerowe porty planner/writer/verifier na `@google/genai` z kontrolą JSON, dopasowaniem liczby zadań i identyfikatorów, blokadą prywatnych pól w promptach, budżetem wejścia i niezależną, pozbawioną answer key weryfikacją. Bezpieczny dobór modeli: BASIC Lite/Lite/Lite, ADVANCED Lite/Lite/Flash, OMJ Flash/Flash/Flash. Każdy arkusz używa 3 wywołań modelu przed ewentualnym retry; to nie jest stary 2-call Android. Funkcja serwerowa jest nadal niewyeksportowana i niewdrożona.

Opcjonalna fabryka Vertex AI wymaga jawnego projektu/regionu, ADC, właściwego IAM, aktywowanej usługi i świadomej zgody na koszty. Nie zmieniono automatycznie obecnej konfiguracji Gemini Developer API w Androidzie/WWW. `@google/genai` 2.30.0 jest przypięte w backend, lecz instalacja i lockfile wymagają osobnej weryfikacji. Lokalne testy mockowanego transportu: 11/11 PASS; Node syntax PASS. **Brak** testu realnego SDK/Vertex, Firebase Emulator, zdalnego App Check/Auth, produkcyjnej jakości matematycznej, testów Android/WWW i wdrożenia. Monitoring nadużyć, TTL w projekcie i manualne zatwierdzenie billing/IAM pozostają otwarte. Actions pominięte z powodu limitu.


### WP-07: Firestore Admin SDK Emulator Suite (2026-10-23)

Zestaw pięciu testów w `backend/emulator-tests/firestore-admin.test.mjs` sprawdza docelowe transakcje prawdziwego `firebase-admin` na lokalnym Firestore Emulator, przy kontrolowanym `demo-matkonkurs-backend` i loopback, bez możliwości przypadkowego uruchomienia na produkcji. Zakres: współbieżność quota, idempotencja/lease fencing, Timestamp TTL, separacja właścicieli, prywatny answer key i odmowa dla uszkodzonego licznika. To wydzielony, niewdrożeniowy podpakiet testowy; nie zmienia publicznego API ani kontraktów. W tym cyklu `node --check` PASS, ale **testy emulatorowe nie zostały uruchomione** ze względu na brak zainstalowanych SDK/lockfile/emulatora. Wciąż potrzebne rzeczywiste uruchomienie, Auth/App Check, instalacja zależności, monitoring i manualne odbiory środowiska. Szczegóły `backend/EMULATOR_WP07.md`. Cały WP-07: **PARTIAL**.


### WP-07: ochrona metadanych wizualnych PublicTest (2026-10-23)

Status całego WP-07: **PARTIAL**. Zagnieżdżony `visual` wygenerowany przez
Gemini jest ponownie walidowany przed zbudowaniem publicznego testu. Wspólny
walidator PublicTest odrzuca dodatkowo identyfikatory właściciela i ucznia,
metadane Sources oraz poświadczenia nawet przy alternatywnym writer porcie.
Dodano regresje dla niebezpiecznych pól, zbyt dużych struktur i poprawnego
diagramu liczbowego. To jest wzmocnienie istniejącej granicy prywatności
bez zmiany `schemaVersion`; nie wdraża backendu.

Kontrole kandydata: **15/15 PASS** w izolowanym evaluatorze JavaScript V8
na zmodyfikowanych treściach modułów i istniejących fixture'ach. Nie uruchomiono
natywnie nowych plików `node --test`, pełnego backendu, instalacji SDK, emulatora,
Vertex ani Actions (limit). DNS rejestru npm nadal niedostępny; lockfile brak.
Manualne evidence WP-07 (IAM/billing/App Check, TTL, monitoring, E2E, deploy)
pozostaje do wykonania.

### WP-07: wspólna granica rozmiaru metadanych wizualnych (2026-10-23)

Podpakiet ogranicza wielkość oraz głębokość metadanych graficznych w
wspólnym walidatorze PublicTest, niezależnie od konkretnego portu Gemini.
Wymusza limity per grafika (512 węzłów, 20 000 jednostek UTF-16, głębokość 18,
100 pól na obiekt, 100 elementów na tablicę i 8192 znaków na ciąg), skończone
liczby i zakaz prywatnych pól. Nie zmienia kontraktowego schemaVersion 1.0,
Room, Firestore Rules ani publicznych danych Sources. Dodano regresje warstwy
shared i generatora backendowego dla alternatywnego portu writer.

Kontrola kandydata: 13/13 skupionych prób wykonania rzeczywistego źródła
JavaScript w izolowanym silniku V8 PASS. Nie wykonano nowo zapisanych testów
Node, pełnej suity backendu, emulatorów ani realnych SDK; npm registry jest
niedostępne przez DNS i nie można rzetelnie wytworzyć/zweryfikować lockfile.
GitHub Actions celowo pominięte. Stan całego WP-07: **PARTIAL**.
Nadal wymagane: instalacja zweryfikowanych zależności i lockfile, testy Node
i Firebase Emulator, rzeczywiste Auth/App Check, Vertex/IAM/billing,
Firestore TTL, monitoring, kontrolowany deploy i odbiór Android/WWW.

---

### WP-07: idempotentne ponowienie po 429 dostawcy AI (2026-10-23)

Stan całego WP-07: **PARTIAL**. Zmiana `backend/src/generation-core.mjs`
nie utrwala błędu `RATE_LIMITED` zgłoszonego przez model w stanie
`generationJobs.status=done`. Po wygaśnięciu istniejącego lease to samo
`requestId` może wznowić próbę bez nowej opłaty w limicie godzinowym;
wczesny retry nadal otrzymuje `TEMPORARILY_UNAVAILABLE`.
Odrębny, przedrezerwacyjny limit godzinowy Firestore zachowuje swoje zasady.

Sprawdzenie na rzeczywistych treściach JS ze zmodyfikowanym modułem:
**9/9** przypadków w izolowanym V8 PASS (siedem istniejących i dwa nowe),
z atrapą kryptograficznego fingerprintu i `structuredClone`.
**Nie uruchomiono natywnego Node, pełnej suity backend, Emulator Suite,
rzeczywistych SDK ani Actions**. Lockfile zależności nadal niezweryfikowany
(brak DNS npm). No client contract, schema, Firestore Rules, Room, Sources/PDF,
secret, release or deployment changes. Manualne gate'y WP-07 bez zmian:
Firebase TTL, Vertex IAM/koszty, App Check/Auth, alerty i testy E2E.

### WP-07: niemodyfikowalne trasy Gemini i minimalny model weryfikatora (2026-10-23)

Status całego WP-07: **PARTIAL**. Zatwierdzona konfiguracja
`planner/writer/verifier` jest snapshotowana i zamrażana przy utworzeniu
portów, więc późniejsze modyfikacje obiektu przekazanego jako `routes`
nie zmienią wysyłanego modelu. Dla klasy Advanced nie wolno podmienić
weryfikatora Flash na Lite; dla OMJ/olympiad Flash obowiązuje we wszystkich
trzech krokach. Domyślna polityka doboru modeli pozostaje identyczna.
Dwa nowe testy regresyjne opisują obie granice.

Kontrola 2026-10-23: **15/15** skoncentrowanych scenariuszy Gemini przeszło
w izolowanym JavaScript V8 na treści zmodyfikowanego modułu oraz testów
(13 istniejących + 2 nowe; podstawiony `structuredClone`). Nie jest to
natywny `node --test` ani pełna suita. Nie zainstalowano SDK i
nie zweryfikowano lockfile: rejestr npm pozostaje niedostępny przez DNS.
Nie było uruchomienia Firestore Emulator, Vertex/Gemini live, Auth/App Check,
Android/WWW ani CI Actions (wyczerpany limit). Bez zmian publicznych
schematów, Room, Rules, Sources i sekretów. Dalsze kryteria WP-07 bez zmian.


---

### WP-07: odporność na asynchroniczne błędy loggera (2026-10-23)

Zakres podpakietu: wywołanie telemetryczne jest nieblokujące, a Promise
odrzucone przez niestandardowy sink są jawnie konsumowane. Przed zmianą
asynchroniczny logger mógł wywołać `unhandledRejection` pomimo istniejącego
`try/catch` dla błędów synchronicznych. Schemat metryk, allowlista,
brak identyfikatorów uczniów/użytkowników i prywatny answer key bez zmian.
Dodano dwa testy regresyjne. Node.js 22.16.0: **7/7 PASS** w natywnym
`node --test` skoncentrowanym na module, `node --check` PASS; źródła
testowane lokalnie zgodne z Git blob SHA zapisanymi na gałęzi.
Nie wykonano pełnej suity backendu, emulatora ani testów live SDK.
WP-07 nadal **PARTIAL**; pozostałe bramki z ROADMAP bez zmian.

---

### WP-07: preflight zatwierdzonych referenceProfiles i punktacji (2026-10-24)

Status całego WP-07: **PARTIAL**. Przed wywołaniem AI generator
waliduje również pozornie zatwierdzoną konfigurację profilu i scoringu:
formaty PublicTest v1, unikalność formatów, nazwę punktacji, ograniczony
tytuł, czas, instrukcje, punkty względem maxPoints i opcjonalną wersję
rubryki. Niespójna konfiguracja kończy się bez wywołań modelu jako
`PROFILE_UNSUPPORTED`; prawidłowe profile nadal mogą generować arkusze.
12 scenariuszy wcześniej uruchamiało model, a po poprawce nie uruchamia
żadnego. 16/16 callbacków testu generatora PASS tylko w izolowanym
JS V8 z atrapami Node/portów; brak natywnego Node, Firebase Emulator,
zweryfikowanego lockfile, prawdziwego SDK i manualnych akceptacji.
Bez zmian architektury, schematów, prywatności i wdrożeń.

---

### WP-07: limit PrivateAnswerKey przed zapisem (2026-10-24)

Status **PARTIAL**. Runtime i JSON Schema v1 ograniczają poprawność, rozmiar
i liczbę prywatnych odpowiedzi/rubryk/uzasadnień; dodatkowo runtime
wymaga maksymalnie 600 000 bajtów UTF-8 całego klucza. Backend sprawdza
go przed kolejnym wywołaniem AI oraz przed transakcją Firestore.
14/14 skoncentrowanych kontroli V8 PASS (13 błędnych przypadków
przepuszczanych wcześniej). Natywne Node, SDK i Firebase Emulator
nieuruchomione; backend lockfile niezweryfikowany. Brak konfiguracji
produkcji, migracji, zmiany Rules, Room lub Sources. Actions pominięte.

## WP-08 — Backend walidacji odpowiedzi i rozdzielenie answer key

Status: **PARTIAL**

Cel: uniemożliwić poznanie odpowiedzi przez klienta przed zakończeniem testu.

Już istnieje: deterministyczny scorer Android i częściowa walidacja modeli.

Do wykonania: prywatny answer key/rubric, publiczne pytania bez rozwiązania, submit/finish/evaluate, AI evaluation tylko gdzie konieczna, audyt payloadów.

Kryteria akceptacji:
- aktywny klient nie może odczytać answer key,
- scoring deterministyczny jest powtarzalny,
- ocena otwarta ma wersję rubryki/modelu.

Zależności: WP-06, WP-07.

---

## WP-09 — Konta i profile uczniów

Status: **TODO**

Cel: jedna tożsamość użytkownika i profile uczniów dostępne na Androidzie i WWW.

Zakres: Firebase Auth, właściciel profilu, pseudonim/displayName, minimalizacja danych, reguły dostępu/usuwania.

Kryteria akceptacji:
- użytkownik widzi wyłącznie swoje profile,
- identyczne displayName na różnych kontach nie kolidują,
- brak zbędnych danych identyfikujących.

Zależności: WP-02.

---

## WP-10 — Synchronizacja Android ↔ Firestore z Room cache/offline

Status: **PARTIAL**

Cel: zachować Android offline i synchronizować dane platformowe.

Już istnieje: Room oraz sync `reference_library_v1`.

Do wykonania: students/attempts/skillStats/tests, kolejka offline, konflikty, migracja danych lokalnych do konta.

Kryteria akceptacji:
- zapis offline synchronizuje się po odzyskaniu sieci,
- retry jest idempotentne,
- migracja nie gubi danych.

Zależności: WP-02, WP-09.

---

## WP-11 — Android na wspólnym generatorze

Status: **TODO**

Cel: Android przestaje być jedynym miejscem logiki generowania online.

Zakres: klient backendu, mapowanie shared contracts ↔ Compose/ViewModel/Room, fallback offline, kompatybilność historii.

Kryteria akceptacji:
- online test powstaje przez backend,
- offline nadal działa,
- aktywny test nie zawiera answer key.

Zależności: WP-08, WP-10.

---

## WP-12 — Scaffold web/ jako docelowa PWA

Status: **PARTIAL**

Cel: rozwinąć istniejące MVP Vite do klienta o wspólnych kontraktach i docelowym shellu PWA; migracja do Next.js jest preferowana, jeśli nie wprowadza niepotrzebnego ryzyka.

Już istnieje: `web/` Vite, responsywny trening lokalny, historia lokalna i odczyt Firestore.

Do wykonania: TypeScript, shared contracts, PWA shell, Firebase bootstrap zgodny z WP-02, podstawowa nawigacja/layout oraz osobna sekcja ustawień/narzędzi administracyjnych poza głównym flow ucznia; decyzja Vite PWA vs Next.js ma być udokumentowana.

Kryteria akceptacji:
- lokalny build/test/lint działa,
- web używa shared contracts,
- logika scoringu/generatora nie jest kopiowana,
- shell przewiduje ukryte poza głównym ekranem miejsce dla importu i zarządzania materiałami referencyjnymi.

Zależności: WP-01, WP-02.

---

## WP-13 — Logowanie i profile uczniów WWW

Status: **TODO**

Cel: korzystać z tych samych kont i profili co Android.

Kryteria akceptacji: logowanie działa, lista profili jest zgodna z WP-09, brak dostępu do cudzych profili.

Zależności: WP-09, WP-12.

---

## WP-14 — Konfiguracja testu WWW

Status: **PARTIAL**

Cel: wybrać ucznia, konkurs, klasę/kategorię/etap, tryb i trudność.

Już istnieje uproszczony wybór konkursu/klasy w MVP.

Kryteria akceptacji:
- opcje wynikają z wersjonowanych profili,
- nie można wysłać sprzecznej konfiguracji,
- request jest zgodny z WP-06.

Zależności: WP-06, WP-13.

---

## WP-15 — Rozwiązywanie testu WWW

Status: **PARTIAL**

Cel: pełny aktywny test w przeglądarce.

Już istnieje uproszczony trening pięciu zadań.

Do wykonania: wszystkie typy pytań, nawigacja, timer, wizualizacje, autosave, backend submit oraz tryb przygotowania arkusza do druku/eksportu PDF bez answer key dla aktywnego testu.

Kryteria akceptacji:
- brak answer key w payloadzie/DOM/state,
- odświeżenie nie gubi odpowiedzi,
- zakończenie używa WP-08,
- użytkownik może korzystać z testu na ekranie albo wygenerować poprawny widok wydruku/PDF; odpowiedzi/rozwiązania są eksportowane tylko w dozwolonym widoku po zakończeniu.

Zależności: WP-08, WP-14.

---

## WP-16 — Wynik, historia i analiza WWW

Status: **PARTIAL**

Cel: wspólny wynik i historia z Androidem.

Już istnieje uproszczony wynik/wyjaśnienia i lokalna historia przeglądarkowa.

Do wykonania: wspólna historia i analiza, wyjaśnienia po zakończeniu oraz AI „Mistrz Gry” korzystający z wyniku, profilu umiejętności i prywatnego backendowego kontekstu odpowiedzi. Mistrz Gry ma tłumaczyć tok rozwiązania, naprowadzać i proponować trening, ale nie może być kanałem obejścia izolacji answer key w aktywnym teście.

Kryteria akceptacji:
- wynik zapisuje się w tej samej domenie danych,
- historia rozróżnia profile/scoring versions,
- rozwiązania pojawiają się dopiero po zakończeniu,
- Mistrz Gry działa dopiero w kontekście dozwolonym przez stan próby i potrafi odwołać się do popełnionych błędów bez ujawniania prywatnych danych innych użytkowników.

Zależności: WP-15, WP-10.

---

## WP-17 — Ranking i postępy WWW

Status: **TODO**

Cel: te same reguły porównywalności i statystyk na obu klientach.

Kryteria akceptacji:
- ranking filtruje pełny compatibility key,
- demo/offline są wyłączone, jeśli nieporównywalne,
- postępy korzystają ze wspólnych skillStats.

Zależności: WP-16.

---

## WP-18 — Offline/PWA

Status: **TODO**

Cel: sensowne zachowanie WWW przy utracie sieci.

Zakres: app-shell cache, bezpieczny cache danych, queue/sync wspieranych operacji i jawne ograniczenia generowania offline.

Kryteria akceptacji:
- aplikacja rozróżnia offline/online,
- nie cache'uje answer key,
- synchronizacja jest idempotentna.

Zależności: WP-15, WP-16.

---

## WP-18A — Import arkuszy z klienta i rozpoznawanie metadanych

Status: **PARTIAL**

Cel: zachować istniejący import Android i zapewnić kontrolowany, wspólny proces dodawania nowych arkuszy z pliku lub HTTPS URL bez eksponowania tej funkcji na głównym ekranie ucznia.

Już istnieje: Android importuje PDF z urządzenia i URL, analizuje materiał przez AI, zapisuje abstrakcyjny profil i ma zabezpieczenia SSRF.

Do wykonania:
- wspólny backend/import API dla Android i WWW,
- wejście file upload + HTTPS URL w ustawieniach/narzędziach,
- AI extraction: konkurs, edycja/rok, klasa/kategoria, etap i typ dokumentu wraz z confidence,
- ekran potwierdzenia/korekty przy niskiej pewności lub konflikcie,
- deduplikacja przez WP-04 i publikacja wyłącznie oczyszczonego referenceProfile,
- brak surowego PDF i source URL w publicznym Firestore.

Kryteria akceptacji:
- import z pliku i URL działa na docelowej ścieżce platformy,
- nieznany/niejednoznaczny arkusz nie jest automatycznie błędnie klasyfikowany,
- ponowny import tego samego SHA jest idempotentny,
- funkcja jest poza głównym flow ucznia,
- prywatny materiał nie trafia do publicznego payloadu ani logów.

Zależności: WP-04, WP-05, WP-07, WP-12.

---

## WP-19 — App Check i security hardening

Status: **PARTIAL**

Już istnieje: Android App Check, Firestore Rules i zabezpieczenia importu URL.

Do wykonania: App Check WWW/backend, Storage Rules, emulator tests nowych kolekcji, abuse controls/rate limiting, least privilege i logowanie bez prywatnej treści.

Kryteria akceptacji:
- prywatne źródła i answer keys nie są czytelne z klienta,
- reguły mają automatyczną weryfikację,
- brak sekretów w repo.

Zależności: WP-02, WP-08, WP-12, WP-18A.

---

## WP-20 — Migracja istniejących danych i zgodność wsteczna

Status: **TODO**

Cel: przejść z lokalnego Androida do wspólnej platformy bez utraty historii.

Zakres: Room -> shared schema, przypisanie prób do studentId, profileVersion/scoringModel, reference_sheets, backup/rollback.

Kryteria akceptacji:
- migracja jest idempotentna,
- stara historia pozostaje czytelna,
- brak destrukcyjnej migracji.

Zależności: WP-10, WP-11.

---

## WP-21 — Testy integracyjne Android/WWW/backend

Status: **TODO**

Cel: udowodnić zgodność całej platformy.

Zakres: kontrakty, Firestore Emulator, backend generator/scorer, answer-key isolation, sync offline/online, wspólna historia/ranking, import file/URL i rozpoznawanie metadanych, Mistrz Gry po zakończeniu, wydruk/PDF oraz smoke Android/WWW.

Kryteria akceptacji:
- testy wykrywają złamanie wersji kontraktu,
- brak przecieku answer key,
- scenariusze Android -> WWW i WWW -> Android przechodzą,
- testy obejmują zachowanie istniejących funkcji Androida po migracji: import, ranking, historia/wynik oraz wydruk/PDF,
- test bezpieczeństwa potwierdza, że Mistrz Gry i eksport nie ujawniają answer key przed zakończeniem.

Zależności: WP-11, WP-17, WP-18A, WP-19, WP-20.

---

## WP-22 — Dokumentacja wdrożenia, prywatność i release gates

Status: **TODO**

Cel: przygotować platformę do kontrolowanego wydania.

Zakres: README/ARCHITECTURE/DATA_MODEL/SECURITY/DEVELOPMENT, backend/web/Firebase setup, retencja/usuwanie danych, zasady prywatnych źródeł, checklist Android + WWW, release gates.

Kryteria akceptacji:
- nowy developer uruchamia oba klienty bez zgadywania,
- dokumentacja odpowiada stanowi kodu,
- release nie zależy od prywatnych PDF-ów w kliencie.

Zależności: WP-21.

---

## Manualne gate'y wdrożeniowe

Te czynności mogą wymagać Firebase Console lub działania właściciela i nie są automatycznie uznawane za wykonane:
- wdrożenie produkcyjnych Firestore/Storage Rules,
- konfiguracja providerów Firebase Auth,
- App Check enforcement,
- hosting/domena,
- ewentualne umieszczenie prywatnego korpusu w Storage.

Brak manualnego wdrożenia ma być oznaczony jawnie, a nie udawany jako sukces.

## NEXT

Bieżący pakiet: **WP-07 — Backend generowania z Firebase AI Logic / Gemini**.


### WP-07: prywatnościowy monitoring wyników wywołań Callable (podpakiet 2026-10-23)

Status WP-07: **PARTIAL**. Backend dodaje jednokrotne, skończone zdarzenie o wyniku wywołania w `firebase-v2-adapter` przez `generation-telemetry.mjs`. Zdarzenie zawiera tylko wynik i kontrolowany kod; bez identyfikatorów, promptów, danych ucznia, Sources i prywatnego klucza odpowiedzi. Obsługa wyjątków loggera jest bezpieczna. Utworzono testy sanitizacji i integracji granicy Callable oraz procedurę ręcznego uruchomienia metryk logowych i alertów. Node 22.16.0: 5/5 nowych czystych testów telemetrycznych PASS, kontrola składni nowego modułu, testów i zmodyfikowanego adaptera PASS; test integracyjny Callable i pełna suita nieuruchomione. Nie przeprowadzono SDK/emulator/live AI, testów IAM/App Check, nie utworzono log-based metric ani alertu w Cloud Monitoring. Zależności nadal nieinstalowane i brak zweryfikowanego lockfile. Projekt nie wdraża funkcji automatycznie. GitHub Actions pominięte (limit). Szczegóły: `backend/MONITORING_WP07.md`. Dalsze WP-07: lockfile i rzeczywiste testy backend/Firestore/Functions, manualna konfiguracja TTL i alertów, świadome wdrożenie, odbiór Android/WWW. Nie oznaczać DONE.

### WP-07: recovery of historical provider failures (2026-10-23)

Status: **PARTIAL**. The Admin Firestore port refuses finalization of
retryable errors. An old terminal `RATE_LIMITED` or
`TEMPORARILY_UNAVAILABLE` job can be reclaimed after a lease-length
cooldown with a fresh fenced token, without incrementing the
owner-hour quota. The operation verifies owner, fingerprint, requestId
and timestamp, and leaves successful/permanent jobs unchanged.
Three native tests were added but not run; isolated V8 mock checks
passed 18/18. No schema, Rules, Room, private Sources, deployment or
external configuration changes. npm/lockfile, emulator and Auth/App Check
remain outstanding.

### WP-07: preflight of untrusted abstract features (2026-10-24)

Status: **PARTIAL**. The trusted core now bounds and checks nested
`referenceProfile.profile.features` before planner invocation for *all* port
implementations. Canonically private keys, huge/deep/cyclic data and nonfinite
numbers are rejected without billed AI calls. Existing public/private
contracts, Firestore/Room schemas, Rules, quota and Sources remain unchanged.
Two committed Node regressions cover invalid metadata and valid nested
features; 10/10 focused probes and 18/18 adapted `generation-core.test.mjs`
callbacks passed in isolated JavaScript V8 with Node substitutes. Native Node,
dependency installation and Emulator Suite were **not run**.
Verified backend lockfile, Firebase/GenAI SDK integration, TTL, Vertex
IAM/billing/region, monitoring, Auth/App Check, controlled deployment and
Android/WWW acceptance are still outstanding. Actions skipped (account quota).


### WP-07: explicit allowlist for approved scoring-policy metadata (2026-10-24)

Status: **PARTIAL**. The trusted generation core validates approved
`referenceProfile.policy` against the PublicTest v1 scoring-policy field
allowlist before invoking *any* planner port. Previously an unexpected key
containing private source data or identifiers could be forwarded to an
injected planner, even though the Gemini adapter performs a separate check.
Unknown policy extensions now fail closed with sanitized `PROFILE_UNSUPPORTED`;
they are not silently accepted or forwarded. Known optional `rubricVersion`
continues to work. This does not change the schema version, public output,
quota accounting, Firestore Rules, Room or Sources handling.

A differential V8 check reproduced the leak on the previous module.
20/20 generator-core test callbacks then passed on the patched source and
actual shared protocol, using mock Node primitives. Two native Node regression
tests were committed but not executed as `node --test`. Full installed
dependency tests, Firebase Emulator/SDK, Vertex, App Check, TTL, monitoring
and Android/WWW acceptance remain outstanding. GitHub Actions were skipped.



### WP-07: integrity of private answer-key commits (2026-10-24)

Status WP-07: **PARTIAL**. The shared runtime `assertPrivateAnswerKey` checks
PrivateAnswerKey v1's complete field/type allowlist and binds test ID,
profileVersion, scoringModel and ordered answer IDs to the matching PublicTest.
`backend/src/firestore-ports.mjs` refuses corrupt or extended keys before
the Admin transaction persists either public or private data. No automatic
migration, schema version bump, Room/Rules change, source publication or
secret material. Existing stored documents are not rewritten.

Differential V8 simulation showed three malformed keys were formerly stored.
The candidate passed 15/15 focused V8 assertions and syntactic parsing of
the two production modules; committed Node regressions still require a native
run. No npm lockfile, Firebase Emulator, real SDK/Auth/App Check, Vertex,
TTL configuration, monitoring, deploy or Android/WWW acceptance in this
cycle. Actions skipped due to exhausted quota. NEXT: dependency/lockfile
verification and full native shared/backend/Firestore Emulator suites, then
manual cloud gates. Do not mark WP-07 DONE.


### WP-07: lease-aware multi-batch independent verification (2026-10-24)

Status: **PARTIAL**. The trusted core now supplies an async lease probe
to the Gemini verifier adapter. After a failed heartbeat renewal, the next
verification batch is cancelled before an additional billable model call.
The callback never crosses the server/model boundary; the existing Firestore
lease-fenced completion transaction remains the final persistence gate.
No contract/schema, Firebase Rules, Room, Android/WWW, Sources or secrets change.

Baseline: two model invocations despite lease loss after the first batch.
Isolated V8 check on the revised module: one model call, two health checks,
sanitized transient failure; a throwing/invalid guard generates no calls.
Three native Node regressions added but not run. Full Node suite, verified npm
lockfile, Firebase Emulator, real SDK, Auth/App Check, Vertex cost and IAM,
TTL/monitoring, deployment and Android/WWW acceptance remain outstanding.
Actions intentionally skipped due to quota.

## WP-07 checkpoint — readable private answer explanations (2026-10-25)

Status: **PARTIAL**. Generation-only protection now rejects private answer
keys with invisible-only or direction-control-tainted answer/solution/rubric/
distractor explanation in both the Gemini adapter and the trusted generator
core. This ensures explanations shown after completion are readable, without
leaking them during an active test or changing historical v1 keys.

Executed: native Node.js 22.16.0 focused test 2/2 PASS, 2 syntax checks
PASS, with the existing visible-choice guard matched to its GitHub blob SHA.
Adapter/core regression tests added but not executed natively. Full installed
backend/shared tests and Firestore Admin Emulator remain blocked by npm DNS
`EAI_AGAIN`; IAM/billing/Vertex, TTL, monitoring, App Check, deploy and
client evidence remain manual. GitHub Actions intentionally skipped.
NEXT: resolve verified dependencies and execute full tests before deployment.

### WP-07: offline dependency lockfile structural gate (2026-10-25)

Standalone dependency-preflight subpackage: backend/scripts/check-lockfile.mjs
and backend/test/check-lockfile.test.mjs. Native Node 22.16.0: 6/6 tests
PASS and 2/2 syntax checks PASS on the prepared source; no real registry
access or npm install was performed. Requires exact backend direct dependency
pins, lockfile v3, registry HTTPS source and SHA-512 integrity metadata.
This is NOT an npm ci replacement: the actual backend/package-lock.json is
still missing because registry DNS returns EAI_AGAIN. No new packages or
dependency versions, schema, DB, Rules, Sources or secrets. WP-07 PARTIAL;
next audited npm lockfile, npm ci, full suites and Firebase Admin Emulator,
then IAM/billing/TTL/monitoring, Auth/App Check/Vertex and client acceptance.
GitHub Actions intentionally skipped.
