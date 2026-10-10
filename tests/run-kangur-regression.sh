#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf -- "$TMP"' EXIT
python3 "$ROOT/tests/kangur-fixture.py" "$TMP/Catalog.kt"
kotlinc "$ROOT/app/src/main/java/com/example/data/generator/KangurCore.kt" "$TMP/Catalog.kt" "$ROOT/tests/kangur-core-test.kt" -include-runtime -d "$TMP/tests.jar"
java -jar "$TMP/tests.jar"
java -jar "$TMP/tests.jar" --dump > "$TMP/parity.tsv"
node "$ROOT/tests/check-kangur-parity.mjs" "$TMP/parity.tsv"
node "$ROOT/tests/kangur-dump.mjs" | python3 "$ROOT/tests/check-kangur-math.py"
node --test "$ROOT/web/src/kangur-core.test.js"
