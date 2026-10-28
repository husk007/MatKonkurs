## WP-07 — normalized approved answerFormat weights (PARTIAL, 2026-10-28)

A WP-05 reference source question has exactly one answer format. When an approved reference profile supplies optional featureDistributions, its answerFormats weights now must be nonempty and total 1 within six-decimal aggregation rounding. Other label families can be multi-label and are not mass-normalized. No persisted schema, Firebase rules, dependency or client changes. Invalid approved records require human remediation, not automatic rewriting.

Actual Node 22.16.0 regression on SHA-matched reconstructed source: 1/3 PASS before, 3/3 PASS after, 2/2 syntax checks. Entire offline matrix, backend npm lockfile/install, Firebase emulators, live Gemini/Auth/App Check and Android/WWW device acceptance not run. Actions intentionally skipped; entire WP-07 remains PARTIAL.

---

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

## WP-07 — valid claim token before generation (PARTIAL, 2026-10-27)

Generation now requires a validated, once-read leaseId from the
authoritative Firestore claim. The lease-probe unit test suite passed
9/9 on locally reconstructed files; full integration and Firebase
Emulator tests, npm ci, backend lockfile review and live acceptance
remain outstanding. Actions were not triggered. Details:
LEASE_CLAIM_WP07.md.

---

## WP-07 — rejestrowe pochodzenie root npm lockfile (PARTIAL, 2026-10-26)

Root preflight sprawdza obecnie 762 wpisy zaleznosci Firebase tooling,
kanoniczne `registry.npmjs.org`, `sha512` i cztery jawne aliasy npm.
Weryfikacja aktualnego root lockfile oraz 7/7 sond V8 PASS.
Brak natywnych testow na pelnym checkoutcie, backend lockfile, `npm ci`,
emulatorow oraz odbioru IAM/billing/TTL/App Check/Vertex/Android/WWW.
Szczegoly: `ROOT_INSTALL_PREFLIGHT_WP07.md`.

---

## WP-07 — root npm ci preflight (PARTIAL, 2026-10-26)

Przed root `npm ci` narzędzie `tools/verify-wp07-local.mjs`
wykonuje teraz `node tools/check-root-install-surface.mjs`:
porównuje bezpośrednie root devDependencies z lockfile v3 i odmawia
shadow `npm-shrinkwrap.json`/`.npmrc`, niezatwierdzonych polityk i
skryptów lifecycle. Nie zastępuje osobnego backend lockfile ani audytu
paczek. Zmiany zostały uruchomione w odtworzonym podzbiorze:
Node 22.16.0, **19/19 PASS** tool tests, **6/6 PASS** składnia.
Nie uruchomiono pełnego checkoutu, npm ci, emulatora lub usług live.
WP-07 **PARTIAL**, Actions pominięte.
Szczegóły: [ROOT_INSTALL_PREFLIGHT_WP07.md](ROOT_INSTALL_PREFLIGHT_WP07.md).

---

## WP-07 — powtarzalny lokalny odbiór (PARTIAL, 2026-10-26)

Pełna instrukcja: [LOCAL_ACCEPTANCE_WP07.md](LOCAL_ACCEPTANCE_WP07.md).
Na checkoutcie `main` użyj `node tools/verify-wp07-local.mjs --offline`;
uruchamia istniejącą macierz Node bez zewnętrznych paczek. Tryb
`node tools/verify-wp07-local.mjs --full --reviewed-lockfiles`
wolno uruchomić **dopiero po rzeczywistym przeglądzie** root i backend
lockfile; kontroluje `npm ci`, testy shared/backend, Firebase Admin Emulator
i reguły Firestore wyłącznie w lokalnych projektach demo. Nie wdraża
chmury i nie zastępuje manualnych bramek. W tym podpakiecie uruchomiono
tylko 6/6 natywnych testów samego nowego runnera i 2/2 kontrole składni
(Node 22.16.0), nie macierz na pełnym checkoutcie. Brak zatwierdzonego
backend lockfile, `npm ci` i emulatorowego evidence. Actions pominięto.
WP-07 pozostaje PARTIAL.

---

## WP-07 — walidacja nazw zależności npm (PARTIAL, 2026-10-26)

Preflight `scripts/check-lockfile.mjs` sprawdza teraz także poprawność
nazw paczek w zależnościach tranzytywnych, direct manifest i ścieżkach
`node_modules`, nie tylko bezpieczne selektory wersji oraz kanoniczne
adresy tarballi. Niedozwolone są względne/absolutne ścieżki, wielokrotne
ukośniki, kodowane separatory i niepoprawne nazwy `@scope/name`.
Zwykłe paczki i historyczne wielkie litery zachowują zgodność.
Testy: 14/14 scenariuszy V8 na rzeczywistej zawartości modułu/testu
(z atrapami API Node), 3/3 natywne Node na odtworzonym helperze,
nie na pełnym checkoutcie. `npm ci`/backend SDK/Emulator pozostają
nieprzetestowane; brak zweryfikowanego lockfile i dostępu do npm.
Szczegóły i NEXT: `ROADMAP.md`. WP-07 PARTIAL.

---

## WP-07 — jawny pakiet testów offline (PARTIAL, 2026-10-26)

Z katalogu głównego: `node tools/run-offline-tests.mjs` albo
`npm run test:offline` (Node >= 22, bez instalacji npm). Narzędzie
wykonuje sześć osobnych kontroli: shared schema, shared unit, backend
unit, source importer unit, statyczny model reguł i regresje runnera.
Brak wymaganych testów, timeout lub proces zakończony błędem powodują
niezerowy wynik; testy emulatora i usług live nie są podmieniane
przez atrapy. Przed wydaniem nadal niezbędne są prawdziwy zaufany lockfile,
`npm ci`, pełne SDK/Emulator i odbiór manualny.

W bieżącym przebiegu wykonano tylko testy samego runnera na sztucznym
repo (Node 22.16.0: 5/5 PASS, 2/2 syntax PASS), nie pełną suitę
rzeczywistego checkoutu. npm registry nadal nie było dostępne; nie
wygenerowano lockfile ani nie uruchomiono Actions. WP-07 PARTIAL.

---
## WP-07: npm resolution and alternate-lock preflight (PARTIAL, 2026-10-26)

The backend structural lockfile check now rejects a sibling
`npm-shrinkwrap.json` before auditing `package-lock.json`; npm ci may
otherwise use the alternate root lock instead of the reviewed one.
Root `overrides`, `workspaces` and `packageExtensions` are explicitly
unreviewed resolution policies and are rejected from both package.json
and root lock metadata. Future policy changes require independent review.

Dependency-free Node 22.16.0 regressions: 4/4 PASS; 2/2 syntax checks
PASS; tested module and test blobs match GitHub SHAs. These checks do
not prove registry authenticity, transitive script safety or actual
package contents. The backend lockfile does not yet exist; npm registry
DNS EAI_AGAIN prevents trusted `npm ci` and full installed-dependency tests.
The existing CLI script itself and full backend/shared suite were not
run natively. Firebase Emulator, live Vertex/Auth/App Check, IAM/billing,
TTL, monitoring, deployment and Android/WWW acceptance remain outstanding.
GitHub Actions intentionally skipped due to account limits. WP-07 PARTIAL.

---

## WP-07: account for Firestore claim time (PARTIAL, 2026-10-26)

The trusted generator starts its 100-second monotonic work budget at
authenticated online request entry, **before** fingerprint generation,
the Firestore job claim and approved profile lookup. Before this fix,
an unexpectedly slow claim could push subsequent paid Gemini calls
dangerously close to the Callable 120-second deadline. After expiry,
a backwards/invalid clock reading or an exception, the budget is
permanently closed. Existing Firestore lease validation is unchanged.
The mechanism cannot interrupt already-running model calls or guarantee
completion below 120 seconds.

Local Node 22.16.0 budget tests: 8/8 PASS; two syntax checks PASS.
Two integrated generation-core regressions were added, not natively run.
Npm remains unavailable (DNS EAI_AGAIN), so there is no verified backend
lockfile, npm ci, full backend/shared suite or real Firebase Emulator
evidence. Live Auth/App Check, Vertex/Gemini, IAM/billing, TTL,
monitoring, deployment and Android/WWW acceptance are outstanding.
Actions skipped due exhausted quota. No SDK/DB/rule migration, child
data, secrets or private Sources/PDF change.

---

## WP-07: stop new paid AI stages before Callable timeout (PARTIAL, 2026-10-26)

Firebase Callable v2 has a 120-second timeout. A long generated paper can
require up to ten writer and eight independent verifier requests in one
attempt. The trusted generator now uses a monotonic 100-second work budget
from the **claimed job**. Before every paid planner/writer/verifier call,
including each batch via the existing lease probe, it stops when the budget
expires. The probe is checked again after any in-flight lease renewal or
Firestore lookup. On expiry it returns a sanitized retryable
`TEMPORARILY_UNAVAILABLE` without finalizing the job or storing an
incomplete paper/private key. The normal Firestore lease remains authoritative.

