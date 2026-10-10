# Sources and generator diversity recovery - 2026-10-10

Status: PARTIAL. Code and scoped local checks complete; new Android/WWW builds,
production deployment, live Gemini and device acceptance remain unverified.

## What the owner's five generated PDFs demonstrate

All five grade-3 Puchacz outputs contain nine questions. Ignoring names/numbers,
there are only nine families across 45 positions. Individual paper diversity is
6, 7, 7, 7 and 6 families. The buy/sell toy puzzle appears twelve times; chairs
seven times; the flawed domino puzzle five times. These are counted observations
from the five supplied output PDFs, not a random sample of all generated papers.

The domino condition is insufficient: matched interior ends always have an even
sum. For example [3|1][1|5] satisfies the condition but has different outer ends.
That template's claimed key was wrong, not just poorly worded.

The old PuchaczQuestions declared ten fixed templates. Grade did not select a
different bank; one template supplied too few distractors. OfflineQuestionBank
sampled with replacement and deduplicated the full prompt including names/numbers.
The templates with many superficial variants consequently filled missing slots.
GeminiExamService also silently substituted offline output after errors and could
mix it into an AI-labelled paper. Output PDFs do not identify which provider error
occurred or whether the owner deliberately chose offline. No live Firebase data
or device Room contents have been read during this audit.

## What "matrix" meant before this change

1. docs/CONTEST_MATRIX.md is a human-readable overview. Clients did not load this
   Markdown at runtime. Its broad Puchacz topics do not require the repeated
   goat/jugs/toy puzzles. The cause is not an over-specific runtime matrix.
2. ContestRegistry is an executable format profile (counts, times, points/types).
   It does not read the source archive. Puchacz weights remain practice weights,
   not the unequal weights of the historical papers.
3. Android can use confirmed profiles from Room, including imported PDFs and the
   synced legacy reference_library_v1, via buildReferenceContext. Whether those
   records exist on the owner's installation is not confirmed.
4. WP-03/04 index source metadata. WP-05 profile-builder consumes SEPARATELY
   approved abstract evidence. It does not read PDFs, call AI, publish Firebase
   or prove the corpus is loaded merely because code was merged.
5. Existing WWW generation was not wired to the full Sources corpus either.

## Reviewed abstract seed now consumed by both clients

shared/generation/source-matrix.v1.json contains only abstract observations from
THREE supplied 2026 Puchacz grade-3 papers, one per stage; all four pages of each
were visually reviewed without OCR. The matching Android asset is byte-identical.
Stage 1: 9 tasks, 60 minutes, source weights 8/3/8/5/9/4/4/7/3 = 51.
Stage 2: 10 tasks, 60 minutes, weights 6/4/6/2/6/6/5/9/5/4 = 53.
Stage 3: 11 tasks, 60 minutes, weights 4/4/2/2/9/6/6/7/6/4/6 = 56.

Full file hashes identify the reviewed source bytes. No historical question text,
answers, diagrams, source filenames/paths or PDFs are bundled. Topic evidence is
used as a pool, NOT as a one-to-one fixed question sequence. Source point weights
are observations only and do not override the existing training rubric.

This is a manually reviewed seed, NOT the WP-05 multi-source statistical aggregate
(the default gate there requires at least two sources per compatible group).
It is not a complete analysis of 445 source PDFs and does not silently combine
different years/stages to pretend that gate passed. Other contests/grades report
that no seed is bundled. Existing separately imported Android profiles remain
an additional context; no database records are fabricated or reset.

The user can inspect the seed at /matrix.html on WWW, select stage and download
its JSON. The human-readable overview remains in docs/CONTEST_MATRIX.md.

## Implemented changes

- Puchacz offline: 36 original finite grade-3 practice families (smaller provisional
  younger-grade subsets), chosen without replacement. Last-three-paper family
  history is kept in private app preferences, including print-only generation.
  Unused/least-recent families are preferred. Four consecutive 9-task sheets can
  use all 36 different families. Longer sessions eventually reuse older families:
  a finite bank is explicitly NOT unlimited AI originality.
- Old fixed classic puzzles and the false domino key are removed. Character names
  are not used in the replacement Puchacz prompts. Mechanical numeric correctness
  tests are not a substitute for a teacher's difficulty/language review.
- Android online: planner -> generation -> shape/method gates -> independent solver
  without author key -> complete paper. Recent shape hashes and mechanism IDs,
  source features, a request nonce and a bounded retry reduce clones. No invisible
  offline fill/fallback. A failed AI request offers an EXPLICIT offline choice.
- Android titles distinguish [AI] and [OFFLINE], grade and stage. Offline output
  uses isDemoOffline=true; old attempts are not rewritten. Source profile status
  is included in the generated instructions. No claim of infinite semantic novelty.
- WWW AI wrapper uses the same source seed, bounded owner/contest/grade/stage history
  and pre-publication duplicate checks, including generated but unsolved papers.
  Main and descriptive AI both pass through this wrapper. The existing generic
  WWW local bank and other Android contest banks are not rewritten in this repair.

Comparison of semantic methods remains heuristic: exact mechanism IDs, normalized
name/number signatures and an independent in-paper AI assessment. This is not a
semantic embedding index or a trusted central generator. AI can still mislabel a
method or fail; failure does not produce an apparently successful offline AI paper.

## Verification actually executed

- 18 existing whole-OfflineQuestionBank compilation/adaptation checks passed with
  explicit model/profile/generator doubles.
- 11 new Kotlin/JVM checks compile the real Puchacz bank, diversity and quality:
  families, repeated papers, bounded counts, persistence adapter and old-template
  exclusion. 20 sequential full sheets per stage are exercised.
- 7,200 numeric answers (36 families x 200 variants) were independently recomputed
  from the NEW generated prompts by a Python solver. This is not 7,200 live AI calls
  or a proof of pedagogical equivalence to official papers.
- 12 Node tests: source scope/hashes/weights, Android JSON byte parity, name/number
  signatures, 3-paper history, wrapper provider/account/storage failures.
- Complete new Gemini service/environment compiled against explicit SDK/API doubles.
  This verifies Kotlin signatures against those doubles, NOT the actual Firebase
  SDK, Gradle build or live network behavior.
- 16 offline DOM checks (8 each at 390x844 and 1280x900) verify the actual matrix
  controller's rendering, stage switching and JSON download. Browser plugin absent;
  Playwright used. HTTP localhost navigation was blocked by administrator, so HTML,
  controller and source data were inlined for DOM checks. Routing/Vite/Hosting are
  NOT certified by these checks. Node/Bash syntax checks also passed.

Full Gradle and Vite builds, native Android UI, real AI/Firestore/App Check and
production Hosting are still manual evidence. No workflow was dispatched here.
No signing key, secrets, Firebase access rules, billing or Room schema changed.

## Remaining platform work

Complete reviewed per-contest/grade/stage evidence for the other Sources files;
aggregate compatible profiles, publish only approved abstract profiles through an
authorized backend; wire versioned shared generator/scorer contracts and a source
provenance view on Android; add diagrams/multipart fields, calibrated difficulty,
semantic cross-paper validation and real device/provider tests. Do not mark the
full platform ready merely because this repair ships.
