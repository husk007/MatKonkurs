#!/usr/bin/env bash
# MatKonkurs WWW -> Firebase Hosting. Deploys ONLY hosting (never rules, indexes,
# storage rules or functions). Run from a trusted machine, on an explicit owner decision.
#
#   tools/deploy/deploy-web.sh --preview     # temporary channel (7 days), safe to test
#   tools/deploy/deploy-web.sh --live        # production site, asks for confirmation
#
# Requirements: Node >= 22, `firebase login` done once (npx firebase-tools@15.34.1 login),
# and web/.env.production.local with the public web config (see web/.env.example).
set -euo pipefail

FIREBASE_TOOLS="firebase-tools@15.34.1"
PROJECT="${FIREBASE_PROJECT:-matkonkurs-wvxq}"
MODE="${1:-}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT/web/.env.production.local"

die() { echo "deploy-web: $*" >&2; exit 1; }
[[ "$MODE" == "--preview" || "$MODE" == "--live" ]] || die "use --preview or --live"

# 1. Toolchain.
command -v node >/dev/null || die "Node.js is not installed"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)" || die "node does not start (on Termux run: pkg upgrade -y && pkg install -y nodejs-lts)"
[[ "$NODE_MAJOR" -ge 22 ]] || die "Node >= 22 is required"
command -v npm >/dev/null || die "npm is not installed"

# 2. Source state: deploy only a committed, pushed main.
cd "$ROOT"
[[ -z "$(git status --porcelain)" ]] || die "working tree is not clean; commit or stash first"
git fetch -q origin main
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || die "HEAD is not origin/main; run: git checkout main && git pull"

# 3. Public web config (these values are public client config, not secrets).
[[ -f "$ENV_FILE" ]] || die "missing web/.env.production.local (copy web/.env.example and fill it in)"
get() { sed -n "s/^$1=//p" "$ENV_FILE" | tail -1 | tr -d '"' ; }
for key in VITE_FIREBASE_API_KEY VITE_FIREBASE_AUTH_DOMAIN VITE_FIREBASE_PROJECT_ID VITE_FIREBASE_APP_ID; do
  [[ -n "$(get "$key")" ]] || die "$key is empty in web/.env.production.local (fill it with: node tools/deploy/firebase-web-config.mjs)"
done
# App Check is optional: without it offline practice works, App Check-protected cloud features stay off.
[[ -n "$(get VITE_APPCHECK_RECAPTCHA_SITE_KEY)" ]] || echo "deploy-web: uwaga — brak klucza App Check (VITE_APPCHECK_RECAPTCHA_SITE_KEY); funkcje chmurowe chronione App Check będą wyłączone."

[[ "$(get VITE_FIREBASE_PROJECT_ID)" == "$PROJECT" ]] || die "VITE_FIREBASE_PROJECT_ID does not match project $PROJECT"
# Server papers need deployed Callables (WP-08/15). Refuse to switch them on by accident.
if [[ "$(get VITE_SERVER_PAPERS_ENABLED)" == "true" && "${ALLOW_SERVER_PAPERS:-}" != "yes" ]]; then
  die "VITE_SERVER_PAPERS_ENABLED=true requires deployed Callables; set ALLOW_SERVER_PAPERS=yes to confirm"
fi

# 4. Clean install, lint + typecheck + tests + production build (fails closed).
(cd web && npm ci --no-audit --no-fund && npm run check:local)

# 5. Verify the build output.
for f in index.html sw.js manifest.webmanifest matkonkurs-icon.svg; do
  [[ -f web/dist/$f ]] || die "web/dist/$f missing from build"
done
if grep -rlE -- "-----BEGIN [A-Z ]*PRIVATE KEY-----|\"private_key\"" web/dist >/dev/null; then
  die "build output contains a private key; aborting"
fi

# 6. Deploy hosting only.
SHA="$(git rev-parse --short HEAD)"
if [[ "$MODE" == "--preview" ]]; then
  npx --yes "$FIREBASE_TOOLS" hosting:channel:deploy "preview-$SHA" --expires 7d --project "$PROJECT"
else
  read -r -p "Deploy commit $SHA to the LIVE site of $PROJECT? Type 'deploy' to continue: " answer
  [[ "$answer" == "deploy" ]] || die "cancelled"
  npx --yes "$FIREBASE_TOOLS" deploy --only hosting --project "$PROJECT" --message "web $SHA"
fi
echo "deploy-web: done ($MODE, commit $SHA)"