This prevents **additional** model calls near a timeout; it cannot interrupt
an already-running provider request, guarantee completion within 120 seconds
or certify costs. The standalone budget unit suite ran natively in Node
22.16.0: **6/6 PASS** with two syntax checks. Three generator integration
regressions are committed but **not** run natively; the full backend/shared
suite and Firebase Admin Emulator still require a trusted npm lockfile.
The npm registry was again unavailable (`EAI_AGAIN`). Manual live Vertex
latency/cost, Auth/App Check, IAM/billing, TTL, monitoring and Android/WWW
acceptance remain outstanding. Actions intentionally not run (quota).
No Firestore/Room/schema, dependency versions, child data or Sources change.

---

## WP-07: fail-closed provider error code in generator core (PARTIAL, 2026-10-25)

The trusted generator used to inspect `e?.code` directly in the catch
of planner, writer and verifier. A throwing SDK getter or revoked Proxy could
escape that catch instead of returning a protocol-safe response. The new
`readTransientGeneratorCode` only reads `code` once inside a guard, accepts
two known sanitized retry codes and otherwise preserves the existing bounded
retry and `GENERATION_FAILED` behavior. No provider diagnostics are returned.

Native Node 22.16.0: 10/10 tests PASS (3 new + 7 existing provider
classifier tests), 3/3 syntax checks PASS, Git blob SHAs match the tested
sources; original failure reproduced. Six generator-core integration regressions
committed but **not run**. No full suite, npm install, Firebase SDK/Emulator,
live Auth/App Check/Vertex, Android/WWW, deployment, or lockfile acceptance
(npm DNS `EAI_AGAIN`). Actions intentionally skipped. WP-07 PARTIAL.

---

## WP-07: fail-closed Callable SDK exception metadata (PARTIAL, 2026-10-25)

Firebase Functions v2's final `catch` no longer dereferences untrusted
`error.code` directly. `src/callable-error-code.mjs` protects the
`invalid-argument` distinction against throwing SDK getters and revoked
Proxies; unknown/unreadable codes become sanitized `internal` errors
with only an anonymous `INTERNAL` telemetry outcome. This does not
alter Auth/App Check enforcement or expose raw provider exceptions.

Native Node 22.16.0 unit suite `node --test
backend/test/callable-error-code.test.mjs`: **6/6 PASS**; two syntax
checks PASS, baseline getter crash reproduced. Two Callable adapter
integration regressions committed but **not executed natively**.
No `npm ci`, full backend/shared test suite, Firebase Emulator,
live Firebase SDK/Vertex, deployment or device E2E evidence (npm DNS
`EAI_AGAIN`, no trusted backend lockfile). Actions intentionally skipped.
WP-07 remains PARTIAL.

---

## WP-07: match registry tarballs to lockfile packages (PARTIAL, 2026-10-25)

The offline `check:lockfile` preflight now binds each `packages` entry to
the canonical npm registry tarball for that exact package name and version,
including scoped and nested dependencies. Merely using HTTPS on
`registry.npmjs.org` is no longer enough to pass if a package's archive URL
points to another npm package or version. Correct npm scope-slash escaping
is accepted; an unexpected `name` alias in lock metadata fails closed and
requires manual review rather than silent approval.

Native Node.js 22.16.0: `node --test backend/test/check-lockfile.test.mjs`
**9/9 PASS**; `node --check` on the implementation and test **2/2 PASS**.
The locally executed source and test Git blob SHAs match the committed files.
This is only a structural check. It does not prove genuine registry content,
package integrity, transitive closure, install-script safety or lack of
vulnerabilities. No trusted `backend/package-lock.json` exists yet; npm
registry DNS still fails with `EAI_AGAIN`, so `npm ci`, full test suites,
Firestore Emulator and production acceptance have not been run. Do not use
this as deploy evidence. Actions intentionally skipped (quota).
WP-07 remains PARTIAL.

---

## WP-07: offline backend lockfile structural audit (PARTIAL, 2026-10-25)

`npm --prefix backend run check:lockfile` now checks lockfile v3 against
exact direct dependency pins, enforces registry HTTPS URLs and SHA-512
metadata, and rejects local links and non-registry tarballs. It performs no
network requests and does not install dependencies. Six native tests pass
on Node 22.16.0; both new modules pass `node --check`.
This is a metadata shape audit, **not** cryptographic tarball validation,
`npm ci`, vulnerability scanning, Firebase SDK or Emulator evidence.

As of this change, `backend/package-lock.json` is still absent and
`npm ping` fails DNS `EAI_AGAIN`. Generate and review the lockfile
using an authorized npm registry before deployment, run
`npm --prefix backend run check:lockfile` and `npm --prefix backend ci`,
then the full shared/backend test suites and Firebase Admin Emulator.
Do not claim WP-07 DONE or invoke Actions with the exhausted quota.

---

## WP-07: conservative decimal agreement for blind numeric verification (PARTIAL, 2026-10-25)

For `numeric` questions only, independently produced plain decimal answers
are compared without floating-point arithmetic: Polish comma versus dot,
leading and trailing zeros, optional signs and negative zero. This aligns
with the deterministic Android scalar scorer for the supported subset.
Expressions, fractions, units and scientific notation are **not** inferred
to be equivalent; other formats retain strict comparison. The verifier
receives PublicTest only, never the writer's private answer.

Native Node 22.16.0 on SHA-checked restored modules: 8/8 targeted
tests PASS, syntax checks PASS. Full backend/shared suite, SDK,
Firebase Emulator, live Gemini, App Check, clients and deploy NOT run.
The backend lockfile remains unverified (npm EAI_AGAIN); Actions skipped.
No DB migration, dependency upgrade, public source material or secrets.

---

## WP-07: readable independent-verifier reasoning (PARTIAL, 2026-10-25)

Gemini verifier output has to contain a readable `reasoning` value; a
zero-width-only string or a bidi/control mark is not independent mathematical
evidence. Both the adapter and trusted core reject such verification output.
The trusted core applies this check even when a different verifier port is
injected. The independent model still sees only PublicTest, never private keys.
Five isolated V8 cases per layer passed (including the original failure);
the new native integration regressions are committed but **not executed**.
No model-correctness guarantee, data/schema migration, dependency upgrade,
source PDF disclosure or production release is claimed. Full Node/SDK/
Firestore Emulator/live AI/App Check acceptance remains pending.

## WP-07: reject Unicode-spoofed visual field names (PARTIAL, 2026-10-25)

Model-generated visual metadata is student-visible during an active test.
A non-ASCII homoglyph key such as Greek-omicron cοrrectAnswer could look
like a private correctAnswer field while bypassing the ASCII-normalized
forbidden-field check. Both the Gemini adapter and trusted generator core
now reject non-ASCII **field names** anywhere in a newly generated visual
before independent verification. Polish text, emoji and other Unicode in
diagram VALUES remain unchanged. Stored PublicTest v1, private keys,
Firebase/Room, JSON schemas, sources and SDK versions are not migrated.
The existing shared canonical forbidden-field check is still enforced.

Native Node.js 22.16.0: visual-key-guard 3/3 PASS and node --check on
the new helper and test PASS. Existing adapter accepted the spoofed
field in an isolated V8 baseline; regression cases are added to
Gemini/core tests but have not been run natively in this run.
Full backend/shared, Firebase Admin Emulator, Auth/App Check,
Vertex and device acceptance remain outstanding, as does a
verified backend/package-lock.json (npm registry DNS EAI_AGAIN).
Actions intentionally not run (quota). WP-07 remains PARTIAL.

---

## WP-07: readable post-test private explanations (PARTIAL, 2026-10-25)

The newly generated private answer fields (`correctAnswer`, `solution`,
nullable `rubric`, and `distractorReasons` values) are validated through
`src/private-answer-text-guard.mjs` in BOTH the Gemini adapter and the
trusted generator core. Answers or explanations composed only of nonrendering
Unicode marks, or containing prohibited C0/C1/bidi controls, are rejected
before independent billable verification. Existing PrivateAnswerKey v1 data
is not rewritten; active public test data remains separate from solutions.
Valid Polish, multiline explanations, emoji, and a null rubric work as before.

Native Node.js 22.16.0 focused test: **2/2 PASS** and **2/2 syntax checks PASS**.
Existing `visible-choice-guard.mjs` used by the test matches the GitHub
blob SHA. New adapter/core integration regressions are committed but have
NOT been executed natively; full backend/shared, Firebase Admin Emulator,
Auth/App Check, Vertex and client acceptance are still required.
No SDK upgrades, lockfile inventions, source PDFs, secrets, Firestore/Room
migrations or Rules changes. npm registry DNS still returns `EAI_AGAIN`.
GitHub Actions intentionally skipped due to exhausted quota.

