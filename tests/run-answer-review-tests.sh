#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
kotlinc "$ROOT/tests/review-stubs/Models.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/AnswerReviewPolicy.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/DeterministicScorer.kt" \
 "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticContext.kt" \
  "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticJournal.kt" \
 "$ROOT/app/src/main/java/com/example/diagnostics/VerifiedLogExport.kt" \
 "$ROOT/tests/answer-review-regression.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar" regression.Answer_review_regressionKt
