# LEON - sequential source audit, 2026-10-11

## Source scope

All 8 supplied LEON PDFs (Wiosna 2025), 16 pages total, were opened, text extracted and every page rendered for visual review. There is exactly one paper for each primary grade 1-8. Counts are 25, 25, 26, 25, 29, 29, 29, 29 = 217 numbered tasks. All have A-D answer choices. The papers visibly mix questions with one and more than one correct answer. The supplied PDFs do not state a contest duration, so 45 minutes remains only an application training setting, not a source-confirmed rule.

Potential visual-dependency positions identified during page review: grade1 5,7,13; grade2 2,22; grade3 25; grade6 18,19. This is an editorial risk list, not proof that every other problem is purely textual. Source solutions/answer keys were not supplied and 217 historical answers were not independently solved.

One paper per grade is too little for statistical calibration. Topic frequencies in leon-sources-2026-v1 are descriptive for that one spring-2025 paper only. The AI prompt says this explicitly and receives only abstract grade-scoped observations, never historic prompts/options/images/answers.

## Analog archive finding

The separate `MatKonkurs_analogiczne_arkusze.zip` contains 16 LEON JSON sets (A/B for grades 1-8), 320 generated tasks total / 40 per grade. After normalizing names and numbers, unique structural shapes per 40 tasks are: grade1 22, grade2 20, grade3 25, grade4 21, grade5 19, grade6 21, grade7 19, grade8 21. Therefore this archive is useful as regression/reference material but NOT evidence of no-repeat originality; many tasks are cosmetic variants.

## Previous implementation problems

Android's previous `LeonQuestions` exposed the same 25-generator list to all grades. Android's profile assumed 20 tasks in mixed 10 single-choice + 6 multiple-choice + 4 numeric blocks and 45 minutes. WWW also pinned 20 tasks/45 min and a generic multi-answer flow. Those counts/types are not supported by the supplied source papers. The generic WWW bank was shared across contests and did not provide LEON grade-scoped source evidence or accepted-sheet structural history.

## Implemented design

Canonical shared/generation/leon.v1.json and byte-identical Android resource contain eight source observations, source hashes, all 217 task positions partitioned by a dominant abstract topic, visual-risk positions, per-grade limits and 60 authored offline constructions. No original PDF, local path, historic question, answer choice, copied image or answer key is shipped.

Exact source paper counts are used by grade: 25/25/26/25/29/29/29/29. Four A-D choices. Because the offline bank is intentionally self-contained numeric/textual, it uses exactly one correct choice; it does NOT pretend to reproduce every historical visual/multiple-select task. AI context preserves the source's mixed single/multiple-selection fact and must state answer type unambiguously.

There are 60 authored parametric constructions. Grade1 admits 52; grades2-4 admit 56; grades5-8 admit all 60. Changing only names/numbers is the same construction ID. Topic selection is weighted by the source paper for that grade and penalizes repeated topics within a sheet. History is per pupil/grade on WWW and per device/grade on Android until account-scope migration. The previous three accepted sheets are retained. Two fresh full sheets can be generated with disjoint construction IDs for every grade; a third full sheet is refused rather than resetting/recycling. Short sheets can consume remaining families.

## Scoring/profile choice

Source PDFs establish counts and A-D structure but do not provide a complete scoring regulation or duration. Local source-audited offline LEON therefore uses a transparent training rule: one point per task, one correct answer in the self-contained subset, 45 minutes labelled as training-only. Central ranking must not treat this as official LEON scoring. AI/source matrix can still create tasks with multiple correct choices where the question itself clearly specifies that format and the existing verified AI schema/scorer supports it.

In WWW, the existing session format represents LEON as `multi` to allow explicit selection, although each source-audited offline construction has exactly one correct A-D choice. On reservation of a new sheet, the matching index must be recalculated from its newly selected options and stored as a one-element array. A scalar answer key would incorrectly grade a correct multi-selection. This fix has an isolated regression; official scoring equivalence and live/Android acceptance are not implied.

## Remaining acceptance

Scoped core/parity/math/wrapper/UI tests were run locally. A full Android Gradle/Moshi resource build, physical device/emulator, full repository npm/Vite build, real Gemini/App Check request, Firebase/Firestore/ranking synchronization and Hosting deploy were not run here. The source sample is one paper per grade and cannot certify official difficulty calibration or current regulations. No release/deploy in this sequential audit step.
