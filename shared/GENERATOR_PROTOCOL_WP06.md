# WP-06 — Shared generator protocol (Android + WWW)

This package defines **one language-neutral JSON contract**, not a deployed HTTP endpoint. The Android app stays in `app/`, the web client stays in `web/`, and their future trusted generator is implemented in WP-07; server scoring and secure answer-key handling are WP-08. No Firebase project, Room schema or production collection is migrated by WP-06.

## Versioned request and response

- `shared/contracts/v1/generator-request.schema.json`: `schemaVersion = "1.0"`, `requestId`, `contestId`, `editionId`, `grade`, `category`, `stage`, `mode`, `difficulty`, `profileVersion`, `executionMode`.
- `shared/contracts/v1/generator-response.schema.json`: correlated `requestId`, `schemaVersion`, and either `status = "ok"` with `origin` and `publicTest`, or `status = "error"` with a sanitized, stable `error` object.
- `shared/generator-protocol.mjs`: runtime request/response guards, canonical parameters for idempotency and error constructors. `shared/contracts/v1/manifest.json` registers both schemas.
- `generatorVersion` is a property of `publicTest`; `profileVersion` represents the pinned contest/reference profile, and is not silently upgraded.

Both clients can serialize the same contract, but WP-06 does **not** provide an operational server API. The future backend must authenticate the owner, validate App Check where available, resolve and pin the contest profile, run blueprint → generation → structural validation/deduplication → independent verification → fallback, and return only the approved public projection. Clients must not supply an answer key, private source or privileged owner ID.

## Identity, idempotency and retry semantics

The backend must scope each `requestId` to the authenticated user and durably bind it to `canonicalGeneratorRequest(request)`. Retries with the same scoped ID and identical parameters return the existing response or job status without recomputing or double charging. Reuse with different parameters yields `REQUEST_CONFLICT`. Never use the untrusted `requestId` alone as global identity.

`RATE_LIMITED` and `TEMPORARILY_UNAVAILABLE` are retryable with bounded attempts and optional `retryAfterSeconds` (1–3600). All other error codes are non-retryable and use fixed public messages. Raw exception details, secrets and model output are never returned.

`executionMode = "online"` can yield only `origin = "backend"`; `executionMode = "offline"` must yield `origin = "offline"` with `publicTest.isDemoOffline = true`. Offline/client AI practice is not eligible for trusted server rankings by itself. All clients must send or store the full ranking compatibility key including scoring model.

## Security boundary

A successful response contains only `PublicTest`. During the active test the client cannot read `PrivateAnswerKey`, `correctAnswer`, `solution`, `fullSolution`, `rubric`, answer-key hints, source-PDF content or private source metadata. The runtime guard rejects forbidden fields even nested in visual data. This is defense in depth: `privateAnswerKeys` remain backend-only by Firestore Rules, and Storage source assets remain private. Post-attempt explanations and AI tutor flows must use authenticated server-side authorization in subsequent WPs.

## Checks and limitations

```bash
cd shared && npm test
node --test shared/generator-protocol.test.mjs
```

The package adds schemas, four synthetic fixtures, 13 regression tests and a dependency-free Node runtime guard. Recheck actual test results on a full checkout before claiming full repository verification. The schema/guard is a shared boundary, not proof of Android/WWW integration, Firebase enforcement, App Check activation or a live end-to-end request.

**Manual evidence still needed:** private Sources corpus import/regression, Android build and device smoke, real WWW ↔ backend interchange when WP-07 exists, Firebase rules/App Check deployment and real separate-user isolation. No historical source tasks or PDFs belong in this repository.

## WP-07: bounded graphics at the shared PublicTest trust boundary (2026-10-23)

The shared runtime validator applies **per-visual budgets to every writer port**,
not just model output passing through the Gemini adapter. A visual may contain at
most 512 traversed nodes, 20,000 UTF-16 characters total (including keys), 100
items per array, 100 fields per object, 18 nesting levels, and 8,192 characters
in any single string. Non-finite numbers, unsupported values and nested private
fields are rejected before an active-test payload reaches a client. Ordinary
small number lines, diagrams and labels remain valid. No schemaVersion,
Firestore Rules, Room layout or API keys were changed.

