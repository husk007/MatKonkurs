# ROADMAP - MatKonkurs: active status and priorities

Status update: 2026-10-09, following the user's deployed-WWW audit.

## How to read this roadmap

This file is the current status/priority index. The complete original WP-00 through WP-22 scope, dependencies, product requirements and acceptance criteria have been preserved byte-for-byte in [docs/ROADMAP_PLATFORM.md](docs/ROADMAP_PLATFORM.md). Read that document for the chosen WP before implementation. Its status lines are the pre-recovery snapshot; the current statuses below take precedence. No original requirement is removed.

Also read [docs/WEB_PARITY_RECOVERY.md](docs/WEB_PARITY_RECOVERY.md) for the Android/WWW feature matrix and [web/README.md](web/README.md) for the implemented browser scope and real deployment gates.

Allowed statuses remain TODO, PARTIAL, MANUAL, BLOCKED, ONGOING, DEFERRED, DONE. A runner cycle still selects one executable package and obeys AGENTS.md. A UI stub or a test with a mocked Firebase adapter is not production completion.

## Non-negotiable product requirements

One Android + WWW platform, shared versioned contest profiles and private account data; full contest-quality papers, screen and print/PDF; results with explanations and progress; comparable central rankings; PDF/file/HTTPS imports in settings with confirmed metadata; post-attempt AI tutor; no loss of Android features or Room data. Keep historical source PDFs private. No client access to a server exam's private answer key while active. Never publish local/demo scores as trusted rankings.

## WEB-RECOVERY - explicit user-requested intervention

Status: PARTIAL.

Implemented in the proposed change: 38 local templates with within-sheet template deduplication, Polish number forms, stable answer IDs and final-answer regression, full-length local training, four answer formats, resume/navigation/timer, A4 print/Save as PDF, Firebase Auth and private-history client adapters, settings, read-only ranking compatibility query.

Not completed: true Android generator parity, trusted backend scoring/ranking publication, diagrams/proof grading, WWW PDF import, tutor, Android history sync, full account deletion. Production Auth, Firestore rules/indexes and real multi-device evidence remain manual gates. See the feature matrix; do not conflate full-length local training with a full contest generator.

## Current WP statuses

| WP | Status | Scope / remaining evidence |
| --- | --- | --- |
| 00-05 | DONE | Previously merged bootstrap/contracts/rules/importer/index/profile work; original manual source/emulator caveats remain |
| 06 | TODO | Shared generator/scorer API contract; next executable platform package |
| 07 | PARTIAL | Android AI exists; shared backend generation/verification still missing |
| 08 | PARTIAL | Local scorers exist; trusted server evaluation and answer-key separation missing |
| 09 | PARTIAL | WWW owner/student client implemented; Android identity, deletion and real access tests missing |
| 10 | PARTIAL | Android reference sync exists; account/history/skillStats sync and Room migration missing |
| 11 | TODO | Android shared-backend client |
| 12 | PARTIAL | Expanded responsive Vite shell/settings; TypeScript/shared generator/PWA shell still missing |
| 13 | PARTIAL | Google/email login and student UI implemented; production providers and isolation evidence missing |
| 14 | PARTIAL | Local contest/grade/stage/length selection; shared profile/API and difficulty calibration missing |
| 15 | PARTIAL | Local full-length solve, four input formats, timer, resume and print/PDF; server flow, diagrams/proofs missing |
| 16 | PARTIAL | Private summary-history client and review; Android common history, skillStats and AI tutor missing |
| 17 | PARTIAL | Central-ranking reader only; no trusted server publication or end-to-end ranking yet |
| 18 | TODO | Service-worker app shell, offline data policy and cross-device queue design |
| 18A | PARTIAL | Existing Android import; WWW/backend file/HTTPS import and confirmation missing |
| 19 | PARTIAL | Existing rules/App Check; new emulator/production and backend hardening evidence missing |
| 20 | TODO | Idempotent Room-to-account migration and rollback |
| 21 | TODO | Actual Android-WWW-backend integration, not mock-only UI tests |
| 22 | TODO | Production release checklist, retention/erasure and documentation closure |

## Release gates (not blockers for independent coding)

- MANUAL: enable Firebase Auth providers and authorize the Hosting domain; verify real mobile Google OAuth.
- MANUAL: deploy the existing Firestore rules/indexes, configure WWW App Check, publish Hosting and test two isolated accounts on two browsers.
- MANUAL: decide/authorize backend hosting and billing before deploying a paid-plan service. No billing upgrade is performed by this change.
- MANUAL: real private Sources corpus and Android test-device evidence from the original packages.

## NEXT

**WP-06 - Shared backend generator/scorer contract.** Then WP-07/WP-08 must precede trusted ranking publication. Prioritize the user's visible missing features over further standalone documentation work. Keep account activation as a parallel manual gate. Preserve the original dependencies and acceptance criteria in docs/ROADMAP_PLATFORM.md.
