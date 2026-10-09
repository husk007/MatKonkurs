# Firebase, AI and Android signing recovery

2026-10-09. Implementation is partial; cloud activation and device evidence are manual gates. No paid-plan service is provisioned by this change.

## Database symptom

The screenshot's generic failed-precondition notice did not identify a definite root cause. The ownerUserId + payload.completedAt descending index is already declared. It may be absent/building in the deployed database, or the error may be unrelated to indexing. Do not make Firestore public to silence this message. Deploy the declared indexes, then use Settings > database and App Check diagnostics. The new reader falls back only for a recognized index-specific message, preserving the owner filter, pagination and local history. The UI now explains that an authenticated account can have no student profile and offers creation rather than showing a blank selector.

## Web AI activation

In Firebase Console select matkonkurs-wvxq, AI Services > AI Logic > Get started. Choose Gemini Developer API, not a billing-requiring provider unless the owner separately authorizes billing. Finish API setup. Register the existing web app with a production App Check provider, using the actual Hosting domains matkonkurs-wvxq.web.app and matkonkurs-wvxq.firebaseapp.com. Use a matching reCAPTCHA Enterprise or v3 integration; do not mix their keys. Provider secrets, if requested by Firebase setup, stay in the console. Only the public site key goes into the web environment.

The web SDK now uses getAI / GoogleAIBackend with gemini-3.8-flash, matching the existing Android model. The two-call quality gate is not a correctness guarantee. Full-length requests may use substantial model quota or fail validation; begin with five questions. No child name or account email is sent in generation/probe prompts. A PDF is sent only after explicit user confirmation and should not contain child data. Google service terms still govern processing; local-only metadata storage does not mean the PDF was never sent to Google.

On the phone, after the original publisher installed its CLI and environment:

```sh
bash tools/firebase/publish-phone.sh --ai
```

The script asks for provider and public site key, rebuilds current main, runs npm tests/build, and deploys only Firestore indexes and Hosting. It backs up the existing environment after successful deployment. Without --ai it preserves the current AI setting. It never deploys security rules or changes billing. Finish with the real connectivity test in Settings.

## Correct Android SHA values

SHA-1/SHA-256 in Firebase refer to the APK signing certificate, not SHA256SUMS.txt's file checksum. No certificate value has been guessed or obtained from an unrelated app. This session could read release logs but not the binary APK; therefore it did not independently extract the current certificate.

```sh
bash tools/firebase/android-certificate.sh
bash tools/firebase/android-certificate.sh --register
# To inspect exactly the APK installed on a device, supply its saved installer:
bash tools/firebase/android-certificate.sh /path/to/MatKonkurs.apk --register
```

Without a path, the script downloads the most recent repository release containing MatKonkurs-github.apk (including prereleases), verifies its signature and prints both certificate fingerprints. They apply to that specific APK, not necessarily an older installed build. With --register it idempotently adds missing fingerprints to Firebase app 1:459702122337:android:f735dbf56ba08ceb6df720, downloads the refreshed Android SDK config, validates project/package and writes the GOOGLE_SERVICES_JSON repository secret through the owner's gh session. It does not sign, install, uninstall or build an APK.

## Android release gate: preserve the signing key

The github-2 release job logged a missing google-services.json while still reporting a successful debug build. Its workflow did not restore a persistent debug keystore. Adding SHA values alone cannot add Firebase configuration to an already built APK.

The revised workflow is manual-only. It fails early without GOOGLE_SERVICES_JSON and ANDROID_DEBUG_KEYSTORE_BASE64, restores configuration and the deliberately supplied existing key, validates the debug key alias, builds, then attaches SIGNING_CERTIFICATE.txt separately from the APK file checksum. It does not generate or rotate a key. This change does not run Actions.

Use the EXISTING debug keystore that signed the desired app (androiddebugkey, standard Android debug password). On a machine that has that key:

```sh
base64 -w 0 /path/to/existing/debug.keystore | gh secret set ANDROID_DEBUG_KEYSTORE_BASE64 --repo husk007/MatKonkurs-
```

Do not upload a private keystore or password into chat. Do not substitute a different key without an explicit migration decision. A key from an ephemeral old runner may not be recoverable; the public certificate in an APK does not contain its private signing key. A different signature can prevent an in-place update. Do not uninstall an app containing Room data merely to make installation work.

Configured debug APKs use the App Check debug provider. Its installation-specific debug token must be registered using the project's existing App Check procedure; certificate SHA registration is not a substitute. Production builds require production attestation. Android AI generation/import code already exists, but its live requests were not verified here. Android authentication dependencies are still commented in the current app module: enabling providers in Firebase does NOT implement Android account login/history synchronization.

## Remaining roadmap work

WP-06 shared API, WP-07/08 trusted generation/scoring, WP-09/10/11 Android account/client/history, WP-17 real ranking publication, remaining WP-18A HTTPS and central import, tutor/diagrams/erasure. Client AI practice is an immediately useful path, not a replacement for these contracts or acceptance criteria.

## Official references checked

- https://firebase.google.com/docs/ai-logic/get-started
- https://firebase.google.com/docs/ai-logic/models
- https://firebase.google.com/docs/ai-logic/analyze-documents
- https://firebase.google.com/docs/app-check/android/debug-provider
- https://firebase.google.com/docs/auth/android/google-signin
- https://developer.android.com/tools/apksigner
- Firebase CLI source: apps-android-sha-create.ts, apps-android-sha-list.ts and apps-sdkconfig.ts.
