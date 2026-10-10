# ROADMAP - MatKonkurs: active status and priorities

Status update: 2026-10-10, descriptive-answer scoring and diagnostic export recovery.

## DESCRIPTIVE-REVIEW-RECOVERY - explicit user request

Status: PARTIAL (implementation and scoped tests; new APK/web deployment and live acceptance MANUAL).

The owner installed github-4 and reported correct conclusions rejected by descriptive
scoring, plus an empty exported log. Inspection confirmed Android used minimum text
length and substring matching rather than AI at submission. The new path obtains two
independent semantic verdicts before point calculation, with explicit consent and a
versioned TRAINING rubric: short answer = conclusion only; reasoning answer = half
conclusion plus half derivation. AI never sets points. Uncertain/disagreeing/provider
failure results remain ungraded, not zero. Partial credit and feedback are shown
separately. Existing history is not rewritten, Room is not reset or migrated.

A separate /descriptive.html web practice page uses the same assessment policy,
owner/student-scoped autosave and the existing private history queue. It currently
supports numeric-conclusion questions with written reasoning, not arbitrary proof
or text-only generation parity. Descriptive client grades are not trusted rankings.

Export now prepares a private snapshot before the system picker, retains callback
work in an Activity-owned ViewModel, verifies bytes by re-reading the output and
shows an explicit byte count. Preview/copy and a write/read self-test provide a
second diagnostic path. The original empty file/provider trace was not supplied;
its exact on-device cause is not claimed as reproduced. No automatic log upload.

Evidence: 24 scoped Kotlin/JVM checks and 17 Node checks passed; nine offline
Chromium DOM checks passed with mocked Firebase/generation/storage. Complete new
ViewModel sources were compiled with explicit API doubles, not Android SDK.
Native JUnit policy tests were added but not run here. No full new Gradle or Vite
build, live Gemini assessment, real Android picker/export or cloud deployment was
performed. Prior github-4 built successfully in run 38037378288; that is not evidence
for this new change. Keep the same persistent signing key for the next build.
Details and remaining boundaries: [docs/DESCRIPTIVE_REVIEW_AND_EXPORT.md](docs/DESCRIPTIVE_REVIEW_AND_EXPORT.md).

## How to read this roadmap

This file is the current status/priority index. The complete original WP-00 through WP-22 scope, dependencies, product requirements and acceptance criteria have been preserved byte-for-byte in [docs/ROADMAP_PLATFORM.md](docs/ROADMAP_PLATFORM.md). Read that document for the chosen WP before implementation. Its status lines are the pre-recovery snapshot; the current statuses below take precedence. No original requirement is removed.

Also read [docs/WEB_PARITY_RECOVERY.md](docs/WEB_PARITY_RECOVERY.md) for the first Android/WWW recovery, [web/README.md](web/README.md) for the current implemented browser scope, and [docs/AI_FIREBASE_ACTIVATION.md](docs/AI_FIREBASE_ACTIVATION.md) for the latest activation/signing gates. The latter two supersede the earlier matrix's missing client-AI/PDF-analysis statements, not its remaining server/Android work.

Allowed statuses remain TODO, PARTIAL, MANUAL, BLOCKED, ONGOING, DEFERRED, DONE. A runner cycle still selects one executable package and obeys AGENTS.md. A UI stub or a test with a mocked Firebase adapter is not production completion.

## Non-negotiable product requirements

One Android + WWW platform, shared versioned contest profiles and private account data; full contest-quality papers, screen and print/PDF; results with explanations and progress; comparable central rankings; PDF/file/HTTPS imports in settings with confirmed metadata; post-attempt AI tutor; no loss of Android features or Room data. Keep historical source PDFs private. No client access to a server exam's private answer key while active. Never publish local/demo scores as trusted rankings.

## WEB-RECOVERY - explicit user-requested intervention

Status: PARTIAL.

