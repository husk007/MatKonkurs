#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf -- "$TMP"' EXIT
python3 "$ROOT/tests/kangur-fixture.py" "$TMP/Catalog.kt"
kotlinc "$ROOT/app/src/main/java/com/example/data/generator/KangurCore.kt" "$ROOT/app/src/main/java/com/example/data/generator/KangurQuestions.kt" "$ROOT/app/src/main/java/com/example/data/generator/OfflineQuestionBank.kt" "$ROOT/tests/kangur-stubs/Models.kt" "$ROOT/tests/kangur-stubs/Dependencies.kt" "$TMP/Catalog.kt" "$ROOT/tests/kangur-adapter-test.kt" -include-runtime -d "$TMP/test.jar" 2> "$TMP/compile.txt" || { cat "$TMP/compile.txt"; exit 1; }
java -jar "$TMP/test.jar"
