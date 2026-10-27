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

## Outstanding acceptance

The full backend/shared and offline matrix, verified backend
`package-lock.json`, controlled `npm ci`, Firebase Admin/Rules emulators,
live Google GenAI/Vertex result shapes, Auth/App Check, IAM, billing/cost,
TTL/monitoring, Android/WWW/PWA and manual deployment evidence remain open.
GitHub Actions were deliberately not run because the quota is exhausted.

No Firebase rules, Firestore/Room schema, shared contract, Sources/PDF,
package versions or credentials were changed. WP-07 remains **PARTIAL**.
