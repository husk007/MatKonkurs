# Android generation and certificate recovery - 2026-10-09

## Observed, not inferred

The owner's Termux log reports 40 passing web tests, a successful Vite build and successful Hosting/index deployment of 61dddc7. The later certificate parser failed before SHA registration or GOOGLE_SERVICES_JSON refresh. Website publication does not have to be repeated to recover this step.

The recording shows Alfik, grade 3, five-question quick training. The generation screen reports fallback to the offline bank immediately before Android returns to the launcher. No device exception/logcat was supplied: the exact exception on this installation is not yet proven.

## Confirmed source defects and repair

`QuestionBuilder` rejects duplicate semantic answer options. Alfik A1 can produce such a collision: height 11, daily climb 3 and nightly slide 1 yield day 5; both the first and second distractors are day 6. Previously `OfflineQuestionBank` did not catch this expected rejection, and exceptions from fallback escaped an unguarded ViewModel coroutine.

The builder still rejects the invalid candidate. The bank retries only the typed quality rejection within a finite attempt budget, keeping the selected contest family and scoring rules. Duplicate prompts are not admitted with an appended variant label. Exhaustion is explicit, not an incomplete paper presented as complete. This is not a full audit of every offline question's mathematical correctness or within-sheet mechanism diversity.

All four ViewModel generation entry points now use a common guarded task owner. It handles ordinary generation failures, preserves cancellation, clears busy state, invalidates stale progress/results when switching to offline or navigating away, and moves explicit offline computation off the main thread. Failure returns to the home screen with a message; saved history and reference data are untouched. The elapsed-time indicator no longer invents pipeline steps from a timer.

The old certificate parser required exactly `Signer #1`. Recent AOSP apksigner also emits SDK-range signer labels. The new parser accepts both formats and CRLF/whitespace, validates complete SHA-1/SHA-256 pairs, ignores public-key/Source Stamp digests, and refuses ambiguous multiple certificates or rotation. The actual raw report from the owner's failed invocation was not retained by the old script, so its exact formatting is not proven.

## Phone certificate recovery

Download both `tools/firebase/android-certificate.sh` and `tools/firebase/certificate-parser.cjs` to the same directory. Run:

```bash
bash android-certificate.sh --register
```

A local APK may be supplied instead. Without `--register` the script only reads the certificate. Verification must succeed before parsing. The raw report is kept in `~/MatKonkurs-certyfikat.txt`, including on parsing failure; normalized fingerprints are written to `~/MatKonkurs-SHA.txt`. With registration enabled, the expected Firebase project/app/package are checked before adding only missing fingerprints. The refreshed SDK configuration is saved in the existing GitHub secret GOOGLE_SERVICES_JSON. No keys are generated or rotated, no APK installed/rebuilt, no app data removed, no Hosting or database rules deployed.

Fingerprint registration is not an application update, Firebase AI activation or App Check debug-token registration. The currently installed APK needs a new build to contain the Android fix. Preserve the original signing key and local data; do not uninstall as a shortcut. Existing release signing/configuration gates remain.

## Evidence and limits

Executed locally:

```bash
node --test tests/certificate-parser.test.cjs
python3 tests/certificate-script.test.py
bash tests/run-generation-regression.sh
bash -n tools/firebase/android-certificate.sh
```

Results: 14 parser cases, 6 shell integration cases and 12 scoped Kotlin/JVM cases passed. Shell cases use fake apksigner/Firebase/gh and synthetic digests, never live credentials or cloud writes. JVM checks compile the production builder, quality gate, sampler and task owner with coroutines; only the minimal model types are test stubs. They exercise the exact duplicate distractor fixture, bounded retry/exhaustion, answer identity, cancellation, failure cleanup and suppression of superseded delivery. They do not compile the Android ViewModel/Compose/Room integration or generate an APK.

No Android SDK, adb target or Gradle was available in this environment. Full `testDebugUnitTest`, `assembleDebug`, real Alfik generation, print-preview navigation, switching to offline, backing out during generation, and on-device logcat confirmation remain release checks. No Actions run, production Firebase write, live SHA extraction or new release was performed during this fix.
