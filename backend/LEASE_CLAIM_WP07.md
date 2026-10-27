# WP-07: authoritative claim lease token (PARTIAL, 2026-10-27)

A successful Firestore jobs.claim must include an opaque leaseId. The
production Admin SDK adapter generates UUIDs, while a faulty injected
adapter could previously return only state claimed. If a test port then
mistakenly returned true to isActive, paid model calls were authorized
without a valid token.

The trusted generator now snapshots claim.leaseId exactly once and
requires 1–128 ASCII letters, digits, underscores or hyphens. Absence,
unexpected type, whitespace/invisible suffix, overlong token and throwing
getter all return sanitized TEMPORARILY_UNAVAILABLE before reading the
profile or calling Gemini. The captured token is used for renewal,
authoritative isActive and finish. Independent lease-probe refuses to
call isActive with an invalid token. This is a shape gate, not proof of
cryptographic identity or actual Firestore ownership; the Admin port
continues to verify owner, request, fingerprint, status and expiry.

Evidence: Native Node.js 22.16.0 on reconstructed lease-probe source,
9/9 unit tests PASS and syntax PASS; baseline allowed a missing token
with a faulty always-true port. New generator integration regressions
cover bad/throwing token and once-only token access, but were NOT run
on full checkout. No npm ci, Firebase Emulator, live Auth/App Check,
Vertex/Gemini, Android/WWW/PWA, Gradle or deployment was executed.
GitHub Actions intentionally skipped due to exhausted account quota.

Next: node tools/run-offline-tests.mjs on an authorized full checkout,
review real backend/package-lock.json, controlled npm ci, Admin and
Rules Emulator tests, and manual IAM/billing/TTL/monitoring/Vertex,
historic data audit and device/deployment acceptance. Existing schema
v1, Firestore Rules, Room, dependencies, child data and private
Sources/PDF remain unchanged. Whole WP-07 remains PARTIAL.