## WP-07: semantic agreement of blind verifier answers (PARTIAL, 2026-10-25)

The independent verifier receives only PublicTest (never a private answer key).
Previously the trusted core compared answers as normalized strings: single-choice
writer `A` versus independent solver `5` (the displayed value for A),
multi-choice `A,C` versus `C,A`, and OMJ decisions with reordered statement
IDs were incorrectly marked as mathematical disagreement. This could waste a
second Gemini generation attempt and reject a correct paper.

`src/answer-equivalence.mjs` compares new answers according to existing client
scoring semantics: single-choice resolves to one displayed option, multi-choice
compares unique A-E selections as a set (including Olimpus-only `NONE`), and
OMJ T/N compares decisions by the exact a/b/c statement IDs. A real difference,
ambiguous option match, repeated choice, invalid ID or malformed response
still fails closed. Numeric/text/open responses keep the previous strict
NFKC/whitespace/case comparison; no AI-based mathematical equivalence is
assumed. Persisted v1 keys, Firestore/Room, Security Rules, Sources, client
payload and dependency versions are unchanged.

Native Node.js 22.16.0 on two GitHub SHA-matched new files:
`node --test backend/test/answer-equivalence.test.mjs` **4/4 PASS**;
`node --check` source and test **2/2 PASS**. Generator-core integration
regressions have been committed, but NOT executed natively in this cycle.
No `npm ci`, complete backend/shared suite, Firebase Admin Emulator,
Auth/App Check, live Gemini/Vertex, Android/WWW acceptance or deploy.
Registry DNS `EAI_AGAIN` prevents a verified `backend/package-lock.json`.
GitHub Actions intentionally skipped because the account quota is exhausted.
Entire WP-07 remains PARTIAL.

## WP-07: canonical option and statement IDs (PARTIAL, 2026-10-25)

Newly generated choices and true/false statements use one server-side
`hasDistinctChoiceIds` gate in Gemini and the trusted core. IDs must be
nonempty, free of control and default-ignorable characters, and unique under
NFKC + trim + uppercase. This prevents an ID such as `A` from coexisting
with ` a ` or fullwidth `Ａ` even when the choice texts differ. The
generation-only rule never rewrites old PublicTest v1 data or stored scores.
A bad writer result is rejected before independent billable verification.

Executed: native Node.js 22.16.0 focused helper test 4/4 PASS,
`node --check` on candidate helper/test PASS; baseline accepted aliases.
Committed integration regressions are not claimed as natively executed.
Backend lockfile, full native suites, real Firebase SDK/Firestore Emulator,
Auth/App Check, Vertex/Gemini, IAM/billing/TTL, monitoring, deploy and
Android/WWW acceptance are still outstanding. Actions skipped due to quota.

## WP-07: unambiguous single-choice answer keys (PARTIAL, 2026-10-25)

The Gemini writer and trusted generation core now reject newly generated
single-choice questions whose private correctAnswer cannot be resolved to
exactly one displayed public option ID or text. This catches unavailable
choice IDs and collisions between an option ID and a different option's
visible answer before paying the independent verifier. The existing clients
support both ID and text answers, so valid existing representations remain
accepted. Other formats and historical stored v1 keys are unaffected.

Node.js 22.16.0 isolated helper tests: 8/8 PASS, both node --check PASS.
The imported visible-choice-guard dependency was reconstructed exactly from
main with verified Git blob SHA. Adapter/core integration regressions were
committed, but not run natively. Full backend/shared/npm ci, verified backend
lockfile, Firebase Admin Emulator, live Auth/App Check/Vertex, Android/WWW
and production acceptance are still outstanding (npm EAI_AGAIN).
Actions were intentionally skipped. WP-07 remains PARTIAL.

## WP-07: safe access to provider error metadata (PARTIAL, 2026-10-25)

The provider retry classifier now fails closed when an SDK error has a
throwing status/statusCode/code/cause getter or revoked Proxy. A provider
exception is no longer rethrown while reading retry metadata, so the
adapter retains its sanitized nonretryable `Model request failed`
response. Recognized HTTP/gRPC/transport retries and cause precedence
are unchanged. This is defensive handling of untrusted SDK objects,
not a change to any persisted schema.

Reproduced both failures on byte-matched prior `main` files: new
regressions failed 2/2 before the patch. Node.js 22.16.0 after the patch:
7/7 native targeted tests PASS; both `node --check` PASS. Full native
backend/shared suites, dependency lockfile, Firestore Emulator, Auth/
App Check, live Vertex, Android/WWW and deployment remain outstanding.
npm registry DNS still fails with EAI_AGAIN; GitHub Actions skipped due
to exhausted quota. WP-07 stays PARTIAL.

## WP-07: retry on wrapped GenAI network errors (PARTIAL, 2026-10-25)

The GenAI adapter previously inspected only the top-level status/code.
Node fetch and SDK wrappers can instead throw `TypeError('fetch failed')`
with a transient `cause.code`. The new dependency-free
`src/provider-error-classifier.mjs` recognizes a bounded set of nested
transport, gRPC and HTTP statuses (up to four cause levels), preserves
top-level authentication/argument failures as permanent, rejects cyclic
diagnostics and never exposes provider error messages or credentials.
This allows the existing job lease/retry mechanism to recover from transient
provider failures without storing a terminal generation failure. No schema
or dependency version has changed.

Node.js 22.16.0 native focused tests: **5/5 PASS** and source/test syntax
checks PASS on blob-matched files. An adapter regression was committed but
not run natively in this cycle. The full backend/shared suite, npm lockfile,
real SDK/Firestore Emulator, Auth/App Check, Vertex, Android/WWW and cloud
operations remain unverified. GitHub Actions were deliberately skipped.
WP-07 remains PARTIAL.

## WP-07: invisible-alias blueprint and prompt dedup (PARTIAL, 2026-10-25)

The Gemini planner and trusted backend core now identify slots consistently
after removing Unicode default-ignorable characters in skill/mechanism labels.
The generator also uses the existing answer-choice canonicalization for
deduplicating generated student-visible prompts. Previous behaviour accepted
two otherwise identical tasks differing only by a zero-width mark. The new
quality guard rejects them before the independent billable verifier or private
key persistence; it does not rewrite the public prompt text or historical
PublicTest v1 data. Literal pipe separators in different tuple components
still identify distinct legitimate slots.

Verified with Node.js 22.16.0: **8/8 PASS** targeted native tests on
byte-matched standalone source files (Git blob SHA checked), plus syntax
checks. Actual core logic was exercised in isolated V8 with replacement
ports/protocol: prior main returned an `ok` duplicate paper and invoked the
verifier; the updated branch returned `GENERATION_FAILED` without any
verifier call or private-key write. These are **not** full native integrated
backend tests. Dedicated regression cases were added to backend tests but
were not run natively. Backend npm registry DNS still fails (`EAI_AGAIN`);
no verified lockfile, full SDK/Firestore emulator, live provider, App Check,
device acceptance, deployment or GitHub Actions evidence. WP-07 stays PARTIAL.

## WP-07: reject invisible-only generated public text (PARTIAL, 2026-10-25)

A newly generated prompt, title or instruction consisting exclusively of
Unicode `Default_Ignorable_Code_Point` characters could satisfy the old
`trim()` check while rendering empty to a student. The common
`hasSafeStudentVisibleText` gate now requires nonempty text after the same
canonicalization already used for answer choices. Gemini and the trusted
generator core use this gate; ordinary multiline Polish text and emoji
ZWJ sequences still work. This is a generation-time quality guard only,
not a persisted PublicTest v1 migration.

Native Node.js 22.16.0 on SHA-matched reconstructed branch files:
`node --test test/visible-choice-guard.test.mjs` **13/13 PASS**,
`node --check` on source and test PASS. Previous behavior was reproduced
on the exact main module in isolated V8. The full backend/shared suite,
verified lockfile/npm installation, Firebase Admin SDK emulator, live
Auth/App Check, Vertex, Android/WWW and deployment were not performed.
GitHub Actions intentionally skipped due to quota. WP-07 remains PARTIAL.

## WP-07: non-rendering generated-choice controls (PARTIAL, 2026-10-25)

Generated alternatives were still accepting C0/C1 and DEL non-printing
characters as well as explicit Unicode direction controls (for example
`5<U+0000>` and `5<U+202E>`) when no duplicate answer was present.
The shared dependency-free `src/visible-choice-guard.mjs` now rejects
these characters before Gemini verification or trusted persistence.
TAB/LF/CR are allowed for genuine multiline options; Polish, other writing
systems and emoji joined with ZWJ remain valid. This affects only newly
generated choices/statements and does not rewrite historical PublicTest v1.

