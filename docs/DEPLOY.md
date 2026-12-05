# Wdrożenie: strona WWW i APK Androida

Oba skrypty uruchamia **właściciel** na zaufanym komputerze z czystym `main`. Żaden nie wdraża reguł
Firestore/Storage, indeksów ani Cloud Functions.

## Strona WWW → Firebase Hosting (`tools/deploy/deploy-web.sh`)

Jednorazowo:
1. Node.js ≥ 22. Zaloguj się: `npx firebase-tools@15.34.1 login`.
2. W konsoli Firebase projektu `matkonkurs-wvxq` włącz Hosting.
3. Skopiuj `web/.env.example` do `web/.env.production.local` i uzupełnij publiczną konfigurację aplikacji
   WWW (Ustawienia projektu → Twoje aplikacje → Web) oraz klucz reCAPTCHA Enterprise dla App Check.
   Plik jest w `.gitignore`. Zostaw `VITE_SERVER_PAPERS_ENABLED` puste, dopóki Callable nie są wdrożone.
4. W App Check dodaj domenę Hostingu (`matkonkurs-wvxq.web.app`) do klucza reCAPTCHA, a w Authentication →
   Settings → Authorized domains — domenę strony.

Wdrożenie:
```bash
git checkout main && git pull
tools/deploy/deploy-web.sh --preview   # kanał podglądu na 7 dni; adres wypisze CLI
tools/deploy/deploy-web.sh --live      # produkcja; wymaga wpisania "deploy"
```
Skrypt sprawdza czysty `main` = `origin/main`, kompletną konfigurację i zgodność projektu, robi `npm ci`,
`npm run check:local` (lint, typecheck, testy, build) oraz kontrolę `web/dist`, a potem wdraża tylko
`hosting`. Konfiguracja Hostingu w `firebase.json`: SPA rewrite, `no-cache` dla HTML/`sw.js`/manifestu,
długi cache dla haszowanych `/assets/**`, nagłówki `nosniff`, `Referrer-Policy`, `X-Frame-Options`.
Wycofanie: Firebase Console → Hosting → historia wydań → „Rollback”.

### Z telefonu: Termux (`tools/deploy/termux-deploy-web.sh`)

Jednorazowo (Termux z F-Droid/GitHub):
```bash
pkg upgrade -y && pkg install -y git && git clone https://github.com/husk007/MatKonkurs-.git ~/MatKonkurs-
bash ~/MatKonkurs-/tools/deploy/termux-deploy-web.sh setup   # Node LTS, firebase login --no-localhost, konfiguracja
```
`setup` sam pobiera publiczną konfigurację aplikacji Web (`tools/deploy/firebase-web-config.mjs`,
także na komputerze) i tworzy aplikację Web w projekcie, jeśli jej nie ma. Klucz App Check jest opcjonalny.
Błąd `CANNOT LINK EXECUTABLE "node": library "libicui18n.so.NN" not found` oznacza niepełną aktualizację
Termuxa: `pkg upgrade -y && pkg install -y nodejs-lts`.
Wdrożenie: `bash ~/MatKonkurs-/tools/deploy/termux-deploy-web.sh --preview`, potem `--live`.
Skrypt robi `git pull` na `main`, trzyma telefon wybudzony (`termux-wake-lock`) i uruchamia
`deploy-web.sh` z tymi samymi kontrolami (czysty `main`, pełne testy i build, tylko Hosting).
Repozytorium jest prywatne: przy klonowaniu podaj login GitHub i token (PAT) jako hasło.

## Telefon: APK + strona jednym skryptem (`tools/deploy/termux-matkonkurs.sh`)

Jednorazowo w Termuxie (ok. 2–3 GB miejsca: JDK 21, Gradle 9.3.1, Android SDK, cache Gradle):
```bash
pkg upgrade -y && pkg install -y git
git clone https://github.com/husk007/MatKonkurs-.git ~/MatKonkurs-      # login GitHub + token (PAT)
bash ~/MatKonkurs-/tools/deploy/termux-matkonkurs.sh setup
```
`setup` instaluje `openjdk-21`, `aapt`, `aapt2`, `apksigner`, Node LTS i Pythona, pobiera Gradle 9.3.1 i Android SDK
(`platforms;android-36.1`, `build-tools;36.0.0`) do `~/.matkonkurs`, loguje do Firebase (kod z przeglądarki),
zapisuje konfigurację WWW i pobiera `google-services.json` aplikacji Android przez Firebase CLI. Klucz podpisu
trzeba skopiować samemu do `~/.android/debug.keystore` — ten sam, którym podpisano zainstalowaną aplikację.

