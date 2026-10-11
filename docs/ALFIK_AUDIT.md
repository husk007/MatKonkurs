> **Aktualizacja 11.10.2026:** pełny follow-up odpowiedzi i grafik jest opisany w [ALFIK_COMPLETE_AUDIT_20261011.md](ALFIK_COMPLETE_AUDIT_20261011.md). Matryca runtime ma wersję `alfik-sources-2026-v3`; poniższy tekst pozostaje zapisem wcześniejszego etapu PR #28.

# Alfik — status po pełnej inwentaryzacji 110 PDF (2026-10-10)

Poprzedni PR #27 wprowadził 108 rodzin offline/8 profili po 60 rodzin,
Android/WWW, pamięć 3 arkuszy i testy. Bazował jednak szczegółowo na 16 PDF-ach.
**Ten pakiet uzupełnia audyt o wszystkie 110 PDF-ów**, poprawia klasyfikację
poziomu szkoły, dopina 73 profilowane dokumenty SP i dobór tematów według całego
zbioru. Dokładne liczby i jawne ograniczenia: [ALFIK_CORPUS_REVIEW.md](ALFIK_CORPUS_REVIEW.md).

Zawartość: 73 źródła SP (2130 pozycji), 27 arkuszy szkoły ponadpodstawowej
/gimnazjum (774 pozycji) i 10 kluczy w archiwalnych metadanych (rocznik kluczy ustalony z nazwy, bez
niezależnego sprawdzenia przyporządkowania klucza do arkuszy). Żadne
pełne zadanie historyczne, PDF, obrazy, klucze ani nazwy plików nie są dodane
do wspólnego JSON i aplikacji. 110 PDF-ów pozostaje prywatną biblioteką,
którą przekazano oddzielnie w uporządkowanym ZIP-ie.

Wspólny plik `alfik.v1.json` zachowuje schemaVersion=1 i posiada content
version `alfik-sources-2026-v2`; Android i WWW muszą używać tej samej wersji
źródeł i kodu. Mechanizmy klasyfikowano automatycznie po pełnym odczycie
stron, natomiast 16 arkuszy z 2022 i 2025 roku pozostaje ręcznie
zrecenzowanymi punktami odniesienia. 285 potencjalnie obrazkowych pozycji
wymaga dalszej ręcznej kontroli. Wagi tematów są obserwacjami, nie modelem
statystycznym o potwierdzonej trafności.

`AlfikCore` (Kotlin) i `alfik-core.js` (WWW) stosują identyczny algorytm
z punktacją historycznych tematów i karą za wielokrotny wybór tego samego
tematu w jednym arkuszu. Zachowane ograniczenia klas, 5 odpowiedzi
(w klasie 1: 4), punktacja, zabezpieczenia powtórek i jawny brak rodzin
zamiast niejawnego fallbacku. Nie ruszono innych konkursów, Room, Firebase,
secretów, podpisu release ani historycznych wyników.

Zestaw testów i ich ograniczenia są opisane w
[ALFIK_LOCAL_TEST_EVIDENCE.txt](ALFIK_LOCAL_TEST_EVIDENCE.txt).
Bez Android SDK, realnego modelu Gemini i urządzenia nie twierdzimy,
że jest to końcowa akceptacja produkcyjna. Bez build/deploy.