The old guard demonstrably admitted these values. Native Node.js 22.16.0
`node --test test/visible-choice-guard.test.mjs`: **10/10 PASS**
(8 existing plus 2 control-character regressions), and `node --check`
on source/test PASS. Reconstructed tested files matched GitHub blob SHAs.
The whole backend/shared dependency suite, audited npm lockfile, Firestore
Emulator, live Firebase Auth/App Check/Vertex and deployment were not run;
GitHub Actions deliberately skipped (quota). WP-07 remains PARTIAL.

## WP-07: invisible-character answer aliases (PARTIAL, 2026-10-24)

The dependency-free `src/visible-choice-guard.mjs` is used by both the
Gemini writer parser and trusted generation core for choice/statement
validation. It compares NFKC/lowercase/whitespace-normalized texts after
discarding Unicode `Default_Ignorable_Code_Point` marks **only in the
signature**. For instance, `5` and `5<U+200B>` count as duplicate options;
a string of only zero-width marks cannot be a valid displayed answer.
Distinct regular Polish, non-Latin and emoji text remains supported.
This is a conservative quality guard for newly generated papers, not a
mutation of existing public tests or a PublicTest v1 migration.

Native focused verification in Node.js 22.16.0:
`node --test backend/test/visible-choice-guard.test.mjs` (8/8 PASS)
and `node --check` on source/test PASS, run from a reconstructed two-file
working copy SHA-matched to GitHub. The previous guard demonstrably let
`5<U+200B>` pass. Full suite, npm lockfile, Firebase Emulator/Admin SDK,
live providers, App Check, device acceptance and deployment are still
unverified; Actions skipped (account limit). WP-07 remains PARTIAL.

## WP-07: visually distinct generated choices (PARTIAL, 2026-10-24)

Separate option IDs are not enough: the Gemini writer previously accepted two
different IDs with the same displayed answer, such as `5` and ` ５ `.
A dependency-free quality guard now rejects canonically duplicate alternative
texts (NFKC/case/whitespace), including repeated true/false statements, both
in the Gemini adapter and the trusted core for alternate writers. Distinct
alternatives remain valid. This is generation-time validation only; historical
PublicTest v1 documents and stored answer keys are not rewritten.

Reproduced the previous acceptance; 5/5 native Node.js 22.16.0 tests on the
standalone helper and syntax checks passed. Targeted V8 function checks passed;
new adapter/core regression tests have been committed but not run natively.
The complete backend suite, package-lock/npm install, Firebase Emulator, live
SDK/Vertex/App Check, deployment and device acceptance remain outstanding.
Actions intentionally skipped (quota). WP-07 remains PARTIAL.

## WP-07 — shared blueprint tuple identity in Gemini and core (PARTIAL, 2026-10-24)

The Gemini planner/writer adapter still joined `skill|mechanism|formatId` with
literal pipes even after PR #85 fixed this collision in the generator core.
Two distinct legitimate tuples could therefore be rejected before reaching the
core. Both layers now import one dependency-free tuple-signature function that
normalizes NFKC, casing and whitespace and JSON-serializes tuple boundaries.
Canonical duplicates remain rejected. No schema, dependencies, Firestore/Room,
rules, secrets or private Sources/PDF have changed.

Reproduced the old adapter rejection on the previous main. In the patched
adapter, four focused cases passed in isolated JS V8 with a mocked model and
private-field dependency. The standalone helper passed 3/3 native Node.js
22.16.0 tests, plus syntax checks; the committed Gemini adapter integration
regression was not run natively. Full backend/shared tests, npm registry and
verified lockfile, real SDK/Firestore Emulator, Auth/App Check, Vertex,
Android/WWW, deployment and Actions remain unverified or intentionally skipped.
WP-07 remains PARTIAL.

## WP-07 — unambiguous blueprint slot signatures (PARTIAL, 2026-10-24)

Previously the core concatenated normalized `skill|mechanism|formatId`. Distinct
approved slot labels containing a literal pipe could produce the same signature
(e.g. `['alpha|beta', 'gamma', 'numeric']` vs.
`['alpha', 'beta|gamma', 'numeric']`), incorrectly rejecting a valid paper
before writer or during construction. Both deduplication sites now serialize
the normalized **tuple** as JSON, preserving component boundaries and all
existing normalization-based duplicate checks.

Reproduced failure on the prior main generator core in isolated JS V8, using
its actual source and stubbed Node/Firestore/GenAI ports: two planning attempts,
zero writer calls, terminal `GENERATION_FAILED`. Patched core: one plan, one
writer, one verifier, two private answers, an answer-free public response,
and `ok`. An integrated Node regression was added but **not run natively**.
No full Node suite, verified backend lockfile, npm ci, Firebase Emulator,
real SDK/Auth/App Check/Vertex, Android/WWW, deploy or Actions were run.
There are no dependency, schema, Firestore/Room, security-rule, secret or
Sources/PDF changes. WP-07 remains PARTIAL.

## WP-07 — repair backend integration fixtures for approved ReferenceProfile (PARTIAL, 2026-10-24)

The stricter approved-profile validator requires all difficulty buckets
`easy`, `medium`, `hard` (including zero-weight buckets), totaling 1.
Three positive test fixtures still used obsolete shapes:
`generation-core.test.mjs` provided only `easy`, its nested-feature
scenario omitted `hard`, and `firestore-ports.test.mjs` supplied empty
`features`. These caused successful paths to return
`PROFILE_UNSUPPORTED`, masking the independent generation/persistence
behaviour those tests were designed to cover. Synthetic fixtures are now
compatible with the current schema. A positive preflight assertion and two
negative distribution cases were added to prevent recurrence. An unrelated
scoring limit regression expecting 1,000,000 to be over an inclusive
1,000,000 ceiling now tests 1,000,001 instead.

Verification: the *unchanged* `backend/src/reference-features.mjs` was
recreated byte-for-byte (Git blob SHA matched) and tested with native Node.js
22.16.0: **5/5 temporary focused assertions PASS**. In addition, **54/54**
callbacks from the two actual amended test files passed in isolated
JavaScript V8 with the current backend/shared module sources and substitute
Node/Firestore primitives (32 generation-core + 22 Firestore-port cases).
The original core success fixture had returned `PROFILE_UNSUPPORTED`
before repair; with valid features it returned an answer-free public test.
The 54 V8 callbacks are *not* native `node --test` and their substitutes
are not the Firebase Admin SDK or a real Firestore transaction emulator.

No verified backend lockfile or installed npm dependencies, complete native
backend/shared suite, Firestore Emulator, live Auth/App Check/Gemini/Vertex,
cloud IAM/TTL/monitoring, Android/WWW checks, deployments or GitHub Actions
were exercised. npm remains unreachable from this container (DNS). Runtime
generator logic, schema versions, Firestore/Room data, rules, secrets, source
PDFs and dependency versions were not changed. WP-07 stays PARTIAL.

NEXT: prepare a reviewed backend lockfile with working npm registry access;
run native `npm --prefix shared test`, `npm --prefix backend run check`,
`npm --prefix backend test`, and isolated Firestore Emulator integration.
Then complete the separate IAM/billing, TTL, monitoring, App Check, controlled
deployment and client acceptance gates.

## WP-07 — coherence of approved reference feature distributions (PARTIAL, 2026-10-24)

The model boundary now requires the approved difficulty distribution to
contain exactly `easy`, `medium`, `hard` and total 1 (tolerance 0.000002
for six-decimal WP-05 aggregates). Each optional weighted feature map must
use **exactly** the labels declared in its corresponding feature list, and
duplicate list labels are rejected even without weighted maps. This prevents
an approved profile with extra zero-weight, missing or mismatched metadata
from reaching the planner; it does not inspect the meaning of labels.

The public v1 JSON Schema and persisted Firestore/Room versions are unchanged.
These are stronger acceptance rules for **approved WP-05 aggregates**, not
a new wire format. Existing inconsistent approved documents require human
review, correction and reapproval; never silently rewrite source evidence.
`node --check` on the changed module/test and native
`node --test backend/test/reference-features.test.mjs`: **5/5 PASS**
on Node.js 22.16.0, tested files verified by matching Git blob SHAs.
No full backend suite, npm install/lockfile verification, Firebase Emulator,
live Auth/App Check/Gemini, cloud deployment or device E2E was performed.
GitHub Actions intentionally skipped (quota). WP-07 stays PARTIAL.

## WP-07 — strict ReferenceProfile v1 feature preflight (PARTIAL, 2026-10-24)

The backend generator now validates approved abstract `features` against the
actual `shared/contracts/v1/reference-profile.schema.json` family before any
Gemini planner, writer or verifier request. Previously an approved profile with
an unreviewed key such as `features.generationHints`, malformed numeric weights,
or incorrectly typed skill lists could pass the generic size/privacy guard and
be forwarded as model context. The trusted core now requires the five v1
families, allows only optional `featureDistributions` with its four named
maps, verifies finite weights within [0,1], and rejects unexpected fields.
The existing aggregate size, nesting and private-field guards still apply.
Valid WP-05 aggregates and the optional distributions remain supported.
No original Sources content, secrets, Room migration or Firebase Rules changed.

