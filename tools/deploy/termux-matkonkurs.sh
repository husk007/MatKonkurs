#!/data/data/com.termux/files/usr/bin/bash
# MatKonkurs from a phone (Termux): build the Android APK and deploy the web app.
#
#   bash termux-matkonkurs.sh setup            # one time: JDK 21, Gradle 9.3.1, Android SDK,
#                                              #   Node, repo clone, Firebase login, configs
#   bash termux-matkonkurs.sh apk              # tests + signed APK -> Download/MatKonkurs/
#   bash termux-matkonkurs.sh web --preview    # web app to a 7-day preview channel
#   bash termux-matkonkurs.sh web --live       # web app to production (asks to type "deploy")
#   bash termux-matkonkurs.sh all [--preview|--live]   # apk, then web (default --live)
#
# Wraps tools/deploy/build-android-apk.sh and tools/deploy/termux-deploy-web.sh, so the same
# checks apply: clean main = origin/main, unit tests before the APK, verified version and
# signature, full web tests + build, Hosting only. Nothing here deploys rules or functions.
#
# Signing: the APK installs as an UPDATE only when signed with the same key as the installed
# app. Put that key at ~/.android/debug.keystore before `apk` (setup tells you how). The script
# never creates a key.
#
# Env: REPO_DIR (default ~/MatKonkurs-), MATKONKURS_HOME (default ~/.matkonkurs: SDK, Gradle,
# google-services.json), GRADLE_XMX (default 3g; lower it on phones with < 6 GB RAM),
# SKIP_UNIT_TESTS=1 (skip JVM unit tests when their native libraries cannot load on the phone).
set -euo pipefail

REPO_DIR="${REPO_DIR:-$HOME/MatKonkurs-}"
MK="${MATKONKURS_HOME:-$HOME/.matkonkurs}"
SDK="$MK/android-sdk"
GRADLE_VER=9.3.1
GRADLE_HOME_DIR="$MK/gradle-$GRADLE_VER"
CMDLINE_ZIP=commandlinetools-linux-13114758_latest.zip
GS_FILE="$MK/google-services.json"
PROJECT=matkonkurs-wvxq
PACKAGE=com.aistudio.matkonkurs.wvxq
FIREBASE_TOOLS="firebase-tools@15.34.1"
PREFIX="${PREFIX:-/data/data/com.termux/files/usr}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
die() { echo "termux-matkonkurs: $*" >&2; exit 1; }
say() { echo; echo "== $*"; }
[[ -d /data/data/com.termux ]] || echo "termux-matkonkurs: uwaga — to nie wygląda na Termux; kontynuuję."

java_env() {
  export JAVA_HOME="$PREFIX/lib/jvm/java-21-openjdk"
  export ANDROID_HOME="$SDK" ANDROID_SDK_ROOT="$SDK"
  export PATH="$JAVA_HOME/bin:$GRADLE_HOME_DIR/bin:$SDK/cmdline-tools/latest/bin:$PATH"
}

fetch_google_services() {
  # Android app config of the project, via the Firebase CLI (same login as the web deploy).
  local id
  id="$(npx --yes "$FIREBASE_TOOLS" apps:list ANDROID --project "$PROJECT" --json \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s.slice(s.indexOf("{")));
        const l=r.result||[];const a=l.find(x=>(x.packageName||x.package_name)===process.argv[1])||(l.length===1?l[0]:null);if(!a)process.exit(2);console.log(a.appId)})' "$PACKAGE")" \
    || die "nie znalazłem aplikacji Android $PACKAGE w projekcie $PROJECT"
  npx --yes "$FIREBASE_TOOLS" apps:sdkconfig ANDROID "$id" --project "$PROJECT" --out "$GS_FILE.tmp" >/dev/null
  mv "$GS_FILE.tmp" "$GS_FILE"; chmod 600 "$GS_FILE"
  echo "Zapisano $GS_FILE"
}

key_info() {
  keytool -list -v -keystore "$HOME/.android/debug.keystore" -alias androiddebugkey -storepass android 2>/dev/null \
    | grep -E 'SHA1:|SHA256:' || true
}

