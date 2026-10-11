#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
python tests/check-omj-math.py
cd web
node --test src/omj-core.test.js src/omj-integration.test.js src/omj-answer-review.test.js src/source-profile.test.js src/ai-core.test.js src/questions.test.js src/regression.test.js
