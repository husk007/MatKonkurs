# WP-19 — App Check i granice prywatnych danych

Stan: **PARTIAL — testy w repo, brak odbioru emulatorowego i produkcyjnego** (2026-11-05).

## Model uprawnień

- Firebase App Check dla WWW jest inicjalizowany w `web/src/firebase.js` przed Firestore; Android korzysta z własnego providera. Dla Callable v2 serwer wymaga `enforceAppCheck: true`, a handler niezależnie kontroluje `event.auth.uid` i `event.app.appId`. Wywołania te nie są równoznaczne z ręcznym włączeniem egzekwowania App Check dla Firestore/Storage w konsoli.
- `privateAnswerKeys`, `sourceMetadata` oraz wewnętrzne `privateSourceImportDrafts`, `sourceImportJobs`, `sourceImportQuotaHours`, `sourceUploads` i `sourceUploadQuotaHours` są niedostępne z klientowego Firestore SDK, **także właścicielowi dokumentu**. Prywatne źródła przegląda tylko uprawniony backend; właściciel otrzymuje wyłącznie oczyszczoną projekcję przez osobny Callable.
- Podpisany GCS V4 PUT wymaga `x-goog-if-generation-match: 0` w podpisie i żądaniu WWW/Android; nie pozwala nadpisać żywego PDF. Po usunięciu pliku adres nie jest odwoływany: quota, TTL, lifecycle, IAM oraz test live 412/CORS pozostają obowiązkowe.
- `storage.rules` odmawia każdemu klientowi odczytu i zapisu. Podpisany upload jest oddzielnym kanałem autoryzacji serwerowej (GCS signed PUT), niezależnym od Storage Rules. Nie wolno odblokować Storage SDK, aby obejść konfigurację podpisów, IAM czy CORS.
- Treść PDF, URL źródłowy, pytania, klucz odpowiedzi, rozwiązania i rubryki nie mogą trafiać do zwracanej odpowiedzi, logów ani publicznego profilu.

## Kontrole dostępne w repo

`node --test tests/security-model.static.test.cjs` obejmuje odmowę bezpośredniego dostępu do prywatnych kolekcji, obecność wymaganej konfiguracji App Check v2 i granic Auth/App Check, oraz Storage deny-all. To **STATIC**, a nie wynik serwerowego egzekwowania.

`node --test tests/firestore.rules.test.cjs` uruchamia się wyłącznie wobec lokalnego, jawnie zatwierdzonego Firestore Rules Emulator (`demo-matkonkurs-rules`, patrz `docs/DEVELOPMENT.md`). Nowy test WP-19 seeduje fikcyjne rekordy przez kontekst bez reguł, następnie odmawia get/list/create/update/delete z trzech kontekstów. Ta suita wymaga zainstalowanych zależności; **nie jest jeszcze uruchomiona**.

## Bramki ręczne, których test statyczny nie zastępuje

1. Na pełnym checkoutcie Node 22 uruchomić `node tools/run-offline-tests.mjs`, `npm ci` z zaufanego lockfile i faktyczny Firestore Rules Emulator na dwóch kontach.
2. Skontrolować w projekcie Firebase rejestrację i enforcement App Check oddzielnie dla Web, Android, Firestore, Cloud Functions i potrzebnych API, bez przełączania w ciemno.
3. Zweryfikować prywatny Storage w prawdziwym emulatorze i podpisany PUT z testową tożsamością (IAM, `signBlob`, CORS, TTL, retencja); sam emulator Firestore tego nie dowodzi.
4. Zweryfikować limity kwot, logowanie bez danych wrażliwych, brak uprawnień klienta do kluczy i PDF oraz zachowanie funkcji przy odrzuconym/brakującym App Check.
5. Przed jakimkolwiek deployem mieć backup, testy kompatybilności starych klientów i osobną zgodę właściciela. Legacy odczyt dawnych `attempts`/`skillStats` po przeniesieniu ucznia pozostaje do WP-20 — nie zamykamy go tylko testem.

W tym zakresie brak zmian reguł, eksportu Callable, Firebase projektu i danych użytkowników.
