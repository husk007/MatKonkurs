# WP-07 — sanitized Callable generation outcome telemetry (PARTIAL)

This package emits **one fixed-shape structured outcome record per invocation that reaches the Firebase Functions v2 Callable handler**. It does not register/deploy a Firebase Function or configure Google Cloud Monitoring. Telemetry is inert until the trusted runtime is deployed and requests reach it.

## Schema and privacy

`createGenerationTelemetry` in `backend/src/generation-telemetry.mjs` accepts only a result status and a bounded reason code. The Firebase v2 adapter records the verified handler's result or maps thrown invalid requests to `INVALID_ARGUMENT`; all other unexpected codes become `INTERNAL`.

Record fields (all fixed; count is always 1):

```json
{"metric":"matkonkurs_generation_requests","schemaVersion":1,"outcome":"error","reason":"RATE_LIMITED","count":1}
```

Allowed reasons: `SUCCESS`, `UNAUTHENTICATED`, `PERMISSION_DENIED`, `OFFLINE_ONLY`, `REQUEST_CONFLICT`, `RATE_LIMITED`, `TEMPORARILY_UNAVAILABLE`, `PROFILE_NOT_FOUND`, `PROFILE_UNSUPPORTED`, `GENERATION_FAILED`, `INVALID_ARGUMENT`, `INTERNAL`. Arbitrary backend/provider error codes are mapped to `INTERNAL`. No UID, requestId, appId, student/child attributes, test IDs, URLs, Sources/PDF paths, prompts, responses, answer keys, provider stacks or other dynamic labels enter telemetry. The sink receives a newly constructed immutable object, never request/response/error objects.

The Callable uses `console.info` by default; a trusted `logger(record)` may be injected for testing. Sink exceptions do not affect the security or generation decision. Log delivery is best effort and does not make distributed quota enforcement more reliable. Do **not** log raw requests or exception stacks when configuring infrastructure.

## Test commands

```sh
npm --prefix backend run check
npm --prefix backend test
node --test backend/test/generation-telemetry.test.mjs
node --test backend/test/firebase-v2-telemetry.test.mjs
```

The focused pure telemetry tests require only Node >=22; the Firebase v2 adapter integration tests use synthetic Callable events, stand-in Firestore and **do not** prove deployed Auth/App Check or SDK behavior.

## Manual Cloud Logging / Monitoring rollout (not executed)

1. Deploy only after the separate WP-07 SDK, lockfile, emulator, IAM/billing and App Check gates have passed. Verify at least one deliberately safe test invocation reaches the handler and that its log appears with exactly the five fields above (provider ingestion may use `jsonPayload` or a wrapped message). Check no private data appears in this record.
2. Restrict access and retention for service logs. Configure a **counter-type log-based metric** filtering `matkonkurs_generation_requests` and carefully select only `outcome` and `reason` as dimensions. Do not use UID, requestId, student, model output or arbitrary error text as labels.
3. Configure project-specific alerts after assessing normal traffic: prolonged `INTERNAL`/`TEMPORARILY_UNAVAILABLE` rates, sustained `RATE_LIMITED` spikes, and failure fraction. Use a minimum-volume guard so one failed request does not trigger a noisy ratio alert. Define recipients and cost budget separately.
4. Verify an alert using synthetic test traffic on an approved non-production environment; document dashboard, filter, retention and observed delivery. Review quota, Firebase App Check and Vertex usage in their **provider-specific** telemetry as well.
5. Recognize blind spots: requests stopped by Firebase infrastructure (including App Check enforcement **before** handler execution) may never emit this event; the logs have no cross-instance unique-user count and no personally identifying grouping. This is **not** a substitute for project audit logs or provider billing/abuse alerts.

There is no automatic action that blocks users, modifies Cloud Monitoring, sets quotas, or enables billing.

## Evidence status 2026-10-23

Node 22.16.0: focused new telemetry module tests **5/5 PASS**, syntax check of new telemetry module, its unit tests, the modified Firebase v2 adapter, and the new integration test PASS. These were run against exact local candidate files, with Git blob SHA verified against the branch. The dedicated v2 integration test and full backend suite have **not** been executed here (no networked checkout/dependencies); no lockfile or emulator, Cloud Logging, alert policy, actual Firebase Auth/App Check, deployed Callable, Vertex or Android/WWW E2E was tested. GitHub Actions skipped due to account limit.

The overall WP-07 stays **PARTIAL** until the remaining criteria and manual evidence are met and reflected on `main`.

## Asynchronous telemetry sinks (2026-10-23, code-only hardening)

The Callable reporting helper now catches both synchronously thrown logger errors
and **rejected Promises** returned by a custom asynchronous logger. It never
waits for log delivery or propagates sink failure to the caller, so an async
logging outage cannot become an unhandled rejection and disrupt request
processing. The outcome record and allowlist stay unchanged; logging remains
best effort, not evidence of Cloud Monitoring configuration or delivery.

Focused candidate verification: Node.js 22.16.0, native
`node --test backend/test/generation-telemetry.test.mjs`: **7/7 PASS**
(5 existing + 2 async sink cases), `node --check` for the changed module
and its test: PASS. The local test files were confirmed to match their Git
blob SHAs on the review branch. No installed Firebase/GenAI SDKs, full
backend suite, emulator, live Cloud Logging, App Check, Vertex, CI Actions or
deploy were exercised. WP-07 remains PARTIAL.

## Callable SDK error metadata resilience (2026-10-25; PARTIAL)

The final Firebase v2 error mapper guards untrusted `code` access.
A throwing SDK getter or a revoked Proxy maps to sanitized `internal`
and the fixed-shape `INTERNAL` reason; the logger never receives raw
SDK errors or their metadata. Native classifier tests: 6/6 PASS,
syntax checks 2/2 PASS. Two new synthetic Callable telemetry cases
are committed but not executed in the full suite. No cloud logging,
alerts or live Functions evidence; npm lockfile and emulator remain open.