setup() {
  say "Pakiety Termux"
  pkg upgrade -y   # a partial upgrade breaks node (libicu) and Java
  pkg install -y git nodejs-lts openjdk-21 python aapt aapt2 apksigner unzip curl coreutils termux-api || \
    pkg install -y git nodejs-lts openjdk-21 python aapt aapt2 apksigner unzip curl coreutils
  java_env
  java -version 2>&1 | grep -q '"21' || die "JDK 21 nie działa (pkg install openjdk-21)"
  [[ -x "$PREFIX/bin/aapt2" ]] || die "brak aapt2 (pkg install aapt2)"

  say "Repozytorium"
  if [[ ! -d "$REPO_DIR/.git" ]]; then
    echo "Repozytorium prywatne: podaj login GitHub i token (PAT) jako hasło."
    git clone https://github.com/husk007/MatKonkurs-.git "$REPO_DIR"
  fi
  git -C "$REPO_DIR" config credential.helper store   # pull without retyping the token

  mkdir -p "$MK"
  say "Gradle $GRADLE_VER (Java, działa na ARM)"
  if [[ ! -x "$GRADLE_HOME_DIR/bin/gradle" ]]; then
    curl -fL -o "$MK/gradle.zip" "https://services.gradle.org/distributions/gradle-$GRADLE_VER-bin.zip"
    unzip -q -o "$MK/gradle.zip" -d "$MK" && rm "$MK/gradle.zip"
  fi

  say "Android SDK (platforms;android-36.1, build-tools;36.0.0)"
  if [[ ! -x "$SDK/cmdline-tools/latest/bin/sdkmanager" ]]; then
    curl -fL -o "$MK/cmdline.zip" "https://dl.google.com/android/repository/$CMDLINE_ZIP"
    rm -rf "$SDK/cmdline-tools" && mkdir -p "$SDK/cmdline-tools"
    unzip -q "$MK/cmdline.zip" -d "$SDK/cmdline-tools" && mv "$SDK/cmdline-tools/cmdline-tools" "$SDK/cmdline-tools/latest"
    rm "$MK/cmdline.zip"
  fi
  yes | sdkmanager --sdk_root="$SDK" --licenses >/dev/null || true
  sdkmanager --sdk_root="$SDK" "platforms;android-36.1" "build-tools;36.0.0"
  # build-tools binaries are x86-64; on the phone the ARM builds from Termux are used instead
  # (ANDROID_BUILD_TOOLS_BIN and android.aapt2FromMavenOverride in `apk`).

  say "Firebase (strona i konfiguracja Androida)"
  npx --yes "$FIREBASE_TOOLS" login --no-localhost
  node "$REPO_DIR/tools/deploy/firebase-web-config.mjs"
  fetch_google_services

  say "Klucz podpisu"
  termux-setup-storage 2>/dev/null || true
  if [[ -f "$HOME/.android/debug.keystore" ]]; then
    echo "Klucz jest: ~/.android/debug.keystore"; key_info
  else
    cat <<EOF
Brak klucza ~/.android/debug.keystore. Bez niego APK nie zainstaluje się jako aktualizacja.
Skopiuj plik debug.keystore (ten, którym podpisano zainstalowaną aplikację) do Download i wykonaj:
  mkdir -p ~/.android && cp ~/storage/downloads/debug.keystore ~/.android/ && chmod 600 ~/.android/debug.keystore
Odcisk SHA-1 musi się zgadzać z SIGNING_CERTIFICATE.txt zainstalowanej wersji.
EOF
  fi
  echo; echo "Gotowe. Teraz: bash $0 apk   |   bash $0 web --preview   |   bash $0 all"
}

update_repo() {
  [[ -d "$REPO_DIR/.git" ]] || die "brak repozytorium w $REPO_DIR — uruchom: bash $0 setup"
  cd "$REPO_DIR"
  git checkout -q main
  git pull -q --ff-only origin main
}

build_apk() {
  java_env
  command -v gradle >/dev/null || die "brak Gradle — uruchom: bash $0 setup"
  [[ -f "$GS_FILE" ]] || fetch_google_services
  [[ -f "$HOME/.android/debug.keystore" ]] || die "brak klucza ~/.android/debug.keystore (patrz: bash $0 setup)"
  update_repo
  termux-wake-lock 2>/dev/null || true
  trap 'termux-wake-unlock 2>/dev/null || true' EXIT
  say "Budowanie APK (testy + assembleDebug; na telefonie zwykle 20–60 min)"
  GOOGLE_SERVICES_JSON_FILE="$GS_FILE" \
  ANDROID_BUILD_TOOLS_BIN="$PREFIX/bin" \
  GRADLE_EXTRA_ARGS="-Pandroid.aapt2FromMavenOverride=$PREFIX/bin/aapt2 -Dorg.gradle.jvmargs=-Xmx${GRADLE_XMX:-3g} --no-configuration-cache" \
    bash tools/deploy/build-android-apk.sh || die "budowanie nie powiodło się. Jeśli padły tylko testy jednostkowe
  z błędem bibliotek natywnych (UnsatisfiedLinkError, sqlite, Robolectric) — Termux nie ma glibc — zbuduj bez
  testów (main jest testowany przed scaleniem):  SKIP_UNIT_TESTS=1 bash $0 apk"
  # The repo restore step leaves app/google-services.json (ignored by git); keep only our copy.
  local apk; apk="$(ls -t dist-android/MatKonkurs-*.apk | head -1)"
  if [[ -d "$HOME/storage/downloads" ]]; then
    mkdir -p "$HOME/storage/downloads/MatKonkurs"
    cp "$apk" dist-android/SIGNING_CERTIFICATE.txt dist-android/BUILD_INFO.txt "$HOME/storage/downloads/MatKonkurs/"
    echo "APK skopiowany do: Pobrane/MatKonkurs/$(basename "$apk")"
    termux-open "$HOME/storage/downloads/MatKonkurs/$(basename "$apk")" 2>/dev/null || true
  else
    echo "APK: $REPO_DIR/$apk (uruchom termux-setup-storage, by kopiować do Pobranych)"
  fi
}

deploy_web() {
  [[ "${1:-}" == "--preview" || "${1:-}" == "--live" ]] || die "użycie: bash $0 web --preview|--live"
  bash "$HERE/termux-deploy-web.sh" "$1"
}

case "${1:-}" in
  setup) setup ;;
  apk) build_apk ;;
  web) deploy_web "${2:-}" ;;
  all) mode="${2:---live}"; ( build_apk ); deploy_web "$mode" ;;
  *) die "użycie: bash $0 setup | apk | web --preview|--live | all [--preview|--live]" ;;
esac
