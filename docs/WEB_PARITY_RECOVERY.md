# Web parity audit and recovery - 2026-10-09

## Why the deployed site differed

Before this change, web/src/questions.js had three independent local templates, selected with replacement; web/src/main.js always requested five questions. Polish number agreement was hard-coded. WWW did not call GeminiExamService or the future shared backend. Connecting the same Firebase project only exposed the reference-profile collection; it did not copy Android UI, generator, Room history or ranking logic.

The screenshot's 126 answer is mathematically correct. The old source alone does not conclusively reproduce that user's final-answer misclassification. The new path reads current inputs before completion, uses stable question IDs, normalizes numerical strings, preserves the chosen value and displays both submitted and correct answers. A dedicated regression covers that exact answer after persistence/restore.

## Actual feature matrix

| Requirement | This change | What remains |
| --- | --- | --- |
| No duplicate-looking five-question session | Distinct template IDs; prefer unseen recent templates; Polish count forms | Semantic deduplication and independent AI verification, calibrated contest difficulty |
| Full contest | Full-length local training by pinned profile, four input types, scoring, stage selection for Puchacz | Full contest-quality generator, diagrams, proof questions and confirmed LEON rules |
| Online solving | Browser navigation, autosave, resume and timer | Trusted server-owned test/answer-key separation and cross-device active-test resume |
| PDF | A4 system print / Save as PDF; solutions only after finish | Direct binary download and production mobile print evidence |
| Login and students | Firebase Google/email Auth and owner-scoped pseudonyms in client code | Production provider configuration; Android adapter; complete account/profile deletion |
| Progress | Firestore private Attempt v1 summaries, scoped queue, history, JSON export | Production two-account/two-device verification; full shared skillStats; old Room migration; full-solution sync |
| Settings | Font size, time limit, account/data/library tools | PDF file/HTTPS import with AI metadata confirmation and private-source backend |
| Central ranking | Read-only UI/query filtering the complete compatibility key | Server generation/scoring/publication, opt-in pseudonym handling and abuse controls; no current local scores are eligible |
| AI tutor | Not implemented | Post-attempt backend context, safe hints and suggested training |
| Android parity | Existing Android left unchanged | WP-10/WP-11/WP-20 and joint integration tests |

Do not count UI placeholders or a generic five/thirty-question template set as completed competition parity. Do not mark WP-07/WP-08/WP-15/WP-17 DONE on this evidence.

## Data and privacy

Auth credentials are handled by Firebase Auth. Student records use the existing Student v1 shape. Attempt summaries use the existing owner/payload envelope and full RankingCompatibilityKey. The writer only emits isDemoOffline=true and rankingEligible=false. Reference PDFs, source URLs and full questions are not sent to the public reference library.

Local sessions and pending writes are keyed by UID and student ID. Auth changes discard the old view; asynchronous results are guarded by an auth epoch. A guest's legacy history remains readable and is not assigned automatically to a parent account. Offline queue replay reuses attemptId rather than creating a new result.

This release synchronizes summaries, not full question/answer reviews. No shared-device privacy claim is made for an unlocked browser profile: locally cached records remain in that browser's storage. Account/profile erasure and a documented retention policy are release gates, not hidden assumptions.

## Acceptance evidence and limits

- Node: 13 new regressions and four existing-API scenarios PASS; syntax checks PASS.
- Local DOM harness: 19 checks PASS, including last answer, restart/resume, LEON full length, multi-choice/numeric, guest/account separation, empty honest ranking, mobile/desktop layout and no app runtime errors.
- Firebase adapter in UI tests: mock only, no claim of real Auth/Firestore success.
- PDF: Chromium rendered a 20-question, seven-page A4 sheet; no answer review exported while active; Polish glyphs verified visually.
- Not run: production Vite build (dependency downloads unavailable), Firebase Emulator, production deployment, Android build/test, real two-device sync, mobile Google OAuth.

## Next implementation order

1. Finish WP-06 then WP-07/WP-08: versioned generator/scoring API, private answer key and quality pipeline. Carry the final-answer and duplicate-task regressions into shared fixtures.
2. Activate and verify WP-09/WP-13 on the actual Firebase project. Finish safe account/profile deletion.
3. Connect WWW configuration/solver to that API (WP-14/WP-15), then complete central ranking publication and opt-in (WP-17). No client-side score upload shortcut.
4. Complete shared progress/Android sync and migration (WP-10/WP-11/WP-16/WP-20), source import (WP-18A), tutor and PWA (WP-16/WP-18).
5. Execute cross-client integration and release gates (WP-19/WP-21/WP-22).
