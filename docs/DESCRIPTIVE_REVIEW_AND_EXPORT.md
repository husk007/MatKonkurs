# Descriptive practice grading and verified log export - 2026-10-10

Status: implemented in source; new signed APK, production web build/deploy and
real-device/Firebase AI acceptance remain MANUAL. This is a user-requested repair,
not completion of WP-06/07/08, server grading or platform parity.

## Confirmed issue and scope

In github-4, Android did NOT call AI when scoring descriptive answers. Its
open_reasoning checker required eight characters and a substring of the reference
answer; short_text compared normalized literal strings. Thus a correct conclusion
could be rejected based on wording, while an incorrect explanation containing the
reference wording could be accepted. The user also reports an empty exported log;
no actual empty file/provider trace was supplied, so the exact device cause is not
confirmed. The old export did not verify the written content by reading it back.

Do not equate a correct final number with a correct proof. The screenshot's 20 zl
is a correct profit, but provides no requested derivation. The correct first river
passenger does not validate the subsequently described transport sequence. Three
coins is the correct minimum, but not every proposed three-coin move works.

## Android assessment

Answered short_text and open_reasoning items are sent, after explicit consent,
to Firebase AI Logic before scoring. Blank answers are skipped without an AI call.
Batches of at most five have two independent assessments. The second does not
receive the reference answer or solution. Question, answer, grade and optional
structured diagram are data, not instructions. Names/account IDs are not attached.
Students must not put personal information into the free text itself. There is
no embedded private Gemini API key, automatic raw-response log or backend deploy.

The model emits conclusion/derivation verdicts, NOT points. The application checks
shape, bounds, indexes and agreement; uncertain, contradictory or invalid-key
results do not create a zero-point attempt. Estimated confidence >=0.85 is a
heuristic, not evidence of calibrated accuracy. Two calls are not a guarantee.
Timeout, cancellation and provider errors preserve the current in-memory answers,
allow retry and do not label answers wrong. Android does not yet durably restore
an unfinished test after process death. This change does not pretend otherwise.

Practice policy version: descriptive-practice-v1. short_text is final answer only.
open_reasoning gives half the points for the final answer and half for reasoning;
partially correct reasoning receives half of the reasoning allocation. This is
explicitly labelled TRAINING scoring, not an official contest rubric. Existing
question scoringRubric free text is not a trusted machine-executable rubric.
Official rubric-specific grading remains in the backend roadmap.

Results show full, partial, wrong and skipped separately, plus the actual AI
feedback/criteria. Descriptive practice receives a distinct scoring/profile version
and is excluded from the local leaderboard; it is not published to central ranks.
Closed/numeric scoring remains deterministic. Numeric scalar matching is anchored
and unit-aware, not a search for the first number in arbitrary text. No point
penalty is applied to unreviewed descriptive answers. There is no such result.

Room schema stays at v3. Attempt plus skill statistics are saved transactionally;
retrying a persisted attempt does not count its skill updates again. Positive
partial credits are not counted as wrong on the new Android result screen or in
its new skill updates. Old attempts/stats are NOT rewritten or silently rescored.
No database reset/migration/key rotation is performed.

## Web

The main page links to /descriptive.html. It uses the existing account/student and
Firebase AI adapters, creates a numeric-conclusion training sheet with short-text
or written-reasoning inputs, and applies the same policy before saving a result.
This is a dedicated practice page, not a replacement for the existing closed-test
page or full Android generator parity. It does not generate arbitrary text-only
conclusions or proof diagrams yet. The existing AI generator independently checks
the numeric key before questions are converted into descriptive practice.

Answers/last detailed result are scoped per owner and student in local storage.
Account changes invalidate in-flight results; provider failure keeps answers and
adds no zero result. A completed result is not assessed or inserted again on reload.
The whole review has a 180s bound. The new page supports A4 print/Save as PDF and
post-completion solutions. History summaries use the existing v1 owner envelope and
pending-sync queue. rankingEligible=false always. v1 has no partialCount, so its
legacy wrongCount means not-fully-correct; the detailed page separates partials.
No Firestore rule changes are necessary. When local storage is unavailable, an
explicit warning says the answers exist only in the currently open tab.

AI activation, appropriate quotas and App Check remain prerequisites. A successful
build does not prove these services are active. Do not disable access protection
as an error workaround.

## Diagnostic export

Log writing remains private, bounded and without raw exception messages, pupil
answers, tokens, account IDs or automatic upload. REVIEW/EXPORT events are added.
Even an empty journal exports a nonempty header with an explicit no-events message.
The screen now has a write/read self-test, preview, copy, and byte-count status.
The preview/copy is limited to 24000 characters; the full report remains in the file.
Share also supplies a short text preview for apps that ignore the attached stream.

Saving first writes an fsynced snapshot in noBackupFilesDir BEFORE opening the
system picker. An Activity-owned ViewModel performs the callback write independently
of the composable lifetime. A callback arriving during initial report loading is
queued rather than discarded. Success is shown ONLY after closing the output and
re-reading byte-for-byte identical contents, including the exact length. A provider
that cannot be re-read yields an unverified-export error, not false success.

Raw event retention remains four 128 KiB files plus last crash, seven days on
read/write. A pending export is separate, local and rejected after 24h when used;
it is replaced on the next preparation and removed on successful save or Clear.
No background expiration task is claimed. Externally saved/shared files remain
outside application Clear. Native crashes, ANRs, force-stop and sudden disk/process
failure are not guaranteed to produce a report. Existing missing logs cannot be
recovered by this change.

## Verification actually performed

- bash tests/run-answer-review-tests.sh: 24 scoped Kotlin/JVM checks. Compiles the
  production policy/scorer/journal/export helper with explicit minimal model doubles.
- node --test web/src/answer-review.test.js: 17 checks, including timeout, malformed
  verdicts, key disagreement, prompt boundaries and account-switch cancellation.
- Complete new MatKonkursViewModel compiled against explicit Android/Room/lifecycle
  API doubles; not Android SDK and not a Compose test.
- DiagnosticExportViewModel compiled/run with API doubles and real coroutines;
  queued picker callback, self-test and cancel exercised.
- Nine offline Chromium DOM checks with actual descriptive page controller/review
  code but mocked Firebase, generated questions, storage and base CSS. Mobile and
  desktop widths, error/retry, partial grading, restore and account isolation checked.
- Node and Bash syntax checks. Four native JUnit policy tests added for Gradle;
  they were NOT executed against the Android project in this environment.

Semantic AI verdicts in tests are fixtures. Live Gemini assessment, full Gradle
build, production Vite build, real ContentResolver/document-picker and on-phone
acceptance are not performed here. Run a NEW release dispatch on updated main,
then install over github-4 using the same persistent key. No uninstall needed.
Publish WWW with tools/firebase/publish-phone.sh, preserving local AI/App Check
settings. Confirm correct answers, wrong reasoning, no-network review and local
export/self-test before considering this repair accepted.