Native Node 22.16.0 validation of the standalone dependency-free module:
`node --check` and `node --test backend/test/reference-features.test.mjs` —
3/3 tests PASS. Five core `pin()` preflight cases passed in isolated V8
with actual generator/scoring/privacy module contents and substituted Node
imports; this is NOT the native complete generation-core suite.
The new integrated generator test was committed but not run natively.
Full backend suite, verified npm lockfile, Firebase Emulator, Auth/App Check,
Vertex, cloud configuration and Android/WWW acceptance remain outstanding.
Actions intentionally skipped (account limit). WP-07 stays PARTIAL.

## WP-07 — visual answer-alias privacy guard (PARTIAL, 2026-10-24)

Untrusted generated graphics could previously embed a plain `answer` or
`correctChoice` field even though `correctAnswer` was forbidden. The active
PublicTest validator accepted that nested data and the Gemini verifier could
receive it, defeating independent answer-blind verification. The shared
normalized private-field denylist now also rejects common answer/choice/index
and correctness-hint aliases, including casing, separators and fullwidth
Unicode. The writer rejects such graphic output before public publication;
the verifier rejects it before incurring a model call. Benign visual geometry
and labels remain valid. This is defense in depth: the rule cannot determine
whether a generic text label semantically reveals the answer.

Before the fix, focused checks reproduced acceptance of a public visual with
`answer: '5'` and one Gemini verifier call containing that value. After
the fix, 16/16 alias checks and the three new test callbacks passed in an
isolated JavaScript V8 evaluator on the actual branch module contents.
**The new Node test files were not executed natively**, nor were the complete
backend/shared suites, Firebase Emulator, GenAI SDK, Auth/App Check or real
Vertex. The backend npm lockfile remains unverified and Actions remain
intentionally unused. No Room, Firestore Rules, deployed resource, secret,
private Sources or dependency versions changed. WP-07 remains PARTIAL.

## WP-07 — approved maximum scoring integrity (PARTIAL, 2026-10-24)

The trusted backend now verifies that an approved scoring policy's
`maxPoints` equals `startPoints + sum(points)` (1e-7 tolerance for
floating-point scores) with a positive scorable paper and bounded values.
This is a preflight invariant for maximum attainable scores, **not** a
replacement for contest-specific penalties or partial-credit rules.
A mismatched/zero/unsafe policy fails with `PROFILE_UNSUPPORTED`
before the planner, writer or verifier can incur charges. PublicTest v1,
Room, Rules, private Sources and npm dependency versions are unchanged.

Dependency-free `src/scoring-policy.mjs` has six native Node 22.16.0
unit tests (6/6 PASS on the exact new source and test bytes);
`node --check` PASS. Two generator-core integration regressions
were added but are NOT claimed as native Node test evidence; isolated V8
preflight checks passed on the candidate code. The package `check`
script includes the new module. The complete backend, Firebase Emulator,
real SDK/Vertex, Auth/App Check and Android/WWW remain untested. The
backend lockfile is still unavailable without an npm-registry network.
GitHub Actions intentionally skipped (exhausted quota).

## WP-07 — authoritative Firestore lease read before model stages (PARTIAL, 2026-10-24)

An asynchronous heartbeat is not sufficient evidence of a currently valid
generation lease: a stalled event loop can skip renewals until after expiry.
The trusted Admin Firestore jobs port now exposes read-only `jobs.isActive`,
which checks the persisted working job, authenticated parent owner, canonical
request fingerprint, current lease token and strict `leaseUntil > clock()`.
The generator's existing `leaseHealthy` probe invokes it before the planner,
writer and verifier and passes the same probe to each billed Gemini verifier
batch. A failed read, expired lease or changed token aborts additional model
calls with a sanitized transient response; the private key remains server-only.
The final transactional `jobs.finish` still enforces fencing. The additional
reads require cost/latency assessment. Test-only injected ports without
`jobs.isActive` retain the previous heartbeat behavior.

Regression coverage was added to `test/generation-core.test.mjs` and
`test/firestore-ports.test.mjs`. The previous bug was reproduced in an
isolated V8 evaluator; updated production modules passed five focused core
scenarios and five Firestore-state checks with controlled stubs. These
**were not native Node tests**, real Firebase Admin SDK or emulator runs.
Backend dependencies/lockfile, full Node tests, Firebase Emulator,
Auth/App Check, Vertex/IAM/billing, TTL, monitoring and Android/WWW
acceptance remain open. GitHub Actions intentionally skipped.

## WP-07 — check the lease between billed verifier batches (PARTIAL, 2026-10-24)

The trusted generator now passes its existing asynchronous lease health probe
to the multi-batch Gemini verifier. A failed renewal during one model call must
stop subsequent model calls before they incur charges. Each verifier batch
checks the live lease immediately before invoking GenAI; throwing or failing
checks yield a sanitized transient error, without finalizing the Firestore job.
The callback stays server-side and is not serialized into any model prompt.
Standalone verifier diagnostics without a lease callback remain supported,
while an invalid supplied callback is rejected before billing.

On the previous module two batches ran despite a failed lease after batch one.
On the patched module an isolated V8 check observed one model invocation and
two lease checks; throwing or invalid guards produced zero paid invocations.
Three Node regression tests were added but not executed in a native runner.
Full SDK/Firestore Emulator tests, verified npm lockfile, Auth/App Check and
manual cloud deployment gates remain pending.

# WP-07 — Trusted generator backend (PARTIAL)

## Batched answer-blind Gemini verification (WP-07 PARTIAL, 2026-10-24)

The 40,000-character GenAI input budget previously prevented independent
verification of otherwise valid longer PublicTest papers. The verifier port
now preflights the entire PUBLIC test for forbidden fields, partitions complete
questions into at most eight budgeted requests, validates IDs within each
response, and assembles the independent answers for the trusted core. One
failed batch stops further paid model calls; single oversized questions or
papers needing more than eight batches fail before billing. This does not
increase the 600,000-byte storage allowance or transmit PrivateAnswerKey.
Small papers still use one verifier call; larger ones may incur up to eight
verification calls per generation attempt (and up to two attempts). Approve
billing and verify actual provider limits before enabling a deployment.

Candidate V8 checks: 24/24 test callbacks PASS (plus six targeted checks)
on the actual patched module, with mocked Node assert/test and GenAI;
native Node tests were added but NOT executed, nor were SDK, emulator,
App Check or live Vertex. The backend npm lockfile remains unverified.

`src/generation-core.mjs` is a dependency-free, server-only generator pipeline. The branch contains `src/callable-boundary.mjs`, a guard for verified Firebase Functions v2 `onCall` events. It is NOT a deployed callable endpoint, does not independently authenticate arbitrary HTTP requests, and has no deployed Gemini endpoint or Android/WWW consumer.

Trusted ports:
- `profiles.resolve(request)`: approved, version-pinned abstract profile and validated scoring policy.
- `jobs.claim({ownerUid, requestId, fingerprint})`: atomic, owner-scoped idempotency claim: claimed/pending/done/conflict.
- `planner.plan(...)`: pinned blueprint for the requested contest.
- `writer.generate(...)`: original questions with private answer data.
- `verifier.verify(...)`: independently solve the **public** test; never receive the private answer key.
- `jobs.finish({...job, response, privateAnswerKey})`: atomic completion with private answer key stored in backend-only storage; never in client JSON.

The service checks profile/grade/edition/category/stage, bounds the number of tasks, detects duplicate mechanisms and prompts, separates public tests from private answers, and rejects invalid generations. Its error/retry contract is in `shared/GENERATOR_PROTOCOL_WP06.md`.

Firestore port candidate: `src/firestore-ports.mjs` implements `profiles.resolve` and transactional `jobs.claim/finish` using a **trusted Admin Firestore handle** provided by the caller. Job IDs are SHA-256 of the owner UID and request ID. A reissued request with changed parameters is a conflict; concurrent or expired leases are fenced by a lease token checked inside the finish transaction. Approved abstract profiles are addressed by hash of contest ID and profile version. Successful jobs write `tests/{testId}` (public owner-scoped payload) separately from `privateAnswerKeys/{testId}` (backend-only). The `generationJobs` collection is server-only under the default-deny Firestore rules. This code is not a deployed Cloud Function and does not itself verify identity or App Check.

The current WP-07 branch has 35 committed Node test cases: six generator, thirteen baseline simulated Firestore, eight synthetic Callable, four isolated quota-TTL unit tests and four additional quota-TTL transaction tests. The previous seven quota cases passed separately on 2026-10-21. The eight TTL cases passed separately on 2026-10-23 against SHA-matching production modules with a stub of the unrelated shared protocol export. The complete 35-test branch suite has **not** been executed in this cycle. These local simulations do not establish Firebase Emulator, Auth/App Check, Admin SDK or live Gemini behavior.

