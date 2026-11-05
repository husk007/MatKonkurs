# WP-18A — interfejs prywatnego importu WWW/PWA (bez wdrożenia)

W `Ustawienia → Narzędzia opiekuna` przygotowano oddzielny panel z importem pliku PDF (do 20 MiB), URL HTTPS oraz formularzem przeglądu sześciu metadanych. Nie ma go na ekranie treningu ucznia. Istniejący lokalny importer PDF (10 MiB, Firebase AI Logic z przeglądarki) nie został zastąpiony.

**Domyślnie wyłączone.** Panel pokazuje przyczynę, ale formularze są zablokowane. Adapter `web/src/firebase.js` wymaga jednocześnie skonfigurowanego Firebase, App Check i jawnego `VITE_SOURCE_IMPORT_ENABLED=true`. Sama flaga nie wdraża backendu i nie jest upoważnieniem do włączenia jej na produkcji. Nazwy `sourceImportV1`, `sourceUploadV1`, `sourceConfirmDraftV1` są **zarezerwowanym kontraktem integracyjnym klienta** — bieżące fabryki Callable backendu nie są eksportowane. Przed aktywacją trzeba zatwierdzić mapowanie nazw/regionu oraz eksporty i wdrożenie po odrębnej zgodzie właściciela.

Po ręcznej aktywacji i wdrożeniu zgodnego backendu:
- plik przechodzi sprawdzenie rozmiaru, MIME i sygnatury `%PDF-`, potem klient żąda krótkotrwałego podpisanego URL, wykonuje bezpośredni `PUT` z dokładnie wymaganymi nagłówkami, w tym `x-goog-if-generation-match: 0` (HTTPS, Storage Google, `redirect:error`, bez ciasteczek), a na końcu wywołuje prywatny import po `uploadId`;
- URL przechodzi kontrolę HTTPS, bez userinfo i fragmentu; **SSRF/DNS/redirecty musi nadal walidować backend**;
- żądanie importu ma nowe UUIDv4, bez `ownerUid` i danych dziecka; uprawnienia i limity egzekwuje backend;
- klient przyjmuje tylko ścisły `publicDraft` v1 z `publishReady:false`, pokazuje pola wymagające weryfikacji, dopuszcza korektę, a potwierdzenie wysyła wyłącznie sześć metadanych i SHA do właścicielskiego Callable;
- potwierdzenie nigdy nie uruchamia publikacji. UI nie ma przycisku operatora; `publishProfile` pozostaje osobnym uprzywilejowanym procesem;
- bajty, adres wejściowy i podpisany URL **nie są trwale zapisywane** w localStorage/Room/Firestore klienta; szkic jest tylko w pamięci, czyszczony przy zmianie sesji Auth; kod nie loguje danych źródłowych.

Kontrole lokalne w izolowanym podzbiorze: `node --test web/src/source-import-client.test.js` (8/8 PASS) i `node --check` dla nowego modułu. Testy korzystały z atrap `call` i `put`; nie są dowodem wdrożenia, CORS ani rzeczywistego Firebase. `print.js` w podzbiorze był zastąpiony minimalnym stubem `escapeHtml`, a nie pełnym rendererem aplikacji. Przed wdrożeniem wymagane są pełny checkout i `node tools/run-offline-tests.mjs`, `npm ci && npm run check:local`, testy przeglądarkowe oraz Firebase Emulator z dwoma kontami, Auth/App Check, realny Storage/CORS, HTTPS i Gemini, retencja/TTL/IAM oraz przegląd i zgoda operatora. GitHub Actions nie były uruchamiane.
