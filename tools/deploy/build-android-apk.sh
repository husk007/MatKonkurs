#!/usr/bin/env bash
# MatKonkurs Android APK build on the OWNER's machine (mirrors .github/workflows/release-github.yml).
#
#   tools/deploy/build-android-apk.sh                 # app update for current users (default)
#   tools/deploy/build-android-apk.sh --play-release  # assembleRelease with the upload key (Google Play)
#
# Default mode builds the variant published on GitHub so far: signed with the persistent
# key ~/.android/debug.keystore, so it INSTALLS OVER the existing app and keeps its data.
# A build signed with any other key cannot update it (uninstalling deletes local history).
#
# Inputs (never commit them):
#   GOOGLE_SERVICES_JSON_FILE  path to app's google-services.json (project matkonkurs-wvxq)
#   ANDROID_KEYSTORE_FILE      path to the persistent debug keystore (default ~/.android/debug.keystore)
#   --play-release only: KEYSTORE_PATH (upload .jks), STORE_PASSWORD, KEY_PASSWORD
#   BUILD_RUN_ID (optional)    override the version source; default = latest GitHub run id + 100,
#                              or (private repo / no network) a clock-based id, see below
#   ANDROID_BUILD_TOOLS_BIN    dir with aapt + apksigner (default build-tools;36.0.0; Termux: $PREFIX/bin)
#   GRADLE_EXTRA_ARGS          extra Gradle arguments (Termux: aapt2 override, smaller heap)
#   SKIP_UNIT_TESTS=1          skip :app:testDebugUnitTest (only where test natives cannot load, e.g. Termux)
# Requirements: JDK 21, Gradle 9.3.1, ANDROID_HOME with platforms;android-36.1 and build-tools;36.0.0.
set -euo pipefail

MODE="${1:---update}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BT="${ANDROID_BUILD_TOOLS_BIN:-${ANDROID_HOME:-}/build-tools/36.0.0}"
read -r -a GRADLE_X <<<"${GRADLE_EXTRA_ARGS:-}"
die() { echo "build-android-apk: $*" >&2; exit 1; }
[[ "$MODE" == "--update" || "$MODE" == "--play-release" ]] || die "use no argument (update) or --play-release"

cd "$ROOT"
[[ -z "$(git status --porcelain)" ]] || die "working tree is not clean"
git fetch -q origin main
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || die "HEAD is not origin/main"
command -v java >/dev/null && java -version 2>&1 | grep -q '"21' || die "JDK 21 is required"
command -v gradle >/dev/null || die "Gradle 9.3.1 is required on PATH"
gradle --version | grep -q "Gradle 9.3.1" || die "Gradle 9.3.1 is required (found: $(gradle --version | grep ^Gradle))"
[[ -d "${ANDROID_HOME:-}/platforms/android-36.1" ]] || die "ANDROID_HOME must contain platforms;android-36.1"
[[ -x "$BT/apksigner" && -x "$BT/aapt" ]] || die "aapt/apksigner not found in $BT (build-tools;36.0.0 or ANDROID_BUILD_TOOLS_BIN)"

# Firebase config + signing key: same validation as CI; never generate or replace a key.
GS="${GOOGLE_SERVICES_JSON_FILE:-}"; [[ -f "$GS" ]] || die "set GOOGLE_SERVICES_JSON_FILE"
KS="${ANDROID_KEYSTORE_FILE:-$HOME/.android/debug.keystore}"
[[ -f "$KS" ]] || die "persistent signing key not found at $KS (Gradle would silently create a NEW one)"
if [[ -f "$HOME/.android/debug.keystore" ]] && ! cmp -s "$KS" "$HOME/.android/debug.keystore"; then
  die "$HOME/.android/debug.keystore differs from ANDROID_KEYSTORE_FILE; refusing to overwrite a key"
fi
GOOGLE_SERVICES_JSON="$(cat "$GS")" ANDROID_DEBUG_KEYSTORE_BASE64="$(base64 < "$KS" | tr -d '\n')" \
  python3 tools/firebase/restore-android-config.py
