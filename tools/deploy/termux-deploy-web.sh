#!/data/data/com.termux/files/usr/bin/bash
# MatKonkurs WWW -> Firebase Hosting, run from Termux on an Android phone.
# Wraps tools/deploy/deploy-web.sh (same checks: clean main, full tests + build, hosting only).
#
#   bash termux-deploy-web.sh setup       # one time: packages, repo clone, Firebase login
#   bash termux-deploy-web.sh --preview   # 7-day preview channel (safe test)
#   bash termux-deploy-web.sh --live      # production (asks you to type "deploy")
#
# Env: REPO_DIR (default ~/MatKonkurs-), REPO_URL (default the GitHub repo over HTTPS).
set -euo pipefail

REPO_DIR="${REPO_DIR:-$HOME/MatKonkurs-}"
REPO_URL="${REPO_URL:-https://github.com/husk007/MatKonkurs-.git}"
FIREBASE_TOOLS="firebase-tools@15.34.1"
die() { echo "termux-deploy-web: $*" >&2; exit 1; }
[[ -d /data/data/com.termux ]] || echo "termux-deploy-web: uwaga — to nie wygląda na Termux; kontynuuję."

case "${1:-}" in
  setup)
    # Full upgrade first: a partial one leaves node linked against an old libicu
    # ("CANNOT LINK EXECUTABLE node: library libicui18n.so.NN not found").
    pkg upgrade -y
    pkg install -y nodejs-lts git
    node --version >/dev/null 2>&1 || { pkg reinstall -y libicu nodejs-lts; node --version >/dev/null 2>&1 || die "node nadal nie startuje"; }
    if [[ ! -d "$REPO_DIR/.git" ]]; then
      echo "Klonuję $REPO_URL do $REPO_DIR (repozytorium prywatne: podaj login GitHub i token jako hasło)."
      git clone "$REPO_URL" "$REPO_DIR"
    fi
    # Termux has no local browser callback: log in with a code pasted from the browser.
    npx --yes "$FIREBASE_TOOLS" login --no-localhost
    # Public web config (apiKey, authDomain, projectId, appId) is fetched automatically.
    node "$REPO_DIR/tools/deploy/firebase-web-config.mjs"
    echo "Gotowe. Teraz: bash $0 --preview   (a po sprawdzeniu: bash $0 --live)"
    ;;
  --preview|--live)
    command -v node >/dev/null || die "brak Node.js — uruchom najpierw: bash $0 setup"
    [[ -d "$REPO_DIR/.git" ]] || die "brak repozytorium w $REPO_DIR — uruchom: bash $0 setup"
    cd "$REPO_DIR"
    git checkout -q main
    git pull -q --ff-only origin main
    termux-wake-lock 2>/dev/null || true   # keep the phone awake during tests and build
    trap 'termux-wake-unlock 2>/dev/null || true' EXIT
    bash tools/deploy/deploy-web.sh "$1"
    ;;
  *) die "użycie: bash $0 setup | --preview | --live" ;;
esac
