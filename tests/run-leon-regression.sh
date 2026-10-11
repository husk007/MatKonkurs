#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
TMP="$(mktemp -d)";trap 'rm -rf -- "$TMP"' EXIT
python3 "$ROOT/tests/leon-fixture.py" "$TMP/Catalog.kt"
kotlinc "$ROOT/app/src/main/java/com/example/data/generator/LeonCore.kt" "$TMP/Catalog.kt" "$ROOT/tests/leon-core-test.kt" -include-runtime -d "$TMP/test.jar"
java -jar "$TMP/test.jar"
java -jar "$TMP/test.jar" --dump > "$TMP/parity.tsv"
node "$ROOT/tests/check-leon-parity.mjs" "$TMP/parity.tsv"
node --test "$ROOT/web/src/leon-core.test.js"
