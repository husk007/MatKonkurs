#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
kotlinc "$ROOT/tests/generation-stubs/Models.kt" "$ROOT/tests/generation-stubs/Dependencies.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/GenerationDiversity.kt" \
 "$ROOT/app/src/main/java/com/example/diagnostics/DiagnosticContext.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/GenerationQuality.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/PuchaczQuestions.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/OfflineQuestionBank.kt" \
 "$ROOT/tests/puchacz-diversity-regression.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar" regression.Puchacz_diversity_regressionKt "$WORK/samples.tsv"
python3 "$ROOT/tests/check-puchacz-math.py" "$WORK/samples.tsv"
if [[ $# -gt 0 ]]; then cp "$WORK/samples.tsv" "$1"; fi
