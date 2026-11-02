## Claim envelope descriptor gate (WP-07, 2026-11-02)

Trusted `jobs.claim` responses are plain objects. The three claim readers reject getters and Proxies before granting a `claimed` state or usable `leaseId`; invalid retry metadata defaults to 3600 seconds. This does not change the quota counter, idempotency lease, Firestore schema, TTL or billing policy. Native isolated Node 22: 29/29 PASS; full SDK/emulator, reviewed lockfile/`npm ci` and manual billing/TTL acceptance are still missing.

# WP-07: hourly generation quota (PARTIAL)

The trusted Firestore job port enforces a per-user generation quota. The default is eight newly created generation requests per UTC hour; `maxJobsPerHour` can be set to an integer from 1 through 240. Reservation and job creation use one Firestore transaction. Replaying an existing request ID, detecting a fingerprint conflict, or recovering an expired lease does not consume an additional slot. When exhausted, the generator should return the shared v1 `RATE_LIMITED` error with bounded `retryAfterSeconds` before planning or model invocation.

Quota records live at `generationQuotaHours/{SHA256(JSON.stringify([ownerUid, UTC_hour_index]))}`. Each record contains `ownerUid`, integer `hour`, `count`, `createdAt`, and `updatedAt`. The UID is that of the authenticated parent account, not the child. The counter contains no prompts, historical exercises, answer keys, private Sources files, or secrets. Existing default-deny Security Rules prohibit client access; a future Admin SDK backend is the intended writer.

This is a partial backend implementation, not a deployed callable endpoint. All seven original quota regression cases and the optimistic retry simulation were committed in the previous subpackage (27 baseline backend tests). The TTL subpackage adds eight more focused regression cases (35 total Node tests on this branch). These use an in-memory Firestore simulator and do not establish behavior on Firebase Emulator. Firebase Auth, App Check enforcement, Admin SDK and Gemini adapters, abuse monitoring, quota alerts, retention/TTL, deployment and Android/WWW end-to-end tests remain outstanding. Local quota cannot guarantee enforcement of upstream Gemini provider quotas. This package does not change Room, shared public schema versions, or client payloads.

Previous local checks for the complete proposed subpackage: Node.js 22.16.0; `npm --prefix backend run check` and `npm --prefix backend test` (27 passing tests in a local candidate). The previous baseline contained 27 tests; with the new TTL test files this branch contains 35. A full-suite run on this exact branch has not yet been verified. Seven quota tests passed separately on 2026-10-21. All 35 Node test cases are committed to this branch. Do not present in-memory transaction simulations as Firebase Emulator evidence or claim that the entire branch suite passed in the current cycle without a native test run. GitHub Actions were intentionally not run due to account limits. Do not mark WP-07 DONE without final acceptance and merge.

## Retention of hourly quota counters (WP-07 subpackage)

`generationQuotaHours.expiresAt` is written as a native Firestore-compatible JavaScript Date when a new hourly quota record is created or an existing record is incremented. Its value is **72 hours after the end of the indexed UTC hour**; additional requests within that hour do not move expiration forward. Idempotent retries, lease recovery, and rate-limited requests do not increment a counter or extend retention. Existing active-hour records that lack `expiresAt` receive it when next incremented. This does not change the quota threshold, owner isolation, source privacy, client-visible schemas or Room.

**Manual configuration:** enable Firestore TTL on collection group `generationQuotaHours` and field `expiresAt` in the authorized Firebase project after project/billing review. TTL deletion is asynchronous and does not imply an exact deletion instant. Older records without the field require a separately reviewed Admin-only cleanup/backfill. Do not sweep production data automatically. Neither the policy nor a production migration has been executed.

Scoped isolated verification 2026-10-23: `node --check` on both quota modules and 8/8 focused Node tests PASS using byte-for-byte GitHub-matching production files (Firestore port blob `3ebd7753...`, retention module blob `c57b9bdc...`) with a stub of the unrelated shared protocol function. Both TTL test files, four cases each, are committed to this branch. The simulator is not Firebase Emulator. Full 35-test backend suite, real Admin SDK, Auth/App Check, live Gemini, TTL policy, deployment, and Android/WWW acceptance remain unverified. Actions intentionally not run.

