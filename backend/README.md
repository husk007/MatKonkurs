# WP-07 — Trusted generator backend (PARTIAL)

`src/generation-core.mjs` is a dependency-free, server-only generator pipeline. The branch contains `src/callable-boundary.mjs`, a guard for verified Firebase Functions v2 `onCall` events. It is NOT a deployed callable endpoint, does not independently authenticate arbitrary HTTP requests, and has no live Gemini adapter or Android/WWW consumer.

Trusted ports:
- `profiles.resolve(request)`: approved, version-pinned abstract profile and validated scoring policy.
- `jobs.claim({ownerUid, requestId, fingerprint})`: atomic, owner-scoped idempotency claim: claimed/pending/done/conflict.
- `planner.plan(...)`: pinned blueprint for the requested contest.
- `writer.generate(...)`: original questions with private answer data.
- `verifier.verify(...)`: independently solve the **public** test; never receive the private answer key.
- `jobs.finish({...job, response, privateAnswerKey})`: atomic completion with private answer key stored in backend-only storage; never in client JSON.

The service checks profile/grade/edition/category/stage, bounds the number of tasks, detects duplicate mechanisms and prompts, separates public tests from private answers, and rejects invalid generations. Its error/retry contract is in `shared/GENERATOR_PROTOCOL_WP06.md`.

Firestore port candidate: `src/firestore-ports.mjs` implements `profiles.resolve` and transactional `jobs.claim/finish` using a **trusted Admin Firestore handle** provided by the caller. Job IDs are SHA-256 of the owner UID and request ID. A reissued request with changed parameters is a conflict; concurrent or expired leases are fenced by a lease token checked inside the finish transaction. Approved abstract profiles are addressed by hash of contest ID and profile version. Successful jobs write `tests/{testId}` (public owner-scoped payload) separately from `privateAnswerKeys/{testId}` (backend-only). The `generationJobs` collection is server-only under the default-deny Firestore rules. This code is not a deployed Cloud Function and does not itself verify identity or App Check.

The committed regression suite includes 5 generator-core tests, 6 in-memory Firestore transaction-port tests and 8 Firebase Callable-boundary tests (**19 Node tests total**). All 19 passed locally on Node.js 22.16.0 on 2026-10-19 against source and test files verified against the branch Git blob SHAs. Callable-boundary tests use synthetic verified-event fixtures; they do not establish live Firebase Auth or App Check enforcement. The in-memory mock is **not** a Firebase Emulator or live Admin SDK acceptance test; its transaction implementation cannot prove real Firestore concurrency behavior. A deployed service must authenticate the caller, verify App Check at its network entrypoint, configure and validate model adapters, and keep Admin credentials server-side.

**Deployment blockers / WP-07 remaining:** Firebase Auth and App Check verification at the callable/HTTP entrypoint, real Firebase Admin SDK wiring of the prepared transaction/profile ports, Gemini planner/writer/answer-blind verifier adapters with abuse limits, actual emulator tests (including concurrency/lease expiration), live-model acceptance and deployment verification. Android and WWW integration belong to later WPs. Secrets and Sources PDF content must never be public or committed. Firebase Rules and Room have not been changed.

Checks available locally with Node 22 (including the Callable boundary syntax):
```sh
npm --prefix backend run check
npm --prefix backend test
```

The current branch is a **reviewable WP-07 foundation subpackage**, not a completed WP-07 release. The current `ROADMAP.md` status stays PARTIAL until every WP-07 acceptance criterion is satisfied and merged into `main`. Do not deploy this module as a callable endpoint or claim real Auth/App Check validation until the remaining trusted entrypoint and adapters are implemented. GitHub Actions are intentionally not required while the project quota is exhausted.


## WP-07 hourly quota checkpoint (2026-10-20)

A trusted Firestore transaction reserves a server-only counter alongside
a new generation job, with a default cap of eight requests per owner per UTC hour.
Idempotent replays, conflicts and expired-lease recovery do not consume an
additional slot. Exhaustion returns `RATE_LIMITED` before any model invocation.
See `QUOTA_WP07.md` for retention and security constraints.

On the existing branch the previous 19 Node tests and one new generator quota
regression are committed; seven additional Firestore regression cases have been
prepared and passed in a prior local candidate (27 total) but could not be
committed. These simulations are not Firebase Emulator evidence. Admin SDK,
Auth/App Check, Gemini, live concurrency, TTL, monitoring, deployment and
Android/WWW integration are outstanding. WP-07 remains PARTIAL.
