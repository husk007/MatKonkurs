# Android local diagnostics (2026-10-09)

Status: implemented in source; signed APK build and real-device acceptance remain MANUAL.

## User flow

Open Settings -> Dziennik bledow i odciski SHA. Logging starts automatically in
Application.onCreate before Firebase initialization, without a Google account,
Firebase configuration, storage permission, ADB or a computer.

The diagnostic screen provides Save .txt (system document picker), Share (Android
chooser), Clear local logs (confirmation) and Show SHA-1/SHA-256 of the currently
installed signing certificate. Saving/sharing requires confirmation. Clearing
logs never clears Room, pupil history, preferences or Firebase. Files already
saved outside the app or sent to another app are outside this clear operation.

After a crash, reopen the app and export the report before clearing it. The crash
handler writes synchronously and delegates the original exception to Android;
it never pretends that a crashed app recovered. Native crashes, ANRs, force-stop,
sudden OS termination and disk/storage failure are not guaranteed to be captured.
The journal is not a system-wide logcat collector and cannot recover older crashes.

## Data boundary

Fixed event enum only: application/Firebase/App Check initialization, selected
screen, generation start/finish/cancel/error and pipeline stage/offline fallback,
reference-sync and import state. Handled generation failures and uncaught
exceptions include bounded exception types, source classes/methods/lines and
cause chains. Reference-import/sync observers record state only, not provider
exception details. Exception messages, toString, suppressed exceptions, thread
names, free-form UI messages, URLs, pupil names/IDs, answers and tokens are not
copied. No remote logging SDK, upload, secret or Firebase rule change is added.

Export headers contain the CURRENT app version/build type, Android API level,
manufacturer/model and public certificate fingerprints. The header explicitly
notes that old events can precede an update. No serial number, Android ID or
hardware identifier is collected. Review the report before voluntarily sharing.

## Storage/lifecycle

Raw files: noBackupFilesDir/diagnostics (private; outside Android Auto Backup).
Four rotating event logs, each at most 128 KiB, plus one bounded last-crash file.
Files older than seven days are purged on the next journal read/write, not by a
background scheduler. Normal writes use one worker and a 64-entry queue; dropped
or failed writes are counted in the export. Fatal capture uses a separate crash
record, flush/fsync and rename before passing through to the existing handler.
Full disk still cannot guarantee persistence.

Sharing uses cacheDir/diagnostic-exports and a non-exported FileProvider exposing
ONLY that directory, with temporary READ access. Old share snapshots/grants are
removed at the next share or Clear; they are not part of the seven-day raw-log
policy. Cache snapshots and user-selected external copies are separate from raw
logs. No general external-storage or READ_LOGS permission is introduced.

## Manual SHA route (no automatic cloud writes)

The owner reports the PR #22 parser still rejected the verified github-2 report.
No raw report was supplied in that message, so do not guess its format or invent
fingerprints. The previous script retained it at ~/MatKonkurs-certyfikat.txt:

```bash
cat "$HOME/MatKonkurs-certyfikat.txt"
```

Read the SIGNER CERTIFICATE SHA-1/SHA-256 lines, not a public-key, Source Stamp or
APK file hash. For ambiguous or absent lines inspect the complete report. Manual
registration is sufficient: Firebase project settings -> Android app
com.aistudio.matkonkurs.wvxq -> Add fingerprint (each hash) -> download refreshed
google-services.json. Keep the existing signing key; generating a new key is not
a way to repair a parser. An APK certificate is not the private signing key.
New builds still require the actual existing keystore and Firebase configuration.

## Evidence

- bash tests/run-diagnostic-tests.sh: 15 production Kotlin/JVM checks passed.
- python3 tests/diagnostic-boundaries.test.py: 6 source/XML boundary checks passed.
- Existing generation-test compile script updated to include the two pure JVM
  diagnostic sources; shell syntax checked.
- No full Gradle build, Compose device test, real share/picker test, real signing
  fingerprint comparison, crash on device or Firebase write was performed.

Device acceptance after a correctly signed build: export/save/share, back from
subpage to settings, cancel picker, cancel clear, clear logs and check history,
compare displayed fingerprints with apksigner, induce a controlled failure in a
TEST build (no crash button in production), relaunch and export, verify messages
with injected fake secrets never occur in the report.
