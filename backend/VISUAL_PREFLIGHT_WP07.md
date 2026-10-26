# WP-07 — wczesna walidacja danych grafiki (PARTIAL)

W trakcie tworzenia nowego arkusza model może zwrócić zagnieżdżone pole
visual, które jest widoczne dla ucznia podczas aktywnego testu. Nie wolno
umieszczać tam klucza odpowiedzi, rozwiązania ani rubryki. Klient nadal
otrzymuje wyłącznie PublicTest, a prywatne dane są zapisywane oddzielnie.

## Zakres

Strażnik backendowy hasAsciiVisualKeys sprawdza przed przyjęciem
wyniku writera nie tylko ASCII w nazwach pól, lecz także zabronione
nazwy i aliasy według współdzielonego isForbiddenGeneratorField (np.
answer, correct-answer, full_solution, rubric), liczby skończone
oraz limity zagnieżdżonego visual: 18 poziomów, 512 węzłów,
100 elementów tablicy lub pól obiektu, maksymalnie 8192 znaków
na wartość tekstową i 20 000 znaków łącznie z nazwami pól.

Wcześniej ten strażnik dopuszczał np. {answer:'B'}, Infinity
i tekst dłuższy niż 8192 znaków, chociaż **końcowy** walidator
PublicTest już niezależnie blokował takie dane. Zmiana przesuwa
odrzucenie bliżej modelu i daje spójniejszą zasadę fail-closed.
Nie jest dowodem wcześniejszego wycieku do klienta.

Nie zmieniono kontraktów v1, Firestore Rules, Room, zależności,
danych dzieci, profilowania, prywatnych Sources/PDF ani
historycznych rekordów.

## Weryfikacja i ograniczenia

Na faktycznej poprzedniej implementacji pobranej z main odtworzono
akceptowanie czterech niepoprawnych klas danych. W izolowanym
JavaScript V8 poprawiona funkcja z autentyczną implementacją
isForbiddenGeneratorField z shared/generator-protocol.mjs przeszła
14/14 prób (polskie etykiety, zagnieżdżenia, aliasy, NaN/Infinity,
limity i cykle). Dodatkowo lokalny Node.js 22.16.0: 5/5 testów
z plików produkcyjnych i testowych o identycznych Git blob SHA
(9af48f0 i 500d541) — PASS, dwie kontrole node --check — PASS.
Uruchomienie nastąpiło na odtworzonym podzbiorze, z minimalnym
zamiennikiem modułu shared zawierającym identyczną listę i logikę
kanonizacji prywatnych nazw; autentyczny helper z GitHub sprawdzono
niezależnie w V8. Nie jest to pełny checkout, pełna macierz,
emulator ani żywy Firebase.

Na pełnym checkoutcie należy uruchomić
node --test backend/test/visual-key-guard.test.mjs
i node tools/verify-wp07-local.mjs --offline.
Po prawdziwej recenzji backend/package-lock.json konieczne są
instalacja zależności root/backend i testy Firebase Emulator.

Osobnego ręcznego odbioru wymagają IAM, billing, TTL,
monitoring, Auth/App Check, Vertex/Gemini, koszty i klienci
Android/WWW. GitHub Actions pominięte z powodu limitu.

**WP-07 pozostaje PARTIAL.**