keytool -list -keystore "$HOME/.android/debug.keystore" -alias androiddebugkey -storepass android >/dev/null \
  || die "signing key is not a valid androiddebugkey keystore"

# Monotonic version above every published GitHub build (build.gradle.kts divides by 100).
RUN_ID="${BUILD_RUN_ID:-}"
if [[ -z "$RUN_ID" ]]; then
  if RUN_ID="$(curl -fsS 'https://api.github.com/repos/husk007/MatKonkurs-/actions/runs?per_page=1' 2>/dev/null \
      | python3 -c 'import json,sys;print(json.load(sys.stdin)["workflow_runs"][0]["id"])' 2>/dev/null)"; then
    RUN_ID=$((RUN_ID + 100))
  else
    # Private repo without a token: clock-based code, one step per minute since 2026-11-11 00:00 UTC,
    # above the last local build (430003330). Monotonic for every local/Termux build with this key.
    RUN_ID=$(( (430003330 + ($(date -u +%s) - 1794355200) / 60) * 100 ))
    echo "build-android-apk: GitHub API unavailable; clock-based versionCode $((RUN_ID / 100))"
  fi
fi
export GITHUB_RUN_ID="$RUN_ID" GITHUB_SHA="$(git rev-parse HEAD)"
CODE=$((RUN_ID / 100)); VERSION="1.0.${CODE}-${GITHUB_SHA:0:8}"

# Unit tests first (includes Room migration tests); then the APK.
if [[ "${SKIP_UNIT_TESTS:-}" == 1 ]]; then
  echo "build-android-apk: WARNING — unit tests skipped (SKIP_UNIT_TESTS=1); main is tested before merge"
else
  gradle --no-daemon --max-workers=2 "${GRADLE_X[@]}" :app:testDebugUnitTest
fi
if [[ "$MODE" == "--update" ]]; then
  gradle --no-daemon --max-workers=2 "${GRADLE_X[@]}" :app:assembleDebug
  APK=app/build/outputs/apk/debug/app-debug.apk
else
  [[ -f "${KEYSTORE_PATH:-}" && -n "${STORE_PASSWORD:-}" && -n "${KEY_PASSWORD:-}" ]] \
    || die "--play-release needs KEYSTORE_PATH, STORE_PASSWORD and KEY_PASSWORD"
  gradle --no-daemon --max-workers=2 "${GRADLE_X[@]}" :app:assembleRelease
  APK=app/build/outputs/apk/release/app-release.apk
fi

# Verify version and signature, then package with checksums.
# Capture first: with pipefail, `aapt | grep -q` fails on SIGPIPE when grep exits early.
BADGING="$("$BT/aapt" dump badging "$APK")"
grep -qF "versionName='${VERSION}'" <<<"$BADGING" || die "unexpected versionName"
grep -qF "versionCode='${CODE}'" <<<"$BADGING" || die "unexpected versionCode"
OUT="$ROOT/dist-android"; mkdir -p "$OUT"
SUFFIX=""; [[ "$MODE" == "--play-release" ]] && SUFFIX="-play"
NAME="MatKonkurs-${VERSION}${SUFFIX}.apk"
cp "$APK" "$OUT/$NAME"
"$BT/apksigner" verify --print-certs "$OUT/$NAME" | tee "$OUT/SIGNING_CERTIFICATE.txt"
(cd "$OUT" && sha256sum "$NAME" > SHA256SUMS.txt)
printf 'commit=%s\nversion_code=%s\nversion=%s\nmode=%s\n' "$GITHUB_SHA" "$CODE" "$VERSION" "$MODE" > "$OUT/BUILD_INFO.txt"
echo
echo "APK: $OUT/$NAME"
echo "Compare the SHA-256 certificate above with SIGNING_CERTIFICATE.txt of the last GitHub release:"
echo "it MUST be identical for the update to install over the existing app."