The first recovery added 38 local templates with within-sheet template deduplication, Polish number forms, stable answer IDs and final-answer regression, full-length local training, four answer formats, resume/navigation/timer, A4 print/Save as PDF, Firebase Auth and private-history client adapters, settings, read-only ranking compatibility query.

The Firebase/AI follow-up implements index-specific owner-scoped history fallback, pagination and sync failure recovery, explicit student-list states, diagnostics, opt-in Firebase AI Logic generation plus independent solver verification, recent/mechanism deduplication and PDF analysis with local metadata confirmation. AI practice remains client-scored and excluded from rankings. The phone scripts handle indexes/Hosting and extraction/registration of a specific APK's certificate. The release workflow now requires Firebase configuration and an existing persistent signing key, and exports certificate fingerprints. No cloud activation, billing change, key rotation or Actions build was performed by this change.

Evidence: 23 new Node tests and 6 Python restore-config tests passed; syntax checks passed. 19 offline Chromium DOM checks passed with mocked SDKs and synthetic questions, not production Firebase/AI. Production Vite build, Gradle build, real sign-in/database/AI and cross-device testing remain manual evidence. Do not describe these checks as completed end-to-end integration.

Subsequent owner evidence confirms 40 web tests, Vite build and Hosting/index deployment succeeded, but certificate parsing failed. The Android recording shows Alfik/grade 3/quick 5 exiting after online-to-offline fallback; no device stack trace was supplied. The follow-up repair adds SDK-range certificate parsing with retained diagnostics, bounded retries of rejected offline candidates, and guarded/cancellable generation across all four Android entry points. Local evidence: 14 parser tests, 6 mocked shell-integration tests, 12 scoped Kotlin/JVM regression checks. Full Android build/device verification, live certificate registration and a new signed APK remain MANUAL. See [docs/ANDROID_CRASH_CERTIFICATE_RECOVERY.md](docs/ANDROID_CRASH_CERTIFICATE_RECOVERY.md). No database migration, key rotation, cloud write or Actions run was performed by the repair.

Not completed: true Android generator parity, trusted backend scoring/ranking publication, official diagram/proof grading, HTTPS/central import, tutor, Android login/history sync, full account deletion. Full-length client AI is not the shared server contest generator. The descriptive recovery at the top adds client practice grading, not these missing server guarantees.

## Current WP statuses

| WP | Status | Scope / remaining evidence |
| --- | --- | --- |
| 00-05 | DONE | Previously merged bootstrap/contracts/rules/importer/index/profile work; original manual source/emulator caveats remain |
| 06 | PARTIAL | Shared generator v1 request/response schemas, runtime guards, fixtures and retry protocol implemented on `feature/wp-06-generator-contract`; pending review/merge into `main`. Runtime backend and trusted scoring remain WP-07/WP-08; full cross-client/Firebase evidence remains manual. |
| 07 | PARTIAL | Android AI and WWW opt-in two-call AI practice exist; shared backend generation/verification still missing |
| 08 | PARTIAL | Local scoring and new descriptive AI practice verdicts; trusted server evaluation, official rubrics and answer-key separation missing |
| 09 | PARTIAL | WWW owner/student client implemented; Android identity, deletion and real access tests missing |
| 10 | PARTIAL | Android reference sync exists; account/history/skillStats sync and Room migration missing |
| 11 | TODO | Android shared-backend client |
| 12 | PARTIAL | Responsive Vite shell/settings/diagnostics; TypeScript/shared generator/PWA shell still missing |
| 13 | PARTIAL | Google/email login and explicit student states; real production isolation evidence missing |
| 14 | PARTIAL | Local and client-AI generation selection; shared profile/API and difficulty calibration missing |
| 15 | PARTIAL | Full-length practice, descriptive review, timer, resume and print/PDF; trusted server flow and official diagram/proof rubrics missing |
| 16 | PARTIAL | Summary history with failure-safe sync and bounded index fallback; Android common history, skillStats and AI tutor missing |
| 17 | PARTIAL | Central-ranking reader only; no trusted server publication or end-to-end ranking yet |
| 18 | TODO | Service-worker app shell, offline data policy and cross-device queue design |
| 18A | PARTIAL | Android import and WWW PDF analysis/local confirmation; HTTPS import, central publication and backend confirmation missing |
| 19 | PARTIAL | Rules/App Check and fail-closed release preflight; emulator/production/backend hardening evidence missing |
| 20 | TODO | Idempotent Room-to-account migration and rollback |
| 21 | TODO | Actual Android-WWW-backend integration, not mock-only UI tests |
| 22 | PARTIAL | Documented activation/certificate/phone publishing gates; real release, retention/erasure and closure missing |

