## WP-07: conservative text verification (2026-10-27)

`short_text` and `open_reasoning` no longer compare NFKC-folded strings. Mathematically distinct superscripts, exponents and fullwidth digits must not be treated as the same answer during independent verification. Native Node integration tests are committed but not yet run. `numeric` and single-choice numeric-unit comparison are unchanged. Full SDK/emulator and manual gates remain open; WP-07 PARTIAL.

---

# WP-07: independent numeric verifier / Android scoring parity

## Dlaczego

Serwerowy `independentAnswersAgree` porównuje niezależnie wyliczoną
odpowiedź weryfikatora Gemini z prywatnym kluczem autora. Ten wynik
nie może oznaczać równoważności, której klient Android nie uzna przy
punktowaniu. Obecny Android `DeterministicScorer.equivalentScalar`
akceptuje liczbę z opcjonalną jednostką, rozpoznaje polskie warianty
jednostek i nie stosuje Unicode NFKC do odpowiedzi liczbowych.

Dotychczasowy serwerowy fallback porównywał przez NFKC oraz wymagał
dosłownie zgodnego zapisu jednostki. Np. `５` i `5` były fałszywie
równe po stronie serwera, a `5 cm` i `5cm` fałszywie różne.

## Implementacja i granice

`backend/src/numeric-answer-equivalence.mjs` zachowuje dotychczasowy
czysto dziesiętny helper i dodaje `equivalentClientNumericAnswers`.
W tej funkcji:
- istniejąca reguła tekstowa Androida porównuje tekst bez NFKC;
- liczby są normalizowane leksykalnie bez Number i zaokrągleń;
- jednostki rozpoznawane są tylko przez jawne aliasy (PLN/zł,
  litr/l, godzina/h, minuta/min);
- dwie różne jawne jednostki nie mogą być równoważne; brak jednostki
  po jednej stronie jest akceptowany zgodnie z bieżącym Androidem;
- nie interpretuje się działań matematycznych, wykładników ani wyrażeń.

Dotyczy to wyłącznie nowego wyniku weryfikacji `numeric`,
nie modyfikuje trwałych `PrivateAnswerKey v1`, scoringu Androida,
reguł Firebase, schematów, profili konkursów, prywatnych PDF ani
zależności. Pozostałe formaty zostały objęte osobną, późniejszą korektą tekstową (2026-10-27), bez NFKC.
To ścisła zgodność z aktualną implementacją Androida, a nie zmiana
polityki punktowania w produkcie. Należy osobno potwierdzić
parytet WWW, który nie jest w tym pakiecie objęty testem E2E.

## Faktyczne evidence (2026-10-26)

Źródła obu modułów i stare testy pobrano z aktualnego GitHub `main`;
Git blob SHA przed zmianą były zgodne z lokalnie odtworzonymi plikami.
Na poprzednim kodzie uruchomiono nowe testy regresyjne: dwie regresje
zakończyły się FAIL (jednostki i NFKC), jedna PASS.
Po zmianie Node.js 22.16.0 uruchomił:
`node --test backend/test/*.test.mjs` w odtworzonym katalogu dwóch
modułów i trzech plików testowych: **11/11 PASS**.
`node --check` pięciu testowanych plików: **5/5 PASS**.
Dodatkowo `kotlinc -script` uruchomił fragment logiki liczbowej
odtworzony z kodu Androida na scenariuszach porównawczych; nie
był to oryginalny test Androida ani kompilacja pełnej aplikacji.

Nie uruchomiono całej `node tools/run-offline-tests.mjs` na pełnym
checkoutcie, `npm ci`, pełnych testów SDK, Firebase Emulator,
live Gemini/Vertex, Auth/App Check ani testów Android/WWW.
Rejestr npm jest niedostępny (`EAI_AGAIN`), brak jeszcze
zrecenzowanego `backend/package-lock.json`. GitHub Actions
celowo pominięto ze względu na limit.

WP-07 pozostaje **PARTIAL** do uzupełnienia wskazanych w ROADMAP
bramek lokalnych, SDK, wdrożeniowych i manualnych.


## Shared PrivateAnswerKey parity follow-up (2026-10-27)

The numeric/unit comparison module now lives in
`shared/numeric-answer-equivalence.mjs`; the previous backend
import path re-exports its functions. This avoids drift between
the independent verifier, Gemini writer preflight and final
`assertPrivateAnswerKey` validation. The shared v1 private key
validator also refuses numeric-equivalent single-choice distractors
even when the key uses an option ID. Legacy keys are untouched.
Node 22.16.0: 6/6 shared unit tests, five backend bridge assertions
and four syntax checks passed on the reconstructed exact Git blobs.
Not run: full suite, npm installs, Firebase Emulator, real Android/
WWW scorer or cloud services. WP-07 remains PARTIAL.