The change guards against alternative trusted writer adapters bypassing the
Gemini-specific visual validator and against oversized/cyclic graphics causing
unbounded client payloads. It does not semantically recognize an answer hidden
in innocently named text; independent mathematical and visual verification is
still required. Tests in shared/generator-protocol.test.mjs and
backend/test/generation-core.test.mjs include new regressions.

In the offline runner the proposed implementation passed focused V8 JavaScript
checks, but the committed Node test files, complete backend suite,
Firebase Emulator and SDK integrations were not executed. This is a WP-07
subpackage only; deployment and other manual gates remain outstanding.

## WP-07: canonical private metadata keys (2026-10-23, PARTIAL)

The shared PublicTest guard now exports `isForbiddenGeneratorField` so the
server Gemini adapter and the PublicTest validator apply the **same** private
field denylist. Field names are normalized with NFKC, ASCII alphanumeric
folding and case folding before comparison; JSON values, legitimate diagram
labels and the v1 wire contract are unchanged. Nested aliases such as
`Correct_Answer`, `SOURCE-TEXT`, `owner_uid` and full-width
`ＦｕｌｌＳｏｌｕｔｉｏｎ` now fail closed. This does not detect disguised answers
inside innocently named free text and is not mathematical/visual-content review.

Candidate validation: 22/22 focused V8 checks and 37/37 V8-adapted
shared/Gemini test callbacks on the committed branch (with ESM import and
Node test/assert substitutes). New Node regression tests are committed,
but they have **not** run natively;
full Node/SDK/Firebase Emulator/live Auth/App Check remain pending.
No Firestore/Room migration, version change, secret or historical PDF is involved.

## WP-07: strict runtime identifier types (2026-10-24)

The v1 JSON Schema already required `requestId` and `contestId` to be strings.
The JavaScript runtime guard now enforces those types **before** matching the
identifier patterns. JavaScript `RegExp.test` otherwise coerced a 12-digit
numeric `requestId` (or an object with a custom `toString`) into accepted
text, allowing malformed input past the shared guard. The Firebase Callable
boundary now rejects these as `invalid-argument` without invoking generation.
Valid string IDs, retry/error semantics and the wire schema are unchanged.

A focused differential V8 check reproduced three acceptances on `main` and
confirmed three rejections on the candidate; four valid cases still passed.
The Callable boundary was exercised with a synthetic verified event for the
three invalid cases and one valid case (no model or Firebase SDK). The full candidate shared (22 callbacks) and Callable (9 callbacks)
regression files also passed **31/31** under an isolated V8 compatibility
harness with Node stand-ins. Two native Node regression tests were added
but **not executed natively**. Full Node,
lockfile/installed dependencies, Firebase Emulator, live Auth/App Check,
Vertex billing/IAM, TTL and deployment acceptance remain open. Actions omitted.

## WP-07: strict visual field names at the shared PublicTest boundary (2026-10-25)

The shared `assertGeneratorResponse` / `makeGeneratorSuccess` validator now
rejects non-printable and non-ASCII **object keys** at any depth of
`questions[].visual`, including nested arrays. The existing private-field
denylist remains in effect. Unlike NFKC field canonicalization, this also
blocks Greek/Cyrillic homoglyphs of `correctAnswer`, `solution` and `rubric`
when a producer bypasses the Gemini adapter. Unicode labels and Polish text
remain legal as **values**. The generator protocol's existing visual size
budgets continue to apply.

No source PDFs, user data, database migrations, credentials or wire version
changes are introduced. Previously persisted records are not rewritten;
nonconforming historic visual metadata requires review rather than silently
remapping fields that might disclose an answer. This is a runtime security
restriction, not a mathematical proof of visual-content safety.

Regression: `node --test shared/generator-protocol.test.mjs` and
`npm --prefix shared test` (when run natively). The scoped candidate was
verified with 8/8 V8 runtime checks, including 6 rejected Unicode keys and
2 accepted ASCII-key examples; the full native Node suite, Firebase
Emulator and live integrations remain unverified in this change.


