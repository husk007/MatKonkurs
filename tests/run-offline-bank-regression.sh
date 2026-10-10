#!/usr/bin/env bash
# Compile the COMPLETE production OfflineQuestionBank, not a copied when snippet.
# Profile/model/generator doubles keep this check independent of Android/Gradle.
# This supplements, and never replaces, :app:assembleDebug / Android unit tests.
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
command -v kotlinc >/dev/null
command -v java >/dev/null
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
kotlinc \
  "$ROOT/tests/offline-bank-stubs/Model.kt" \
  "$ROOT/tests/offline-bank-stubs/Dependencies.kt" \
  "$ROOT/app/src/main/java/com/example/data/generator/OfflineQuestionBank.kt" \
  "$ROOT/tests/offline-bank-regression.kt" \
  -include-runtime -d "$WORK/offline-bank-tests.jar"
java -cp "$WORK/offline-bank-tests.jar" regression.Offline_bank_regressionKt