**Deployment blockers / WP-07 remaining:** Firebase Auth and App Check verification at the callable/HTTP entrypoint, real Firebase Admin SDK wiring of the prepared transaction/profile ports, Gemini adapter live/provider acceptance, abuse monitoring, actual emulator tests (including concurrency/lease expiration), live-model acceptance and deployment verification. Android and WWW integration belong to later WPs. Secrets and Sources PDF content must never be public or committed. Firebase Rules and Room have not been changed.

Checks available locally with Node 22 (including the Callable boundary syntax):
```sh
npm --prefix backend run check
npm --prefix backend test
```

The current branch is a **reviewable WP-07 foundation subpackage**, not a completed WP-07 release. The current `ROADMAP.md` status stays PARTIAL until every WP-07 acceptance criterion is satisfied and merged into `main`. Do not deploy this module as a callable endpoint or claim real Auth/App Check validation until the remaining trusted entrypoint and adapters are implemented. GitHub Actions are intentionally not required while the project quota is exhausted.


## Bounded private-key validation (WP-07 PARTIAL, 2026-10-24)

Shared PrivateAnswerKey v1 now rejects empty or oversized answer/solution/
rubric strings and unbounded distractor reasons. An aggregate 600,000-byte
UTF-8 JSON ceiling leaves room under Firestore's 1 MiB document limit.
The generator validates private material before the independent paid verifier;
the Firestore port checks it again before creating test/answer documents.
Field limits are also reflected in JSON Schema; aggregate size is a runtime
check. This does not grant client access to answer keys.

14/14 focused V8 validator checks PASS on the candidate (13 invalid cases
accepted by the predecessor). Native Node regression tests were added but
not run here; SDK, npm lockfile, Firebase Emulator and Auth/App Check/
Vertex deployment evidence remain missing. No cloud changes were made.

## WP-07 hourly quota checkpoint (2026-10-21)

The current branch contains transaction-based hourly quota checks, including
seven original quota regression tests and eight new TTL tests (35 backend test cases overall).
Idempotent replays and lease renewal do not consume extra slots.
A seven-case local regression run passed on 2026-10-21; Firebase Emulator,
Admin SDK, Auth/App Check, Gemini, retention, monitoring, deployment and
Android/WWW integration remain outstanding. This is not a deployed service.

## Hourly quota TTL checkpoint (WP-07 PARTIAL)

`src/quota-retention.mjs` computes a fixed expiry for quota counters: end of UTC bucket plus 72 hours. `src/firestore-ports.mjs` writes `expiresAt` on creation and increment. The value is a JavaScript `Date`, suitable for serialization to Firestore Timestamp by Admin SDK. The retention policy itself is **not** enabled by this code; an authorized operator must configure Firestore TTL for `generationQuotaHours.expiresAt`. Historic counters without the field need a reviewed administrative cleanup. No public or private test payload contract, Room schema, Firebase Rules, Secrets, or Sources content was changed. See `QUOTA_WP07.md` for test limitations and manual evidence.

## Firebase Functions v2 Callable and Admin SDK adapter (WP-07 partial)

`src/firebase-v2-adapter.mjs` binds the existing trusted generator service and transactional Firestore ports to Firebase Functions v2 `onCall`, with `enforceAppCheck: true`. The wrapper accepts Firebase's verified `CallableRequest` only; UID and App Check appId must come from `event.auth` and `event.app`, never user JSON. Missing or consumed App Check, missing Auth, invalid request fields and offline mode fail closed. Invalid payload maps to sanitized `HttpsError('invalid-argument')`; internal errors do not disclose backend paths, private answer keys or credentials. The generator keeps the public test and private answer key separate in Firestore.

`src/firebase-runtime.mjs` imports the actual Firebase Admin SDK (`firebase-admin` 14.5.0) and Firebase Functions v2 (`firebase-functions` 7.4.0). Its explicit `createFirebaseGenerationRuntime({planner,writer,verifier})` factory initializes the default Admin app and passes a scoped Admin Firestore database to the adapter. The factory rejects missing model ports *before* initialization. No deployable function is exported. The Gemini planner/writer/answer-blind verifier ports now exist, but installed SDK, Vertex model/region/IAM and live Auth/App Check acceptance are still unverified. `firebase.json` does not register a Functions deployment; do not enable a callable with placeholder model ports. Install declared backend dependencies in a connected, trusted environment before the SDK smoke test/deploy. No service-account key belongs in the repository.

Regression tests: `backend/test/firebase-v2-adapter.test.mjs` covers v2 options, dependency validation, invalid/client-injected fields, missing Auth, missing/consumed App Check, offline rejection and private error sanitization. Isolated local check on Node 22.16.0: 8/8 PASS **with stand-in Firestore, generator service and protocol dependencies**, and `node --check` on the adapter, SDK factory and new test PASS. This is NOT an execution of the full backend suite against the actual checked-out repository, not an SDK-installed test, not Firebase Emulator evidence, not production Auth/App Check verification, and not a deployment. GitHub Actions remain disabled due to the account quota. Before rollout: real model ports, lockfile/dependency installation verification, full tests, Firestore+Functions Emulator, authenticated browser/device App Check acceptance, IAM, deployment review and manual sign-off.

## WP-07 Gemini model ports (2026-10-23, subpackage)

`src/gemini-model-ports.mjs` supplies explicit planner, writer and **independent answer-blind verifier** ports for the existing trusted generator. The generator calls them **separately** (plan, write, verify; normally 3 model calls, up to 6 for two attempts), so Android's historical 2-call quota estimate **must not** be reused for this backend. The verifier receives only a `PublicTest`; the private generated answer key stays server-side. The ports enforce JSON responses, expected cardinalities/IDs, allowed model IDs, finite prompt budgets, rejections of private Sources and personal fields in model input, sanitization of provider errors, and a Flash-only minimum for OMJ. These safeguards supplement, but do not replace, deterministic math checking and real human review.

`src/gemini-vertex-runtime.mjs` is an **optional server-only** factory using pinned `@google/genai` with `vertexai:true`, an explicit project/location and Application Default Credentials. It supplies all three ports to the Firebase runtime factory, but exports **no deployable Cloud Function**. This is a distinct provider from existing Firebase AI Logic client-side Gemini Developer API. Vertex requires explicit operator approval of billing, project/model/region access, IAM and quotas; no provider fallback or secret/API key is embedded. The reviewed model IDs (`gemini-3.5-flash-lite` and `gemini-3.8-flash`) still require compatibility confirmation in the chosen Vertex project.

Local isolated check: Node 22.16.0 `node --test backend/test/gemini-model-ports.test.mjs` **11/11 PASS** and `node --check` for both model modules and the test PASS. Those tests use a mock `ai.models.generateContent` and **do not install or exercise the real Google/Firebase SDKs**, real model responses, JSON-schema compatibility, Emulator Suite or IAM. `backend/package.json` pins `@google/genai@2.30.0` but a lockfile has not been generated or validated in this offline runner. Install, create and review the backend lockfile in a trusted networked environment before any deploy; run full backend tests and Emulator/Vertex end-to-end acceptance. GitHub Actions intentionally skipped because of account quota. WP-07 remains PARTIAL.

## Firestore Admin SDK emulator regression harness (WP-07 PARTIAL)

Added a dedicated five-case real-Admin-SDK transaction suite at `emulator-tests/firestore-admin.test.mjs`, driven by `npm --prefix backend run test:firestore-emulator`. Unlike the in-memory `test/*.test.mjs` suite, it requires the local Firestore emulator, the `demo-matkonkurs-backend` project ID, a loopback emulator host, and installed `firebase-admin`. It tests concurrent hourly quota, stable Timestamp TTL, idempotency and fencing, owner separation, corrupted quotas and private-key isolation. It never connects to a production project when the emulator variables are absent. See `EMULATOR_WP07.md` for the exact safe command and manual prerequisites.

**Verification status:** new test file passed `node --check` on Node 22.16.0, and its local Git blob SHA matches the file on the review branch. The five real-emulator cases have **NOT** run; no verified backend dependency lockfile or locally installed Firebase SDK was available. Do not count this as Firebase Emulator/real SDK/Auth/App Check evidence or mark WP-07 DONE. Existing isolated mocks and quotas remain their previously reported evidence only. No deployment, client migration, secrets or Sources files are part of this subpackage.

## WP-07: privacy-safe Callable outcome telemetry (2026-10-23, PARTIAL)

The v2 Callable adapter now emits one bounded, allowlisted generation-outcome record through `src/generation-telemetry.mjs`. It contains only `metric`, `schemaVersion`, `outcome`, `reason` and `count`; it never includes an owner UID, request ID, child data, Sources, prompts, private answers or provider error text. Invalid requests and model/Firestore failures use sanitized codes. Logging failures cannot modify the response. See [MONITORING_WP07.md](MONITORING_WP07.md) for the exact schema, blind spots and **manual** Cloud Logging/Monitoring alert setup. The handler still has no production deploy export; App Check denials before handler execution are not measured by this record.

