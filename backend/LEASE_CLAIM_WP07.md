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

## WP-07: snapshot Firestore claim state (PARTIAL, 2026-10-27)

The backend snapshots the own `claim.state` property once and uses it
for all conflict/rate-limit/pending/done/claimed decisions. Missing,
unknown, inherited, malformed and throwing state accessors fail closed
with a sanitized temporary error. A state that changes from unknown to
claimed between reads can no longer authorize paid generation. Valid
plain-object Firestore Admin adapter returns are unchanged. The separately
validated leaseId is still pinned for heartbeat, probe and finish.

Executed: Node.js 22.16.0, 4/4 native isolated helper tests PASS and
2/2 syntax checks PASS. Old five-read dispatch authorized a deliberately
changing unknown-to-claimed getter. Three integration regression tests
were added to generation-core.test.mjs but NOT run natively on a complete
checkout. No full offline matrix, reviewed backend/package-lock.json,
npm ci, Firebase Emulator, Android/Web, live Gemini or deployment. GitHub
Actions intentionally skipped due to exhausted quota.

NEXT: full checkout + node tools/run-offline-tests.mjs, trusted generation
and review of backend/package-lock.json, controlled root/backend npm ci,
Firebase Admin/Rules Emulator and manual IAM/billing/TTL/monitoring,
Auth/App Check, Vertex/Gemini, privacy, Android/WWW/PWA and deployment.
No schema, Rules, Room, dependency, secret or Sources/PDF change.
Whole WP-07 remains PARTIAL.
