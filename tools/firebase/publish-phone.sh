#!/usr/bin/env bash
# Rebuilds current main; deploys indexes + Hosting only, never security rules.
set -Eeuo pipefail
umask 077
PROJECT='matkonkurs-wvxq'
REPO='husk007/MatKonkurs-'
BASE="$HOME/.matkonkurs-publikacja"
CLI="$BASE/cli/node_modules/firebase-tools/lib/bin/firebase.js"
ENVFILE="$BASE/web.env"
[[ -f "$CLI" && -f "$ENVFILE" ]] || { echo 'Najpierw uruchom poprzedni skrypt publikacji MatKonkurs.' >&2; exit 1; }
[[ "${1:-}" == '' || "${1:-}" == '--ai' ]] || { echo 'Uzycie: bash publish-phone.sh [--ai]' >&2; exit 2; }
command -v gh >/dev/null
command -v node >/dev/null
fb() { node "$CLI" "$@"; }
WORK="$(mktemp -d "$BASE/update.XXXXXXXX")"
trap 'rm -rf -- "$WORK"; termux-wake-unlock >/dev/null 2>&1 || true' EXIT
trap 'rc=$?; echo "Przerwano: wiersz $LINENO, kod $rc. Nie obchodz bledu przez --force ani otwieranie regul." >&2; exit "$rc"' ERR
termux-wake-lock >/dev/null 2>&1 || true
cp "$ENVFILE" "$WORK/web.env"
if [[ "${1:-}" == '--ai' ]]; then
  echo 'Najpierw wlacz Firebase AI Logic / Gemini Developer API i zarejestruj WWW w App Check.'
  echo 'Nie wprowadzaj klucza Gemini ani klucza prywatnego. Potrzebny publiczny klucz witryny reCAPTCHA.'
  read -r -p 'Rodzaj reCAPTCHA [enterprise/v3]: ' PROVIDER < /dev/tty
  [[ "$PROVIDER" == 'enterprise' || "$PROVIDER" == 'v3' ]] || { echo 'Wybierz enterprise lub v3.' >&2; exit 2; }
  read -r -p 'Publiczny klucz witryny reCAPTCHA: ' SITE_KEY < /dev/tty
  [[ "$SITE_KEY" =~ ^[A-Za-z0-9_-]{20,150}$ ]] || { echo 'Nieprawidlowy format klucza witryny.' >&2; exit 2; }
  node - "$WORK/web.env" "$PROVIDER" "$SITE_KEY" <<'NODE'
const fs = require('node:fs'), path = process.argv[2];
const updates = { VITE_FIREBASE_AI_ENABLED: 'true', VITE_APPCHECK_PROVIDER: process.argv[3], VITE_APPCHECK_RECAPTCHA_SITE_KEY: process.argv[4] };
const lines = fs.readFileSync(path, 'utf8').split(/\r?\n/).filter(line => !Object.keys(updates).some(key => line.startsWith(key + '=')));
fs.writeFileSync(path, lines.join('\n').trimEnd() + '\n' + Object.entries(updates).map(([k, v]) => k + '=' + v).join('\n') + '\n');
NODE
fi
set -a
source "$WORK/web.env"
set +a
[[ "$VITE_FIREBASE_PROJECT_ID" == "$PROJECT" ]] || { echo 'Konfiguracja dotyczy innego projektu.' >&2; exit 1; }
gh auth status --hostname github.com >/dev/null
REV="$(gh api "repos/$REPO/commits/main" --jq '.sha')"
[[ "$REV" =~ ^[0-9a-f]{40}$ ]]
echo "Publikowana wersja: $REV"
gh api "repos/$REPO/tarball/$REV" > "$WORK/source.tar.gz"
mkdir "$WORK/app"
tar -xzf "$WORK/source.tar.gz" -C "$WORK/app" --strip-components=1
cp "$WORK/web.env" "$WORK/app/web/.env.local"
(cd "$WORK/app/web" && npm ci --include=dev --include=optional --no-audit --no-fund && npm test && npm run build)
test -s "$WORK/app/web/dist/index.html"
cat > "$WORK/firebase.phone.json" <<'JSON'
{
  "firestore": {"indexes": "app/firestore.indexes.json"},
  "hosting": {
    "site": "matkonkurs-wvxq", "public": "app/web/dist",
    "ignore": ["**/.*", "**/node_modules/**"],
    "rewrites": [{"source": "**", "destination": "/index.html"}],
    "headers": [{"source": "**", "headers": [{"key": "Cache-Control", "value": "no-cache"}]}]
  }
}
JSON
fb login --no-localhost
(cd "$WORK" && fb deploy --only firestore:indexes,hosting --project "$PROJECT" --config firebase.phone.json --non-interactive)
cp "$ENVFILE" "$ENVFILE.backup.$(date +%Y%m%d%H%M%S)"
cp "$WORK/web.env" "$ENVFILE"
echo 'Opublikowano: https://matkonkurs-wvxq.web.app'
echo 'Odswiez strone. Ustawienia -> Sprawdz baze i App Check / Sprawdz polaczenie AI.'
echo 'Budowa indeksu moze potrwac. Nie zmieniono regul bezpieczenstwa, planu Firebase ani danych uczniow.'
termux-open-url 'https://matkonkurs-wvxq.web.app' >/dev/null 2>&1 || true
