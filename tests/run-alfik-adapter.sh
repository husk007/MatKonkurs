#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
python3 "$ROOT/tests/alfik-fixture.py" "$WORK/TestAlfikCatalog.kt"
kotlinc "$WORK/TestAlfikCatalog.kt" "$ROOT/tests/alfik-adapter-stubs/Models.kt" "$ROOT/tests/alfik-adapter-stubs/Dependencies.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/AlfikCore.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/AlfikVisualFactory.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/AlfikQuestions.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/GenerationDiversity.kt" \
 "$ROOT/app/src/main/java/com/example/data/generator/OfflineQuestionBank.kt" \
 "$ROOT/tests/alfik-adapter-contract.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar" regression.Alfik_adapter_contractKt