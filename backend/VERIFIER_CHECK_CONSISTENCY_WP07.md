# WP-07 — zgodność końcowego werdyktu i kontroli każdego zadania

Status całego WP-07: **PARTIAL**. Ten podpakiet usuwa rozbieżność w
adapterze niezależnej weryfikacji Gemini. Odpowiedź modelu z
`qualityPassed: true` i `mathChecked: false` albo
`visualGrounded: false` dla choćby jednego zadania nie jest
potwierdzoną weryfikacją. Poprzednio adapter akceptował taką partię
i przy dłuższym arkuszu wywoływał kolejne płatne partie weryfikatora.
Zaufany rdzeń ostatecznie odrzucał cały arkusz, ale dopiero po
niepotrzebnych dodatkowych wywołaniach.

`hasConsistentVerificationOutcome` zamyka tę lukę w adapterze:
sprzeczny pozytywny werdykt zostaje odrzucony od razu, przed kolejnym
modelem. Werdykt negatywny nadal może zawierać niezaliczone kontrole
i zatrzymuje dalsze partie jak dotąd. Identyfikatory, liczba odpowiedzi,
ich typy, struktura JSON i limity nadal są sprawdzane przez istniejący
`assertVerification`. Zasada działa na każdej partii, nie tylko na
pojedynczym pytaniu.

Nie zmieniono PublicTest v1, PrivateAnswerKey v1, schematów i profili,
uprawnień Firebase, Room, historycznej punktacji, zależności ani tras
modeli. Prywatny klucz i rozwiązania nie są przekazywane do
niezależnego weryfikatora. Materiały Sources/PDF pozostają prywatne.

## Faktycznie wykonane kontrole (2026-10-28)

- Na dokładnym `main` sprawdzono izolowanym V8 istniejący adapter:
  sprzeczne `qualityPassed: true` z `mathChecked: false`
  powodowało **dwa** wywołania modelu i zwrócenie pozytywnego
  wyniku adaptera. Był to odtworzony błąd, nie pełny test SDK.
- Natywny Node.js 22.16.0: **4/4 PASS** dla nowego helpera i
  **2/2 PASS** dla `node --check` obu nowych plików.
- Na zmienionym adapterze z izolowanym, wstrzykniętym transportem
  V8: dwa sprzeczne przypadki (matematyka / grafika) zostały
  odrzucone po **jednym** wywołaniu każdy, a prawidłowy arkusz
  przeszedł dwie partie; nie był to pełny test integracyjny SDK.
- Test wielopartiowy w `backend/test/gemini-model-ports.test.mjs`
  dodano, ale **nie uruchomiono** natywnie na kompletnym checkoutcie.

Na pełnym checkoutcie uruchom:
```sh
node --check backend/src/verifier-quality-gate.mjs
node --test backend/test/verifier-quality-gate.test.mjs backend/test/gemini-model-ports.test.mjs
node tools/run-offline-tests.mjs
```

Nie wykonano kompletnych testów backend/shared, `npm ci`,
Firestore Admin/Rules Emulator, live Gemini/Vertex, IAM, billing,
TTL, monitoringu, Auth/App Check, Android/WWW/PWA ani wdrożenia.
`backend/package-lock.json` nadal wymaga utworzenia i przeglądu
w zaufanym środowisku rejestru npm. GitHub Actions pominięto ze
względu na limit. **Nie oznaczać WP-07 jako DONE.**
