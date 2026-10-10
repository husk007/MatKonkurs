#!/usr/bin/env bash
# Read a verified APK's certificate. Never signs, rebuilds or installs an APK.
set -Eeuo pipefail
umask 077
REPO='husk007/MatKonkurs-'
PROJECT='matkonkurs-wvxq'
APP='1:459702122337:android:f735dbf56ba08ceb6df720'
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REGISTER=false
APK=''
for arg in "$@"; do
  case "$arg" in
    --register) REGISTER=true ;;
    --*) echo "Nieznana opcja: $arg" >&2; exit 2 ;;
    *) if [[ -n "$APK" ]]; then echo 'Podaj tylko jeden plik APK.' >&2; exit 2; fi; APK="$arg" ;;
  esac
done
[[ -f "$SCRIPT_DIR/certificate-parser.cjs" ]] || { echo 'Pobierz tez tools/firebase/certificate-parser.cjs obok tego skryptu.' >&2; exit 1; }
if command -v pkg >/dev/null; then
  missing=()
  command -v apksigner >/dev/null || missing+=(apksigner)
  if [[ -z "$APK" || "$REGISTER" == true ]]; then command -v gh >/dev/null || missing+=(gh); fi
  if (( ${#missing[@]} )); then pkg install -y "${missing[@]}"; fi
fi
for tool in apksigner node; do command -v "$tool" >/dev/null || { echo "Brak: $tool" >&2; exit 1; }; done
if [[ -z "$APK" || "$REGISTER" == true ]]; then
  command -v gh >/dev/null || { echo 'Brak gh.' >&2; exit 1; }
  if ! gh auth status --hostname github.com >/dev/null 2>&1; then
    if command -v termux-open-url >/dev/null; then export GH_BROWSER=termux-open-url; fi
    gh auth login --hostname github.com --git-protocol https --web
  fi
fi
WORK="$(mktemp -d "$HOME/matkonkurs-cert.XXXXXXXX")"
trap 'rm -rf -- "$WORK"' EXIT
trap 'rc=$?; echo "Przerwano odczyt/rejestracje certyfikatu: wiersz $LINENO, kod $rc. WWW nie zostala zmieniona." >&2; exit "$rc"' ERR
SOURCE='Lokalny plik APK'
if [[ -z "$APK" ]]; then
  TAG="$(gh api "repos/$REPO/releases?per_page=30" --jq '[.[] | select(.draft == false) | select(any(.assets[]; .name == "MatKonkurs-github.apk"))][0].tag_name')"
  [[ -n "$TAG" && "$TAG" != null ]] || { echo 'Brak wydania z APK. Podaj sciezke do swojego pliku APK.' >&2; exit 1; }
  gh release download "$TAG" --repo "$REPO" --pattern MatKonkurs-github.apk --dir "$WORK"
  APK="$WORK/MatKonkurs-github.apk"
  SOURCE="Wydanie $TAG / MatKonkurs-github.apk"
fi
[[ -f "$APK" ]] || { echo 'Nie ma wskazanego pliku APK.' >&2; exit 1; }
echo "Badany APK: $SOURCE. Inne wydanie moze miec inny podpis."
# Keep the raw report even when parsing fails; never discard diagnostic evidence.
REPORT="$HOME/MatKonkurs-certyfikat.txt"
if apksigner verify --verbose --print-certs "$APK" > "$WORK/certificate.txt" 2>&1; then
  cp "$WORK/certificate.txt" "$REPORT"
else
  cp "$WORK/certificate.txt" "$REPORT"
  echo "Weryfikacja podpisu APK nie powiodla sie. Raport: $REPORT" >&2
  exit 1
fi
if ! node "$SCRIPT_DIR/certificate-parser.cjs" "$WORK/certificate.txt" "$WORK/hashes.json" > "$WORK/hashes.txt"; then
  echo "Raport zachowano: $REPORT. Nie wykonano zapisow w Firebase ani GitHub Secrets." >&2
  exit 1
fi
{
  echo "$SOURCE"
  cat "$WORK/hashes.txt"
} > "$HOME/MatKonkurs-SHA.txt"
cat "$HOME/MatKonkurs-SHA.txt"
echo 'Raport odciskow: ~/MatKonkurs-SHA.txt'
if [[ "$REGISTER" != true ]]; then
  echo 'Nic nie zmieniono w Firebase. --register doda odciski i zapisze konfiguracje Androida jako GOOGLE_SERVICES_JSON w GitHub.'
  exit 0
fi
CLI="$HOME/.matkonkurs-publikacja/cli/node_modules/firebase-tools/lib/bin/firebase.js"
[[ -f "$CLI" ]] || { echo 'Brak Firebase CLI z poprzedniej publikacji strony.' >&2; exit 1; }
fb() { node "$CLI" "$@"; }
fb login --no-localhost
# Validate the app before any registration, and refresh config after SHA changes.
validate_config() {
  node - "$1" <<'NODE'
const fs = require('node:fs'), data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (data.project_info?.project_id !== 'matkonkurs-wvxq' || !data.client?.some(x => x.client_info?.mobilesdk_app_id === '1:459702122337:android:f735dbf56ba08ceb6df720' && x.client_info?.android_client_info?.package_name === 'com.aistudio.matkonkurs.wvxq')) throw Error('Konfiguracja innego projektu, aplikacji lub pakietu.');
NODE
}
fb apps:sdkconfig ANDROID "$APP" --project "$PROJECT" --out "$WORK/before.json" --non-interactive
validate_config "$WORK/before.json"
fb apps:android:sha:list "$APP" --project "$PROJECT" --json > "$WORK/existing.json"
node - "$WORK/existing.json" "$WORK/hashes.json" > "$WORK/missing.txt" <<'NODE'
const fs = require('node:fs');
const listed = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (listed.status !== 'success' || !Array.isArray(listed.result)) throw Error('Nie udalo sie odczytac certyfikatow Firebase.');
const normalize = x => String(x).replace(/:/g, '').toUpperCase();
const present = new Set(listed.result.map(x => normalize(x.shaHash)));
for (const hash of Object.values(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')))) if (!present.has(normalize(hash))) console.log(hash);
NODE
while IFS= read -r hash; do
  if [[ -n "$hash" ]]; then fb apps:android:sha:create "$APP" "$hash" --project "$PROJECT" --non-interactive; fi
done < "$WORK/missing.txt"
fb apps:sdkconfig ANDROID "$APP" --project "$PROJECT" --out "$WORK/google-services.json" --non-interactive
validate_config "$WORK/google-services.json"
gh secret set GOOGLE_SERVICES_JSON --repo "$REPO" < "$WORK/google-services.json"
echo 'Odciski zarejestrowane. Aktualna konfiguracja Androida zapisana jako GOOGLE_SERVICES_JSON w GitHub.'
echo 'Nie zbudowano ani nie zainstalowano nowego APK. Nie zmieniono klucza podpisu, danych aplikacji, WWW ani regul Firebase.'
