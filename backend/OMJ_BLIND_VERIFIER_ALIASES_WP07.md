# WP-07: OMJ blind verifier decision aliases (PARTIAL, 2026-10-27)

The independent, answer-blind verifier checks the three PUBLIC a/b/c
true/false statements, but it may express its answer in natural Polish
rather than the writer's canonical `a:T,b:N,c:T` format. Previously
`a:TAK,b:NIE,c:P` was treated as a disagreement even when the
mathematical decisions matched, causing an unnecessary discarded attempt.

`backend/src/omj-statement-answer.mjs` now maps only the Android scorer's
bounded truth values (`T/P/1/TRUE/TAK` and `N/F/0/FALSE/NIE`) to
canonical T/N. A decision MUST name each of a, b and c exactly once.
Commas and semicolons and `:` / `=` separators are allowed; omitted,
duplicate, unknown, unlabelled or additional decisions fail closed.
Statement order does not change the result.

This parser is used only for comparing independently obtained answers.
New writer-provided private keys still pass the existing strict
`hasValidStructuredAnswer` gate with canonical T/N values. The verifier
receives only PublicTest; neither this change nor its comparison exposes
`correctAnswer`, `solution` or `rubric` to a live client. There is no
change to Android/WWW scoring, persisted contracts/schema v1, Firestore,
Room, Sources/PDF, dependency versions or cloud configuration.

Actual checks:
- Node.js 22.16.0: `node --test backend/test/omj-statement-answer.test.mjs`,
  4/4 PASS on the isolated new module/test files, and 2/2 `node --check`
  PASS. Both new files match the committed Git blob hashes.
- An isolated JavaScript V8 check combined the exact GitHub contents
  of numeric equivalence, letter aliases, the new OMJ parser and
  `answer-equivalence`, and executed all 9 committed equivalence tests:
  80/80 equality assertions PASS. On the previous main, the new
  `a:TAK,b:NIE,c:P` comparison returned false.
- This was NOT a full local checkout or an independent native Node run of
  the entire `answer-equivalence.test.mjs` suite.

To repeat on a trusted full checkout:
```sh
node --check backend/src/omj-statement-answer.mjs
node --test backend/test/omj-statement-answer.test.mjs backend/test/answer-equivalence.test.mjs
node tools/run-offline-tests.mjs
```

Outstanding WP-07 evidence: verified `backend/package-lock.json`, root and
backend `npm ci`, complete backend/shared matrix, Firebase Admin/Rules
Emulator, real Gemini/Vertex and IAM/billing/TTL/monitoring/Auth/App Check,
Android/WWW/PWA device acceptance and an authorized deployment. GitHub
Actions intentionally not run (account quota). WP-07 remains PARTIAL.
