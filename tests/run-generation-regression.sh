#!/usr/bin/env bash
# Scoped JVM tests, not an APK build. Requires Kotlin and its bundled coroutines jar.
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
# Compile the previously omitted production bank before the helper-level tests.
bash "$ROOT/tests/run-offline-bank-regression.sh"
KOTLIN_BIN="$(dirname -- "$(command -v kotlinc)")"
COROUTINES="${COROUTINES_JAR:-$KOTLIN_BIN/../lib/kotlinx-coroutines-core-jvm.jar}"
test -f "$COROUTINES"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
kotlinc -cp "$COROUTINES" \
  "$ROOT/tests/jvm-stubs/QuestionModel.kt" \
  "$ROOT/app/src/main/java/com/example/data/generator/GeneratedQuestionQuality.kt" \
  "$ROOT/app/src/main/java/com/example/data/generator/QuestionBuilder.kt" \
  "$ROOT/app/src/main/java/com/example/data/generator/QuestionCandidateSampler.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticContext.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticJournal.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/LocalDiagnostics.kt" \
  "$ROOT/app/src/main/java/com/example/ui/viewmodel/GenerationTaskRunner.kt" \
  "$ROOT/tests/android-generation-regression.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar:$COROUTINES" regression.Android_generation_regressionKt
