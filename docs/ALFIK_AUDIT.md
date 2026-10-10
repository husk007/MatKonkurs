# Sequential contest audit: ALFIK (first of five remaining contests)

Date: 2026-10-10. Base: 41b37f7be384e4a146e6fd14c03a1478fcd47f56.
Status: implementation and scoped local tests prepared. Full Android/SDK packaging,
production Vite build, live AI and device acceptance remain MANUAL. GitHub PR/merge
status must be read from GitHub, not inferred from this document. Do not deploy or
publish a release as part of this audit. STOP before the next contest until the
owner explicitly says to continue.

## Source evidence, not inferred folder labels

The owner's Sources.zip contains 110 distinct Alfik PDFs. Header classification:
73 primary-school papers, 27 other-school papers (secondary/gymnasium), 10 answer
keys. Folder labels are not reliable: some 'class 2' files concern a secondary
school, not primary grade 2. No original PDF or private path is bundled here.

All pages of 16 primary papers were reviewed: grades 1-8 for 2025 and 2022,
32 pages and 456 numbered tasks. Only those 16 are marked fully reviewed for
content. The other 94 have header/type classification only. Broad topic tags and
question-number anchors are the auditor's classification, not official topic labels.

Sources 2025: question counts 21/24/27/30/30/30/30/30, four choices for grade 1,
five for grades 2-8. Sources 2022: 24/30/30/30/30/30/30/30, five choices. These
layouts remain separate observations; the older layout does not silently overwrite
the current profile.

Current rules are verified separately from historical content:
https://jersz.pl/konkurs/alfik-matematyczny/ (2026/2027, sections 3 and 8, checked
2026-10-10). Primary school has 75 minutes; grades 1/2/3/4-8 have 21/24/27/30
questions. Three equal blocks are worth 3/4/5 points. Grade 1 has A-D, others A-E,
one correct answer. Initial points equal the question count, a wrong answer costs
one quarter of the question value, a blank answer changes nothing.

## Confirmed defects before this change

AlfikQuestions ignored grade when choosing its bank. Its old 20 generators mixed
advanced and elementary tasks for every grade. Some answer lists collided; the
mean-grades template had a fixed draw range and repeated answer text. Full-prompt
comparison did not recognize a changed name/number as the same task construction.
The runtime source seed only covered Puchacz grade 3; the WWW local bank was the
generic bank, not an Alfik-specific source-linked catalog.

## Implemented scope

- shared/generation/alfik.v1.json: canonical, versioned abstract evidence and
  ORIGINAL authored exercises. Exact mirror in app/src/main/resources/alfik.v1.json.
  Historical prompts, keys, images, PDF names and paths are not in these files.
- Eight primary profiles each have two source observations, explicit grade
  restrictions, current-format data, a broad topic pool and source hashes.
- 108 authored construction patterns overall: each grade admits 60, with 20 in
  each difficulty tier. Different construction patterns can still use the same
  basic arithmetic operation. This is NOT 108 proven distinct abstract algorithms.
- Kotlin and JavaScript implement the same bounded integer expression and rendering
  contract. They use the same JSON data, seeded PRNG and unique answer choices.
- Offline selection excludes construction IDs in the last three accepted papers,
  including print-only sessions. Preflight all tier quotas. No automatic reset,
  cosmetic fallback or repeated family is used when the pool is exhausted.
  Two consecutive full papers can be disjoint for all grades. A third full paper
  will generally exceed the finite stock and explicitly require AI. This is not
  infinite offline generation. Older patterns may return after leaving the window.
- Android installs persistent per-installation/grade history before user generation.
  Plain library calls without a persistence adapter are stateless for JVM usage;
  they do not claim cross-session guarantees. Account migration remains separate.
- WWW reserves offline patterns only when starting the selected offline session,
  not when preparing provisional slots for AI. Scope is owner/student/grade.
  Corrupt/unavailable persistence cannot silently erase the exclusion history.
- Both AI paths consume the reviewed same-grade source context, not answer templates.
  Independent verification and no hidden AI-to-offline fallback from earlier work
  remain. AI mathematical correctness and semantic diversity are still heuristic.
- New /alfik-matrix.html displays grade, current format, separate historical editions,
  source-topic anchors/hashes, finite offline policy and a non-consuming sample.
- Other contests route through the byte-identical former questions.js, now called
  generic-questions.js. No other contest is being audited in this package.
- Removed the web model's deprecated temperature option in accordance with the
  Gemini 3.8 migration documentation, checked 2026-10-10:
  https://ai.google.dev/gemini-api/docs/generate-content/latest-model
  This compatibility correction is not a claim that a specific live API error was
  reproduced; no real Gemini request was performed.

## Tests actually executed

1. tests/run-alfik-regression.sh: 10 production-core Kotlin/JVM checks; 7,200 exact
   Kotlin/JavaScript parity checks; 72,000 numeric answers independently recomputed
   FROM the new rendered prompts using separate solvers; 15 Node catalog/core checks.
2. tests/run-alfik-adapter.sh: six checks compiling and executing the complete real
   OfflineQuestionBank, AlfikQuestions, AlfikCore and GenerationMemory. Models,
   registry/profile rules and the loader are explicitly substituted API dependencies,
   with the actual catalog mechanically converted to typed fixtures. Not Android SDK.
3. Selected web suites: 41 PASS (15 new core, 9 integration, 17 existing questions/
   regression checks). These cover all grades, source scoping, AI/offline history,
   scoring, restoration, errors and unchanged delegation for other contests.
4. Matrix DOM: 18 PASS across 390x844 and 1280x900, eight grades plus JSON download
   per viewport, no page errors and no horizontal overflow. Local HTTP navigation
   was blocked by the environment. Test inlined the actual core/controller/data
   with separate JS scopes; this is NOT a Vite, routing or Hosting test.
5. Three native JUnit tests were ADDED for the real Moshi loader and Java resource
   packaging. They were NOT run against the real Android/Gradle project here.

The 72,000 checks validate numeric answers and rendered parameters, not student
learning outcomes, equivalent official difficulty or full visual-task coverage.
Parameter ranges and difficulty tiers are explicit editorial decisions requiring
teacher/device feedback. The local bank does not reproduce every visual problem
in the sources. No live cloud database, Gemini, App Check or Android UI was tested.

## Boundaries and next step

No changes to signing keys, secrets, Firebase security rules, billing, Room schema
or existing pupil results. Source data are bundled for offline capability; this is
not publication of the entire private source archive to Firestore. No APK release
or WWW deploy was executed. The remaining contests await the owner's next request.
