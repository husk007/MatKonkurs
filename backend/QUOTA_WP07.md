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