## Provider throttling vs. owner hourly quota (2026-10-23)

An upstream Gemini 429 **after** a new job reservation is not the same as an
owner's hourly quota being exhausted **before** reservation. The former returns
a bounded `RATE_LIMITED` response with a default 90-second retry hint but
**must not** be written as `generationJobs.status=done`: otherwise the same
idempotency request ID would replay a permanent retryable error. The job lease
expires and a subsequent request ID replay is reclaimed and fenced without
another `generationQuotaHours` charge. An early replay can return
`TEMPORARILY_UNAVAILABLE` until that lease expires. The original hourly
quota rejection still creates no new job and returns the remaining UTC-hour
delay. No new counter fields, collections, TTL policies or client permissions.

## Transient provider errors and idempotency (WP-07, 2026-10-23)

The Gemini transport normalizes an explicit allowlist of transient HTTP
(408/429/500/502/503/504), gRPC (RESOURCE_EXHAUSTED, UNAVAILABLE,
DEADLINE_EXCEEDED), and connection errors (ETIMEDOUT, ECONNRESET, EAI_AGAIN)
to the existing retryable contract codes. The generator must leave a job
unfinished on either retryable code; a later recovery after lease expiry
must not consume a second hourly slot. This classification does not claim
that upstream quota or network availability recovers in 30/90 seconds.
Nonretryable 400/401/403/422/INVALID_ARGUMENT remains terminal and sanitized.


## Numeric gRPC provider failures (WP-07, 2026-10-23)

The server-side Gemini transport recognizes gRPC numeric codes in addition to
HTTP and named errors: `8` (RESOURCE_EXHAUSTED) maps to the retryable
`RATE_LIMITED` result, while `4` (DEADLINE_EXCEEDED) and `14`
(UNAVAILABLE) map to `TEMPORARILY_UNAVAILABLE`. These values are not valid
HTTP response status codes. Numeric or numeric-string values provided as
`status`, `statusCode` or `code` are covered. gRPC `3` (INVALID_ARGUMENT),
`7` (PERMISSION_DENIED) and `16` (UNAUTHENTICATED) remain sanitized,
non-retryable failures. No provider URL, credential or stack reaches the client.

This corrects a case where a transient numeric gRPC code could otherwise be
treated as an invalid model response, consume two attempts, and be saved
as a terminal GENERATION_FAILED job. A mapped transient error leaves the
current job claim open for expiry/recovery without a second owner-hour quota
charge. It does not bypass provider quotas or promise a particular recovery time.

Verification in this subpackage: all 18 `gemini-model-ports.test.mjs` test
callbacks passed under an isolated V8 compatibility runner on the exact GitHub
source/test blobs, including the new numeric gRPC regression test (8 transient
and 3 permanent cases). This is NOT native `node --test`, a real GenAI SDK
run or Firebase Emulator evidence. `npm view` still failed with DNS
`EAI_AGAIN` in this environment, so backend lockfile and native full-suite
validation remain blocked here. GitHub Actions were not run.


## WP-07 — live generation lease renewal (2026-10-23)

The Firebase Callable timeout (120 seconds) exceeds the initial 90-second
generation job lease. The trusted Admin Firestore `jobs.renew` atomically
extends only a working, unexpired job matching owner UID, request ID,
request fingerprint and current lease ID. Long model calls renew at one
third of the configured lease (normally 30 seconds). The generator stops
the timer on every return and waits for in-flight renewal before saving.
If renewal fails, the private answer key is never committed and the client
gets only a sanitized retryable error. A superseded worker cannot resurrect
its claim. Renewals do not charge an extra hourly quota, change TTL, update
client contracts or modify Firestore Security Rules.

Candidate checking: 27/27 JavaScript V8-adapted regression callbacks
passed on the committed branch. The V8 harness substitutes a mock for
Node's dynamic import in one case and mocks crypto, timers and Firestore.
This is not native Node test evidence. This is not a native Node `--test` run or real Admin SDK
emulator evidence. An additional emulator test is committed but NOT run.
Backend lockfile, full Node tests, Firebase Emulator, Auth/App Check, Vertex
billing/IAM and Android/WWW acceptance remain pending. GitHub Actions skipped
due to exhausted quota.