Node 22.16.0 isolated telemetry tests: 5/5 PASS; syntax checks of telemetry module, its tests, the v2 adapter and the adapter integration test PASS. The latter integration cases and the **full backend suite were not executed in this run**, nor were real SDKs, Emulator Suite or a cloud alert policy. No package dependency versions, public contracts, Room schema, Security Rules or secret configuration changed. WP-07 remains PARTIAL.

## WP-07: model-generated public visuals — nested metadata guard (2026-10-23, PARTIAL)

The Gemini writer validates every non-null visual recursively using the same
bounded, private-field-denying guard already used for model prompts. Nested keys
for correct answers, solutions, rubrics, Sources text, owner IDs, child IDs and
credentials fail before the public test is constructed. The shared generator
response validator additionally rejects owner/source/credential keys even if a
different trusted writer port bypasses the Gemini adapter. Legitimate bounded
visuals (for example a number line with ticks and labels) remain supported.
No public schema version, Firestore rules, Room model, or source corpus changed.

Candidate validation: 15/15 focused JavaScript V8 assertions passed in an
isolated evaluator using the exact patched source text and the canonical shared
fixtures. This was **not** a native Node.js test run or an execution of the
committed `node --test` files. Full Node suite, installed SDKs, lockfile,
emulator and live model/App Check evidence remain outstanding. An npm registry
DNS lookup in this runner failed, so no dependency install or lockfile was
created. Actions intentionally not triggered due to exhausted quota.

## WP-07: transient provider throttling and idempotent retry (2026-10-23)

If the trusted planner, writer or independent verifier reports upstream `RATE_LIMITED`
(e.g. a sanitized Gemini HTTP 429), the generator now returns a bounded retryable
error **without** finishing the `generationJobs` record. The existing 90-second
lease expires normally; a later retry with the same request ID can reacquire it,
with lease fencing and **without** incrementing the hourly owner quota again.
Requests retried before lease expiration receive `TEMPORARILY_UNAVAILABLE`.
By contrast, an hourly quota rejection occurs *before* job creation and retains
its own retry-until-next-UTC-hour behavior. Provider error text is never returned
to the client. No forced lease deletion or untrusted client write is performed.

Regressions in `test/generation-core.test.mjs` cover all three model stages,
no terminal error persistence, pending state, lease re-claim and private key
isolation. The patched core plus the nine scoped test functions passed in a
sandboxed JavaScript V8 evaluator with injected crypto and structuredClone
stand-ins; this was **not** a native `node --test` run. The backend npm registry
is unavailable from this environment, so the missing verified lockfile, complete
Node suite, installed SDKs, Firestore/Functions emulators and real Gemini remain
unverified. No Actions were launched. WP-07 is still PARTIAL.

## WP-07: pinned and bounded Gemini route configuration (2026-10-23)

Custom `routes` are validated and captured as immutable planner/writer/verifier
values at adapter construction. In particular, Advanced independent verification
must remain Flash, and olympiad must remain Flash for every stage. Changing
an external routes object after registration has no effect on future model calls.
Default tier routing remains unchanged and no paid service is enabled.

Two new `gemini-model-ports.test.mjs` cases cover an attempted Advanced Lite
downgrade and mutable route configuration after registration. **15/15**
Gemini scenarios passed in an isolated JavaScript V8 evaluator on candidate
source using a stand-in for `structuredClone`. This is **not** a native Node
`node --test` run, real GenAI SDK or provider test. The full backend suite,
Firebase Emulator, package lockfile validation, IAM/billing, cloud Auth/App Check
and release approvals are still outstanding. GitHub Actions intentionally skipped.

## WP-07: retry-safe transient Gemini/provider failures (2026-10-23)

The GenAI port maps known recoverable transport/provider errors to the existing
sanitized protocol codes. HTTP 429 and gRPC `RESOURCE_EXHAUSTED` become
`RATE_LIMITED`; HTTP 408/500/502/503/504, gRPC `UNAVAILABLE` /
`DEADLINE_EXCEEDED`, and Node `ETIMEDOUT` / `ECONNRESET` / `EAI_AGAIN`
become `TEMPORARILY_UNAVAILABLE`. Invalid/auth/permission failures (HTTP
400/401/403/422 and `INVALID_ARGUMENT`) are *not* relabeled retryable.
No raw provider URLs or error messages cross the server boundary. Both transient
codes leave the job unfinished so an identical request ID may reclaim its lease
without charging the owner quota again, as documented in `QUOTA_WP07.md`.

Isolated V8 candidate execution covered 18 recoverable and permanent-status
scenarios (18/18 PASS) with the patched production module, a mocked GenAI
transport and no installed SDKs. This does **not** represent a native
`node --test` run of the newly committed tests. Run
`node --test backend/test/gemini-model-ports.test.mjs`, the complete backend
suite and the real SDK/emulator checks in a network-enabled checkout before
release. npm registry DNS remained unavailable in this runner. No package,
lockfile, Room, public schema, Firestore Rules, Vertex billing or release changes.
Overall WP-07 is PARTIAL.


## WP-07 — live generation lease renewal (2026-10-23)

The Firebase Callable timeout (120 seconds) exceeds the initial 90-second
generation job lease. The trusted Admin Firestore `jobs.renew` atomically
extends only a working, unexpired job matching owner UID, request ID,
request fingerprint and current lease ID. Long model calls renew at one
third of the configured lease (normally 30 seconds). The generator stops
the timer on every return and waits for in-flight renewal before saving.
If renewal fails, the private answer key is never committed and the client
gets only a sanitized retryable error. A superseded worker cannot resurrect
its claim. Renewals do not charge an extra hourly quota, change TTL, update
client contracts or modify Firestore Security Rules.

Candidate checking: 27/27 JavaScript V8-adapted regression callbacks
passed on the committed branch. The V8 harness substitutes a mock for
Node's dynamic import in one case and mocks crypto, timers and Firestore.
This is not native Node test evidence. This is not a native Node `--test` run or real Admin SDK
emulator evidence. An additional emulator test is committed but NOT run.
Backend lockfile, full Node tests, Firebase Emulator, Auth/App Check, Vertex
billing/IAM and Android/WWW acceptance remain pending. GitHub Actions skipped
due to exhausted quota.

## WP-07: preventing terminal transient-result replays (2026-10-23)

Firestore `jobs.finish` now refuses to persist retryable errors. For
historical `generationJobs.status=done` with a valid retryable provider
failure, `jobs.claim` performs an owner/fingerprint-matched recovery only
after one lease interval from `updatedAt`, rotates the lease token and
clears the stale error without recharging the hourly quota. Completed
tests and permanent errors remain immutable. Invalid historical times
fail closed. This does not configure or deploy Firebase.

Three native Node regression callbacks are added to
`test/firestore-ports.test.mjs` but remain unexecuted. The scoped V8
candidate exercised 18 assertions with mocked hash/UUID and
transactions; no Firebase SDK or real emulator. npm DNS still fails
(`EAI_AGAIN`), backend lockfile remains unverified.

## WP-07: shared normalized private-field boundary (2026-10-23, PARTIAL)

The Gemini adapter imports `isForbiddenGeneratorField` from the shared
generator protocol instead of maintaining a divergent list. The same normalized
denylist now protects server model prompts and nested graphic metadata in
active PublicTest responses, including mixed-case, punctuation and Unicode-width
spelling variants of private answer, rubric, child/owner ID and Sources keys.
The validator rejects these structures; it does not rewrite labels or verify
the semantic accuracy of diagrams. This is a defensive subpackage, not a
production-ready backend.

Verification: 22/22 focused V8 assertions PASS plus 37/37 callback tests from
committed shared/Gemini regression files PASS in isolated V8 on the branch
(with adapted ESM imports, Node test/assert stand-ins and fixtures).
These are **not** native Node tests; the committed regression files have
not been executed with `node --test`. Full backend/SDK/Firestore Emulator,
validated backend lockfile, Auth/App Check, Vertex approval, TTL, cloud monitoring,
deployment and Android/WWW acceptance are still required. npm and GitHub are not
reachable by DNS from the isolated local shell; GitHub connector writes are
separate. GitHub Actions intentionally skipped due to the limit.

## WP-07 approved profile/policy preflight (2026-10-24)

An approved Firestore `referenceProfile` is still untrusted input until the
generation core validates its pinned identity and scoring policy. The
generator now checks v1 question formats, scoring-model identifier, title,
duration, instructions, points and optional rubric version **before**
starting model calls. Unsupported policies return the sanitized
`PROFILE_UNSUPPORTED` error and never start an AI generation attempt.
Valid null duration and optional instructions remain compatible with
PublicTest v1. The private answer key boundary is unchanged.

