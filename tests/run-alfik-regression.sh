#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
for TOOL in python3 node kotlinc java; do command -v "$TOOL" >/dev/null || { echo "Missing $TOOL" >&2; exit 2; }; done
WORK="$(mktemp -d)"
trap 'rm -rf -- "$WORK"' EXIT
python3 "$ROOT/tests/alfik-fixture.py" "$WORK/TestAlfikCatalog.kt"
kotlinc "$ROOT/app/src/main/java/com/example/data/generator/AlfikCore.kt" "$WORK/TestAlfikCatalog.kt" "$ROOT/tests/alfik-contract.kt" -include-runtime -d "$WORK/tests.jar"
java -cp "$WORK/tests.jar" regression.Alfik_contractKt "$WORK/jvm.tsv"
node "$ROOT/tests/alfik-parity.mjs" "$WORK/jvm.tsv" "$WORK/maths.jsonl"
python3 "$ROOT/tests/check-alfik-math.py" "$WORK/maths.jsonl"
node --test "$ROOT/web/src/alfik-core.test.js"