## Historical terminal retryable job recovery (WP-07, 2026-10-23)

An earlier backend could persist an upstream provider 429/503 as
`generationJobs.status=done`, permanently replaying the error for
the same `requestId`. The claim transaction now recognizes only a
saved v1 `RATE_LIMITED` or `TEMPORARILY_UNAVAILABLE` response with
`retryable=true` and matching requestId, after the existing
owner/fingerprint comparison. It waits a full `leaseMs` from
`updatedAt` and atomically restores `working`, clears the old
response and issues a fresh fenced lease. Corrupt/future timestamps
fail closed; completed papers and permanent failures replay unchanged.
No hourly quota increment or reset, no automatic data cleanup.
The finish transaction independently rejects terminal writes of
retryable responses. Firestore Emulator and deployed SDK validation
are still pending; new unit regressions were not run natively.

## Stop downstream AI calls after a lost lease heartbeat (2026-10-24)

A heartbeat can fail while a planner or writer request is in progress. The
generator now waits for any in-flight renewal at each boundary between
model stages. If that renewal failed, it returns a sanitized
`TEMPORARILY_UNAVAILABLE` instead of starting the next billable writer or
verifier call. This avoids wasted provider usage by a worker no longer
owning its Firestore lease. As before, the final save waits for the
heartbeat, fails closed, and never writes a stale private answer key.

One new Node regression contains two interruption cases (planner and
writer). In this cycle, **13/13 generation-core test callbacks passed in
an isolated JavaScript V8 harness** using adapted Node assert/test, mocked
crypto/structuredClone and in-memory trusted ports; this is **not** a native
`node --test` or Firebase Emulator run. A full installed-dependency backend
suite, verified lockfile and live SDK/Firebase/Vertex checks remain
outstanding. The container's npm registry check failed with DNS
`EAI_AGAIN`. GitHub Actions were not started (account quota).
No client contract, Firestore rules, Room migration, Sources/PDF or
production configuration changes were made.


## Pre-flight lease check before every model attempt (2026-10-24)

WP-07 remains **PARTIAL**. The generator waits for any in-flight lease
heartbeat before starting the planner on **each** attempt, including after a
slow reference-profile resolution and after unsuccessful independent verification.
A failed renewal aborts with a sanitized retryable error. It must not trigger a
billable planner, writer, or verifier call after that point or finalize a private
answer key. This complements the existing checks after planner/writer; it does
not change lease duration, quota charges, schemas, Room, Rules, or source privacy.

Regression covers renewal loss during profile resolution (zero model calls)
and during a failed verifier (no second planner attempt). Baseline reproduced
one extra planner call in each case. On the modified source with the actual
shared v1 protocol, **14/14** backend core test callbacks passed in an isolated
V8 compatibility runner with mocked crypto/structuredClone and trusted ports.
This is **not** native Node.js, Firebase Emulator, installed Firebase SDK or
live Gemini evidence. The npm registry still failed DNS with `EAI_AGAIN`;
the lockfile and full test suite remain unverified. Actions skipped by design.
Manual gates unchanged: TTL, Vertex IAM/billing/region, monitoring,
Auth/App Check, deployment, Android/WWW acceptance.

## Early validation of approved profile/scoring policy (2026-10-24)

The trusted generation core now rejects an approved-but-malformed Firestore
reference profile or scoring policy **before** invoking a billed model stage.
It checks known PublicTest v1 question formats (and duplicates), scoring-model
identifier, title, bounded nullable duration, bounded instructions,
nonnegative point awards within maxPoints, and optional rubric-version type.
Previously such payloads could trigger up to two full generation attempts
before the public contract rejected the paper. The response is the existing
sanitized, nonretryable `PROFILE_UNSUPPORTED`; no private answer key is
created and the existing owner-scoped job is finalized through the normal
lease-fenced transaction. Valid nullable duration and omitted instructions
remain supported. This does not change the shared schema or scoring policy
for valid profiles.