Regression coverage: 12 malformed approved payload cases plus a valid
nullable-duration case. A complete adapted V8 run of
`generation-core.test.mjs` passed 16/16 callbacks; it is not native Node.js
or an installed SDK/Emulator run. For the real gate run
`npm --prefix backend run check` and `npm --prefix backend test`,
then the separate emulator suite, after verifying dependencies and lockfile.
No deployment or cloud configuration was performed.

## WP-07 — approved abstract feature preflight (2026-10-24)

The core validates the approved `referenceProfile.profile.features` tree **before**
calling a planner, including an injected alternative trusted model port. Nested
keys that canonicalize to private generator fields (for example `source_text`,
`owner_uid` or Unicode variants of `correctAnswer`) are refused. In addition to model-port checks, the core limits features to
18 nesting levels, 512 nodes,
100 entries per array/object, 8192 characters per string and a 20000-character
total including object keys. Nonfinite numbers, unsupported types and cycles
also fail closed with the existing `PROFILE_UNSUPPORTED` response.

Two Node regression tests cover eight invalid configurations and a valid nested
profile. In isolated V8, 10/10 focused preflight probes and 18/18 adapted
`generation-core.test.mjs` callbacks passed on the branch source with Node
crypto/structuredClone substitutes; this is **not** native Node.js,
Firebase Emulator or live Gemini evidence. No schema version, Firestore Rules, Room data, request quota or
Sources files change. All other WP-07 manual gates remain open.


## WP-07 — allowlist of approved scoring-policy fields (2026-10-24)

Only `title`, `questionCount`, `points`, `startPoints`,
`maxPoints`, `durationMinutes`, `instructions` and optional
`rubricVersion` may appear in a Firestore-approved `policy`.
The core checks the complete key set before invoking planner/writer/verifier,
including alternative injected trusted model ports. Additional keys,
including disguised source data and private identifiers, cause
`PROFILE_UNSUPPORTED` without an AI call or saved answer key.
Changes to the policy format require a reviewed contract/version migration,
not arbitrary extra fields.

Two regression tests cover rejected unknown keys and valid optional
`rubricVersion`. Before the change the sensitive field reached an injected
model port; on the proposed code, 20/20 test callbacks passed in an isolated
V8 runner with real shared protocol logic and Node substitutes. This is
**not** native Node, a full test run, real SDK or Firebase Emulator evidence.
The backend lockfile and deployment gates remain open; Actions skipped.



## WP-07: PrivateAnswerKey v1 contract integrity at Firestore commit (2026-10-24)

The trusted Firestore `jobs.finish` port now uses the shared
`assertPrivateAnswerKey(publicTest, key)` validator before opening the
completion transaction. Besides matching test ID and answer count/order, it
requires exact PrivateAnswerKey v1 fields and types, the **same profileVersion
and scoringModel as PublicTest**, a valid rubricVersion and typed answer
records, including all required `solution`, `rubric` and
`distractorReasons` fields. Unknown metadata is rejected rather than
persisted. Errors do not create `tests` or `privateAnswerKeys` and do not
finalize the working job, allowing a subsequent valid, lease-fenced finish.
The key remains strictly backend-only. No schema version or Firebase Rules
change is required: this enforces the existing JSON Schema v1.

Differential check: before this change three malformed keys (mismatched
profileVersion, missing solution, and unknown private source metadata) were
accepted and persisted by an in-memory Firestore simulation. With the new
shared validator, 15/15 focused assertions passed in isolated JavaScript V8
and both updated production modules parsed in V8. The committed Node unit
tests for the shared validator and Firestore transaction port have **not** been
run natively. Firebase Emulator, SDKs, npm dependency installation, deployment
and end-to-end Auth/App Check remain pending. Actions intentionally skipped.
WP-07 remains PARTIAL.

## WP-07 — aggregate public paper size for Firestore (2026-10-24)

Shared PublicTest v1 validation now enforces a **600,000-byte UTF-8 JSON**
ceiling for the complete paper, before independent model verification and at
the Firestore response validation boundary. A PublicTest is stored in both
`tests/{testId}.payload` and `generationJobs.response.publicTest`; the
headroom prevents 50 individually valid visuals/prompts from exceeding the
1 MiB Firestore document cap. This is a runtime invariant, not a new schema
version, an access-rule change or a Room migration.

Targeted isolated V8 checks confirm >1 MiB ASCII and multibyte Unicode
payloads are rejected while a small paper remains valid; the prior code
accepted a 1,159,280-byte public paper. Native Node test cases have been
added but not yet executed. SDK installation/lockfile, Emulator Suite,
Auth/App Check, Vertex/IAM/TTL, monitoring, deployment and E2E sign-off
remain open; GitHub Actions intentionally omitted.


## WP-07: strict blueprint boundary before writer (2026-10-24, PARTIAL)

The core generator now validates a planner's output **before** handing it to the
writer model. The blueprint must contain exactly `slots`; each slot contains
only `skill`, `mechanism`, `formatId`, and `difficulty`. Counts, allowlisted
profile formats, 1-5 difficulty, bounded non-control labels, and canonical
skill/mechanism duplicates are checked. Unknown keys (including source and
owner metadata) are rejected, not forwarded. A validated blueprint is rebuilt
from these four fields. Malformed blueprints may cause at most the existing
two planner attempts; they cannot trigger writer/verifier calls, store an answer
key, or silently downgrade to local client generation.

Regression tests: `node --test backend/test/generation-core.test.mjs` (native
execution still required). Candidate verification in an isolated V8 evaluator:
24/24 generator-core callbacks passed (including two new tests covering ten
malformed plans), with substituted Node crypto/assert/test/clone. The previous
main was demonstrated to pass an extra `source_text` planner field to the
writer port and accept the paper. This is **not** Firebase Emulator, native
Node, real GenAI SDK, or live Auth/App Check evidence. Backend lockfile,
installed dependencies, TTL, IAM/billing, monitoring, deployment and Android/WWW
acceptance remain outstanding. GitHub Actions intentionally not run.

## Student-visible control-character preflight (WP-07 PARTIAL, 2026-10-25)

The shared generation-time C0/C1/DEL/bidi guard now covers approved policy
titles/instructions, blueprint skill/mechanism labels, prompts and subskills.
Both Gemini and the trusted core validate the fields so an alternate
writer cannot bypass the rule. Verification rejects malformed public
prompts before model billing. TAB/LF/CR, Polish text and emoji remain valid.
No stored PublicTest v1 migration or dependency change was made.

Node.js 22.16.0 focused helper: 12/12 PASS, syntax checks PASS. Integrated
regression tests were added but full native backend/SDK and Firestore
Emulator were not run; the verified backend lockfile, live Auth/App Check,
Vertex IAM/billing, TTL, deployment and Android/WWW evidence remain open.
Actions intentionally skipped (quota).

## WP-07 — backendowe klucze dla wielokrotnego wyboru i T/N (PARTIAL, 2026-10-25)

Dla **nowo generowanych** arkuszy generator i adapter Gemini korzystają z jednej
bramki hasValidStructuredAnswer (backend/src/single-choice-answer-guard.mjs).
Multiple_choice wymaga co najmniej jednego, niepowtórzonego identyfikatora
ASCII A–E z widocznych opcji, w zapisie A,C (kolejność nie ma znaczenia).
Zapis NONE oznacza brak prawidłowych opcji **wyłącznie** przy
scoringModel=olimpus i dokładnie czterech wariantach A–D.
True_false_statements wymaga trzech stwierdzeń o ID a,b,c, każdego
ocenionego dokładnie raz (a:T,b:N,c:T), zgodnie z bieżącym
Androidowym scorerem OMJ. Niepewny klucz nie może trafić do kosztownego
niezależnego weryfikatora ani zostać zapisany jako PrivateAnswerKey.

Brak migracji historycznych kluczy i zmiany JSON Schema v1, Room, Firestore
Rules, zależności npm, Sources/PDF oraz sekretów. Test bez SDK:
node --test backend/test/structured-answer-guard.test.mjs.
Dodatkowe regresje generatora i Gemini są w ich testach integracyjnych;
wymagają uruchomienia na pełnym checkout. Przy dostępie do npm:
npm --prefix shared test, npm --prefix backend run check,
npm --prefix backend test, a następnie bezpieczny Firebase Admin Emulator
z EMULATOR_WP07.md. Skuteczność prawdziwego Gemini, Auth/App Check,
klientów Android/WWW i wdrożenia nadal wymaga oddzielnej weryfikacji.


**Dodatkowa weryfikacja natywna:** lokalnie odtworzono dokladnie dwa
zmienione pliki o Git blob SHA `c1f6935045ab0e1462817b33db344a2c05247978`
i `dd7308930b2b5c98c7462d0c240ac7ba58eae8d2`.
Node.js 22.16.0: `node --test tools/check-root-install-surface.test.mjs`
**7/7 PASS**, `node --check` **2/2 PASS**. Testy korzystaly z
syntetycznych fixture'ow, nie z pelnego checkoutu projektu, SDK ani
Firebase Emulator.
