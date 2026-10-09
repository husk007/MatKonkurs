#!/usr/bin/env bash
# Prints the signing certificate, NOT the file checksum. Never signs an APK.
set -Eeuo pipefail
umask 077
REPO='husk007/MatKonkurs-'
PROJECT='matkonkurs-wvxq'
APP='1:459702122337:android:f735dbf56ba08ceb6df720'
REGISTER=false
APK=''
for arg in "$@"; do
  case "$arg" in
    --register) REGISTER=true ;;
    --*) echo "Nieznana opcja: $arg" >&2; exit 2 ;;
    *) if [[ -n "$APK" ]]; then echo 'Podaj tylko jeden plik APK.' >&2; exit 2; fi; APK="$arg" ;;
  esac
done
if command -v pkg >/dev/null; then pkg install -y gh apksigner; fi
for tool in gh apksigner node; do command -v "$tool" >/dev/null || { echo "Brak: $tool" >&2; exit 1; }; done
if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  export GH_BROWSER=termux-open-url
  gh auth login --hostname github.com --git-protocol https --web
fi
WORK="$(mktemp -d "$HOME/matkonkurs-cert.XXXXXXXX")"
trap 'rm -rf -- "$WORK"' EXIT
if [[ -z "$APK" ]]; then
  TAG="$(gh api "repos/$REPO/releases?per_page=30" --jq '[.[] | select(.draft == false) | select(any(.assets[]; .name == "MatKonkurs-github.apk"))][0].tag_name')"
  [[ -n "$TAG" && "$TAG" != null ]] || { echo 'Brak wydania z APK. Podaj sciezke do swojego pliku APK.' >&2; exit 1; }
  gh release download "$TAG" --repo "$REPO" --pattern MatKonkurs-github.apk --dir "$WORK"
  APK="$WORK/MatKonkurs-github.apk"
  echo "Badane wydanie: $TAG. Odciski sa wlasciwe dla tego APK; inne wydanie moze miec inny podpis."
fi
[[ -f "$APK" ]] || { echo 'Nie ma wskazanego pliku APK.' >&2; exit 1; }
apksigner verify --print-certs "$APK" > "$WORK/certificate.txt"
if grep -q '^Signer #2 certificate' "$WORK/certificate.txt"; then
  echo 'APK ma kilku podpisujacych. Nie rejestruje automatycznie certyfikatu.' >&2; exit 1
fi
node - "$WORK/certificate.txt" "$WORK/hashes.json" <<'NODE'
const fs = require('node:fs');
const log = fs.readFileSync(process.argv[2], 'utf8'), hashes = {};
for (const kind of ['SHA-1', 'SHA-256']) {
  const match = log.match(new RegExp('^Signer #1 certificate ' + kind + ' digest: ([0-9a-fA-F:]+)$', 'm'));
  const raw = match?.[1].replace(/:/g, '').toUpperCase();
  if (!raw || raw.length !== (kind === 'SHA-1' ? 40 : 64)) throw Error('Brak poprawnego odcisku ' + kind);
  hashes[kind] = raw.match(/../g).join(':');
}
fs.writeFileSync(process.argv[3], JSON.stringify(hashes));
for (const [name, value] of Object.entries(hashes)) console.log(name + ': ' + value);
NODE
cp "$WORK/certificate.txt" "$HOME/MatKonkurs-SHA.txt"
echo 'Raport zapisano: ~/MatKonkurs-SHA.txt'
if [[ "$REGISTER" != true ]]; then
  echo 'Nic nie zmieniono w Firebase. Opcja --register doda odciski i zapisze aktualna konfiguracje Androida w sekrecie GitHuba GOOGLE_SERVICES_JSON.'
  exit 0
fi
CLI="$HOME/.matkonkurs-publikacja/cli/node_modules/firebase-tools/lib/bin/firebase.js"
[[ -f "$CLI" ]] || { echo 'Najpierw uruchom skrypt publikacji strony, aby zainstalowac Firebase CLI.' >&2; exit 1; }
fb() { node "$CLI" "$@"; }
fb login --no-localhost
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
  [[ -n "$hash" ]] && fb apps:android:sha:create "$APP" "$hash" --project "$PROJECT" --non-interactive
done < "$WORK/missing.txt"
fb apps:sdkconfig ANDROID "$APP" --project "$PROJECT" --out "$WORK/google-services.json" --non-interactive
node - "$WORK/google-services.json" <<'NODE'
const fs = require('node:fs'), data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (data.project_info?.project_id !== 'matkonkurs-wvxq' || !data.client?.some(x => x.client_info?.android_client_info?.package_name === 'com.aistudio.matkonkurs.wvxq')) throw Error('Konfiguracja innego projektu lub pakietu.');
NODE
gh secret set GOOGLE_SERVICES_JSON --repo "$REPO" < "$WORK/google-services.json"
echo 'Odciski dodane. Aktualna konfiguracja Firebase zapisana jako GOOGLE_SERVICES_JSON w GitHubie.'
echo 'Nie zbudowano nowego APK ani nie zmieniono podpisu. Nowe wydania wymagaja stalego klucza podpisu. Zachowaj istniejacy keystore; nie odinstalowuj aplikacji z danymi.'
