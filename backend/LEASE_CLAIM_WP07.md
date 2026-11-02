## WP-07 — własny deskryptor autorytatywnego portu lease (2026-11-02; PARTIAL)

`probeActiveGenerationLease` pobiera `jobs.isActive` teraz **dokładnie raz** z własnego, enumerowalnego deskryptora danych zwykłego obiektu lub obiektu bez prototypu. Odrzuca funkcję dziedziczoną, ukrytą, accessor/getter, Proxy oraz revoked Proxy **zanim wywoła getter albo pułapkę**. Wywołanie przez `check.call(jobs, ...)` zachowuje wymagane `this` realnego portu Admin. Nadal wymaga ważnego tokenu, budżetu i dosłownie `true` z `jobs.isActive` przed kontynuacją płatnego AI. Nie zmienia zasad claim, quota, heartbeat, write ani Firestore Rules.

Faktyczne kontrole: Node.js 22.16.0 na izolowanej kopii bazowego modułu (oryginalny blob SHA `be988f9aef66e478bffe1fcb5624fb2ae95290b8`) i oryginalnych dwóch suit `lease-probe`/`claim-state` (SHA `7641f2e35ead67e46fcf43967b13c5a0c2d247c5`, `f1368dd6139d816dbcaa7a8760001d03231f4059`): **23/23 PASS** po zmianie, w tym 5 nowych regresji; przed zmianą 2/5 nowych PASS. Dwie natywne kontrole składni PASS. To nie jest weryfikacja prawdziwego Admin SDK, pełnego checkoutu ani Firebase Emulator. `backend/package-lock.json` pozostaje nieutworzony. GitHub Actions pominięto (limit). Odbiór produkcyjny i manualne bramki WP-07 pozostają otwarte.

---

## WP-07 — own lease token snapshot (2026-10-27, PARTIAL)

The trusted generator now accepts a Firestore claim lease token only from
an **own** `leaseId` property. Previously an inherited but syntactically valid
token could pass the lease shape guard and reach model stages if a faulty
injected `jobs.isActive` port returned true. The new shared helper snapshots
the own field exactly once, rejects prototype-only values without invoking
getters, and catches throwing/revoked accessors. Failed claims return a
sanitized transient error before profile lookup, Gemini, verification or save.
Valid Admin SDK claims with UUID tokens are unchanged.

Focused isolated JavaScript V8 candidate: 15/15 assertions PASS. Native
Node tests and full checkout integration have not yet been executed.
New native regression cases cover own/inherited/volatile/throwing/revoked
claims and the generation boundary. No npm ci, reviewed backend lockfile,
Firebase Admin/Rules Emulator, production IAM/billing/App Check/Vertex,
Android/WWW, secrets, schema or Room migration. GitHub Actions skipped
due to the account quota. Whole WP-07 remains PARTIAL.

NEXT: full checkout and `node tools/run-offline-tests.mjs`, reviewed
`backend/package-lock.json`, controlled `npm ci`, Firebase emulators
and manual cloud/device acceptance.

---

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

## WP-07 — guarded quota retry hint (PARTIAL, 2026-10-27)

A rate-limited Firestore claim may contain an advisory retryAfterSeconds.
The generator now reads this own adapter field only once inside a guarded
helper, and uses the existing 3600-second conservative fallback when absent,
malformed, inherited, throwing or revoked. No raw SDK errors reach callers;
no model call or job finalization follows a rate-limited claim. A valid
1..3600 integer keeps its original behavior. This does not change quota
transactions, Firebase rules, schema, dependencies, Room or private Sources.

Node 22.16.0: 7/7 isolated claim-state native tests PASS, including three
new rate-limit cases; 2/2 syntax checks PASS. Generator integration
regression is committed but full-checkout tests were not run. Missing:
trusted backend/package-lock.json, npm ci, Firebase Admin/Rules Emulator,
IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW
acceptance and production deployment. Actions intentionally skipped (quota).
Whole WP-07 remains PARTIAL. NEXT: full offline suite on checkout, reviewed
lockfile, controlled installs/emulators and manual gates.

---

