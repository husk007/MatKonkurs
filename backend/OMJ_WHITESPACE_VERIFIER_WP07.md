# WP-07 — whitespace-separated OMJ blind-verifier decisions (2026-10-27)

## Problem

Android `DeterministicScorer.parseStatementsAnswer` accepts explicitly labelled
`a:T b:N c:T` (space-delimited), but the backend independent verifier
previously recognized only comma- and semicolon-delimited labels. A Gemini
verdict such as `c:TAK a:P b:NIE` was unnecessarily rejected even though it
unambiguously expresses the same three decisions. This can waste a generation
attempt and additional model calls.

## Boundary and change

`backend/src/omj-statement-answer.mjs` now reads exactly three explicit,
labelled decisions in any order. It permits comma, semicolon or whitespace
separators, the existing `:` / `=` syntax and existing Polish/Boolean truth
aliases. A sticky logical cursor refuses missing separators, duplicate or
unknown statement IDs, trailing garbage and a fourth decision. The existing
128-character limit remains in force.

This is only a comparison of the **independent verifier's answer** to the
server-side private key. A generated private key is still required to use the
canonical `a:T,b:N,c:T` representation; the verifier still receives only the
public questions without `correctAnswer`, `solution` or `rubric`.
No client output, scoring, Firestore or Room schema, migration, package,
source-PDF, secret or deployed Firebase rule was changed.

## Actual evidence and limitations

Before the change, the new explicit-whitespace regression failed in native
Node.js 22.16.0 (2/3 focused tests passed). The revised parser passed
5/5 focused native Node tests, including old forms, 36 truth-alias combinations
and malformed/incomplete/duplicate/trailing answers; `node --check` passed.
The tested implementation's Git blob SHA is
`da4ac7bc342f84a64040468f935611b7221169f0` and matches the branch.

Additional regression cases were committed to the repository's
`backend/test/omj-statement-answer.test.mjs` and
`backend/test/answer-equivalence.test.mjs`, but have **not** been executed
natively from the complete repository checkout in this cycle. No
`node tools/run-offline-tests.mjs`, `npm ci`, Firebase Emulator, Gradle,
live Gemini/Vertex, Auth/App Check or GitHub Actions were run.

## NEXT

Run the full offline matrix on a trusted checkout, review/create
`backend/package-lock.json`, then complete controlled root/backend
installs and Firebase Admin/Rules Emulator acceptance. Manual production
IAM/billing/TTL/monitoring, Auth/App Check, Gemini/Vertex, Android/WWW/PWA,
history and deployment gates remain open. **WP-07 is PARTIAL, not DONE.**
