#!/usr/bin/env bash
set -euo pipefail
node --test web/src/olimpus-core.test.js web/src/olimpus-integration.test.js web/src/questions.test.js web/src/regression.test.js web/src/source-profile.test.js web/src/ai-core.test.js
python3 tests/check-olimpus-math.py shared/generation/olimpus.v1.json