## WP-07 — czytelność PublicTest i rozróżnialność odpowiedzi

Shared `makeGeneratorSuccess`/`assertGeneratorResponse` odrzucają teraz
nieczytelne tytuły, instrukcje, treść pytania oraz etykiety umiejętności.
`options` i `statements` muszą mieć widoczne treści, odrębne ID po
NFKC/trim/case i odrębne wyświetlane odpowiedzi po NFKC/trim/case/
normalizacji białych znaków i pominięciu niewidocznych znaków Unicode.
Sterujące znaki bidi/C1 są niedozwolone. Wartości nie są normalizowane
przed przekazaniem klientowi; polskie znaki, emoji i nowe wiersze działają.
Puste listy pozostają dozwolone dla formatów bez opcji/stwierdzeń.

To dodatkowa bramka runtime dla istniejącego formatu v1, nie nowa wersja
wire/Firestore. Stare zapisane payloady z niezgodnymi odpowiedziami
wymagają kontroli i ewentualnego ponownego wygenerowania bez usuwania
danych; brak automatycznej migracji. Uruchom `npm --prefix shared test`
albo zakres `node --test shared/public-visible-text-guard.test.mjs`.
Weryfikacja na brancha: nowy test natywny 4/4, pełne callbacki protokołu
25/25 tylko w izolowanym V8 z atrapami Node. Bez App Check/Gemini/emulatora.


## WP-07 — shared PublicTest scorer-compatible IDs (2026-10-25)

The shared client-visible `PublicTest v1` boundary must not accept question
identifiers that the existing Android/WWW scoring paths cannot interpret.
For `multiple_choice`, there must be 2–5 distinct ASCII option IDs from
A–E (case-insensitive). For `true_false_statements`, exactly three
statements are required with the lower-case IDs a/b/c, in any order.
Other question formats are unchanged. This is enforced in
`public-format-ids.mjs`, `generator-protocol.mjs` and the v1 JSON Schema
question constraints, not only by the Gemini writer.

Historical tests are not rewritten or deleted; incompatible saved tests need
review and regeneration before reuse. This runtime acceptance hardening does
not alter the envelope schemaVersion, disclose correctAnswer/solution/rubric,
change client data or Firestore/Room, or publish Sources/PDF.
Scoped verification: native Node 22.16.0 helper tests 4/4 and two syntax
checks PASS. A V8 check reproduced acceptance of invalid IDs on previous
main, and patched shared contract accepted 2 valid / rejected 2 invalid
cases (4/4 PASS). Complete shared/backend native suites, Firebase emulator,
live Auth/App Check/Vertex and device testing were not run; Actions skipped.


## WP-07 — private post-test text integrity at shared contract boundary (2026-10-25)

The backend's model-side readability check is not the only writer of a
`PrivateAnswerKey v1`. The shared `assertPrivateAnswerKey` check used before
the trusted Firestore write now rejects a `correctAnswer`, `solution`,
non-null `rubric`, or distractor explanation that renders as empty or
contains non-printable/bidirectional control characters. This uses the
existing dependency-free shared text guard; legitimate Polish, multiline
mathematics, emoji, nullable rubric and empty distractor-reason map still work.

This is a stricter runtime validation of the existing v1 payload, not a new
schema version or an automatic migration. Existing invalid private keys must
be reviewed rather than modified/deleted automatically. Active `PublicTest`
remains separate; no private answer is returned during an active attempt.
No Room/Firestore schema, Security Rules, dependency or source-PDF change.

Verification: before the fix, the current shared guard accepted invisible
answer/solution/rubric values and bidi distractor descriptions. After the
patch, focused full-module checks in isolated V8 reject these cases and
accept valid Polish/emoji examples. Native Node.js 22.16.0 ran the identical
GitHub-blob shared `public-visible-text-guard.mjs` helper's focused test
(2/2 PASS; SHA confirmed); the complete shared/backend suite, emulator,
live SDK/Auth/App Check and device testing were NOT performed. GitHub Actions
were not started due to exhausted account quota. WP-07 remains PARTIAL.
