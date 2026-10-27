# WP-07 — Gemini completion metadata (PARTIAL, 2026-10-27)

## Problem and contract

The Google GenAI response carries `candidates[].finishReason`. A missing
candidate may indicate a rejected prompt; a non-`STOP` reason may mean output
was truncated, blocked, recited, or interrupted. Previously
`gemini-model-ports.mjs` accepted a syntactically valid JSON object when the
`candidates` property was absent. A parseable object is not proof that a
billable planner, writer, or independent verifier finished normally.

`src/model-response-gate.mjs` now accepts only exactly one candidate with
`finishReason === 'STOP'`, followed by bounded, valid JSON whose root is an
object. It rejects absent, ambiguous or non-`STOP` completion metadata before
reading response text. `gemini-model-ports.mjs` applies the same gate to all
three stages. The existing JSON shape checks and public/private answer-key
separation remain in place; no additional provider retry is initiated.

Google API references:
- https://ai.google.dev/api/generate-content
- https://googleapis.github.io/js-genai/release_docs/interfaces/types.GenerateContentConfig.html

## Evidence for this subpackage

- Before the change, executing the previous parser in isolated V8 **accepted**
  a valid JSON plan with no `candidates` (reproduced).
- Node.js 22.16.0 on two locally reconstructed files, whose exact Git blob
  SHA is verified after push:
  `node --test backend/test/model-response-gate.test.mjs`: **5/5 PASS**.
  `node --check` on the new parser and its test: **2/2 PASS**.
- V8 executed the changed real model-port source and the new parser with
  stubs for unrelated dependencies: **5 missing/invalid candidate cases
  rejected, 1 STOP case accepted**. This is not the installed SDK.
- A planner integration regression was committed in
  `backend/test/gemini-model-ports.test.mjs`, but the complete module test
  suite was **not executed** against a full repository checkout.

## Follow-up: untrusted SDK accessors (2026-10-27)

The completion gate also handles unexpected accessors/proxies on Google GenAI
response objects. Before this change, a getter for text, candidates,
finishReason or a candidate index could throw a raw error that escaped the
parser (including provider-specific diagnostics). Re-reading candidates
could also observe inconsistent values from a stateful accessor. The gate now
snapshots the candidates collection once, checks for one STOP result before
touching text, and maps every accessor, proxy and JSON parsing failure to the
same generic TypeError('Invalid model payload'). The server does not retry
or log private provider diagnostics as part of this guard.

**Executed evidence:** the prior parser exposed a synthetic
PRIVATE_PROVIDER_SECRET error from a throwing text getter. On
Node.js 22.16.0, two local files reconstructed from this GitHub source
passed node --check (2/2) and node --test
backend/test/model-response-gate.test.mjs (7/7), including revoked proxies
and stateful getters. After writing, both changed Git blob SHAs matched
the locally tested files. The tests cover the dependency-free parser only;
they are not an installed Google GenAI SDK test or a full checkout.

The mandatory backend/package-lock.json review, trusted npm ci,
full backend/shared matrix, Firebase emulators, live Gemini/Vertex, IAM,
App Check, billing, TTL, monitoring and Android/WWW/PWA evidence remain
open. GitHub Actions deliberately not used (quota). No secret, shared
contract, Room/Firestore schema, rules or private Sources/PDF was changed.

## Outstanding acceptance

The full backend/shared and offline matrix, verified backend
`package-lock.json`, controlled `npm ci`, Firebase Admin/Rules emulators,
live Google GenAI/Vertex result shapes, Auth/App Check, IAM, billing/cost,
TTL/monitoring, Android/WWW/PWA and manual deployment evidence remain open.
GitHub Actions were deliberately not run because the quota is exhausted.

No Firebase rules, Firestore/Room schema, shared contract, Sources/PDF,
package versions or credentials were changed. WP-07 remains **PARTIAL**.
