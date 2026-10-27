# WP-07 — approved profile/scoring/rubric identifier integrity (PARTIAL, 2026-10-27)

## Addendum — canonical cohort keys (2026-10-27; WP-07 PARTIAL)

Runtime acceptance now additionally requires an approved identifier to be **NFKC-stable**, without leading/trailing spaces, repeated ASCII spaces or whitespace other than ordinary single U+0020 spaces. Formerly accepted examples include a decomposed accented letter (`e + U+0301`), U+212A Kelvin sign, superscript digit, fullwidth letters, U+00A0 NBSP and U+2009 thin space. Such spellings can distinguish profile/ranking keys that appear equivalent. The guard **rejects** rather than normalizes stored values, preventing a silent cross-cohort rewrite; precomposed Polish diacritics and one ordinary internal space remain valid. This rule applies to approved `profileVersion`, `scoringModel` and optional `rubricVersion` at the existing pre-paid-model core boundary, not to mathematical response text, which must preserve superscripts and other meaningful glyphs.

Regression evidence: Node.js 22.16.0 on an exact two-file reconstruction: earlier helper 3/4 PASS (new regression FAIL), updated helper 4/4 PASS; `node --check` 2/2 PASS. Committed Git blob SHAs match those native-tested bytes. **No** full checkout/offline matrix, `npm ci`, Firebase emulator, live model or Android/WWW acceptance ran in this subpackage. Administrator must audit previously approved `referenceProfiles`, determine explicit canonical version changes if necessary and preserve provenance of past tests/rankings; do not silently rewrite existing records. No contracts/schema v1, Rules, Room, package dependencies, secrets or Sources/PDF changes. GitHub Actions skipped because quota is exhausted. Whole WP-07 is **PARTIAL**, not DONE.


The backend resolves an approved Firestore ReferenceProfile before it invokes
billable planner/writer/verifier model ports. Identifiers in that approved record
are still untrusted data. Previously, a hidden Unicode suffix in
`profileVersion` or `scoringModel` (such as U+200B ZERO WIDTH SPACE), or
DEL/C1/bidi controls in an optional `rubricVersion`, could pass the generation
preflight. These are different stored version/cohort identifiers despite having
an indistinguishable or misleading rendered form. A matching client-supplied
`profileVersion` could select the contaminated record.

`src/approved-identifier-guard.mjs` now rejects C0, DEL, C1 and Unicode
Default_Ignorable_Code_Point in the three approved identifiers. The
`generation-core.mjs` preflight rejects such an approved profile/policy
with a nonretryable `PROFILE_UNSUPPORTED` before any paid model call, even if
request and approved profile versions match exactly. Normal visible Unicode
(including Polish diacritics), meaningful punctuation and versions up to 128
UTF-16 code units remain accepted. Optional null/omitted rubric versions keep
their existing semantics. This does not rewrite previously stored documents.

## Scope and test evidence

* Native Node.js 22.16.0 test of the dependency-free guard:
  `node --test backend/test/approved-identifier-guard.test.mjs`
  — 3/3 test cases PASS on a locally reconstructed copy, including 18 explicit
  forbidden code points. `node --check` on the helper and test — 2/2 PASS.
* Existing `backend/test/generation-core.test.mjs` now has preflight regressions
  for invisible scoring-model/rubric versions and matching request/profile
  versions. These tests are committed but **not executed** on the full project
  checkout in this cycle.
* No trusted repository checkout, reviewed `backend/package-lock.json`,
  root/backend `npm ci`, complete backend/shared test matrix or Firebase
  Admin/Rules Emulator was available in this run. No live Gemini/Vertex, Auth,
  App Check or Android/WWW integration was executed. GitHub Actions were not
  triggered because the account quota is exhausted.

## Manual recovery

Review approved `referenceProfiles` documents for contaminated version,
scoring and rubric identifiers before generating new papers. Administrators
must explicitly decide how to correct/re-approve any affected records and
preserve historical cohort/ranking provenance; never silently rename
versions or delete attempts. Run the complete offline suite on an authorized
checkout, review a genuine backend lockfile, run controlled root/backend
`npm ci`, Firebase emulator tests and then live IAM/billing/TTL/monitoring,
Auth/App Check, Gemini/Vertex, Android/WWW/PWA and deployment acceptance.

This is a contained generation-time safety guard, **not** a schema migration
or proof that WP-07 is DONE. PublicTest/PrivateAnswerKey v1, Room, Firestore
Rules, Sources/PDF and dependency versions are unchanged.
