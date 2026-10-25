#!/usr/bin/env bash
# Actual production journal and generation task runner; no Android UI/device claims.
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
BIN="$(dirname -- "$(command -v kotlinc)")"
COROUTINES="${COROUTINES_JAR:-$BIN/../lib/kotlinx-coroutines-core-jvm.jar}"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
kotlinc -cp "$COROUTINES" \
  "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticContext.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticJournal.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/LocalDiagnostics.kt" \
  "$ROOT/app/src/main/java/com/example/ui/viewmodel/GenerationTaskRunner.kt" \
  "$ROOT/tests/diagnostic-journal-test.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar:$COROUTINES" regression.Diagnostic_journal_testKt