Before patching, 12 malformed profile/policy cases each reached the model
stages in an isolated differential V8 check. After patching, 16/16
`generation-core.test.mjs` callbacks passed in a V8 compatibility runner
against the actual generator and shared contract, with mocked crypto, clock,
and model/Firestore ports. This is **not** native Node.js `node --test`,
a Firestore Emulator test, real Firebase/GenAI SDK verification or live
mathematical acceptance. Existing manual Vertex, TTL, Cloud Monitoring,
Auth/App Check, deployment and Android/WWW gates remain open. GitHub
Actions intentionally skipped due to the account limit.

## Verify the current owner lease before every billed AI stage (2026-10-24)

The heartbeat's last successful tick is insufficient when a worker's event loop
is stalled, its lease expires, and another invocation reclaims that job.
`jobs.isActive` performs a read-only Admin SDK lookup of
`generationJobs/{SHA256([ownerUid,requestId])}` and checks the original
owner, canonical request fingerprint, current lease token, working status and
strict unexpired deadline. `generation-core` calls this probe before every
paid planner/writer/verifier stage and the existing multi-batch verifier uses
the same callback before each model request. Unknown, malformed or unreachable
job state fails closed. Transient lease-check failures never finalize the job,
and `jobs.finish` independently fences the transaction.

This change makes **additional Firestore document reads** but no additional
hourly quota charges, quota TTL mutations, client-visible fields or migrations.
Reads are not atomic with model invocations; terminal persistence remains
protected by the Firestore transaction. Read volume, latency and price must
be assessed before deployment. Isolated V8 mock checks passed; native Node
and real Admin SDK/Firestore Emulator tests have **not** run in this
subpackage. WP-07 remains PARTIAL.


## Koszt i lease wielu wywołań writer (WP-07, 2026-10-25)

Jedno nowe zadanie generowania nadal zajmuje **jeden** slot limitu
`generationQuotaHours` niezależnie od liczby żądań do dostawcy AI.
Writer może teraz wykonać do 10 płatnych wywołań na jedną próbę, maksymalnie
5 pytań w partii. Rdzeń ma maksymalnie 2 próby; ten limit użytkownika
**nie** jest limitem kosztu dostawcy. Preflight rozmiaru wszystkich partii
następuje przed pierwszą opłatą, a kontrola aktywnego Firestore lease przed
każdą kolejną opłatą. Niepełna generacja, nieprawidłowa partia lub utrata
lease nie zapisuje fragmentarycznego PublicTest ani prywatnego klucza.

Wymagane przed zatwierdzeniem produkcji: rzeczywisty koszt i czas generowania
arkuszy 1/5/15/30/50 pytań, maksymalna liczba tokenów wyjściowych,
zgodność z 120-sekundowym timeoutem Firebase Callable oraz efekt kolejnych
ponowień po błędzie w środkowej partii. Nie dokonano takich testów live,
nie włączano monitoringu ani billingu. Potrzebna pełna suita backend/shared,
Firestore Admin Emulator, Auth/App Check i live Vertex/Gemini. Nie wykonywano
deploymentu ani GitHub Actions (limit).

## WP-07 — reject TTL dates beyond Firestore Timestamp (2026-10-27)

`quotaExpiresAt` now shares the Firestore Timestamp upper bound with the
lease guard, rather than admitting dates in year 10000 or later that
JavaScript Date can represent but Firestore cannot persist. The existing
72-hour TTL calculation remains anchored to the end of the UTC quota hour.
No TTL policy was enabled, no production counter was modified and no
schema or retention period changed. Latest valid and first invalid UTC
hour boundaries are covered by focused tests.

Node.js 22.16.0 on a locally reconstructed, dependency-free subset: `node --test backend/test/firestore-clock.test.mjs backend/test/quota-retention.test.mjs` **15/15 PASS**; four `node --check` PASS. Restoring the old upper bound in that subset made the new regression suite fail (12/15 PASS). The tested source and test blobs were matched to the committed Git blob SHA. **Not run:** full checkout/offline matrix, installed Firebase Admin SDK/Emulator, `npm ci`, actual TTL, Vertex/App Check, Android/WWW, or GitHub Actions (quota).
Unreviewed `backend/package-lock.json`, trusted root/backend dependency installation, Firebase Admin/Rules Emulator, IAM, billing, TTL setup/monitoring, live Auth/App Check and Gemini/Vertex, E2E clients and deployment remain outstanding. WP-07 is **PARTIAL**; this is not SDK or production acceptance.
