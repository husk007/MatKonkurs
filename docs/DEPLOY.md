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
aktualizacji), uruchamia `testDebugUnitTest`, ustawia `versionCode` powyżej ostatniego buildu GitHub,
weryfikuje wersję i podpis i zapisuje w `dist-android/` APK, `SIGNING_CERTIFICATE.txt`, `SHA256SUMS.txt`
i `BUILD_INFO.txt`. **Porównaj odcisk SHA-256 certyfikatu z `SIGNING_CERTIFICATE.txt` ostatniego wydania
GitHub** — musi być identyczny. `--play-release` buduje `assembleRelease` kluczem uploadu
(`KEYSTORE_PATH`, `STORE_PASSWORD`, `KEY_PASSWORD`) dla Google Play; ma inny podpis niż wydania GitHub.
