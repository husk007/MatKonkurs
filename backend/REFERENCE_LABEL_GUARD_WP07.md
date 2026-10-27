# WP-07: approved reference label rendering guard (PARTIAL, 2026-10-27)

Approved abstract reference features and the profile scoring model are untrusted
Firestore values even when an Admin SDK record has `approved: true`.
Before this change, feature labels containing DEL (U+007F) or C1 controls
(U+0080 through U+009F) could pass the label validator and reach Gemini.
The scoring model identifier was also not checked against the established
student-visible text guard. These characters have no meaningful visible
representation and should not be treated as distinct abstract features.

Now all feature families and optional weighted feature keys reject C0, DEL,
C1 and Unicode Default_Ignorable_Code_Point controls. The core also refuses
an approved scoring model carrying non-rendering controls before a billable
planner call. Existing visible accented and non-Latin labels remain supported.
This is a strict preflight for new generations, not a Firestore schema or
Room migration. Affected approved documents require Admin-side correction
and review, not silent rewriting or deletion.

## Actual checks in this subpackage

Node.js 22.16.0 on a locally reconstructed copy of the original
`reference-features.mjs` whose Git blob SHA matches the repository:
the new DEL/C1 regression failed on the old source (1/2 tests passing).
After the guard, the scoped 2/2 native Node tests and 2/2 syntax checks
passed on that local subset. A new `generation-core.test.mjs` integration
regression is committed but **not executed** on the full checkout.

## Missing acceptance

The full offline suite and native generation-core tests require a trusted
full checkout. A reviewed `backend/package-lock.json` and real root/backend
`npm ci` are still missing. Firebase Admin/Rules Emulator, live Auth/App Check,
Vertex/Gemini, IAM, billing, TTL, monitoring, Android/WWW/PWA device acceptance
and deployment remain separate manual gates. GitHub Actions were deliberately
not triggered due to the exhausted quota. The entire WP-07 remains PARTIAL.
