# WP-07 — Trusted generator backend (PARTIAL)

`src/generation-core.mjs` is a dependency-free, server-only generator pipeline. The current branch has no deployed Firebase callable endpoint or live Gemini adapter; the Android and WWW clients do not yet consume this service.

Trusted ports:
- `profiles.resolve(request)`: approved, version-pinned abstract profile and validated scoring policy.
- `jobs.claim({ownerUid, requestId, fingerprint})`: atomic, owner-scoped idempotency claim: claimed/pending/done/conflict.
- `planner.plan(...)`: pinned blueprint for the requested contest.
- `writer.generate(...)`: original questions with private answer data.
- `verifier.verify(...)`: independently solve the **public** test; never receive the private answer key.
- `jobs.finish({...job, response, privateAnswerKey})`: atomic completion with private answer key stored in backend-only storage; never in client JSON.

The service checks profile/grade/edition/category/stage, bounds the number of tasks, detects duplicate mechanisms and prompts, separates public tests from private answers, and rejects invalid generations. Its error/retry contract is in `shared/GENERATOR_PROTOCOL_WP06.md`.

**Deployment blockers / WP-07 remaining:** network-layer verified Firebase Auth and App Check, durable transactional owner-scoped jobs (lease and fencing), approved Firestore profile resolution, Gemini planner/writer/answer-blind verifier adapters with abuse limits, write access through Admin SDK, end-to-end Firestore Emulator/live Gemini checks, and migration of both clients (later WPs). Secrets and Sources PDF content must never be public or committed. Firebase Rules and Room have not been changed.

Checks available locally with Node 22:
```sh
node --check backend/src/generation-core.mjs
node --test backend/test/generation-core.test.mjs
```

Do not mark WP-07 DONE or deploy this module before implementing and verifying the trusted ports. GitHub Actions are intentionally not required while the project quota is exhausted.
