# Kangur - sequential source audit, 2026-10-11

## Scope and evidence

Owner requested one contest per cycle, all supplied files, source-based original
practice on Android and WWW, tests, PR/merge, then stop. No release/deploy.
Base main: f5f00f12600f57194fa8c96a12e79d46a15ca637 (merged Alfik PR28).

All 22 PDF files in the supplied Kangur directory were opened and text extracted
from all 86 pages. The 18 papers (2023, 2024, 2025; six categories each) contain
495 numbered tasks. All 12 primary-school papers were additionally rendered and
visually reviewed on every page, including their diagrams and layout. Dominant
abstract topic labels were assigned to each of their 315 numbered positions.
234 positions have visual context. This is an editorial classification, NOT an
independent solution/proof check of all historic answers or a claim that all
234 positions require a diagram in a newly authored analogous exercise.

Inventory:
- Zaczek / grade 2: 3 papers, 63 tasks, 21 tasks per paper.
- Maluch / grades 3-4: 3 papers, 72 tasks, 24 tasks per paper.
- Beniamin / grades 5-6: 3 papers, 90 tasks, 30 tasks per paper.
- Kadet / grades 7-8: 3 papers, 90 tasks, 30 tasks per paper.
- Junior and Student: 6 secondary-school papers, 180 tasks, archive only.
- Four non-question documents: 2026 key, 2026 poster, two instructions.
No 2026 question paper is present. Do not infer its questions from the key.

Headings, not parent folders, determine category/year. A separately delivered
private ZIP groups the 22 byte-identical originals by level/category/year or
support document type; its manifest maps original paths and SHA-256 checksums.
No original PDF, historical prompt, copied illustration, key letters, local path
or student data are shipped in Git, Android resources or public Firestore.

## Findings in the previous bank

KangurQuestions returned the same generator list for every grade. Its square-cut
exercise could put 3*side in both the correct option and a distractor. Old matchstick
solutions asserted a minimal move without supplying the actual move. Whole-text
uniqueness treated renamed stories/numerical variants as distinct, and generation
had no category-local accepted-sheet exclusion history.

## Implemented

Canonical shared/generation/kangur.v1.json and byte-identical Android classpath
resource define four category profiles, three source observations each, exact
source hashes, topic-to-question anchors, visual-context positions and separate
archive metadata. Android GenerationEnvironment and WWW sourceContext pass ONLY
matching primary category evidence to the existing independently-verified AI
pipeline. The 2026 key, Junior and Student never enter that context.

Offline: 60 authored construction recipes in all; 48 admitted to each young
category and 60 to each older category. There are 16 or 20 constructions per
3/4/5-point band. Numeric parameters/difficulty are editorial, not statistically
calibrated to official success rates. Text is self-contained, answer arithmetic
is deterministic and exactly one of five distinct numerical options is correct.
The source topic counts influence selection, with within-sheet diversity penalties.
This bank does NOT reproduce the full visual repertoire of folding, rotations,
picture choices and solids. Related reasoning can occur in different constructions.

Exclude construction IDs from the previous three accepted local sheets. Same
category grade changes (e.g. Maluch 3 -> 4) do not reset offline history. Android
scope remains device/category until its account migration; WWW also scopes by
pupil/account. Reserve before handing out a full sheet, including print-only use.
Two full sheets from a fresh category are disjoint in IDs; a third full sheet
exhausts the present finite pool and is refused, not silently recycled. Short
sheets may use the remaining pool. No silent online-to-offline replacement.
Corrupt history and failed persistence stop generation rather than erase evidence.

AI nonrepeat uses the existing recent-mechanism/hash validation and blind solution
verification. Model-created labels are not a mathematical guarantee of semantic
novelty; this remains a bounded quality gate, not unlimited originality. Native
AI history keeps the existing grade scope; category-shared exclusion above is the
OFFLINE behavior. Real Gemini behavior was not tested in this environment.

New /kangur-matrix.html displays all three source years for each category, task
anchors, coverage limitations and a metadata-only JSON download. The shared
matrix navigation links to Kangur, Alfik and existing Puchacz view. Other contests'
banks, scoring rules, Room schema, keys, secrets, Firebase rules/billing unchanged.

## Validation / outstanding gates

See KANGUR_TEST_EVIDENCE.txt. Scoped tests passed; source mathematical accuracy,
full visual-task coverage and official difficulty equivalence are not certified.
No Android SDK/Gradle build or real phone, production Vite/Hosting routing,
Firebase/App Check/AI request, account sync or centralized ranking was tested.
JUnit tests for the real Moshi/classpath loader are added but not executed here.
Full release/deploy waits for owner; next contest waits for explicit continuation.