## Release gates (not blockers for independent coding)

- MANUAL: owner reports Auth enabled; still verify real mobile Google OAuth, ownership and separate accounts.
- MANUAL: deploy indexes, configure WWW App Check and AI Logic, publish Hosting, perform actual diagnostics and model requests.
- MANUAL: restore the existing Android signing key and fresh Firebase config, build and register installation-specific debug App Check tokens; do not uninstall or rotate keys silently.
- MANUAL: decide/authorize backend hosting and billing before deploying a paid-plan service. No billing upgrade is performed by this change.
- MANUAL: real private Sources corpus and Android test-device evidence from the original packages.

## ANDROID-LOGS - user-requested local diagnostic capture

Status: PARTIAL (code implemented; signed APK and device acceptance MANUAL).

Added a private bounded rotating journal, best-effort uncaught-exception persistence,
generation error/cancellation capture, fixed-value screen/import/sync events and a
settings subpage for explicit .txt save/share/clear plus the installed app's public
SHA-1/SHA-256. No raw exception messages, pupil data, answers, tokens, automatic
upload, database migration or signing-key change. 15 Kotlin/JVM diagnostic tests
and 6 source/XML boundary checks passed; no full Android build or device test.
See [docs/ANDROID_LOCAL_DIAGNOSTICS.md](docs/ANDROID_LOCAL_DIAGNOSTICS.md).

The owner reports certificate parsing still fails in Termux. The raw report has
not yet been provided: keep this unresolved, use the retained report and manual
Firebase fingerprint entry instead of claiming another speculative parser fix.

## ANDROID-BUILD-RECOVERY - 2026-10-10

Status: PARTIAL (syntax repaired and scoped compiler regression passed; new APK MANUAL).

The owner deliberately replaced the test signing key, supplied a new Firebase JSON,
and dispatched release run 38035785132 for commit 97c0a767. Reading that run's job
114165796512 confirms successful secret restoration, keytool validation,
processDebugGoogleServices and validateSigningDebug. This supersedes the pending
key/config restoration gate for that run; cloud login/App Check are not tested by it.

The actual build blocker was compileDebugKotlin: four invalid commas after the
mode-label when branches in OfflineQuestionBank.kt (lines 46-49). They are removed.
The previous helper-only JVM harness omitted the affected file. The harness now
also compiles the entire production OfflineQuestionBank source and exercises its
five mode labels, six answer adaptations and seven contest dispatch branches.
The model/profile/generator dependencies in this additional harness are explicit
test doubles and are not shipped in the app. The original source reproduces the
compiler failure; the corrected source passes all 18 new scoped checks. This is
not a full Gradle/Android build or a mathematical audit of the real question bank.
No workflow, secrets, signing certificate, database rules or WWW files changed.

Start a new workflow_dispatch on corrected main; re-running the old failed run
would keep its original SHA and repeat the source error. Full APK build, signing
verification, release publication and device acceptance remain unconfirmed until
that new run completes. Do not count the existing failed run as a successful build.

## NEXT

**WP-06 - Review and merge shared generator/scorer contract (pending).** Then WP-07/WP-08 must precede trusted ranking publication. Prioritize the user's visible missing features over further standalone documentation work. Keep activation as a parallel manual gate. Preserve the original dependencies and acceptance criteria in docs/ROADMAP_PLATFORM.md.