Użycie:
```bash
bash ~/MatKonkurs-/tools/deploy/termux-matkonkurs.sh apk            # APK -> Pobrane/MatKonkurs/
bash ~/MatKonkurs-/tools/deploy/termux-matkonkurs.sh web --preview  # strona: podgląd
bash ~/MatKonkurs-/tools/deploy/termux-matkonkurs.sh all            # APK, potem strona na produkcję
```
Skrypt wywołuje `build-android-apk.sh` z narzędziami ARM z Termuxa (`ANDROID_BUILD_TOOLS_BIN`,
`android.aapt2FromMavenOverride`), bo `build-tools` z SDK są tylko na x86-64. `versionCode` lokalnych
buildów (telefon i komputer) liczony jest z zegara (rośnie co minutę, od 437000000), więc każda kolejna
kompilacja tym samym kluczem instaluje się jako aktualizacja. `GRADLE_XMX=2g` zmniejsza pamięć Gradle. Testy jednostkowe Androida używają
bibliotek natywnych dla glibc, których Termux nie ma; jeśli padają z `UnsatisfiedLinkError`, użyj
`SKIP_UNIT_TESTS=1 bash … apk` (`main` jest testowany przed scaleniem). Budowanie na telefonie nie zostało
jeszcze sprawdzone na urządzeniu — gdy zawiedzie, APK można zbudować w sesji Claude Code.

## APK Androida (`tools/deploy/build-android-apk.sh`)

Ścieżka zalecana, gdy działa GitHub Actions: workflow **release - GitHub** (ręcznie w zakładce Actions)
— używa sekretów repozytorium. Gdy limit Actions jest wyczerpany, zbuduj lokalnie:

Wymagania: JDK 21, Gradle 9.3.1, Android SDK (`platforms;android-36.1`, `build-tools;36.0.0`,
`ANDROID_HOME`), `google-services.json` aplikacji i **ten sam trwały klucz podpisu** co w sekrecie
`ANDROID_DEBUG_KEYSTORE_BASE64` (zdekoduj: `base64 -d > ~/.android/debug.keystore`).

```bash
GOOGLE_SERVICES_JSON_FILE=~/secrets/google-services.json tools/deploy/build-android-apk.sh
```
Skrypt odmawia, gdy brakuje klucza (Gradle utworzyłby nowy, a takiej APK nie da się zainstalować jako
aktualizacji), uruchamia `testDebugUnitTest`, ustawia `versionCode` z zegara (powyżej wszystkich dotychczasowych lokalnych buildów),
weryfikuje wersję i podpis i zapisuje w `dist-android/` APK, `SIGNING_CERTIFICATE.txt`, `SHA256SUMS.txt`
i `BUILD_INFO.txt`. **Porównaj odcisk SHA-256 certyfikatu z `SIGNING_CERTIFICATE.txt` ostatniego wydania
GitHub** — musi być identyczny.

**Stan na grudzień 2026:** GitHub Actions nie przydziela runnera (limit konta), więc APK są budowane lokalnie
(także w sesji Claude Code) kluczem `~/.android/debug.keystore` o SHA-1
`de:82:e8:58:d6:04:2a:50:0c:d0:7f:0f:ec:a6:30:ec:8d:62:03:f1` (odcisk potwierdzony z zainstalowaną aplikacją
04.12.2026; poprzedni dokumentowany tu odcisk `e5:99:dc:...` był z wcześniejszego, od tamtej pory niedostępnego
klucza). Ten klucz **różni się** od klucza wydań GitHub:
kolejne lokalne APK instalują się jako aktualizacje, ale przejście między lokalnym a GitHubowym APK wymaga
jednorazowego odinstalowania. Oba odciski (SHA-1 i SHA-256 z `SIGNING_CERTIFICATE.txt`) muszą być dodane
w Firebase → Ustawienia projektu → aplikacja Android, inaczej generowanie AI kończy się `ServerException`. `--play-release` buduje `assembleRelease` kluczem uploadu
(`KEYSTORE_PATH`, `STORE_PASSWORD`, `KEY_PASSWORD`) dla Google Play; ma inny podpis niż wydania GitHub.
