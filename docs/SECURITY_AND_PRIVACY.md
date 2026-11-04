## WP-10 — ograniczony odczyt delt umiejętności ucznia (2026-11-04)

Nowy czytnik Androida nie wykonuje zapisu. Dopuszcza tylko aktualnego właściciela Student v1, `Source.SERVER` przed/po sekwencji i dla każdej strony, bez pending writes, bez danych aktywnego testu. Odrzuca nieznane pola (w tym `correctAnswer`, `solution`, `rubric`), niepoprawne identyfikatory oraz niedomknięte liczniki per próba. Podsumowuje jedynie najnowsze 20 podejść i wyraźnie sygnalizuje starsze oraz niepokryte zdarzeniami. Trzymane wyłącznie w sesji, nie jest wysyłane do rankingów ani Room. Nie należy traktować kontroli w kliencie jako ochrony przed bezpośrednimi zapytaniami do legacy `skillStats`; luka po transferze ucznia pozostaje do WP-20. Brak pełnego snapshotu Firestore, wdrożonego indeksu i manualnego testu dwóch kont / App Check; przed produkcją wymagają osobnego odbioru.

---

## WP-07 — wejścia SDK dual-read bez akcesorów opcji (2026-11-02)

Przygotowany `collectCompleteOwnerAttemptSnapshots` nie destrukturyzuje już niezaufanych opcji przed obsługą błędu; wymagane argumenty muszą być własnymi polami danych zwykłego obiektu. Getter `maxPagesPerSource` nie może ujawnić wyjątku ze ścieżką prywatnych Sources ani uruchomić callbacku SDK. Odrzucenie jest neutralne i nie zwraca części historii. Browser Proxy może nadal wykonywać pułapki refleksji; to nie izolacja JS, serwerowa autoryzacja ani ochrona przed historycznym bezpośrednim odczytem legacy przez byłego właściciela. Testy natywne, Rules/Admin Emulator, backup, audyt danych i manualna akceptacja przed migracją pozostają obowiązkowe. WP-07 PARTIAL.

---

## WP-07 — łączny limit tekstu odczytu historii (2026-11-02)

Przygotowany koordynator stron `attempts` / `attemptsV2` sumuje teraz długości łańcuchów UTF-16 we wszystkich głębokich kopiach w ramach **jednego** odczytu dwóch źródeł. Wcześniejszy limit 100 000 jednostek na wiersz nie ograniczał sumy wielu stron; nowy limit 32 Mi jednostek przerwie pobieranie i odrzuci cały wynik zamiast wystawiać niekompletną historię. To ograniczenie rozmiaru tekstu, **nie** pełny limit pamięci, sandbox dla JS Proxy, spójność snapshotów serwera lub autoryzacja. Kopiowanie pozostałych typów nadal podlega wcześniejszym limitom strukturalnym. Aktywny czytnik WWW ani Firestore Rules nie zostały zmienione.

Nowe i dotychczasowe natywne testy Node 22 na izolowanych plikach zgodnych z blob SHA: **20/20 PASS**. Nie przeprowadzono realnych zapytań Firebase, testów dwóch kont, Rules Emulator ani migracji danych. Szczególnie ważne: obecne legacy Rules nadal umożliwiają byłemu właścicielowi bezpośredni odczyt historycznych `attempts` i `skillStats`. Przed ich zmianą wymagane prywatny backup, audyt własności/orphanów, zgodność starszych klientów, IAM/Auth/App Check, testy emulatora, monitoring/rollback i ręczna akceptacja. WP-07 PARTIAL.

---

## WP-07 — mutowalne strony z dwóch kolekcji podczas przygotowanego dual-read (2026-11-02)

Dane z pierwszej kolekcji były wcześniej przechowywane jako referencje do obiektów adaptera SDK; późniejszy callback mógł zmienić wartości przed uzgodnieniem historii. `attempt-snapshot-pages.js` robi teraz ograniczoną, deskryptorową kopię zwykłych rekordów/array każdej strony jeszcze przed odczytem następnej. Własne gettery i sparse arrays powodują neutralną odmowę, bez zwracania części historii. Kopia nie dowodzi aktualnej własności ucznia, nie wykrywa wyścigów po stronie serwera i nie zastępuje Firestore Rules ani emulatora. Browser JS Proxy nie może zostać niezawodnie rozpoznany bez wywołania pułapek; adapter jest zaufaną zależnością.

Brak zmian aktywnego czytnika, reguł, danych uczniów, sekretów, źródeł i migracji. Luka legacy read dawnych właścicieli `attempts`/`skillStats` jest nadal otwarta. Przed wdrożeniem wymagane backup, rzeczywisty audyt danych, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring, rollback i zgoda operatora. WP-07 PARTIAL.

---

## WP-07 — wynik claim bez wykonania getterów i Proxy (2026-11-02)

Adapter backendu odczytuje `jobs.claim` tylko przez własne, enumerowalne deskryptory danych zwykłego obiektu lub obiektu bez prototypu. Getter `state`/`leaseId` nie potwierdza dzierżawy ani nie uprawnia do płatnego Gemini; getter `retryAfterSeconds` nie zmienia czasu ponowienia. Proxy jest odrzucone przed refleksją, bez uruchamiania pułapek. To zabezpieczenie wewnętrznej odpowiedzi adaptera, nie serwerowe uwierzytelnianie, App Check ani autoryzacja do prywatnych PDF/kluczy.

Izolowane testy natywne Node 22: 29/29 PASS, składnia 5/5 PASS. Nie sprawdzono pełnego backendu, `npm ci`, Firebase Emulator ani produkcji. Legacy `attempts` i `skillStats` nadal wymagają odrębnej migracji reguł po prywatnym audycie, backupie, teście starszych klientów, IAM/Auth/App Check, monitoringu, rollbacku i ręcznej zgodzie operatora. WP-07 PARTIAL.

---

## WP-07 — niepełne wyniki opisowe a lokalny eksport klucza (2026-11-02)

Klient WWW przechowuje jeszcze klucz w pamięci, dlatego printableHtml jest jedynie lokalnym zabezpieczeniem, nie serwerowym rozdzieleniem PublicTest/PrivateAnswerKey. Poprawna zakończona ocena opisowa z partialCount > 0 może teraz otworzyć rozwiązania; spójność partialCount, wrongCount, rozłącznych flag correct/partial/skipped i przedziału punktów częściowych jest obowiązkowa. Brak danych lub aktywne podejście nie odblokują klucza. Starsze wyniki deterministyczne bez partialCount zachowują dotychczasowy sposób rozliczania błędów. Zwykły wydruk pozostaje bez odpowiedzi.

To nie jest zmiana Firebase Rules ani zabezpieczenie przed samodzielnym odczytem klucza w starszym WWW. Bez migracji, danych produkcyjnych, prywatnych PDF, Androida i schematów. Izolowane JS V8 12/12 PASS; natywny Node, Emulator i manualny odbiór pozostają niewykonane. Osobna luka dawnych właścicieli przy legacy attempts/skillStats nadal wymaga backupu, audytu danych, kompatybilności, IAM/Auth/App Check, monitoringu, rollbacku i zgody operatora. WP-07 PARTIAL.

---

## WP-07 — lease checker bez niekontrolowanych getterów (2026-11-02)

Sprawdzenie autorytatywnej dzierżawy przed płatnymi etapami Gemini nie może wykonywać accessorów ani pułapek Proxy na dostarczonym porcie `jobs`. `probeActiveGenerationLease` dopuszcza tylko własną, enumerowalną metodę danych `isActive` z plain/null-prototype obiektu; przechwytuje ją jeden raz. Brak zaufanej metody lub niejednoznaczny odczyt zatrzymuje etap modelu. Nie jest to autoryzacja HTTP, zamiennik prawdziwego Firestore `isActive`, emulatora, App Check czy IAM. Rewizja nie zmienia polityk danych dzieci, publicznych odpowiedzi, źródłowych PDF, schematów, Rules ani wdrożenia.

Wykonano izolowane natywne Node 22: 23/23 testy PASS, 2/2 składnia PASS; bez potwierdzenia Firebase SDK/Emulator i bez ręcznej zgody na produkcję. Stare reguły legacy `attempts`/`skillStats` nadal pozwalają dawnemu właścicielowi na bezpośredni odczyt. Przed ich zmianą: backup, rzeczywisty ownership/orphan audit, kompatybilność, Auth/IAM/App Check, monitoring, rollback i zatwierdzenie operatora. WP-07 PARTIAL.

---

## WP-07 — NFC na granicy nowych pseudonimów WWW (2026-11-02)

Poprzedni zapis akceptował obie kanonicznie równoważne postacie widocznie tego samego pseudonimu, np. `Zo\u0301sia` i `Zósia`. `validatedStudentDisplayName` normalizuje teraz wynik do NFC zarówno dla tworzenia, jak i zmiany nazwy; limit 80 jednostek UTF-16 jest weryfikowany **przed** normalizacją, a niewidoczne znaki nadal sprawdzane są na surowym wejściu. Nie używa NFKC, nie zmienia symboli matematycznych, emoji ani właściciela/ID ucznia. NFC nie jest ochroną przed znakami łudząco podobnymi z innych alfabetów ani wymogiem unikalności pseudonimu.

Działanie dotyczy wyłącznie nowych zapisów WWW/PWA i nie jest regułą Firestore, migracją ani autoryzacją. Starsze WWW/Android mogą zapisać inne formy Unicode; obecne rekordy pozostają nietknięte. W lokalnym podzbiorze Node 22.16.0 **22/22 testy PASS**, w tym 5 nowych przypadków i 17 dotychczasowych; **2/2 `node --check` PASS**. Nie wykonano pełnego repo ani Firebase Rules Emulator. Nadal nierozwiązany bezpośredni odczyt historycznych `attempts`/`skillStats` przez dawnego właściciela; przed zmianą Rules wymagane backup, audyt i zgoda operatora. WP-07 PARTIAL.

---
## WP-07 — Unicode Default Ignorable w nowych pseudonimach WWW (2026-11-02)

Tworzenie i zmiana pseudonimu w aktywnej WWW/PWA używają wspólnego `validatedStudentDisplayName`, które odrzuca pełne klasy niewidocznych znaczników Unicode (`Default_Ignorable_Code_Point`, `Cf`, `Cc`, `Zl`, `Zp`) i samotne jednostki UTF-16. Dopuszcza ZWJ wyłącznie w kontekście emoji oraz selektor prezentacji przy emoji lub keycap. Weryfikacja działa na surowym ciągu przed usuwaniem zewnętrznych spacji, aby nie ukryć BOM/znaczników na końcach. To ochrona przed mylącymi aliasami, **nie** tożsamość ani autoryzacja.

Zmiana nie modyfikuje starszych pseudonimów, Androida, Student v1, Firestore Rules, backendu ani prywatnej biblioteki Sources. Starsi klienci i bezpośrednie SDK mogą nadal tworzyć inne wartości; polityka wieloklientowa wymaga osobnej migracji i testów. Nie wpływa na nadal otwarty bezpośredni odczyt legacy `attempts`/`skillStats` przez poprzedniego właściciela — przed Rules/backfill wymagane są backup, audyt aktualnej własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda operatora. Nie wykonano testów emulatorowych ani produkcyjnych.

---

## WP-07 — czytelne pseudonimy uczniów przy zapisie WWW (2026-11-02)

Nowy i edytowany profil WWW/PWA używają wspólnej walidacji `student-display-name.js`. Odrzuca przed wywołaniem SDK znaki sterujące, niewidoczne znaczniki formatowania i zmiany kierunku tekstu oraz uszkodzone pary zastępcze UTF-16, które mogły tworzyć wizualnie mylące pseudonimy. Zachowane są polskie litery, prawidłowe Unicode i sekwencje emoji z ZWJ. Zwykłe spacje na brzegach są przycinane; limit 80 jednostek UTF-16 pozostaje bez zmian. Nowa kontrola obejmuje zarówno `setDoc` przy tworzeniu, jak i `updateDoc` przy zmianie pseudonimu, bez odtwarzania skasowanych profili.

Jest to **walidacja wejścia klienta WWW**, a nie serwerowa autoryzacja ani gwarancja poprawności dawnych danych. Istniejących pseudonimów nie modyfikowano, Android nie został zmieniony, a Firestore Rules **nie egzekwują** nowej listy znaków wobec innych klientów. Wymagana pozostaje ręczna ocena zgodności Android/WWW, starszych profili i ewentualnego wspólnego kontraktu w kolejnym kroku; bez zatwierdzonej migracji nie zaostrzano schematu Student v1. Nadal nierozwiązany jest bezpośredni odczyt historycznych `attempts` i `skillStats` przez byłego właściciela.

Faktyczne dowody: Node.js 22.16.0 na odtworzonym podzbiorze: 13/13 natywnych testów PASS (8 istniejących + 5 nowych), 3/3 `node --check` PASS, wcześniejszy kod wykonał zapis z ukrytym znakiem kierunku. Testowane pliki kodu/testów mają zgodne Git blob SHA. Nie uruchomiono kompletnego checkoutu, Firebase SDK/Emulator, pełnej macierzy offline, `npm ci`, Androida ani przeglądarki; GitHub Actions pominięto (limit). Nie było produkcyjnych zapisów, deploymentu ani migracji; WP-07 PARTIAL.

---

## WP-07 — zmiana pseudonimu nie może odtworzyć usuniętego profilu (2026-11-02)

W WWW/PWA wcześniejsze `saveStudent(name, existing)` używało `setDoc` także przy zmianie pseudonimu. Jeżeli wcześniej wyświetlony profil został usunięty, ten zapis mógł utworzyć go ponownie z tym samym ID i lokalnie zapamiętanym `createdAt`. Obecna ścieżka **nowego** ucznia nadal używa `setDoc` z nowym UUID, a **zmiana pseudonimu** korzysta tylko z `updateDoc`, które odmawia, gdy dokument już nie istnieje. Aktualizowane są wyłącznie `displayName` i `updatedAt`; właściciel, `studentId`, `createdAt`, `schemaVersion` i inne dane pozostają po stronie serwera. Przed operacją sprawdzane są własne pola tożsamości oraz bieżąca sesja; późna odpowiedź po zmianie konta nie jest akceptowana.

To **nie** zastępuje serwerowej autoryzacji: aktualne Firestore Rules nadal muszą sprawdzać, czy `resource.data.ownerUserId == request.auth.uid`, i weryfikować `validStudent`. Zmiana pseudonimu wymaga łączności z Firestore. Ewentualna kolizja UUID podczas tworzenia nowego profilu nie jest wyeliminowana transakcją; samo przejście z `setDoc` na `updateDoc` dotyczy wyłącznie edycji istniejącego profilu. Nadal otwarta jest osobna luka historycznego bezpośredniego odczytu `attempts`/`skillStats` przez poprzedniego właściciela.

Regresje nowego helpera: Node.js 22.16.0 na odtworzonym izolowanym podzbiorze, **8/8 PASS**, **2/2 `node --check` PASS**, Git blob SHA kodu i testów zgodny z gałęzią. Weryfikacja przewodów SDK `firebase.js` jest statyczna, nie była uruchomionym Firebase Web SDK ani pełną suitą w checkoutcie. Manualnie sprawdzić usunięcie/przeniesienie profilu między odczytem i zapisem, offline, starsze profile, dwie sesje oraz działanie Rules w lokalnym emulatorze. Bez zmian Rules, danych, migracji, Room i wdrożenia. WP-07 PARTIAL.

---

## WP-07 — nie prezentować profili uczniów z nieaktualnego cache WWW (2026-11-02)

Zalogowana strona nie może uznawać rekordów `students` z lokalnego cache Firestore za aktualne potwierdzenie własności po przeniesieniu lub usunięciu profilu. Aktywna `listStudents()` odczytuje listę z serwera, ograniczoną do aktualnego `ownerUserId` i do 200 rekordów, a osobna projekcja weryfikuje `doc.id`, `ref.path`, identyfikatory właściciela i ucznia, brak lokalnych niezapisanych zmian oraz zgodność całej strony. Podczas odczytu pól tożsamości i prezentacji nie wywołuje własnych getterów dokumentów. Przy niepewnym snapshotcie odmawia wyświetlenia całej listy zamiast przekazać częściowe dane. Wymiana sesji w trakcie pobrania nadal powoduje odmowę.

Ograniczenie: to tylko lokalna granica prezentacji po stronie WWW. Nie zapewnia transakcyjnej izolacji danych, nie tworzy niezależnej polityki dostępu i nie wykrywa uniwersalnie JavaScript Proxy w przeglądarce. Firestore Rules pozostają autorytatywne; obecne reguły legacy `attempts` i `skillStats` wciąż umożliwiają dawnemu właścicielowi bezpośredni odczyt jego historycznych rekordów. Nie zmieniano Rules ani danych. Brak połączenia z serwerem blokuje pobranie listy profili WWW, nawet gdy istnieje cache — wymaga ręcznego testu kompatybilności offline, także dla starszych klientów.

Natywnie Node 22 na izolowanym podzbiorze: 7/7 testów helpera i 2/2 kontrola składni PASS. Statyczne sprawdzenie integracji na gałęzi wykonane; pełna suite WWW, Firebase SDK/Emulator, `npm ci` i cała macierz offline nieuruchomione. Przed produkcyjną zmianą Rules/migracją nadal potrzebne są backup, audyt przeniesionych i osieroconych danych, IAM/Auth/App Check, rzeczywiste testy starych klientów, monitoring, plan wycofania zmian i ręczna zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — tożsamość i liczniki w legacy Admin inventory bez getterów (2026-11-02)

Read-only operatorski skan `attempts/{attemptId}` używa wyłącznie własnych, enumerowalnych deskryptorów danych dla agregatu count, envelope, identyfikatorów Attempt oraz aktualnego właściciela Student. Zanim sprawdzi prototyp lub pola, odrzuca Proxy; nie odczytuje getterów, również dla `count`. Przy błędzie odmawia neutralnie i nie ujawnia danych dzieci ani wyjątków SDK. Zwykłe dokumenty/null-prototype są obsługiwane. Regresje natywne Node 22: 17/17 PASS na izolowanym podzbiorze, bez rzeczywistego Firebase SDK/Emulator. To ograniczenie granicy syntetycznego adaptera, nie sandbox ani spójny obraz transakcyjny. Nie zmieniono Firebase Rules, uprawnień ani produkcyjnych danych.

Nadal istnieje luka bezpośredniego odczytu legacy `attempts` i `skillStats` przez poprzedniego właściciela ucznia. Przed produkcyjnym przełączeniem wymagane są aktualny backup, kompletny audyt własności i orphanów, testy Firebase Rules/Admin Emulator, IAM/Auth/App Check, zgodność starszych klientów, monitoring, możliwość rollbacku i ręczna zgoda operatora. WP-07 PARTIAL.

---

## WP-07 — odmowa Proxy w danych historycznych skillStats (2026-11-02)

Read-only, wewnętrzny audyt Admin dla `skillStats` weryfikuje, że agregat, envelope, payload i rekord aktualnego ucznia są zwykłymi danymi, a nie Proxy z pułapkami refleksji. Odmowa następuje przed `Object.getPrototypeOf` i odczytem deskryptorów; błąd nie zwraca identyfikatorów ani surowych wyjątków SDK. To obrona przed syntetycznym/zastępczym adapterem, **nie sandbox** i nie dowód spójnego snapshotu Firestore. Nie zmienia uprawnień: dotychczasowe Rules nadal dopuszczają historyczny bezpośredni odczyt legacy przez dawnego właściciela. Nie uruchomiono skanu produkcyjnego, migracji ani wdrożenia. Wymagana pozostaje ręczna zgoda operatora, backup, testy emulatorowe, IAM/Auth/App Check, zgodność starych klientów oraz plan monitoringu i wycofania zmian. WP-07 PARTIAL.

---

## WP-07 — pułapki Proxy i pola niejawne w raporcie Admin (2026-11-02)

Operatorowy `summarizeAttemptAdminPreflight` sprawdza teraz przez `node:util/types.isProxy` cztery raporty wejściowe i ich zbiorczy kontener **zanim** odczyta prototyp i deskryptory. Próba przedstawienia licznika jako nieenumerowalnego pola także kończy się neutralną odmową. Zmiana uniemożliwia uznanie syntetycznego, niejawnego raportu za normalne zbiorcze evidence i nie uruchamia pułapek Proxy. Wykonanie na izolowanej kopii Node 22: 5/5 nowych regresji i 2 kontrole składni PASS, pliki potwierdzone przez Git SHA. To ochrona wejścia wewnętrznego narzędzia operatora, **nie** zabezpieczenie Firestore przed dostępem byłego właściciela i **nie** test emulatora ani danych produkcyjnych. Istniejące legacy Rules pozostają bez zmian. Wymagane nadal: zaufany backup, audyt tożsamości/orphanów, zgodność starych klientów, IAM/Auth/App Check, monitorowanie, rollback, demo emulator i ręczna zgoda. WP-07 PARTIAL.

---

## WP-07 — pełny operatorowy audyt Attempt i skillStats (2026-11-02)

Przed zmianą uprawnień historycznych danych nie wystarcza poprawny raport samych `attempts`: wcześniejszy zbiorczy preflight pomijał osobne `skillStats/{statId}` i mógł zwracać `reviewRequired:false`, mimo statystyk przypisanych byłym właścicielom lub usuniętym uczniom. Obecny operatorowy preflight wymaga odczytowego skanu `skillStats`, sprawdza jego kompletność i liczniki oraz włącza niezgodności do jednej flagi przeglądu. Odmawia przy awarii/skróconym skanie; raport zawiera wyłącznie liczniki, bez identyfikatorów ucznia, rodziców, statystyk lub treści klucza. Nie loguje prywatnych wyjątków SDK. Odrębne skany nie gwarantują spójnego snapshotu; nawet zero rozbieżności nie jest zgodą na migrację lub usunięcie danych.

Testy: 14/14 natywnych testów samego podsumowania Node 22 na kopiach zgodnych SHA, 2 kontrole składni, 14/14 scenariuszy złożonego audytu w adaptacji V8 (bez natywnego SDK). Nie wykonano pełnego repo, lokalnych emulatorów, `npm ci` ani audytu danych rzeczywistych. Zmiana nie dotyka Rules/klienta/Room i **nie naprawia** bezpośredniego dostępu dawnego właściciela do legacy. Przed przełączeniem obowiązują backup, aktualna inwentaryzacja orphanów, IAM/Auth/App Check, analiza starych klientów, monitoring, rollback, rzeczywiste testy demo emulatorów i ręczna akceptacja. WP-07 PARTIAL.

---

## WP-07 — audyt dostępu do historycznych skillStats bez ujawniania profili (2026-11-02)

`tools/attempt-backfill/admin-skillstats-inventory.mjs` uzupełnia operatorowy audyt historii Attempt o **odrębne** statystyki `skillStats`. Używa wyłącznie podanego, zaufanego Admin Firestore; nie pobiera poświadczeń, nie zapisuje danych i nie wyprowadza identyfikatorów ani zawartości do raportu. Porównuje historyczny właścicielski envelope z aktualnym profilem ucznia, wykrywa brakującego ucznia i zmianę właściciela, odmawia przy błędach/truncation lub zmienionych rewizjach. Podwójny skan i recheck nie dają transakcyjnej spójności; liczników nie wolno wykorzystywać jako automatycznej zgody na kasowanie/migrację. Użytkowników i dane z fikstur testowych należy odróżnić od rzeczywistego evidence operatora.

Node 22: 9/9 lokalnych regresji i 2/2 kontrole składni PASS na odtworzonym podzbiorze; pełny runner, rzeczywiste Admin/Rules Emulator i odczyty produkcyjne **nieuruchomione**. Firestore Rules nadal zezwalają dawnemu właścicielowi na bezpośredni odczyt `attempts` i `skillStats` po przeniesieniu/usunięciu ucznia. Audyt tego nie naprawia. Wymagane prywatny backup, audyt aktualnej własności/orphanów, kompatybilność starszych klientów, IAM/Auth/App Check, monitoring/rollback, rzeczywiste testy emulatorowe i ręczna zgoda operatora. **WP-07 PARTIAL.**

---
## WP-07 — poświadczenie listy uczniów bez getterów (2026-11-02)

Sprawdzenie aktualnej własności profilu ucznia w aktywnym czytniku historii nie może polegać na zwykłym odczycie `row.ownerUserId` lub `row.studentId` z niezweryfikowanego `DocumentSnapshot.data()`: własny getter może zwrócić pozornie prawidłową wartość i wykonać kod, a odziedziczone pola nie stanowią wiarygodnej tożsamości. Aktywny i przyszły adapter odrzucają takie rekordy za pomocą jednego helpera z kontrolą deskryptorów, bez odczytywania innych danych profilu. To **nie sandbox** przed pułapkami Proxy i **nie autoryzacja Firestore**. Historyczne `allow read: if isOwner(resource.data)` nadal umożliwia bezpośredni odczyt rekordów `attempts`/`skillStats` przez byłego właściciela. Przed aktywacją nowych reguł i migracją wymagane są rzeczywiste testy demo Rules/Admin Emulator, backup, aktualny audyt własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i zgoda operatora. Nie wykonywano wdrożenia ani testów live; WP-07 PARTIAL.

---

## WP-07 — zgodny porządek historii w podstawowym i zastępczym odczycie (2026-11-02)

W trybie awaryjnego stronicowania klient dotąd sortował `completedAt` jako napis, co nie odzwierciedlało chwili UTC przy różnych offsetach. Wspólny comparator dla walidowanych publicznych rekordów zachowuje kolejność chronologiczną, ułamki sekund i pozycje wpisów bez daty. To wyłącznie poprawa prezentacji klienta, nie autoryzacja i nie naprawa istniejących legacy Rules pozwalających byłemu właścicielowi na bezpośredni odczyt historii. Wykonano 5/5 natywnych testów helpera i 2 kontrole składni na izolowanym podzbiorze; bez rzeczywistego Firebase Emulator, migracji, deployu ani manualnego evidence. WP-07 PARTIAL.

---

## WP-07 — pełność aktywnego odczytu legacy i granica autoryzacji (2026-11-02)

Zapytanie Firestore `orderBy` po nieobowiązkowym `payload.completedAt` wyklucza stare dokumenty bez daty, nie zgłaszając problemu pełności. Bieżący WWW/PWA pobiera do 501 dokumentów tylko bieżącego `ownerUserId`, odrzuca nadmiar, sprawdza serwerowe metadane oraz całą listę aktualnych profili uczniów przed i po odczycie. Dopiero zweryfikowany zbiór jest sortowany bez utraty starszych, niepełnych wpisów. Nie jest to spójna transakcja wielozapytaniowa i **nie stanowi autoryzacji serwerowej**: historyczne Rules nadal dopuszczają dawnych właścicieli do bezpośredniego odczytu. Nie zmieniono ani nie wdrożono Rules, nie wykonywano migracji, nie udostępniono prywatnych źródeł czy odpowiedzi. Rzeczywisty Emulator oraz manualny audyt własności, backup, zgodność klientów, App Check i rollback pozostają wymagane. WP-07 PARTIAL.

---

## WP-07 — deskryptory zmiennych zamiast odczytu getterów w Node offline (2026-11-02)

Poprzednie `Object.entries(inherited)` w narzędziu testowym wykonywało gettery *także odrzucanych* kluczy środowiska (np. `NPM_TOKEN`). Nowy filtr sprawdza deskryptory własnych, enumerowalnych pól przed jakimkolwiek odczytem: odrzucane klucze nie wykonują getterów, a accessor dla dozwolonej zmiennej kończy się błędem. Nie jest to zabezpieczenie przed pułapkami Proxy ani sandbox systemowy: obowiązuje izolowane uruchamianie testów oraz brak dostępu do sekretów. Regresje Node 22 na odtworzonym podzbiorze 10/10 PASS; pełny checkout/Emulator i manualne bramki WP-07 nadal oczekują. Reguły legacy Firestore i bezpośredni dostęp byłego właściciela pozostają niezmienione.

---

## WP-07 — zakres odczytu historii nie jest autoryzacją (2026-11-01)

Przygotowana kompozycja `collectValidatedOwnerAttemptHistory` akceptuje teraz jawny tryb `legacyReadScope:'current-students'`, w którym serwerowe zapytania po aktualnych profilach nie pobierają dawnych rekordów przeniesionych lub usuniętych dzieci. Bez tej opcji zachowuje stary `all-owner`; nie zmienia to reguł bezpieczeństwa. Walidacja wyniku i końcowe serwerowe potwierdzenie listy obecnych uczniów pozostają wymagane. Ten filtr chroni wyłącznie wywołanie biblioteki i **nie zamyka** bezpośredniego odczytu Firestore według historycznego `ownerUserId`. Nie włączono aktywnego klienta ani nie wdrożono reguł. Do zamknięcia dostępu konieczne są zgodność zapytań starych klientów, realne testy Rules Emulator, audyt własności/orphanów, backup, IAM/Auth/App Check, monitoring/rollback i zatwierdzenie operatora. WP-07 PARTIAL.

---

## WP-07 — odmowa surowych stron z podmienioną tożsamością ucznia (2026-11-01)

Nieaktywny czytnik Firestore zwracał wiersz `students/a/attemptsV2/x` z `payload.studentId=b`, o ile `ownerUserId` odpowiadał kontu. Samo ograniczenie zapytania do gałęzi ucznia i właściciela nie było niezależną kontrolą zawartości. Teraz w v2 i przygotowanym legacy per-student są weryfikowane **własne, enumerowalne pola danych** właściciela, ucznia i ID próby. Wiersz podmieniony, odziedziczony lub z getterem jest odrzucany bez wywołania akcesora. Czytnik przekazuje wyłącznie surowe wiersze do późniejszego walidatora; nie staje się źródłem prawdy ani mechanizmem autoryzacji. Domyślny owner-wide legacy pozostaje celowo kompatybilny z dawnymi rekordami i nadal nie usuwa dostępu historycznego właściciela. Reguły Firestore/APP, prywatne answer keys, Sources, PDF, dane dzieci i ich struktury nie zostały zmienione. Zanim jakikolwiek wariant trafi do aktywnych klientów potrzebne są testy prawdziwego Emulatora, audyt danych i ręczna zgoda. Wykonano jedynie 33/33 dostosowane testy V8 na kodzie gałęzi; nie wykonywano natywnej suite Node ani deployu. WP-07 PARTIAL.

---

## WP-07 — odczyt według aktualnego ucznia jako etap przygotowania do zaostrzenia Rules (2026-11-01)

W nieaktywnym adapterze `web/src/attempt-firestore-pages.js` można przygotować odczyt historycznych `attempts` osobno dla każdego ucznia potwierdzonego przez serwerowy `students` (`legacyReadScope:'current-students'`). Każde zapytanie wymaga obu równości `ownerUserId` i `payload.studentId`; kursor jest jednorazowy, a błędna tożsamość ucznia odrzuca całą stronę. Pozostawiono aktywny stary czytnik i reguły bez zmian, więc jest to **wyłącznie przygotowanie kompatybilności**, nie faktyczna autoryzacja w Firestore ani rozwiązanie dostępu byłego opiekuna. Domyślny tryb biblioteki nadal obejmuje historyczne `ownerUserId`.

Własność nie jest przenoszona ani historia kasowana. Nowa opcja świadomie nie pokazuje rekordów dzieci przeniesionych/usuniętych, lecz nie dowodzi poprawności i kompletności migracji; prywatny, niefiltrowany audyt Admin musi nadal wykryć takie dane. Bieżące `allow read: if isOwner(resource.data)` dla `attempts` i `skillStats` nadal umożliwia bezpośredni dostęp dawnemu właścicielowi. Reguły nie są filtrami zapytań: przed zmianą `allow read` konieczny realny Rules Emulator z dwoma klientami (stary owner-wide i nowy per-student), przeniesionym uczniem, indeksem i odmową byłemu opiekunowi. Nie deklarujemy, że podwójny filtr na pewno przejdzie z przyszłą regułą `ownsStudent` bez potwierdzenia.

Lokalnie uruchomiono 28/28 natywnych testów Node 22 z fikcyjnym SDK na spójnym podzbiorze, składnia 2/2; nie uruchomiono Firebase Emulator, pełnej macierzy, produkcyjnej migracji ani deployu. Przed zmianami nadal wymagane backup, audyt własności/orphanów, IAM/Auth/App Check, kompatybilność dawnych klientów, monitoring, rollback i świadoma zgoda operatora. Nie udostępniano danych dzieci, Sources/PDF, odpowiedzi ani sekretów. **WP-07 PARTIAL.**

---

## WP-07 — nieprzenoszalny identyfikator ucznia w legacy skillStats (2026-11-01)

Sama zgodność `ownerUserId` nie chroni przed przesunięciem zapisanych statystyk między dwoma dziećmi jednego właściciela. Firestore `skillStats/{statId}` odmawia teraz aktualizacji zmieniającej `payload.studentId` istniejącego wpisu, także przez `set` traktowany jako aktualizacja. Korekta liczników dla tego samego profilu nadal przechodzi dotychczasową kontrolę właściciela. Jest to wzmocnienie integralności zapisów, **nie** odebranie historycznego odczytu dawnym właścicielom. Zmiany są wyłącznie w repo: przed wdrożeniem Rules potrzebne są rzeczywisty Rules Emulator, test zgodności aktualnych klientów, backup, audyt i ręczne zatwierdzenie. Statyczna adaptacja V8: 11/11 PASS; emulator/Node full checkout nieuruchomione. WP-07 PARTIAL.

---

## WP-07 — ochrona środowiska testów przed sekretami w LC_* (2026-11-01)

Filtr procesów uruchamianych przez lokalne testy Node dopuszczał wcześniej dowolną nazwę LC_*, np. LC_API_TOKEN, LC_FIREBASE_KEY. Nowa lista dopuszcza wyłącznie standardowe kategorie locale; fikcyjne sekrety nie przechodzą do subprocess. Na izolowanych, Git-SHA-identycznych plikach wykonano sześć testów natywnych Node: 6/6 PASS po zmianie, dwa nowe FAIL przed zmianą. Jest to obrona środowiska testowego, nie sandbox sieci/pliku ani usunięcie dotychczasowej luki dostępu dawnego właściciela do legacy attempts. Brak zmian produkcyjnych danych dzieci, kontraktów, Rules i prywatnych Sources. WP-07 PARTIAL.

---

## WP-07 — ograniczenie środowiska destructive Rules test (2026-11-01)

Testowa suite Firestore Rules wywołuje `env.clearFirestore()` po każdym przypadku. Wymaga teraz wyraźnie lokalnego `FIRESTORE_EMULATOR_HOST` i spójnego projektu `demo-matkonkurs-rules` jeszcze przed załadowaniem SDK. Błędny port, adres zewnętrzny lub rozbieżny identyfikator projektu powoduje odmowę bez próby czyszczenia. Preflight nie stanowi sandboxa sieciowego i nie zastępuje manualnej kontroli konfiguracji; nie zmienia produkcyjnych reguł i nie rozwiązuje dawnego dostępu do legacy `attempts`. WP-07 PARTIAL.

---

## WP-07 — wymagane pola w prywatnych kopiach historii nie mogą być ukryte (2026-11-01)

Dla operatorowego, nieaktywnego `Attempt v1 → attemptsV2` wymagane pola wierszy legacy, envelope, payloadu i rankingu muszą być własnymi **enumerowalnymi** danymi. Sam deskryptor `value` nie wystarcza: `structuredClone` nie zachowuje pól `enumerable:false`. Analogiczna kontrola dotyczy pól identyfikacji istniejącego v2. Nie wykonujemy nieufnych getterów/Proxy, odrzucamy dodatkowe klucze i nie zapisujemy prywatnych źródeł ani odpowiedzi. To lokalna granica operatora, a nie sandbox Admin SDK ani naprawa dostępu dawnych właścicieli do legacy `attempts`. Nie zmieniono Firestore Rules ani schematu; brakuje realnego testu Rules/Admin Emulator i manualnego zatwierdzenia migracji. WP-07 PARTIAL.

---

## WP-07 — bezpieczne porównanie historycznego źródła migracji (2026-11-01)

Przy przygotowanym, nieaktywnym zapisie `attemptsV2` wynik z `transaction.get(legacy).data()` jest traktowany jako nieufny: `isDeepStrictEqual` potrafi wykonać getter z jego wnętrza. Nowa granica porównuje wyłącznie własne enumerowalne pola danych z wcześniej zwalidowaną i sklonowaną kopią Attempt v1; odrzuca gettery i zagnieżdżone Proxy przed zapisem, bez odczytu ich pułapek. Żadne źródłowe zadania, odpowiedzi, klucze ani dane dzieci nie są logowane. Nie zmieniono reguł ani schematów, nie wykonywano migracji. To nie zastępuje Firestore Emulator, audytu właścicieli ani zabezpieczenia odczytu dawnych `attempts` przed byłym właścicielem. WP-07 PARTIAL.

---

## WP-07 — serializacja konfliktów w testach Admin Firestore (2026-11-01)

**WP-07 PARTIAL.** Poprawiono przygotowane, ale jeszcze niewykonane testy konkurencyjnej zmiany właściciela ucznia i edycji legacy. Poprzedni test wykonywał i oczekiwał na zewnętrzny zapis **wewnątrz** transakcji po `tx.get()`, co przy pesymistycznej blokadzie odczytu Firestore mogło zakleszczyć suite. Nowe scenariusze rozpoczynają pisanie równolegle **poza** transakcją i sprawdzają dwa legalne porządki serializacji: odmowę stworzenia kopii po zmianie źródła/właściciela albo utworzenie niezmiennej kopii **przed** zmianą. Używają precyzji nanosekund `createTime/updateTime`, wymagają neutralnej odmowy przy braku kopii, zachowują fikcyjne dane, ograniczone sprzątanie i bramkę demo projektu. Nie deklarują deterministycznej liczby retry; to nie jest dowód testu emulatorowego.

**Wykonane:** Node.js 22.16.0, 9/9 natywnych testów nowego helpera serializacji PASS, 2/2 kontrole składni helpera i testów PASS na odtworzonym lokalnie podzbiorze. Pełne testy `backend/emulator-tests/*.test.mjs` **nieuruchomione**: brak kompletnego checkoutu, zatwierdzonego `backend/package-lock.json`, `npm ci` i Firebase Emulator. Nie wykonano ośmiu etapów `node tools/run-offline-tests.mjs`, Rules Emulator, Android/WWW, usług live, migracji ani deployu. GitHub Actions pominięto (limit).

**NEXT:** pełny checkout, audyt lockfile i `npm ci`, lokalna macierz offline oraz rzeczywiste testy Admin/Rules Emulator, w tym obserwacja obu możliwych kolejności zapisu. Bezpośredni odczyt legacy przez dawnego właściciela nadal nie jest rozwiązany. Przed wdrożeniem wymagane: backup, audyt bieżącej własności/orphanów, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda operatora. **Nie oznaczać WP-07 DONE.**

---

## WP-07 — pełne pola przy transakcyjnym klonowaniu Attempt (2026-11-01)

Przygotowany operatorowy writer v1 → v2 odrzuca teraz również wymagane pola o `enumerable:false`. Wcześniej `Object.getOwnPropertyDescriptors` potwierdzał istnienie pola, lecz późniejsze `structuredClone` mogło je pominąć, tworząc uprzywilejowany dokument bez `ownerUserId`, `attemptId` lub metadanych rankingu. Dotyczy envelope, Attempt i RankingCompatibilityKey. Brak jakiegokolwiek zapisu do produkcji; zmiana nie naprawia bezpośredniego odczytu legacy przez dawnego właściciela i nie zastępuje Firebase Rules/Admin Emulator. W izolowanej adaptacji V8 nowy test: przed zmianą 10/11 PASS, po 11/11 PASS. Wymagane dalej natywne testy, emulator, backup, audyt ownership, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — niezaufane wartosci skalarne w transakcyjnym backfill (2026-11-01)

Sama lista wlasnych pol danych Attempt v1 nie dowodzila ich typow. Bezposrednie wywolanie `createAtomicOwnerFencedV2Writer` z obiektem w `testId` moglo uruchomic getter podczas klonowania, a z niespojnymi punktami lub `rankingEligible:true` moglo dojsc do uprzywilejowanego zapisu, jesli zrodlo bylo identyczne. Teraz writer sprawdza skalarne wartosci, punktacje, liczniki, zrodlo, timestamp i ranking przed uruchomieniem SDK. Admin nadal omija Rules, a ta zmiana nie odbiera odczytu dawnym wlascicielom na legacy `attempts`. Kontrole 7/9 PASS przed i 10/10 PASS po zmianie na odtworzonym podzbiorze Node 22; bez emulatora i produkcyjnych danych. Nie uruchamiano migracji. **WP-07 PARTIAL.**

---

## WP-07 — transaction fence takze dla identyfikatora ucznia (2026-11-01)

Wczesniej Admin transakcja przed create-only sprawdzala aktualny ownerUserId, ale nie wewnetrzne `studentId` dokumentu rodzica. Przy niezgodnym dokumencie Student v1 o tym samym wlascicielu mozliwe bylo utworzenie kopii wyniku. Teraz wymagane sa oba wlasne pola danych: zgodny `studentId`, niepusty zgodny `ownerUserId`; accessor nie jest wywolywany, a Proxy jest odrzucany. Odmowa pozostaje neutralna, bez logow prywatnych ID. Sprawdzono 13/13 natywnych testow Node na odtworzonym podzbiorze (helper identyfikatorow WWW uproszczony), nie na prawdziwym SDK/Emulator. To nie naprawia stalego `allow read` na legacy `attempts` ani nie potwierdza produkcyjnego backupu, IAM, App Check czy zgodnosci klientow. **WP-07 PARTIAL.**

---

## WP-07 — izolacja odczytow przy operatorskim Admin backfill (2026-11-01)

Nowy, nieaktywny createOwnerFencedAdminBackfillAdapter({db}) laczy ograniczone, jednoznaczne odczyty legacy oraz aktualnego dokumentu ucznia z juz przygotowanym transakcyjnym create-only v2. Admin SDK pomija reguly klientowe, dlatego helper weryfikuje kanoniczne sciezki oraz identyfikatory dokumentow w snapshotach, sprawdza wymagane wlasne pola danych studentId/ownerUserId, nie wywoluje getterow danych operatora i neutralizuje bledy SDK. Obecnosc kopii v2 sprawdza bez pobierania jej tresci ani kluczy. Moduly nie inicjalizuja SDK ani nie wykonaja zadnego odczytu lub zapisu przed wezwaniem metod. Sam helper nie dowodzi zgodnosci z Rules, nie przeprowadza migracji ani nie usuwa mozliwosci direct read dawnego wlasciciela przez stare legacy allow read.

Kontrole: Node.js 22.16.0, node --test tools/attempt-backfill/admin-backfill-adapter.test.mjs: 10/10 PASS w odtworzonym lokalnie podzbiorze; node --check nowych 2 plikow: 2/2 PASS. Git blob SHA obu nowych plikow zgodny z lokalnie testowanym kodem. Istniejace moduly zalezne zostaly odtworzone jako podzbior, nie jest to dowod testu na pelnym checkoutcie ani test rzeczywistego SDK/emulatora. To jest test na sztucznym Firestore, nie dowod bezpieczenstwa live. Przed produkcyjna operacja weryfikacja IAM/Auth/App Check, pelny backup, audyt aktualnej wlasnosci i osieroconych dokumentow, emulator transakcji i regul na fikcyjnych kontach, kompatybilnosc historycznych klientow, monitoring i rollback oraz reczna zgoda. Bez zmiany prywatnych answer keys, Sources/PDF, schematu lub Rules. **WP-07 PARTIAL.**

---

## WP-07 — atomowy warunek obecnego właściciela podczas kopiowania Attempt v1 do v2 (2026-11-01)

Przygotowany adapter operatorski `createAtomicOwnerFencedV2Writer(db)` sprawdza w **tej samej transakcji Firestore Admin** aktualny dokument ucznia, niezmienność dokumentu źródłowego legacy i brak dokumentu docelowego. Dopiero wtedy wykonuje `transaction.create`. To ogranicza wyścig pomiędzy ostatnim odczytem właściciela a uprzywilejowanym zapisem; sam `Admin SDK` omija reguły klienta. Przekazany `Attempt v1` i `rankingKey` przechodzą kontrolę dokładnego zestawu własnych pól danych bez akcesorów/Proxy. Błędy SDK są neutralizowane. To **nie** znosi bezpośredniego odczytu dawnych właścicieli przez historyczne `allow read` w `attempts`, nie autoryzuje publikacji i nie włącza migracji.

Wykonano jedynie **7/7 testów Node 22 na symulowanym SDK**, 2/2 kontrole składni i porównanie Git blob SHA dwóch importowanych modułów WWW z `main`. Nie uruchomiono rzeczywistego Firebase Admin/Rules Emulator, npm ci, całej macierzy ani usług live. Przed jakimkolwiek użyciem: zatwierdzony backup, audyt obecnych właścicieli i osieroconych dokumentów, IAM/Auth/App Check, testy Firestore Rules/Admin Emulator (w tym równoległa zmiana właściciela), stare klienty, monitoring/rollback i zgoda operatora. **WP-07 PARTIAL.**

---

## WP-07 — prywatne dane eksportu a Proxy (2026-11-01)

Biblioteczne narzędzia operatora Node 22 odrzucają `Proxy` w opcjach audytu, prywatnych listach i polach Attempt przed refleksją getterów/kluczy. Nie dopuszcza to do przypadkowego wykonywania pułapek tych wartości podczas preflightu. Nie izoluje jednak dowolnego kodu JS ani zaufanych adapterów. Zweryfikowano natywnie helpery (6/6 testów), nie uruchomiono pełnego backfill test/Emulator. Serwerowe reguły legacy nadal mogą pozwalać dawnemu właścicielowi odczytać wynik; potrzebna bezpieczna migracja i ręczne bramki WP-07.

---

## WP-07 — prywatne tablice eksportu migracyjnego (2026-11-01)

Przygotowany operatorowy backfill `attempts` → `attemptsV2` odrzuca tablice wejściowe z indeksowymi akcesorami, dziurami, nadpisanym iteratorem, dodatkowymi polami/symbolami, obcym prototypem lub ponad 10 000 wierszy. Kontrola ma zapobiegać wykonaniu getterów zwykłych tablic i fałszywemu wrażeniu kompletności eksportu przed uprzywilejowanym `create`. Nie jest sandboxem dla Proxy, nie zmienia uprawnień Firestore i nie odbiera byłemu właścicielowi odczytu legacy. Testy: natywne 16/16 i składnia 3/3 PASS na odtworzonym podzbiorze, bez pełnego repo/emulatora. Migracja produkcyjna nadal wymaga odrębnego audytu własności, backupu, IAM/Auth/App Check, testów reguł i kompatybilności oraz zgody operatora. **WP-07 PARTIAL.**

---

## WP-07 — operator-only backfill: neutralne wejście i zatwierdzenia (2026-11-01)

Przed poprawką destrukturyzacja opcji `copyLegacyAttemptsCreateOnly` wykonywała się poza `try/catch`; getter mógł uruchomić kod i zwrócić wyjątek zawierający prywatne dane operatora. Teraz wymagane/opcjonalne parametry są pobierane przez własne deskryptory danych pod neutralną granicą błędów, a zatwierdzenia przez istniejący dokładny odczyt flag. Testy nowego helpera Node: 8/8 PASS, ale pełne testy integracyjne i emulator są nadal otwarte. Proxy może wykonywać pułapki podczas inspekcji — ta kontrola nie jest sandboxem i nie zastępuje autoryzacji. Flagi zatwierdzeń `true` nie dowodzą wykonania backupu ani emulatorów. Nie ma zmian Rules, dostępu do danych dzieci, prywatnych odpowiedzi, Sources/PDF ani zapisów. Historyczne legacy `allow read` nadal może ujawniać wyniki byłemu właścicielowi; przed migracją konieczny audyt i manualne bramki. WP-07 PARTIAL.

---

## WP-07 — create-only backfill: zgodność składników punktacji (2026-11-01)

Bramka operatorskiego przenoszenia historii legacy do v2 odrzuca sprzeczne składowe punktacji nawet przy prawidłowym procencie. Walidacja poprzedza plan i każdą próbę `create`, zwraca neutralną odmowę, nie loguje danych ucznia ani prywatnego answer key. Nie wykonano żadnego zapisu, dostępu do produkcyjnych danych, deployu Rules ani migracji. Izolowane testy V8 32/32 PASS, nie natywny Node/SDK. Stary `allow read` dla dawnego ownera nadal wymaga odrębnej serwerowej migracji oraz: Przed migracją wymagane: backup, audyt aktualnej własności uczniów i osieroconych dokumentów, IAM/Auth/App Check, Rules/Admin Emulator na fikcyjnych kontach, zgodność starych klientów, monitoring, rollback i ręczna zgoda operatora. Bez zatwierdzenia nie włączać zapisu v2 ani nie usuwać legacy. WP-07 PARTIAL.

---

## WP-07 — nieufne pola JavaScript w przywróconej historii (2026-11-01)

mergeArchivedHistory nie wykonuje własnych getterów pól identyfikacji, daty ani punktacji: przed odczytem wymaga deskryptorów danych. Odmowa nie ujawnia treści wyjątku. Proxy może jednak wykonać pułapkę podczas dodatkowego porównania deskryptora i odczytu; to ochrona aplikacyjna, a nie sandbox lub dowód autentyczności serwera. Pozostawiono istniejące reguły Firestore i dane; stary właściciel może nadal odczytywać legacy attempts bezpośrednim SDK przy dotychczasowych regułach allow read. Przed migracją v2 wymagane Rules/Admin Emulator, backup, audyt obecnych właścicieli i orphanów, IAM/Auth/App Check, testy starszych klientów, monitoring/rollback i ręczna zgoda. Bez zmian prywatnych Sources/PDF, privateAnswerKeys, rubryk lub sekretów. WP-07 PARTIAL.

---
## WP-07 — odtworzona data nie może zmienić czasu zatwierdzonego wyniku (2026-11-01)

Spójna arytmetyka i proweniencja testu nie stanowią dowodu, że przywrócony rekord lokalny ma oryginalne `completedAt`. Przy scalaniu historii WWW/PWA odmienne znaczniki czasu, brak pola lub jego nieufny accessor nie pozwalają już podmienić poprawnego wyniku serwera. Nie jest to podpis kryptograficzny ani niezależny dowód czasu — obowiązuje ostrożne pierwszeństwo zdalnej kopii bez kasowania danych. W kodzie nie zmieniono uprawnień, Firestore Rules, prywatnych odpowiedzi, Sources/PDF ani danych dzieci. Historyczne `allow read` dla dawnego `ownerUserId` nadal może umożliwiać bezpośredni dostęp SDK; emulator, audyt własności i ręczna migracja v2 pozostają obowiązkowe. WP-07 PARTIAL.

---

## WP-07 — neutralizacja nieufnych parametrów dual-read (2026-10-31)

Przygotowany koordynator historii v1/v2 nie odczytuje już getterów z argumentu przed `try/catch`. Zaakceptowane są wyłącznie trzy własne dane wejściowe, bez akcesorów, dodatkowych kluczy i symboli; błędne lub odwołane Proxy daje jednolity `attempt/dual-read-review-required`, nie surowe komunikaty wyjątku. Odrzucenie niczego nie zapisuje ani nie kasuje. Testy izolowane V8 przeszły 24/24 po poprawce (przed 21/24), ale nie uruchomiono natywnego Node ani SDK. Mechanizm pozostaje **nieaktywny** i nie rozwiązuje uprawnień `allow read` historycznych właścicieli w Firestore; wymagana jest migracja v2 po testach emulatora i ręcznych bramkach bezpieczeństwa. Nie udostępniano kluczy odpowiedzi, Sources/PDF ani sekretów. WP-07 PARTIAL.

---

## WP-07 — sprzeczna punktacja nie przechodzi przez przygotowany dual-read (2026-10-31)

Nieaktywny koordynator odczytu historii v1/v2 odrzuca wynik, którego składowe punktacji przeczą zadeklarowanej sumie, nawet gdy procent odpowiada tej sumie. Kontrola używa istniejącego, neutralizującego błędy helpera i nie publikuje danych ani wyjątków z rekordu. Oba magazyny są sprawdzane symetrycznie, bez wdrażania nowych reguł, mutowania historii, udostępniania prywatnych kluczy odpowiedzi lub materiałów Sources/PDF. **To walidacja klientowa, a nie serwerowe ACL ani dowód własności wyniku.** Legacy `allow read` nadal może pozwolić dawnemu właścicielowi na odczyt przez bezpośredni SDK. Wymagane są testy Firebase Rules/Admin Emulator, audyt danych i właścicieli, backup, IAM/Auth/App Check, zgodność starych klientów, monitoring/rollback i ręczna zgoda przed produkcyjną migracją. WP-07 PARTIAL.

---

## WP-07 — wynik serwerowy nie jest zastępowany odmiennym lokalnym wynikiem (2026-10-31)

Kontrola scalania aktywnej historii WWW/PWA odrzuca pierwszeństwo lokalnego archiwum przy różnicy punktów, rozbicia, liczników lub czasu, nawet gdy obie kopie mają poprawną arytmetykę oraz ten sam identyfikator i proweniencję. Nie należy utożsamiać zgodności algebraicznej z autentycznością wyniku. Porównanie nie wykonuje getterów pól metadanych punktacji. Nie usuwa to lokalnej kopii i nie nadaje wynikom demo praw rankingowych; przypadek uszkodzonego zdalnego wyniku nadal umożliwia lokalny odzysk. To **kontrola prezentacji/wyboru kopii w kliencie**, nie dowód podpisu wyniku ani serwerowe uprawnienie. Starsze reguły `attempts` nadal pozwalają poprzedniemu właścicielowi odczytać historyczne dane bezpośrednim SDK; migracja v2/Rules Emulator i ręczne zatwierdzenie pozostają obowiązkowe. Bez dostępu do prywatnych Sources/PDF, kluczy odpowiedzi, sekretów i danych produkcyjnych.

---

## WP-07 — kolizja proweniencji przy lokalnym scalaniu historii (2026-10-31)

Lokalna kopia historycznego wyniku może mieć poprawny procent, a mimo to pochodzić z innego testu, konkursu, rocznika, profilu, trybu albo mieć inne `source`/flagi rankingu niż rekord zdalny o tym samym `studentId` i `attemptId`. Samą spójnością punktów nie wolno w takim przypadku nadpisywać w widoku poprawnego wyniku serwerowego. Nowy strażnik `sameHistoryProvenance` porównuje wyłącznie własne wartości skalarne i pełen zestaw kluczy `rankingKey`, niezależnie od kolejności właściwości. Niezgodna lub niepełna kopia lokalna nie wypiera spójnego wyniku zdalnego; zgodna pozostaje preferowana zgodnie z poprzednią semantyką. Wyjątki getterów są neutralizowane bez wypisywania szczegółów. Nie ma migracji, kasowania ani zmian istniejących danych.

Jest to **wyłącznie** bezpieczeństwo prezentacji i deduplikacji w aktualnym WWW/PWA, nie zatwierdzenie punktacji do rankingu, autoryzacja Firebase ani cofnięcie uprawnień historycznego właściciela `attempts`. Produkcyjne Rules nadal wymagają zatwierdzonej migracji do modelu v2, testów Emulator na fikcyjnych kontach i manualnej kontroli backupu, IAM/Auth/App Check, zgodności klientów, monitoringu i rollbacku. Bez zmian prywatnego answer key, Sources/PDF, danych dzieci, uprawnień i sekretów. WP-07 PARTIAL.

---

## WP-07 — niewiarygodne liczniki przy lokalnym odzyskiwaniu historii (2026-10-31)

Odtworzona historia WWW/PWA nie może już przedstawiać jako prawidłowej punktacji rekordu, w którym liczba udzielonych odpowiedzi przekracza liczbę pytań, pełne liczniki nie sumują się do `totalQuestions` albo ich typ jest niepoprawny. Wspólny walidator ma tę samą semantykę co aktywna projekcja historii Firestore. Osobne, niekompletne dawne wpisy pozostają dostępne do odzysku; niczego nie usuwamy ani nie przepisujemy. Wyjątki getterów nie ujawniają informacji prywatnych. To ochrona wyświetlania i scalania po stronie klienta, nie nowa autoryzacja i nie dowód autentyczności wyniku.

Legacy `allow read` nadal może zezwalać byłemu właścicielowi na dostęp z bezpośredniego SDK. Przed produkcyjną migracją wymagane są Rules/Admin Emulator, backup i audyt aktualnej własności, IAM/Auth/App Check, zgodność starszych klientów, monitoring/rollback i ręczna zgoda. Bez zmian reguł, danych dzieci, prywatnych kluczy odpowiedzi, Sources/PDF ani sekretów. WP-07 PARTIAL.

---

## WP-07 — nieufne składowe punktów także przy lokalnym odtworzeniu (2026-10-31)

Wcześniejsza aktywna walidacja stron Firestore sprawdzała równanie `startPoints + earnedPoints ~= totalPoints`, lecz lokalny tekst, statystyki i deduplikacja historii WWW/PWA sprawdzały tylko procent. Przy odtworzeniu nieprawidłowy wpis mógł więc otrzymać widoczny poprawny wynik i zastąpić spójny wpis serwerowy. Teraz lokalne użycie tego samego helpera neutralizuje sprzeczne pełne trójki, nie kasuje wpisów i nie ujawnia wyjątku getterów. Niepełne legacy oraz rzeczywiste kary pozostają czytelne. Jest to wyłącznie zabezpieczenie prezentacji i agregacji po stronie klienta, **nie** serwerowe ACL ani uwierzytelnienie pochodzenia wyniku. Legacy `allow read` wciąż może umożliwiać odczyt przez dawnego właściciela; bez migracji, deployu, prywatnych źródeł PDF, odpowiedzi czy sekretów. WP-07 PARTIAL.

---

## WP-07 — nieufna historia i punkty składowe (2026-10-31)

Aktywna projekcja historii WWW/PWA odrzuca również rekord z niezgodnymi składowymi `startPoints`, `earnedPoints` i `totalPoints`, o ile podano je wszystkie. Fałszywy wynik nie może przejść tylko dlatego, że deklarowany procent odpowiada zadeklarowanemu `totalPoints`. Poprawny zapis z ujemną karą lub tolerancją IEEE-754 pozostaje dostępny; częściowe archiwum nie jest uzupełniane i brak danych nie powoduje kasowania historii. Odrzucenie zdalnej strony zachowuje cache lokalny. Bez zmian uprawnień, reguł i baz, bez dostępu do prywatnych odpowiedzi lub Sources/PDF.

To walidacja **po pobraniu** przez aktualnego klienta, nie autoryzacja Firestore. Historyczny właściciel nadal może odczytać legacy za pomocą bezpośredniego SDK; wymagane są osobno testy emulatora, audyt właścicieli, zgodność starszych klientów i zatwierdzona migracja bez utraty danych. WP-07 PARTIAL.

---

## WP-07 — sprzeczna historyczna punktacja nie wchodzi do aktywnej historii (2026-10-31)

Po bezpiecznym odłączeniu koperty Firestore aktywny czytnik WWW/PWA sprawdza również spójność obecnych pól częściowego, nieoznaczonego wersją Attempt: maksimum i wynik/procent oraz liczniki odpowiedzi. Dawniej np. `totalPoints=2,maxPoints=10,percentage=99` bez `schemaVersion` przechodziło kontrolę. Niespójny wiersz odrzuca całą zdalną stronę, ale nie kasuje zarchiwizowanych danych ani lokalnego cache. Poprawny częściowy zapis nadal może być odczytany. Regresje natywne Node 22 na izolowanym podzbiorze: 11/11 PASS (3 nowe przypadki FAIL przed naprawą), nie na pełnym repo/SDK.

To kontrola integralności **po** pobraniu danych przez klienta, nie autoryzacja Firestore i nie dowód autentyczności punktacji. Serwerowe `allow read` na legacy nadal umożliwia historycznemu właścicielowi bezpośredni odczyt; potrzebny osobny plan migracji v2, emulatory, backup, audyt aktualnej własności, zgodność starszych klientów, IAM/Auth/App Check, monitoring, rollback i ręczna zgoda. Bez sekretów, danych osobowych, publicznych Sources/PDF ani kluczy odpowiedzi. **WP-07 PARTIAL.**

---

## WP-07 — źródło WWW v0 nie potwierdza rankingu (2026-10-31)

W aktywnym odczycie historii `web-history-v0` ma zawsze `rankingEligible:false`, nawet jeśli archiwalny rekord deklaruje `isDemoOffline:false`. Sprzeczny wpis odrzuca całą zdalną stronę bez kasowania lokalnego cache i bez kopiowania prywatnych danych. Źródło nie potwierdza serwerowej punktacji ani pełnej zgodności profilu — zgodnie z istniejącą migracją WWW v0. Natywne izolowane regresje Node 22: 5/5 PASS; nie uruchomiono całego repo ani rzeczywistego Firebase SDK. To **nie** jest zamiennik Rules: były właściciel nadal może czytać legacy bezpośrednio, dopóki nie zostanie przeprowadzona odrębna, zatwierdzona migracja v2. Brak wdrożenia, sekretów, modyfikacji dzieci i Sources/PDF. WP-07 PARTIAL.

---

## WP-07 — obrona przed historycznym rankingiem demo (2026-10-31)

Aktywny klient WWW/PWA nie akceptuje już historycznego wyniku z `isDemoOffline:true` i `rankingEligible:true`. Sprzeczna flaga odrzuca całą zdalną stronę historii, bez przekazywania jej do UI i bez nadpisywania lokalnych wyników. Jest to odpowiednik istniejącej reguły Firestore odrzucającej nowe zapisy klienta z takimi flagami, a nie nowa serwerowa autoryzacja. Bez migracji, usuwania danych, dostępu do Sources/PDF czy kluczy odpowiedzi. Nadal możliwy jest odczyt starego `attempts` przez historycznego właściciela przez starsze SDK/klienty; wymagane są oddzielny audyt, Emulator, backup i zatwierdzona migracja v2. WP-07 PARTIAL.

## WP-07 — integralność publicznych pól historii WWW (2026-10-31)

Publiczna projekcja aktywnego czytnika Firestore nadal odrzuca pola prywatnych odpowiedzi. Dodatkowa walidacja odrzuca typy i wartości niespełniające ograniczeń kontraktów oraz niekompletny rekord deklarujący `schemaVersion:'1.0'`. Konserwatywnie obsługuje wcześniejsze rekordy bez `schemaVersion`, sprawdzając pola obecne, ale nie potwierdza ich kompletności. W każdym przypadku brak akceptacji wiersza oznacza odmowę całej zdalnej strony, bez usuwania lokalnych danych. To filtr klienta, **nie** kontrola praw Firestore; były właściciel nadal może odczytać legacy przez starsze SDK przy obecnych Rules. Przed zmianą serwerową wymagane osobne testy Emulator, zgodność klientów, backup, audyt danych i zgoda operatora. WP-07 PARTIAL.

---

## WP-07 — spójność serwerowej listy uczniów w aktywnej historii (2026-10-31)

Kontrola właściciela aktywnego WWW/PWA nie wykonuje już `data()` przed sprawdzeniem flag serwerowych **całej** strony `students`. Przed i po odczycie dokumentów potwierdza ich identyfikatory, ścieżki, referencje i `fromCache:false/hasPendingWrites:false`; podmiana lub cofnięcie potwierdzenia powoduje neutralną odmowę całej historii. Symulowane mutowalne callbacki nie są dowodem podatności prawdziwego Firestore SDK. Pozostają niezależne bramki: serwerowy odczyt legacy nadal bazuje na starym owner UID, potrzebne są Rules Emulator, audyt historycznych właścicieli, backup, starsi klienci, IAM/Auth/App Check i ręczne zatwierdzenie migracji. Brak wdrożenia i danych produkcyjnych.

---

## WP-07 — niezmienność strony historii podczas odczytu (2026-10-31)

Aktywny odczyt starych wyników WWW/PWA blokuje zmianę tożsamości dokumentu, tablicy wyników i flag `fromCache`/`hasPendingWrites` pomiędzy wstępną kontrolą całej strony a zwróceniem odłączonego payloadu. Zapamiętuje zatwierdzone referencje i metody `data`, odmawia przy podmianie dokumentu lub zmianie metadanych, a błędy SDK neutralizuje bez wypisywania danych dzieci. W izolowanej symulacji stare zachowanie akceptowało podmianę kolejnego wiersza po preflight. Nowe testy są modelowe; **nie** przeprowadzono weryfikacji rzeczywistego SDK/Emulator. Ta poprawka nie zastępuje Firestore Rules: legacy `allow read` nadal pozostaje dostępne dla historycznego właściciela, więc serwerowa migracja wymaga oddzielnego audytu i ręcznego zatwierdzenia. Nie zmieniono danych dzieci, prywatnych kluczy odpowiedzi, materiałów Sources/PDF, uprawnień ani deploymentu.

---

## WP-07 — odłączenie publicznej historii od callbacków SDK (2026-10-31)

Aktywny koordynator historii WWW/PWA nie przechowuje już referencji do wierszy z callbacku Firestore na czas drugiego odczytu listy uczniów. Tworzy odłączoną projekcję publicznego Attempt v1 i RankingCompatibilityKey v1 przed `await` oraz odrzuca złośliwe/getterowe lub dodatkowe pola. Odtworzono możliwość późnej podmiany danych i przecieku `solution` w starym kodzie; po zmianie trzy izolowane sondy V8 PASS oraz 25/25 adaptowanych przypadków testowych V8 PASS; natywny Node/Emulator nieuruchomiony. Nie zastępuje to serwerowego odcięcia dawnego właściciela (legacy `allow read` nadal przepuszcza bezpośredni SDK), testów Rules Emulator ani manualnej migracji. Nie ma zmian reguł, danych dzieci, kluczy, PDF ani wdrożenia.

---

## WP-07 — opcje koordynatora aktywnej historii WWW/PWA (2026-10-31)

`readCurrentOwnerLegacyHistory` nie wykonuje już destrukturyzacji argumentu przed `try/catch`. Odczytuje tylko cztery wymagane własne deskryptory danych (`ownerUid`, `isCurrent`, `fetchStudentRoster`, `fetchLegacyAttempts`), nie wywołując getterów. Dodatkowe, ukryte i symboliczne klucze oraz obiekt ze zmienionym prototypem powodują neutralną odmowę przed kontaktem z Firestore. Legalne wywołania z obiektem literałowym w `firebase.js` nie zmieniają zachowania. Nie jest to ochrona przed pułapkami Proxy ani autoryzacja serwerowa: klient nadal pobiera dane przez Firebase SDK, a historyczny `ownerUserId` w regułach może pozwalać byłemu właścicielowi na bezpośredni odczyt.

Nie zmieniono schematów, uprawnień, reguł, baz, danych dzieci ani materiałów Sources. Emulator na fikcyjnych kontach, zgodność starszych klientów, backup i kontrola IAM/Auth/App Check oraz ręczny odbiór pozostają wymagane. WP-07 PARTIAL.

---

## WP-07 — granica publicznego payload historii WWW/PWA (2026-10-31)

Aktywna ścieżka `confirmedLegacyAttemptPage` odrzuca obecnie nieznane pola w historycznym `attempts/{attemptId}`, zarówno w kopercie, w publicznym Attempt v1, jak i w zagnieżdżonym `rankingKey`. Zwraca osobne kopie wyłącznie dopuszczonych danych; odrzuca ukryte pola, symbole, akcesory i obiekty w polach skalarnych bez wywoływania getterów. Dotyczy także `correctAnswer`, `solution`, `fullSolution` i `rubric`, gdyby zostały omyłkowo zapisane w starym dokumencie. Odmowa powoduje odrzucenie całej zdalnej historii, bez częściowej aktualizacji stanu lokalnego. Jest to granica przetwarzania **po** pobraniu przez Firestore SDK, a nie ochrona przed transferem nieprawidłowego dokumentu z serwera.

Bieżący `read` legacy w Firestore nadal pozwala byłemu właścicielowi odczytać jego dawne dokumenty; także starsze klienty i bezpośrednie zapytania SDK nie korzystają z nowej kontroli UI. Nie zmieniono reguł, schematów, uprawnień ani danych. Konieczne pozostają testy Emulator, backup, audyt własności, IAM/Auth/App Check, kompatybilność i ręczne wdrożenie bez utraty historii. WP-07 PARTIAL.

---

## WP-07 — delete legacy tylko dla obecnego właściciela profilu (2026-10-31)

Reguły `delete` w `attempts` i `skillStats` wymagają obecnie historycznego `ownerUserId == request.auth.uid` **oraz** `ownsStudent(payload.studentId)`. Stary właściciel po przeniesieniu/usunięciu dziecka nie może już skasować zachowanego dokumentu; nowy właściciel też nie może go skasować bez zgodności koperty. To zabezpieczenie przed utratą danych, **nie** pełna migracja uprawnień: pozostawiony ze względu na zgodność legacy `read` nadal ufa historycznemu owner UID, a reguły nie są filtrami zapytań. Produkcyjne wdrożenie wymaga oddzielnego przeglądu zapytań i emulatora; wyłącznie kod w repo nie zmienia reguł już wdrożonych. Czyszczenie osieroconych rekordów powinno następować przez osobny, autoryzowany proces operatorski, nie przez stary klient. Bez sekretów, materiałów Sources, zmian schematu i migracji danych.

---

## WP-07 — exact options for combined read-only Admin preflight (2026-10-31)

The operator-only combined migration audit now requires an exact plain record with a single own data descriptor `db`. Unexpected fields, symbols, accessors, and custom prototypes are rejected without reaching the Admin inventory adapters, returning only a neutral error. This prevents unreviewed option keys being silently ignored, but is **not** a defense against side effects of arbitrary Proxy traps and is not a substitute for trusted SDK inputs. It neither changes Firestore Security Rules nor confirms actual per-owner access (Admin SDK bypasses client Rules). No credentials, child identifiers, source PDFs or private answer keys are recorded. SDK/emulator acceptance, backup, IAM/Auth/App Check, rollback, and manual approval remain open.

---

## WP-07 — bezpośrednie wejścia czterech audytów Admin (2026-10-31)

Wszystkie cztery eksporty operatorskie (`inspectLegacyAttemptAdminInventory`, `inspectAttemptV2AdminInventory`, `inspectAttemptMirrorCoverage`, `auditVersionedAttemptParents`) pobierają teraz argumenty **po wejściu do neutralnego try/catch** przez wspólny odczyt własnych deskryptorów danych. Getter `db`, `scanAllV2` albo `getStudent` nie jest wykonywany; odrzucane są także pola symboliczne, dodatkowe i odziedziczone. Błędy otrzymują dotychczasowe neutralne kody odpowiednich audytów. Proxy z własnymi pułapkami refleksji pozostaje niezaufanym obiektem — nie używać go w operacjach administracyjnych.

Moduły nie przyjmują poświadczeń, nie tworzą połączeń, nie zapisują prób, nie ujawniają nazw dzieci ani prywatnych odpowiedzi. To poprawka granicy argumentów, nie przegląd IAM ani dowód bezpieczeństwa Firebase Rules; Admin SDK omija reguły klientowe. Bez nowych uprawnień, deploymentu i produkcyjnego audytu. WP-07 PARTIAL.

---

## WP-07 — neutralne błędy na wejściu operatorskiego preflight (2026-10-30)

Parametry `summarizeAttemptAdminPreflight` i `inspectAttemptMigrationAdminPreflight` są teraz pobierane z **własnych deskryptorów danych dopiero wewnątrz bloku neutralizacji błędów**. Wcześniejsza destrukturyzacja argumentu w deklaracji funkcji uruchamiała getter `legacy` lub `db` przed `try`; wyjątek mógł przekazać dalej treść błędu, w tym dane prywatne. Zwykłe i odziedziczone gettery są teraz odrzucane bez ich wykonania. Nie jest to pełna ochrona przed efektami ubocznymi Proxy ani alternatywa dla zaufanego Admin SDK.

Nie dodano endpointu, uprawnień, sekretów, zapisu lub migracji Firestore. Raport nadal jest wyłącznie zagregowany, read-only i zawsze wymaga zgody operatora. Przed produkcją nadal wymagane są Rules/Admin Emulator, IAM/Auth/App Check, backup, audyt właścicieli, zgodność klientów, monitoring/rollback i zatwierdzenie manualne. WP-07 PARTIAL.

---

## WP-07 — regresje z rzeczywistymi adapterami i syntetycznym Admin SDK (2026-10-30)

`admin-migration-preflight.test.mjs` wywołuje kompozycję trzech skanerów na fikcyjnych dokumentach; nie importuje Firebase Admin SDK, nie otwiera połączenia, nie przechowuje nazw dzieci ani rzeczywistych odpowiedzi. Testy wymagają raportu wyłącznie z agregatów, neutralnego błędu w razie awarii lub zmiany rodzica/revision i stałego `manualApprovalRequired: true`. Są zabezpieczeniem regresyjnym kodu, **nie dowodem egzekwowania Firestore Rules**, gdyż Admin SDK omija reguły klientowe. Sekwencyjne skany nadal nie dają transakcyjnego snapshotu; do wdrożenia potrzebne są niezależny backup, IAM/App Check, Rules/Admin Emulator na fikcyjnych danych, zgodność starszych klientów, monitoring, rollback i ręczna akceptacja. WP-07 PARTIAL.

---

## WP-07 — zbiorczy, nietransakcyjny preflight operatorski (2026-10-30)

Nowy operator-only `inspectAttemptMigrationAdminPreflight` składa wyniki trzech istniejących skanów Admin SDK; odrzuca sprzeczne liczniki i zwraca wyłącznie agregaty. Nie loguje identyfikatorów ani danych dzieci, nie ujawnia prywatnych kluczy, nie zmienia kolekcji i nie rozszerza uprawnień klienta. Błędy SDK lub niespójne raporty dają neutralny wyjątek. **Każdy** wynik zawiera `manualApprovalRequired: true`, również bez anomalii. Skany następują po sobie i nie są transakcyjne — właściciel może zmienić się między nimi, co wymaga niezależnego backupu i kontroli operatora. Firebase Admin SDK omija Firestore Rules; zgodność izolacji klientów musi być oddzielnie sprawdzona w Rules Emulator. Brak jakiegokolwiek uruchomienia live/produkcyjnego oraz brak nowych sekretów. WP-07 PARTIAL.

---

## WP-07 — tylko agregaty przy porównywaniu historii legacy i v2 (2026-10-30)

`inspectAttemptMirrorCoverage` wymaga przekazanej przez operatora zaufanej instancji Firestore Admin. Moduł nie jest eksportowany do WWW/Android/Callable, nie tworzy połączenia, nie zapisuje danych i zwraca jedynie siedem wartości zbiorczych: liczniki obu magazynów, zgodnych kopii, konfliktów, braków v1/v2 i flagę przeglądu. Identyfikatory uczniów, UID, ścieżki, treści prób i prywatne odpowiedzi służą wyłącznie do chwilowego porównania w pamięci; nie są zwracane ani logowane. Prywatne pola, gettery, błędne metadane i niekompletny odczyt kończą się neutralnym błędem.

Zgodność kopii **nie dowodzi aktualnego prawa dostępu rodzica**, integralności punktacji, pełnego audytu danych ani spójności transakcyjnej. Admin SDK omija Firestore Rules. Nie wykonywano audytu live. Przed wykorzystaniem operatorskim obowiązkowe: niezależny backup i audyt rodziców, zgoda, IAM, Firebase Rules/Admin Emulator, koszty, monitoring, kompatybilność klientów, rollback i ręczne wdrożenie. **WP-07 PARTIAL.**

---

## WP-07 — prywatny audyt historii legacy bez ujawniania danych (2026-10-30)

Przygotowana biblioteka Admin SDK `inspectLegacyAttemptAdminInventory` nie daje klientom dodatkowych praw. Przegląda niefiltrowane `attempts` wyłącznie w zaufanym kontekście operatora i porównuje `ownerUserId` starego wyniku z aktualnym dokumentem ucznia. Zwraca tylko agregaty dotyczące brakujących rodziców i zmian właściciela; nie zapisuje ani nie loguje UID, nazw, wyników, odpowiedzi, źródeł czy ścieżek. Błąd Firestore, niespójne liczniki/rewizje lub nieprawidłowe koperty dają neutralną odmowę bez częściowej kopii danych.

Dwukrotne skanowanie **nie** stanowi transakcji, niezależnego backupu ani gwarancji wykrycia wszystkich zmian. Skrypt nie zmienia `firestore.rules`; starszy klient nadal może wykorzystywać historyczne `ownerUserId` w regułach legacy. Przed dowolnym produkcyjnym audytem: uprawnienia minimalne, zgoda operatora, backup, kontrola prywatności, emulator na fikcyjnych danych i limit kosztów. Przed migracją/rolloutem nadal: zgodność Android/WWW/PWA, IAM/Auth/App Check, monitoring, rollback i ręczny odbiór. WP-07 PARTIAL.

---

## WP-07 — aktywna historia legacy tylko z zatwierdzonych stron serwera (2026-10-30)

Bieżący odczyt WWW/PWA `attempts/{attemptId}` używa teraz `getDocsFromServer` zarówno dla zapytania indeksowanego, jak i stronicowanego fallbacku. `confirmedLegacyAttemptPage` przed odczytaniem danych któregokolwiek dokumentu wymaga `fromCache === false` i `hasPendingWrites === false` na całej stronie oraz na **każdym** dokumencie. Brak metadanych, niezgodne ID/ścieżka, obcy `ownerUserId` i niepoprawna koperta odrzucają całą historię neutralnym błędem; lokalne/pending wyniki nie są usuwane. Zapobiega to uznaniu lokalnego niezapisanej jeszcze próby za wynik potwierdzony w chmurze.

To nadal wyłącznie zabezpieczenie **nowego klienta**, a nie zmiana Firestore Rules. Starsze klienty/direct SDK nadal mogą odczytywać dokumenty po historycznym `ownerUserId`, niezależnie od obecnego właściciela ucznia. Nie wykonano transakcyjnego snapshotu, testów Rules/Admin Emulator, wdrożenia ani migracji. Przed zmianą reguł: backup, audyt osieroconych wyników, zgodność zapytań starych klientów, IAM/Auth/App Check, emulator, rollback i ręczny odbiór. **WP-07 PARTIAL.**

---

## WP-07 — aktywny odczyt historii legacy sprawdza bieżącego właściciela (2026-10-30)

Aktywne WWW/PWA nie powinno ufać samemu archiwalnemu `ownerUserId` w `attempts/{attemptId}`: po usunięciu lub przeniesieniu ucznia taki dokument nadal może wskazywać dawnego właściciela. `loadHistory` używa teraz `readCurrentOwnerLegacyHistory`: najpierw i na końcu pobiera przez `getDocsFromServer` owner-scoped listę `students`, wymaga potwierdzonych metadanych (bez cache i pending writes), nie więcej niż 200 profili i identycznego zestawu `studentId`. Każdy zwracany wynik musi dotyczyć ucznia z tej listy. Przy niezgodności nie zwraca żadnego zdalnego wyniku, nie zmienia lokalnej historii ani kolejki pending, nie przekazuje identyfikatorów dziecka lub komunikatu SDK. Sesja jest porównywana przez obiekt Auth, a nie samo UID.

**Granica ochrony:** to wyłącznie kontrola aktywnego klienta. Obecne reguły `/attempts` nadal pozwalają dawnemu właścicielowi odczytać własny historyczny dokument bez sprawdzenia bieżącej przynależności ucznia (także przez bezpośrednie SDK), a poprzedni właściciel może nadal żądać usunięcia takiego dokumentu. Nie deklarować pełnego rozwiązania serwerowej izolacji danych. Nałożenie `ownsStudent` na `allow read` bez projektu zapytań i Rules Emulator może zerwać aktualne zapytanie `where(ownerUserId == uid)`, bo reguły Firestore nie filtrują wyników. Rozwiązanie docelowe wymaga audytu osieroconych dokumentów, polityki retencji/odzyskania, testów zapytań i bezpiecznego wdrożenia magazynu v2. Dwa odczyty nie są snapshotem transakcyjnym. Dodatkowe odczyty mają koszt, a brak dostępu online nie potwierdzi historii zdalnej; lokalny zapis pozostaje zachowany.

W odizolowanym module Node.js 22.16.0 wykonano **8/8 skoncentrowanych testów PASS** i **2/2 kontroli składni PASS**. Test statyczny wiązania z `firebase.js` wymaga kompletnego checkoutu; tutaj plik powiązania sprawdzono oddzielnie w GitHub. Nie wykonano Firebase Rules/Admin Emulator, `npm ci`, pełnej macierzy offline, Android/WWW w przeglądarce ani operacji live. Actions pominięto z powodu limitu. **WP-07 PARTIAL.**

---

## WP-07 — stary owner UID nie poświadcza własności ucznia (2026-10-30)

Historyczna próba w `attempts/{attemptId}` może zachować poprzedni `ownerUserId`, nawet gdy jej uczeń został usunięty albo przeniesiony do innego konta. Dlatego przygotowany, nieaktywny odczyt v1/v2 porównuje zweryfikowane `payload.studentId` każdego wyniku z pełną listą uczniów bieżącego właściciela oraz ponownie potwierdza tę listę z serwera. Obce/osierocone wyniki nie opuszczają kontrolera; neutralna odmowa nie usuwa danych ani nie modyfikuje Room/cache. To nie jest nowa reguła Firestore ani zastępstwo dla Auth/App Check, Rules, backupu, audytu osieroconych danych, zgodności starych klientów i manualnej decyzji o migracji. Zapytania nie są transakcyjne. WP-07 PARTIAL.

---

## WP-07 — ponowna kontrola właściciela listy uczniów (2026-10-30)

Przygotowany, nadal **nieaktywny** klientowy odczyt historii v1/v2 nie może ufać liście `students` pobranej wyłącznie na początku stronicowania. Po wszystkich stronach wykonuje drugi odczyt wyłącznie z serwera, z filtrem `ownerUserId`, i wymaga identycznego zbioru ID oraz jawnego potwierdzenia właściciela, `fromCache:false`, `hasPendingWrites:false` i ciągłości sesji Auth. Zniknięcie, zmiana właściciela, pojawienie się dziecka lub podmiana przy stałym count oznacza neutralną odmowę bez wydania częściowej historii. Nie ma dodatkowego pola danych dziecka, uprawnień do prywatnych Sources/PDF lub answer keys ani zmian reguł i schematu.

Drugi odczyt **nie daje transakcyjnej spójności**, nie zastępuje server-side Rules/App Check i nie rozwiązuje osieroconych v2. Brak przeglądu produkcyjnych właścicieli, IAM, backupu, emulatorowych testów z rzeczywistym SDK, kompatybilności klientów, monitoringu i procedury przywracania; włączenie czytnika nadal wymaga manualnego zatwierdzenia. Weryfikacja w tej zmianie to adaptowane JS V8 64/64 PASS, nie natywny Node/Firebase Emulator. WP-07 PARTIAL.

---

## WP-07 — regresja metadanych niezatwierdzonych zapisów (2026-10-30)

Nawet odczyt `getDocsFromServer` może zawierać lokalne, oczekujące zapisy. Przygotowany adapter wymaga `fromCache === false` i `hasPendingWrites === false` dla zapytania **oraz każdego dokumentu**; brak metadanych jest odmową. Złożone testy na fikcyjnych rekordach były wcześniej oparte na niekompletnej atrapie. Fixture dostosowano do prawdziwego kontraktu, a trzy nowe regresje sprawdzają brak częściowego ujawnienia historii przy pending legacy, pending v2 i brakującym polu zatwierdzenia. Nie włączono nowej funkcji do klienta, nie zmieniono Firestore Rules/App Check ani danych dzieci. Testy V8 nie zastępują ręcznego odbioru Firebase Emulator, IAM, backupu i kompatybilności klientów. WP-07 PARTIAL.

---

## WP-07 — potwierdzone zapisy przed udostępnieniem historii (2026-10-30)

Nieaktywny czytnik Firestore Attempt v1/v2 nie może uznać `fromCache:false` za wystarczający dowód, że wszystkie dane zostały zapisane po stronie serwera. Odrzuca `hasPendingWrites:true` i brak `hasPendingWrites:false` na QuerySnapshot i każdym dokumencie. Błąd nie ujawnia identyfikatorów dzieci ani prywatnych treści i nie zastępuje dostępnej historii częściową kopią. Jest to warunek jakości przyszłego odczytu, **nie autoryzacja**: Firestore Rules/Auth/App Check, kontrola właściciela, backup, audyt danych i manualny rollout pozostają odrębne. Bez zmian kluczy odpowiedzi, Sources/PDF, uprawnień, schematów lub aktywnej aplikacji. WP-07 PARTIAL.

---

## WP-07 — granica czasu ukończenia w historii i migracji (2026-10-30)

Pole completedAt w prywatnych wynikach nie jest zaufane tylko dlatego, że ma typ string. Przed przygotowywanym odczytem v1/v2 i operatorskim backfill jest wymagany poprawny czas z offsetem RFC3339. Nieprawidłowy dzień, brak strefy lub nieczytelny czas powodują odmowę całego wsadu (neutralny komunikat), bez przepisywania rekordów lub ujawnienia danych dzieci. Odczyt chronologiczny porównuje rzeczywiste chwile UTC, nie lokalne napisy. Bez zmian w uruchomionym kliencie, Security Rules, App Check, IAM lub private answer keys; ręczna autoryzacja i backup nadal konieczne.

---

## WP-07 — deskryptory zewnętrznych wierszy historii (2026-10-30)

Przygotowany, nieaktywny `reconcileAttemptHistoryDualRead` odrzuca opakowania `{id,data}` i `{path,data}` z getterami jeszcze przed dostępem do `id`, `path` lub `data`. Wcześniej getter wiersza mógł wykonać kod i dopiero potem przekazać prawidłowy payload. Walidacja współdzieli istniejący mechanizm dokładnego kopiowania rekordów, a błędy pozostają neutralne, bez ścieżek, UID, rozwiązań i danych uczniów. Sprawdzenie deskryptorów nie eliminuje skutków ubocznych JS Proxy ani nie zastępuje zaufanego SDK, Firestore Rules, App Check, pełnego testu emulatorowego i ręcznego rollout gate. Brak zmian schematów i danych, brak aktywacji v2; WP-07 PARTIAL.

## WP-07 — inspekcja wejścia backfill bez uruchamiania accessorów (2026-10-30)

Uprzywilejowany create-only backfill sprawdza deskryptory rekordów i kopert zanim odczyta ich pola. Wcześniejszy odczyt `source.data` mógł uruchomić getter z wejścia operatora przed walidacją. Teraz zwykłe gettery legacy, istniejącego v2 i wyników `getLegacy` są odrzucane bez wykonania, a surowe błędy i dane dzieci nie trafiają do komunikatu. Weryfikacja nie obejmuje skutków ubocznych pułapek JS `Proxy` ani nie zastępuje zaufanego SDK, IAM, Auth/App Check, Rules Emulator, backupu i ręcznego odbioru. Przed produkcją nadal niezbędne są atomowe create-if-absent, niezależny audyt i procedura częściowego niepowodzenia. Zero migracji live; WP-07 PARTIAL.

---

## WP-07 — kopia referencyjna danych przed asynchronicznym backfill (2026-10-30)

Po weryfikacji danych operatorski backfill odłącza kopię źródłowych rekordów przed pierwszym `await`, a do `doc.create` przekazuje odrębny sprawdzony payload. Mutacja obiektów wejścia lub świeżych snapshotów w trakcie pracy adaptera nie może już niejawnie przesunąć podstawy porównania ani przemycić zmienionego payloadu. Błąd nadal oznacza neutralną odmowę bez ścieżek i danych ucznia. Nie zapewnia to izolacji Firestore, wycofania częściowego wsadu ani autoryzacji operacji: wymagane są backup, owner/IAM audit, Rules/Admin Emulator, Auth/App Check i ręczne zgody. Kod nadal nie jest używany w kliencie; WP-07 PARTIAL.

---

## WP-07 — dwufazowy create-only backfill, brak transakcyjności (2026-10-30)

Zanim operatorski `copyLegacyAttemptsCreateOnly` zapisze choć jeden `Attempt v2`, weryfikuje całą partię: właściciela, kompletność/zgodność koperty, identyfikator, punktację, niezmienność źródła i brak celu. W drugim przebiegu każda pozycja jest ponownie sprawdzana tuż przed create-only. Nie wolno wnioskować z tego o atomowości: po pierwszym `doc.create` późniejsza awaria może zostawić część wyników. Nie jest wykonywany rollback, a ponowne uruchomienie wymaga niezależnej oceny już utworzonych dokumentów. Żadnych identyfikatorów dzieci lub wyjątków Admin SDK w komunikacie, logach i kliencie; prawa właściciela i zapisy wymagają dalszych osobnych kontroli IAM, Rules Emulator, backupu i zgód operatora. Moduł nie jest aktywny ani dostępny z Android/WWW.

---

## WP-07 — potwierdzanie właściciela i rewizji rodzica (2026-10-30)

Pierwszy skan dokumentów `attemptsV2` może wykorzystać właściciela profilu, który został zmieniony przed końcem audytu. Dlatego operatorska inwentaryzacja przechowuje tymczasowo w pamięci status i znacznik `updateTime` rodziców oraz sprawdza je ponownie po drugim skanie wyników. Zmiana właściciela, profilu lub istnienia rodzica odrzuca cały wynik neutralnym błędem. Prywatne identyfikatory, ścieżki i właściciele nie opuszczają funkcji; dodatkowe odczyty muszą odbywać się wyłącznie pod zaufanym IAM Admin SDK, nigdy w kliencie. Brak atomowej izolacji i manualny obowiązek kontroli Rules, App Check, backupu oraz rollbacku pozostają bez zmian. WP-07 PARTIAL.

---

## WP-07 — tymczasowe sprawdzanie rewizji historii w Admin SDK (2026-10-30)

Dwukrotny operatorski skan wszystkich `attemptsV2` chwilowo przechowuje tylko w pamieci sciezki i `DocumentSnapshot.updateTime`; sprawdza je ponownie, aby wykryc czesc edycji i podmian przy niezmienionej liczbie rekordow. Mapy metadanych ani tresc wynikow nie trafiaja do odpowiedzi, logow, kodu klienta czy repo; zwracane sa tylko zagregowane liczniki. Brak poprawnego updateTime, duplikat, uciecie lub blad powoduje neutralna odmowe. Dwa skany nie dowodza spojnosci transakcyjnej, a Admin SDK omija reguly klienta. Wymagany pozostaje backup, weryfikacja IAM/indeksow, Rules/App Check, prawdziwy emulator, rollback i reczna zgoda operatora. Bez deployu i audytu live. WP-07 PARTIAL.

---

## WP-07 — tylko operatorski odczyt i ograniczenie dowodow inwentaryzacji v2 (2026-10-30)

`tools/attempt-backfill/admin-v2-inventory.mjs` nie inicjuje SDK ani poswiadczen. Zaufany administrator musi sam przekazac instancje Firestore Admin z prawidlowym IAM; Admin SDK omija Security Rules, dlatego modul **nie** jest przeznaczony dla Androida, WWW/PWA, publicznych endpointow ani logowania identyfikatorow dzieci. Bez filtrowania wlascicieli skanuje `attemptsV2` (aby wykryc osierocone dokumenty), sprawdza rodzica kazdej proby i zwraca tylko zbiorcze liczniki. Porownuje count przed oraz po stream; skrot lub blad SDK daje neutralna odmowe, ale rowne count nie gwarantuja, ze dane byly spojne w czasie lub nie zmienily wlasciciela w trakcie. Nie korzystac z wyniku jako zezwolenia na migracje.

Zapis, zmiana uprawnien, deploy Rules, klucze i eksport prywatnych PDF pozostaja poza tym zakresem. Nadal obowiazuje manualny backup, autoryzacja operatora, polityka zgodnosci starych klientow, emulatory, recenzja IAM, Auth/App Check, rozliczen, TTL, monitoringu i rollback. Izolowane testy Node 9/9 PASS na atrapach; brak rzeczywistego SDK i danych live. **WP-07 PARTIAL.**

---

## WP-07 — bezpieczny odczytowy audyt osieroconych Attempt v2 (2026-10-30)

Nie wolno wnioskować o braku osieroconych wyników z samej listy aktywnych uczniów ani z klientowego odczytu: Firestore zachowuje podkolekcje po usunięciu dokumentu nadrzędnego. Biblioteka operator-only skanuje **dostarczony** pełny strumień v2, bezpośrednio sprawdza rodziców i nie zwraca identyfikatorów dzieci, ścieżek, PDF, kluczy ani treści prób. Błędna tożsamość, duplikat, awaria odczytu i przekroczony limit zatrzymują audyt; brak wyniku nie oznacza braku danych. Audyt wymaga osobnej autoryzacji Admin SDK, kompletności enumeracji oraz ręcznego przeglądu rozbieżności. Nie jest dowodem transakcyjnej spójności ani substytutem Rules/App Check, backupu, rollbacku czy emulatora. Brak usuwania lub migracji danych. WP-07 PARTIAL.

---

## WP-07 — odmowa kopii niespójnych wyników do Firestore v2 (2026-10-30)

Privileged create-only backfill nie przenosi już wyniku z poprawnymi typami liczbowymi, lecz fałszywym procentem (np. 2/10 i 99%) ani wyniku z zerowym maksimum lub punktami ponad maksimum. `isCoherentAttemptScore` jest wspólną kontrolą dla nieaktywnego reconciler i przyszłej migracji; działa przed zwróceniem wyniku dry-run i ponownie na świeżo pobranym źródle przy zapisie. Odmowa nie zwraca ścieżek, ID uczniów, prywatnych odpowiedzi ani surowych błędów SDK. Stary wpis pozostaje nietknięty, operator musi go osobno zweryfikować. Nie utworzono nowej ścieżki uprawnień, nie wdrożono Rules, nie wykonywano backfillu ani nie aktywowano v2. Testy natywne w izolowanym podzbiorze: 16/16 PASS; Firebase Emulator i manualne bramki pozostają wymagane.

---

## WP-07 — walidowana granica odczytu owner-scoped (2026-10-30)

Nowy, **niewłączony w runtime** `collectValidatedOwnerAttemptHistory` (moduł `web/src/attempt-validated-read.js`) nie pozwala wywołującemu przypadkowo pominąć walidatora: łączy pobranie stron v1/v2 wyłącznie po właścicielu, sprawdzenie kompletności i ścisłe filtrowanie `Attempt v1`. Zwraca tylko oczyszczone rekordy, nigdy raw `DocumentSnapshot` ani `{ownerUserId,payload}`; neutralizuje błędy dostawcy i zachowuje zmianę sesji jako odrębny bezpieczny status. `sessionIsCurrent` ma być związane z obiektem Auth, nie samym UID; parametry z UI nie mogą zastępować tożsamości rodzica. Testy 8/8 w adaptowanym V8 z blobów GitHub, a nie w emulatorze. Nie zmieniono reguł ani usług live. Security Rules, App Check, testy współbieżności, backup, ręczny deploy i zgodność starych klientów pozostają obowiązkowe. Wielozapytaniowe wyniki nadal nie stanowią transakcyjnego snapshotu. **WP-07 PARTIAL.**

---

## WP-07 — owner-scoped Firestore SDK read preparation (2026-10-30)

Nieaktywny w runtime adapter `web/src/attempt-firestore-pages.js` wymaga server-only snapshotów i sprawdza niezmienność sesji między await, zweryfikowane dokumenty uczniów, właściciela każdej koperty, ścieżki i kursor jednorazowy. Nie korzysta z collectionGroup ani z client-supplied student IDs; każdy query ma owner filter. Cache, niepełny wynik, zbyt liczne profile, nieznana odpowiedź SDK, obcy właściciel i wylogowanie kończą się neutralną odmową, bez wyświetlania raw błędów lub prywatnych metadanych. **To nie zastępuje Firestore Security Rules, Auth ani App Check** i nie gwarantuje spójności wielu stron przy współbieżnych zmianach. Wynik zawiera prywatne surowe rekordy; dopiero ścisła walidacja dual-read może przygotować bezpieczną historię. Żadnego odczytu live, publikacji Sources/PDF, dostępu do odpowiedzi aktywnego testu, migracji ani deploymentu nie wykonano; obowiązują ręczne bramki WP-07. 13/13 testów atrap adaptera i 11/11 koordynatora na odtworzonym podzbiorze Node PASS, emulatory nieuruchomione. **WP-07 PARTIAL.**

---

## WP-07 — brak cichego ucięcia historii WWW (2026-10-29)

Legacy `loadHistory` nie może zwracać pozornie kompletnej listy, jeśli zapytanie indeksowane lub fallback widzi ponad 500 rekordów. Sentinel indeksu sprawdza surową liczbę dokumentów **przed** filtrowaniem; fallback odrzuca ponadlimitową listę. Neutralne `history/too-large` nie zawiera ścieżek, identyfikatorów uczniów ani informacji SDK. Synchronizacja po błędzie nie zastępuje lokalnej historii niepełnym wynikiem. Limit nie jest autoryzacją: owner isolation nadal musi zapewniać Firebase Rules/Auth/App Check, a `orderBy` może wykluczyć dokumenty z brakującym polem, więc ten podpakiet nie stanowi dowodu pełnego snapshotu. Nie dotknięto danych dzieci, prywatnych Sources/PDF, klucza odpowiedzi ani produkcji. **WP-07 PARTIAL.**

---

## WP-07 — granica sesji i pełność przyszłego odczytu Attempt v2 (2026-10-29)

Dla planowanego dual-read dodano niezależny od SDK helper `collectCompleteOwnerAttemptSnapshots`: wywołujący musi dostarczyć zapytania po właścicielu, ograniczone do uczniów tego rodzica, i porównywanie **tożsamości sesji** po każdym `await`. Przy błędzie lub niepełnej stronie pomocnik odmawia przekazania częściowego wyniku i nie wypisuje surowego błędu dostawcy. Nie egzekwuje sam Firestore Rules, nie potwierdza spójności snapshotu w czasie, nie wysyła danych do sieci i nie jest uruchomiony w WWW/Android. Surowe dokumenty z helpera NIE są bezpiecznym payloadem UI — przed użyciem trzeba wykonać istniejący ścisły `reconcileAttemptHistoryDualRead`, bez ujawniania pól klucza odpowiedzi. Reguły, App Check, backup i manualny rollout pozostają obowiązkowe. **WP-07 PARTIAL.**

---

## WP-07 — granica zaufania dla przyszłego dual-read Attempt (2026-10-29)

Pure helper `web/src/attempt-dual-read.js` ponownie weryfikuje ownerUid w każdej kopercie oraz identyfikatory dokumentów obu magazynów. Akceptuje wyłącznie jawną allowlistę pól `Attempt v1` i zagnieżdżonego `rankingKey`; odrzuca prywatne odpowiedzi, niezaufane pola, nieprawidłowe gettery/proxy i niezweryfikowaną kwalifikację rankingu. Rozbieżne kopie jednego ucznia i próby nie są automatycznie scalane: neutralny błąd pozostawia dotychczasowy cache bez zmian. To wyłącznie kontrola lokalnych danych **po** autoryzowanym odczycie; nie zastępuje Firestore Rules, Auth, App Check, ochrony zmiany sesji ani testów emulatorowych. Żadne zapytanie, zapis, migracja danych dzieci ani produkcyjny deploy nie miały miejsca. **WP-07 PARTIAL.**

---

## WP-07 — bezpieczny szkielet backfillu Attempt v2 (2026-10-29)

Privileged `tools/attempt-backfill/create-only.mjs` przeprowadza domyślnie **wyłącznie dry-run** i zwraca liczniki bez danych osobowych. Wariant zapisu wymaga ręcznie potwierdzonych backupu, Firebase Rules Emulator, deployu Rules i autoryzacji; same booleany `approvals` nie stanowią weryfikacji tych działań. Nie ma produkcyjnego adaptera ani wywołania Firebase w tym podpakiecie.

Ponieważ Admin SDK omija Security Rules, biblioteka ponownie sprawdza właściciela zarówno kopii Attempt v1, jak i rzeczywistego dokumentu ucznia (`getStudentOwner`). Dodatkowo odrzuca nadmiarowe/niestandardowe pola Attempt/RankingKey, prywatne odpowiedzi i `rankingEligible:true`, zmiany źródła między preflightem i odczytem oraz każdy istniejący v2 target. Jedyna dozwolona operacja zapisu adaptera to atomowe `doc.create`, bez nadpisania i bez automatycznego retry. Błąd nie zwraca surowej diagnostyki SDK ani treści rekordów. Częściowo wykonany przebieg wymaga nowego snapshotu i ręcznego sprawdzenia przed wznowieniem.

Nie zmieniono reguł, schematów, Room, testów w aktywnej sesji, prywatnych Sources/PDF ani dostępu do PrivateAnswerKey. Odbiór uprawnień produkcyjnych, App Check, reguł i danych pozostaje manualny. WP-07 nadal PARTIAL.

---
## WP-07 — granica właściciela dla przygotowanej historii v2 (2026-10-29)

Reguły nowego `students/{studentId}/attemptsV2/{attemptId}` wymagają istniejącego, należącego do zalogowanego rodzica dokumentu ucznia, zgodności `payload.studentId` i `payload.attemptId` ze ścieżką, ochrony przed zmianą ucznia na update oraz odrzucenia prób klienta z `rankingEligible:true`. Nie otwierają dostępu do `privateAnswerKeys`, `sourceMetadata` ani Sources/PDF. Stare `attempts/{attemptId}` nadal używają dotychczasowych reguł. Dodatkowy lokalny preflight nie przenosi ani nie loguje danych dzieci; wylicza jedynie ścieżki i rozdziela nowe targety od wymagających przeglądu. Nie przywraca wyników, które zostały już nadpisane w legacy.

**Nie wykonano** Firebase Rules Emulator, deployu, prawdziwych kont/Auth/App Check, backfillu ani przełączenia klientów. Nowe reguły w repo nie są jeszcze regułami produkcyjnymi; przed rolloutem wymagane testy, przegląd i jawne zatwierdzenie. Plan bezpiecznej migracji: `docs/ATTEMPT_STORAGE_V2_WP07.md`. WP-07 PARTIAL.

---

## WP-07 — ochrona wyniku innego ucznia przy kolizji `attemptId` (2026-10-29)

Właściciel może posiadać wiele profili uczniów. Historyczna kolekcja `attempts/{attemptId}` nie rozróżnia ich na poziomie ścieżki; w obrębie jednego konta zapisy dla identycznego ID mogły podmienić wynik drugiego dziecka. Nowa Firestore Rule wymusza niezmienność studentId przy update. WWW/PWA odróżnia parę identyfikatorów podczas lokalnego usuwania/potwierdzania synchronizacji, a usunięcie z Firestore odbywa się w transakcji z kontrolą właściciela i ucznia, zapobiegając wyścigowi między odczytem a usunięciem. Przy konflikcie nie ujawnia ścieżek/danych ucznia i nie usuwa oczekującego rekordu.

Nie jest to serwerowe potwierdzenie punktacji ani migracja klucza dokumentu. Nadal potrzebne Firebase Rules Emulator, kontrola żywych kont, App Check, audyt kolizji istniejących danych i zatwierdzony deploy Rules. Prywatne Sources/PDF i PrivateAnswerKey nie zostały zmienione.

---

## WP-07 — bezpieczne łączenie historii różnych uczniów (2026-10-29)

Po pobraniu prób Firestore historia WWW/PWA była deduplikowana wyłącznie po `attemptId`; dwa profile uczniów z takim samym identyfikatorem mogły wzajemnie wypierać wpisy w lokalnym widoku. Ponadto lokalny rekord z pozornie liczbową, ale niespójną punktacją mógł zastąpić poprawny rekord zdalny o tym samym identyfikatorze. `mergeArchivedHistory` używa teraz pary (studentId, attemptId) oraz tego samego sprawdzenia spójności punktów i procentu, co prezentacja statystyk. Przy identycznej parze poprawny wynik ma pierwszeństwo przed wadliwym; przy równoważnej jakości zachowujemy dotychczasową przewagę danych lokalnych. Pojedynczy uszkodzony wpis nadal pozostaje w historii do wyjaśnienia. Nie dokonujemy destrukcyjnej migracji ani nie zmieniamy schematu `Attempt v1`.

To ochrona lokalnego scalenia, a **nie** naprawa kolizji identyfikatorów dokumentów na serwerze, autoryzacja Firestore ani certyfikacja punktacji. Nadal obowiązują reguły właścicielskie, App Check i zakaz rankingowania niezweryfikowanych prób. Bez zmian danych dzieci, prywatnego klucza odpowiedzi, biblioteki Sources/PDF, Room i Firebase Rules. Skupione testy Node 22 uruchomione na odtworzonych modułach: **7/7 PASS**, kontrola składni **2/2 PASS**; nie uruchomiono całej aplikacji/SDK. WP-07 pozostaje PARTIAL.

---

## WP-07 — niespójne procenty w prywatnej historii WWW (2026-10-29)

Historia przywrócona z lokalnej kopii lub Firestore nie jest autorytatywnym źródłem punktacji. Sam liczbowy typ i zakres 0–100 nie wystarczały: zapisany procent mógł być inny niż wynika z punktów i zawyżać statystyki. `web/src/history-score-text.js` przelicza procent z `totalPoints/maxPoints` według reguły lokalnego legacy scorera, z tolerancją pół punktu procentowego dla starszych zaokrągleń. Widok, średnia i najlepszy wynik nie wykorzystują niespójnego procentu. Wadliwy rekord pozostaje lokalnie (w tym w eksporcie), lecz jest oznaczany jako nieprawidłowy i pomijany w średniej. Przy braku poprawnych rekordów wyświetlane jest „—”, a nie 0% udające ocenę. To ochrona integralności prezentacji, nie serwerowe potwierdzenie wyniku, uwierzytelnienie użytkownika lub zastępstwo Firestore Rules. Nie zmieniono dostępu do klucza odpowiedzi, schematów, Room, danych dzieci ani prywatnych Sources/PDF.

Wykonano izolowane testy native Node 12/12 i kontrolę składni helpera/testu 2/2; pełna aplikacja i Firebase Emulator wymagają osobnego odbioru. WP-07 nadal PARTIAL.

---

## WP-07 — nieufna punktacja z zapisanej historii WWW (2026-10-29)

W historii WWW zapis lokalny lub zdalny może zawierać stare lub uszkodzone pola. Interpolacja `totalPoints`/`maxPoints` jako surowego HTML stanowiła ryzyko wyświetlenia aktywnego znacznika po odtworzeniu lokalnej historii. `presentHistoryScore` akceptuje wyłącznie skończone liczby i sensowny procent; przy błędnym rekordzie zwraca neutralny opis, a `main.js` dodatkowo koduje wynik przed `innerHTML`. Nie podejmujemy destrukcyjnej migracji ani nie usuwamy historii ucznia. Także nagłówek ukończonego wyniku koduje punktację.

Jest to kontrola prezentacji starych danych, nie autoryzacja Firestore, gwarancja wiarygodności klienta lub server-side scoring. Brak zmian do schematów/Room/Rules/App Check, dzieci, prywatnych Sources/PDF i granicy `PrivateAnswerKey`. Lokalne 7 testów Node dla helpera nie zastępuje testów WWW w prawdziwej przeglądarce i Firebase Emulator.

---

## WP-07 — odrzucanie odpowiedzi Firestore z poprzedniej sesji WWW (2026-10-29)

Dane listy uczniów, rankingu oraz wyniki operacji `saveStudent`, `saveAttempt` i `removeAttempt` nie powinny zasilać aktualnego widoku po zmianie konta. Wspólny `runInAccountSession` w `web/src/account-session-guard.js` wymaga tego samego obiektu Firebase Auth przed i po pracy asynchronicznej; zapis lub usunięcie po wcześniejszym odczycie wymaga dodatkowej kontroli przed zmianą danych. Historia WWW sprawdza obecnie także ponowne logowanie na ten sam UID, jeżeli instancja użytkownika jest inna. Nieczytelne `auth.currentUser` skutkuje neutralnym `session/changed`, bez kopiowania diagnostyki SDK do interfejsu.

Ta ochrona zapobiega zużyciu spóźnionego wyniku po stronie klienta. Nie cofa operacji już wysłanej do Firestore i nie zastępuje reguł właścicielskich, Auth, App Check ani zaufanego backendu. Nie zmienia schematów, profili, danych dzieci, Room, treści źródeł PDF ani separacji publicznego testu od prywatnych odpowiedzi. Testy natywne helpera 6/6 PASS; brak testu rzeczywistego SDK/Emulatora i przeglądarki, więc pełny odbiór WP-07 pozostaje otwarty.

---

## WP-07 — poufność diagnostyki WWW przy zmianie konta (2026-10-29)

Diagnostyka Firebase w Ustawieniach WWW wcześniej dodawała `String(error?.code)` do wyświetlanego JSON. Kod błędu jest niezaufaną wartością SDK i może zawierać prywatną ścieżkę Sources/PDF, token lub identyfikator, mimo że zwykły komunikat jest już bezpieczny. Teraz `diagnosticErrorCode` publikuje wyłącznie stałe, rozpoznane kody albo neutralne kategorie; nie wykonuje niejawnej konwersji obiektów, a błędy getterów i Proxy kończą się `unknown`.

Wyniki asynchronicznych kontroli App Check, liczby profili i odczytu historii nie mogą zostać pokazane po zmianie konta. `collectAccountDiagnostics` odrzuca wtedy całą diagnostykę z `session/changed`; nie zwraca częściowego raportu poprzedniego użytkownika. Jest to ochrona prezentacji i asynchronicznego stanu klienta, a nie zastępstwo Firebase Security Rules, App Check ani testu produkcyjnych uprawnień. Brak zmian danych dzieci, Room/Firestore, schematów, klucza odpowiedzi i prywatnych PDF.

Natywne testy pełnego checkoutu i próby na prawdziwych kontach w przeglądarce pozostają do wykonania. Koncentrowane próby V8 i zapisane regresje są wymienione w ROADMAP.

---

## WP-07 — odrzucanie spóźnionej historii po zmianie konta WWW (2026-10-29)

Samo odfiltrowanie `ownerUserId` w zapytaniu Firestore nie zapobiega opóźnionemu odtworzeniu historii w interfejsie po wylogowaniu. `readHistoryWithFallback` sprawdza aktualną sesję także przed i po ścieżce indeksowanej; przy zmianie konta odrzuca wynik przez `session/changed` i nie przełącza UI na odczyt fallback po starym błędzie indeksu. Odczyt właściciela nadal jest ograniczony regułami Firestore i właścicielskimi filtrami; to dodatkowa granica przeciw wyścigom asynchronicznym, **nie** dowód na kompletną izolację backendu. Nie zmieniono Rules, kolekcji, danych uczniów ani prywatnych materiałów. Regresje: 24/24 testów w adaptowanym V8; brak natywnego środowiska WWW i Firebase Emulator.

---

## WP-07 — niezaufane akcesory błędów SDK w kliencie WWW (2026-10-29)

Wyświetlane komunikaty WWW są wybierane z ograniczonych, statycznych tekstów. Pola `code` i `message` obiektów SDK nie są już niejawnie rzutowane na napis: nieprymitywne wartości, gettery rzucające wyjątek, odwołane Proxy i bardzo długie wartości są traktowane jako nierozpoznane. Identyfikacja brakującego indeksu wymaga jednocześnie kodu Firestore `failed-precondition` i bezpiecznego tekstowego sygnału indeksu. W jednej operacji `errorMessage` kod jest odczytywany raz, a rozpoznane statyczne kody nie wymagają odczytu niebezpiecznego `message`. Nie przesyłamy surowych ścieżek Sources/PDF, tokenów ani diagnostyki SDK do komunikatu użytkownika.

Jest to granica prezentacji i obsługi fallbacku historii, **nie** dowód anonimowości logów Firebase, ochrony przed ręcznie zmienionym kodem WWW, izolacji `PrivateAnswerKey` lub produkcyjnego testu reguł i App Check. Nie zmieniono danych dzieci, schematów, Room/Firestore, Rules ani źródeł PDF. Kontrole V8 mają zakres ograniczony; manualne bezpieczeństwo i backend WP-07 pozostają do odbioru.

---

## WP-07 — brak cichego obcinania matematycznych tekstów grafiki (2026-10-29)

W danych diagramów napisy dłuższe niż limity klienta są odrzucane, a nie skracane: skrót mógł zmienić jednostkę, równanie albo podpis potrzebny do poprawnego rozwiązania zadania. Podany `title` musi być napisem; brak opcjonalnego tytułu pozostaje dozwolony. To ograniczenie integralności prezentacji w Android/WWW, nie dowód poprawności matematycznej ani pełnej izolacji `PrivateAnswerKey`. Nie zmieniono dostępu do Firestore, Room, App Check, danych dzieci ani prywatnych Sources/PDF. Odbiór na urządzeniach, SDK i emulatorach pozostaje otwarty.

---

## WP-07 — nieprzekłamywanie opisów danych wizualnych (2026-10-29)

Etykiety generowanych diagramów nie mogą powstawać z `null`, booleanów i obiektów przez niejawne rzutowanie na tekst. Parsery Android/WWW odrzucają też nieznane pola `labels` wielokąta oraz nazwy punktów osi mogące zostać pominięte w zwykłym obiekcie JavaScript (np. `__proto__`). To ochrona integralności zadania, nie walidacja jego poprawności matematycznej. Nie zmieniono uprawnień, danych dzieci, Firestore, prywatnych Sources/PDF ani izolacji klucza odpowiedzi. Weryfikacja klienta na realnych urządzeniach i odbiór WP-07 nadal otwarte.

---

## WP-07 — brak cichego usuwania błędnych diagramów (2026-10-29)

Obecne, lecz błędnie typowane kolekcje danych wizualnych są odrzucane przez Android i WWW zamiast zastępowane pustym schematem. Dotyczy `filledCells`, `points`, `labels` i `faceLabels`. W WWW nienullowy fałszywy payload grafiki nie może być ukrywany przez renderer; brak grafiki `null` nadal jest dozwolony. Chroni to spójność prezentowanego zadania, ale nie dowodzi matematycznej poprawności diagramu i nie zastępuje niezależnej weryfikacji generatora. Bez zmian autoryzacji, prywatnego klucza odpowiedzi, danych uczniów, Firebase, Room, App Check lub Sources/PDF. Pełny odbiór klientów nadal manualny; WP-07 PARTIAL.

---

## WP-07 — spójność danych liczbowych diagramów WWW (2026-10-29)

Normalizator `web/src/visual.js` odrzuca teraz dane numeryczne będące `null`, booleanami, pustymi napisami, obiektami lub tablicami: nie są one wiarygodną wartością 0. Wadliwe jawne `yMax` nie jest ukrywane przez domyślną skalę wykresu. Chroni to przed fałszywym przedstawieniem danych uczniowi, nie jest jednak dowodem matematycznej poprawności diagramów AI ani serwerowej izolacji answer key. Poprawne liczby i tekstowe liczby dziesiętne zachowują dotychczasowe odwzorowanie. Regresje Node zapisano; wykonano tylko skoncentrowane próby V8. Żadnych zmian danych uczniów, Firestore, Room, App Check, źródłowych PDF i uprawnień.

---

## WP-07 — komunikaty błędów WWW bez danych prywatnych (2026-10-29)

Komunikaty wyświetlane w interfejsie nie powinny bezpośrednio zawierać `error.message` ani nieznanego `error.code` dostawców. Mogą tam trafić adresy prywatnych Sources/PDF, fragmenty ścieżek, identyfikatory uczniów i tokeny. `cloud-utils.errorMessage` korzysta teraz ze statycznych, rozpoznanych komunikatów dla znanych błędów; nieznane błędy, sztuczne błędy indeksu oraz kody `ai/*` i `vertexAI/*` nie ujawniają wartości pól diagnostycznych. Wyszukiwanie w mapie komunikatów obejmuje wyłącznie własne klucze. Nie jest to mechanizm usuwania danych z logów SDK ani ochrona przed wyciekiem w innych kanałach; wymaga odrębnego przeglądu produkcyjnego.

Nie zmieniono zasad dostępu, modeli Firestore/Room, App Check, schematów, prywatnych materiałów źródłowych ani przekazywania odpowiedzi podczas aktywnych testów. Regresję dodano do testów WWW; pełny odbiór Node, emulatorów i przeglądarki nadal pozostaje otwarty. WP-07 PARTIAL.

---

## WP-07 — spójny eksport historii po ukończeniu WWW (2026-10-29)

Lokalna aplikacja WWW nie uznaje już dowolnego `finishedAt` i
`result` za podstawę eksportu próby. Daty muszą być poprawnymi
milisekundami UTC i należeć do obsługiwanego zakresu do roku 9999;
przed zapisem historii ponownie oceniane są odpowiedzi i sprawdzana
jest spójność wyników oraz szczegółów arkusza. Zmiana zapobiega
przypadkowej synchronizacji uszkodzonej historii, ale nie chroni
przed świadomą manipulacją klientem JavaScript. `rankingEligible`
pozostaje `false`; serwerowe rozdzielenie `PublicTest` i
`PrivateAnswerKey`, autoryzację oraz potwierdzanie rankingów
realizują kolejne etapy platformy. Testy z Firebase Rules,
App Check i prawdziwym backendem nadal nie zostały wykonane.
Nie zmieniano danych dzieci, źródłowych PDF ani uprawnień.

---

## WP-07 — integralność lokalnego wyniku przed eksportem rozwiązań (2026-10-29)

Sam poprawny `finishedAt` i kilka pól scoringu nie wystarczają:
widok wydruku z odpowiedziami wymaga kompletnego, wewnętrznie
zgodnego wyniku deterministycznego scorera i identyfikatorów
aktualnego arkusza. Błędne sumy, punktacja, liczniki oraz
sprzeczne flagi zatrzymują wariant z odpowiedziami. Nie jest
to odporny na manipulację dowód ukończenia testu: WWW legacy nadal
ma klucz lokalnie; docelowe `PublicTest/PrivateAnswerKey`
muszą być rozdzielone przez zaufany backend. Żadnych zmian
reguł Firebase, App Check, prywatnych Sources/PDF ani danych dzieci.
Pełne testy klientów, przeglądarki i serwera nadal wymagane.

---

## WP-07 — niepełny wynik nie odblokowuje wydruku rozwiązań (2026-10-29)

W lokalnej aplikacji WWW sama obecność `finishedAt` i dowolnego
obiektu `result` (np. `{}`) nie wystarcza do eksportu z odpowiedziami.
Wymagany jest kompletny wynik obejmujący statystyki i wiersze z
identyfikatorami aktualnych pytań. `finishSession` odmawia zapisu
zakończenia z błędnym czasem bez usuwania odpowiedzi. To zamyka
przypadkowe odblokowanie przy uszkodzonym stanie, **nie** chroni przed
celowym modyfikowaniem kodu lokalnego ani nie zastępuje prywatnego
serwerowego `PrivateAnswerKey`. Bez zmian schematu, Firestore Rules,
Room, App Check, danych dzieci i prywatnych Sources/PDF.
Pełne testy klientów, przeglądarki i backendu pozostają do wykonania.

---

## WP-07 — kodowanie metadanych w oknie wydruku WWW (2026-10-29)

Eksport WWW/PDF tworzy HTML w nowym oknie przez `document.write`. Dwa wcześniej niekodowane pola `profile.grade` i `question.points` mogły w razie spreparowanych danych wprowadzić aktywne znaczniki, mimo kodowania polecenia, opcji i objaśnień. Oba pola przechodzą teraz przez istniejące `escapeHtml` — bez zmiany kontraktu i punktacji. Regresja obejmuje zwykły wydruk oraz wariant z rozwiązaniami po zakończeniu próby; nie osłabiono bramki chroniącej aktywne podejście.

Rzeczywiste kontrole: Node.js 22.16.0, moduł i test identyczne z blobami GitHub, **4/4 testy PASS** i **2/2 `node --check` PASS**, w izolowanym katalogu z atrapą renderera, gdy `visual: null`. Nie wykonywano browser E2E, Vite, kompletnej macierzy, Firebase Emulator, Android/Gradle ani produkcyjnego wdrożenia. Nie zmieniono Room, Firestore, Rules, App Check, prywatnego klucza, materiałów Sources/PDF ani pakietów. Właściwa izolacja answer key wymaga serwerowego PublicTest/PrivateAnswerKey; WP-07 pozostaje **PARTIAL**.

---

## WP-07 — minimalne środowisko dla lokalnych regresji Node (2026-10-28)

Runner offline nie przekazuje do procesów testowych odziedziczonych
sekretów, konfiguracji npm/cloud/proxy ani ustawień NODE_*.
Zamiast tego dopuszcza tylko podstawowe klucze systemowe i locale.
To ograniczenie nie chroni przed testem, który samodzielnie odczyta
pliki użytkownika lub uzyska dostęp do sieci; wykonuj wyłącznie
zaufany kod. Samodzielna bramka: Node 22, 4/4 testy PASS, składnia
2/2 PASS; pełna macierz/emulatory nieuruchomione. Bez zmian w
danych dzieci, prywatnych Sources/PDF, Firestore Rules, App Check
czy granicy publicznego arkusza i prywatnego klucza. WP-07 PARTIAL.

---

## WP-07 — zachowawcze formaty symboliczne odpowiedzi numeric (2026-10-28)

Bramka nowego generatora `numeric` obsługuje proste zakotwiczone zapisy
pierwiastków `√(2)`, `√(π)`, `√π` oraz wyrażenia z `π` i `e`,
w tym `x=π` i `π+e`. Wcześniej odrzucano je przy braku cyfry
na początku albo w całej odpowiedzi. To NIE jest parser matematyczny:
złożone lub nieobsługiwane formy mogą wymagać regeneracji zadania.
Zachowano odrzucanie `√(2)tekst`, `π+owoc`, błędnych operatorów
i dawnych nie-numerycznych odpowiedzi. Granica PublicTest/PrivateAnswerKey
i punktacja istniejących danych nie zmieniają się.
Natywne skoncentrowane testy Node 22: 13/13 PASS, ale pełny checkout
oraz instalacje i emulatory nadal wymagają wykonania. WP-07 PARTIAL.

---

## WP-07 — nieprawidłowy operand w nowej odpowiedzi liczbowej (2026-10-28)

Podczas generowania prywatnego klucza i niezależnej weryfikacji
`numeric` odrzucamy oczywiste sekwencje operatorów i zwykły
tekst po operatorze, nawet jeśli identyczna odpowiedź przeszłaby
legacy tekstowe porównanie Androida. Weryfikator nadal otrzymuje
tylko publiczny test; klucz, rozwiązania i rubryki pozostają prywatne.
Nie jest to pełny parser matematyczny. Firestore Rules, App Check
i uprawnienia nie zostały zmienione ani przetestowane live.
WP-07 PARTIAL; odbiór backendu i klientów nadal wymagany.

---

## WP-07 — minimalne środowisko lokalnych emulatorów (2026-10-28)

Runner nie przekazuje procesom demonstracyjnym niezatwierdzonych
zmiennych środowiskowych (tokenów dostawców, NODE_OPTIONS,
npm_config_*, proxy) zamiast polegać wyłącznie na liście prefiksów
chmurowych. Pozostają podstawowe ustawienia systemowe/Java/locale,
zaś HOME i konfiguracja gcloud są jednorazowe. Nie jest to izolacja
sieciowa, dowód zaufanego PATH/Java ani odbiór produkcyjnego Firebase.
Nie zmieniono danych dzieci, kodu produkcyjnego, prywatnego
answer key ani reguł Firestore. WP-07 pozostaje PARTIAL.

---

## WP-07 — odmowa dla niedokończonych odpowiedzi liczbowych (2026-10-28)

Writer i blind verifier nowych arkuszy nie mogą potwierdzać
numerycznej poprawności tylko dlatego, że identyczne łańcuchy
`5+` lub `x=5/` przechodzą dotychczasowy skorer.
Nowy ograniczony preflight odrzuca końcowy operator;
nie modyfikuje wyników historycznych. Prywatny klucz pozostaje
po stronie serwera, bez publikacji w `PublicTest`.
Emulatory, App Check, reguły produkcyjne, IAM i klienci
wymagają nadal osobnego odbioru. WP-07 PARTIAL.

---

## WP-07 — treść odpowiedzi numerycznej podczas generowania (2026-10-28)

`numeric` nie może zostać zatwierdzony na podstawie samej
zgodności dwóch wyrazów. Writer i niezależny verifier nowych arkuszy
wymagają numerycznego sygnału. Nie jest to matematyczna walidacja
rozwiązań ani migracja historycznego skorera. Prywatny answer key
pozostaje na serwerze. Schematy, Firebase Rules, Room, dane dzieci
i materiały Sources/PDF pozostają bez zmian. Odbiór emulatorowy,
Auth/App Check i live AI nadal wymagają manualnego evidence.

---

## WP-07 — unknown generator format fails closed (2026-10-28)

Niezależna walidacja nie uznaje dwóch zgodnych odpowiedzi za dowód
poprawności, jeśli `formatId` jest nieznany albo nieobecny.
Domyślna ścieżka `independentAnswersAgree` zwraca teraz `false`;
teksty są porównywane tylko dla jawnych `short_text` i
`open_reasoning`. Kontrola struktury i prywatny answer key pozostają
osobnymi barierami; nie zmieniono schematów ani Firestore Rules.
To lokalna poprawka defensywna, nie odbiór produkcyjny.
Patrz `backend/UNSUPPORTED_VERIFIER_FORMAT_WP07.md`.

---

## WP-07 — nowa odpowiedź procentowa bez fałszywej równoważności (2026-10-27)

Stara punktacja klienta dopuszcza `5%` ≡ `5` na podstawie nieobecnej
jednostki, dlatego **nowy** backend nie może wykorzystać tej równoważności
do zatwierdzenia poprawności matematycznej. Bramka serwerowa odrzuca
procentowy klucz `numeric` i nie mapuje samodzielnego `5` na opcję
`5%` w `single_choice`; jawny procent i identyfikator opcji nadal
są akceptowane, jeżeli wskazują jednoznacznie jedną odpowiedź.
Nie jest to migracja historycznych wyników ani dowód odbioru
Android/WWW, Auth/App Check i Firebase Emulator. Prywatny answer key
nie trafia do publicznego testu ani do blind verifier. Patrz
`backend/PERCENTAGE_SCALAR_GUARD_WP07.md`.

---

## WP-07 — authoritative lease claim token validation (2026-10-27)

Generation requires a valid, immutable claim leaseId even when a faulty
trusted adapter reports state claimed. Missing/throwing/malformed tokens
fail before profile lookup or any paid model stage. A separate lease-probe
guard repeats the check before jobs.isActive; the real Firestore Admin port
still verifies owner, fingerprint, lease and expiration. These changes
do not authorize any client, change Rules, migrate Room or expose private
answer keys, Sources/PDF or child data. Added integration regressions remain
unexecuted in full Node/Firebase; see backend/LEASE_CLAIM_WP07.md.

---

## WP-07 — approved profile labels without non-rendering controls (2026-10-27)

ReferenceProfile labels and the scoringModel identifier are checked on the
trusted backend before any paid Gemini stage. DEL/C1 control characters
are now rejected (in addition to C0 and Unicode default-ignorables); approved
Firestore data containing them is not assumed safe solely because approved=true.
Existing data is not migrated or deleted. An Admin must review affected
profiles before new generation. This does not prove live Firebase/App Check
or replace the pending emulator and client acceptance.
See `backend/REFERENCE_LABEL_GUARD_WP07.md`.

---

## WP-07 — jednoznaczny nowy PrivateAnswerKey single_choice (2026-10-27)

Wspólny walidator prywatnego klucza używa dokładnie tego samego
zachowania `equivalentClientNumericAnswers` co niezależny backend.
Prawidłowy wariant zapisu jednostki nie powoduje już odrzucenia
po płatnej generacji writera (przed niezależnym weryfikatorem), ale gdy DWIE opcje odpowiadają
tej samej wartości w istniejącym scorerze (np. 5 i 5.0), walidator
odmawia niezależnie od literalnego ID klucza. Brak NFKC jako
automatycznej równoważności tekstów numerycznych. Jest to kontrola
nowych arkuszy; nie przepisuje historycznych kluczy, nie ujawnia
correctAnswer/solution/rubric aktywnemu klientowi i nie zmienia
Firestore Rules ani uprawnień. Realne bezpieczeństwo i parytet
Android/WWW wymagają testów integracyjnych oraz emulatora.

---

## WP-07 — Android: ponowna normalizacja przed publikacją legacy profilu (2026-10-27)

Stare lub lokalnie zmienione rekordy Room mogą przechowywać surowy JSON analizy
sprzed aktualnej whitelisty. Poprzednio `SharedReferenceLibraryService`
sprawdzał tylko długość i niepustość `analysisJson` oraz
`generationProfile`, a następnie wysyłał te dwa ciągi wprost do
`reference_library_v1`. Nieznane pola (np. `sourceUrl`, tekst
źródłowego zadania lub `correctAnswer`) mogły zostać skopiowane
do publicznego rekordu pomimo istniejącej walidacji pobierania.

Teraz Android **przed wysyłką** ponownie wywołuje
`ReferenceArchiveService.parseAnalysis`, odmawia publikacji wadliwego JSON
i zapisuje wyłącznie `analysisJson` oraz `generationProfile`
odtworzone z dozwolonych pól parsera. Nie wysyła surowej kopii
`sheet.generationProfile`. Zachowano wcześniejsze lokalne rekordy Room,
SHA-256 i ręcznie potwierdzony konkurs/klasę. Brak migracji bazy,
zmiany Firestore Rules oraz usuwania historycznych dokumentów.

**Ograniczenia:** whitelisty nazw pól nie rozpoznają poufnej treści
ukrytej w dozwolonych swobodnych opisach, np. `formatSummary`.
Prawdziwa moderacja i odbiór istniejących `reference_library_v1`
pozostają zadaniem ręcznym; kolekcja legacy nadal dopuszcza klientowe
`create` i nie stanowi zaufanej biblioteki do publikacji bez nadzoru.
Testy JUnit dodano, lecz nie uruchomiono Gradle/Android SDK ani Firebase
Emulator/Rules. Nie należy deklarować naprawienia już opublikowanych danych.

---

## WP-07 — prywatność niezatwierdzonych referenceProfiles (2026-10-27)

Odczyt dokumentu `referenceProfiles/{profileId}` przez klienta jest
możliwy wyłącznie wtedy, gdy serwerowo zapisano `approved: true`.
Profile robocze z `approved: false` albo bez tego pola nie są publiczne,
także dla zalogowanych użytkowników. Admin SDK omija reguły klienta,
dlatego backend nadal może przeglądać robocze dokumenty i zatwierdzać
wyłącznie sprawdzone abstrakcyjne metadane. Zmiana nie przyznaje klientowi
praw zapisu ani nie obejmuje legacy `reference_library_v1`.

Firestore Rules nie filtrują wyników zapytań. Klient pobierający listę
musi zastosować `where('approved', '==', true)`; bez takiego warunku
zapytanie do całej kolekcji zostanie odrzucone. Bez zmian kontraktu v1,
Room, danych dzieci, dokumentów Sources/PDF i prywatnych kluczy.
Istniejące zatwierdzone dokumenty pozostają czytelne; brak automatycznej
migracji lub zmiany wartości `approved`. Przed wdrożeniem wymagany jest
przegląd rzeczywistych dokumentów, zapytań Android/WWW i test emulatora.

## WP-07 — wynik klienta nie potwierdza uprawnienia do rankingu (2026-10-27)

Firestore Rules odrzucają utworzenie lub aktualizację `attempts`
z `payload.rankingEligible: true` przez Android/WWW — także przy
zalogowanym właścicielu i `isDemoOffline: false`. Klient może zapisać
niezweryfikowaną historię (`rankingEligible: false`) w granicach
dotychczasowej izolacji właściciela i ucznia. Rekord z istniejącym
`rankingEligible: true` pozostaje widoczny dla właściciela, lecz nie
może zostać przez niego zaktualizowany. Zaufany backend/Admin SDK
omija reguły klienta, ale sam musi udowodnić wynik, format i pełny
klucz porównywalności przed publikacją rankingu.

**Ważne dla starych danych:** przed tą zmianą klient mógł zapisać
`rankingEligible: true` dla wyniku nie-demo. Nie wolno wstecznie
interpretować takiego znacznika jako dowodu weryfikacji serwerowej.
Istniejące dokumenty zachowujemy; ewentualny przegląd pochodzenia i
korekta atrybutów wymagają świadomej operacji Admin-only, nigdy
automatycznego kasowania ani destrukcyjnej migracji. Schemat danych,
Room, prywatne klucze odpowiedzi i biblioteka Sources nie zmieniły się.

Sześć kontroli statycznych przeszło na rzeczywistych plikach repo w
izolowanym V8. Scenariusze Firebase Emulator dodano, lecz nie
uruchomiono z powodu braku zweryfikowanych zależności. Wdrożenie Rules,
badanie istniejących rekordów i testy Android/WWW pozostają manualne.

---

## WP-07 — brak potwierdzenia lease nie uprawnia do wywołania AI (2026-10-27)

Zaufany backend nie może opierać płatnego generowania na samym lokalnym
budżecie czasu, gdy zabraknie `jobs.isActive`. Każdy etap wymaga
autorytatywnego `true` dla właściciela, żądania i leaseId z Firestore.
Nieobecny port, odmowa, błąd odczytu, niejednoznaczny wynik lub utrata
budżetu kończą się bez wywołania modelu i bez zapisu prywatnych rozwiązań.
Odsetek odmów i awarii wymaga oceny w lokalnym emulatorze i monitoringu;
nie jest to potwierdzenie realnego App Check, IAM ani działającego Vertex.
Nie zmieniono reguł Firestore, uprawnień klientów, źródeł PDF ani danych
dzieci. Wykonano 8/8 testów modułu Node, nie pełne SDK/E2E.

---

## WP-07 — ochrona przed nienaturalnie długim Firestore lease (2026-10-26)

Dane odczytane z `generationJobs` są sprawdzane także wtedy, gdy zostały
zapisane wcześniej przez backend: `leaseUntil` musi być reprezentowalną
datą, a aktywna dzierżawa nie może wybiegać o więcej niż pięć minut.
Uszkodzony daleki termin nie pozwala wykonać następnego płatnego
etapu Gemini, przedłużyć lease, odzyskać go jako wieczne `pending`
ani zatwierdzić publicznego testu i prywatnego answer key.
Nie zmieniono Firestore Security Rules, kontraktów, danych dzieci
ani przechowywania prywatnych Sources/PDF. Ujemnych lub uszkodzonych
rekordów nie naprawiamy samoczynnie; wymagają kontrolowanej diagnostyki.
Testy lokalne i symulacja nie zastępują realnego Firestore Emulator.

---

## WP-07 — obsługa metadanych błędów w rdzeniu generatora (2026-10-25)

Również wewnętrzny `generation-core` nie może zakładać, że `error.code`
jest bezpieczny do odczytu. Błąd dostawcy z rzucającym getterem lub revoked
Proxy nie może przerwać obsługi protokołu ani wynieść prywatnej diagnostyki.
Kontrola odczytuje tylko jeden kod w osłonie `try/catch`; znane dwa
stany ponowienia zachowują znaczenie, a inne pozostają nieklasyfikowane.
Nie dotyka to reguł Firestore, autoryzacji, App Check, danych dzieci,
prywatnego klucza odpowiedzi lub biblioteki Sources/PDF.
Testy integracyjne rdzenia, SDK/Emulator i odbiór live pozostają otwarte.

## WP-07 — bezpieczna obsługa wyjątków z Firebase Callable (2026-10-25)

`backend/src/firebase-v2-adapter.mjs` nie odczytuje już bezpośrednio
niezaufanego `error.code` w obsłudze błędu. Getter, Proxy lub
unieważnione Proxy rzucające podczas inspekcji nie mogą ominąć
bezpiecznego `HttpsError('internal', ...)`; metryka zapisuje stały
`INTERNAL`, bez komunikatu SDK, identyfikatora użytkownika,
danych dziecka lub ścieżki Firestore. Poprawny własny
`invalid-argument` pozostaje błędem walidacji.
Zmieniono jedynie obsługę wyjątku, nie reguły autoryzacji,
App Check ani format danych. Natywne testy klasyfikatora 6/6 PASS
i dwa `node --check` PASS; testy integracyjne handlera
dodano, ale nie uruchomiono. Pełne Firebase SDK/Emulator
i produkcyjny odbiór pozostają MANUAL.

## WP-07 — czytelność uzasadnienia niezależnej weryfikacji (2026-10-25)

Niezależny model nie otrzymuje klucza odpowiedzi, ale jego sygnał
`qualityPassed` nie wystarcza: uzasadnienie musi być faktycznie widoczne,
bez niewidocznych znaków Unicode i sterowania bidi. Adapter Gemini i
zaufany generator sprawdzają to niezależnie przed zaakceptowaniem arkusza;
poprawnego znaczenia matematycznego nadal nie da się potwierdzić samym
filtrującym kodem. Nie zmienia to danych uczniów, reguł dostępu, kontraktu
publicznego/prywatnego v1 ani polityki Sources/PDF. Testy Firebase i live
Gemini pozostają do wykonania.

## WP-07 — jednoznaczność identyfikatorów odpowiedzi (2026-10-25)

Generowane opcje i stwierdzenia nie mogą używać identyfikatorów, które
różnią się jedynie wielkością liter, spacjami na końcach albo zgodnymi
znakami Unicode (NFKC). Niedozwolone są też znaki niewidoczne
i sterujące w identyfikatorze. Weryfikują to niezależnie adapter Gemini
oraz zaufany rdzeń generatora przed niezależną weryfikacją arkusza.
Kontrola jakości dotyczy nowych arkuszy: nie zmienia historycznych
odpowiedzi, punktacji, uprawnień Firebase, danych dzieci ani prywatnych
materiałów źródłowych. Nie zastępuje testu Firebase Emulator i
rzeczywistego Auth/App Check.

## WP-07 — wyjątki rzucane przez gettery SDK (2026-10-25)

Obiekt wyjątku dostawcy jest niezaufany, również gdy pochodzi
z biblioteki SDK. Odczyt `status`, `statusCode`, `code` albo
`cause` mógł wykonać getter/pułapkę Proxy i rzucić oryginalnym
wyjątkiem zawierającym prywatną diagnostykę. Klasyfikator błędów
Gemini obecnie w takim wypadku bezpiecznie odmawia klasyfikacji retry,
a adapter zwraca jedynie stały komunikat błędu. Nie loguje ani
nie przekazuje źródłowego wyjątku. Regresje wykonano natywnie,
ale nie jest to dowód testów produkcyjnego Auth/App Check i Vertex.

## WP-07 — bezpieczne kody opakowanych błędów AI (2026-10-25)

Obsługa błędów transportu po stronie serwera sprawdza ograniczoną listę
kodów z `cause` i nie udostępnia oryginalnych wyjątków, URL,
nagłówków ani tokenów. Jawny błąd autoryzacji lub błędnego żądania
ma pierwszeństwo przed głębszym przejściowym kodem.
Nie jest to bypass limitów, Auth/App Check ani dowód wykonania testów
produkcyjnych. Zmiana nie dotyka danych dzieci, Sources/PDF, prywatnego
answer key ani reguł dostępu Firestore.

# Bezpieczeństwo i prywatność

## WP-07 — znaki sterujące w tekstach zadań (2026-10-25)

Dotychczasowa kontrola znaków niedrukowalnych i bidi była stosowana do
odpowiedzi. Teraz dotyczy również zatwierdzonych tytułów/instrukcji oraz
nowo generowanych etykiet slotów, treści pytań i podumiejętności.
Sprawdza ją niezależnie adapter Gemini i zaufany rdzeń backendu, a
weryfikator nie zaczyna odpłatnej analizy arkusza z niedozwolonymi
znakami w pytaniach. Polskie litery, TAB/LF/CR i emoji działają.
Nie jest to migracja historii, audyt matematyczny ani dowód produkcyjnego
Auth/App Check i Firebase Emulator.


## WP-07 — sterujące znaki Unicode w nowych opcjach (2026-10-25)

Sama deduplikacja nie chroniła pojedynczej odpowiedzi przed niedrukowalnymi
znakami C0/C1/DEL lub nadpisaniem kierunku pisma (bidi). Generowane
odpowiedzi i stwierdzenia są obecnie odrzucane, jeżeli zawierają takie
sterowanie, nawet gdy nie kolidują tekstowo z innym wariantem. Kontrola
działa zarówno dla adaptera Gemini, jak i alternatywnego writera używającego
zaufanego generatora; nie modyfikuje historycznych danych ucznia.
Zwykłe wielowierszowe zadania oraz sekwencje emoji ZWJ są zachowane.
To kontrola jakości, nie zastępstwo prawdziwego Auth/App Check, prywatnej
izolacji answer key, audytu treści zadań lub Firebase Emulator.


## WP-07 — niewidoczne aliasy odpowiedzi w generowanych testach (2026-10-24)

Deduplikacja widocznych opcji/stwierdzeń przed Gemini verifier i zapisem
Firestore usuwa znaki `Default_Ignorable_Code_Point` wyłącznie ze
**sprawdzanego podpisu tekstu**, nie z przechowywanej odpowiedzi.
`5` oraz `5<U+200B>` nie mogą być dwiema alternatywami, a odpowiedź
złożona jedynie z niewidocznych znaków jest niedozwolona.
Ten konserwatywny filtr jakości nie upoważnia do ujawnienia prywatnego
answer key, nie zmienia kontraktu PublicTest v1 ani historycznych rekordów.
Nadal wymagane są pełne testy backendu, Firebase Emulator oraz odbiór
bezpieczeństwa rzeczywistego Auth/App Check i dostawcy modelu.


## WP-07 — niewidoczne znaczniki Unicode w profilu (2026-10-24)

Zatwierdzona etykieta umiejętności/mechanizmu/formatu/grafiki lub klucz
jej rozkładu wag nie może zawierać znaku Unicode `Default_Ignorable_Code_Point`.
Bez tej bramki niewidoczny U+200B lub znacznik kierunku U+202E powodował
akceptację fałszywie rozróżnionych etykiet przed wysłaniem danych do modelu.
Kontrola nie zakazuje polskich akcentów ani innych naturalnych alfabetów;
nie wykrywa semantycznych synonimów, treści zadań ani wszystkich możliwych
znaków podobnych wizualnie. Nie zastępuje ręcznej weryfikacji zatwierdzonych
profili, testów live Auth/App Check lub odbioru jakości Gemini. Brak zmian
w dostępie klientów, Sources/PDF i prywatnym answer key.

## WP-07 — równoważne etykiety referencyjne (2026-10-24)

Zatwierdzone cechy profili WP-05 nie mogą zawierać w jednej rodzinie
duplikatów ukrytych przez wielkość liter, odstępy ani reprezentację
Unicode (normalizacja NFKC). Kontrola następuje przed pierwszym płatnym
wywołaniem Gemini, zachowując wymaganie dokładnej zgodności listy
etykiet i kluczy rozkładów wag. Nie jest to semantyczne rozpoznawanie
synonimów ani audyt źródłowych materiałów. Starsze zatwierdzone
profile wymagają korekty i ponownej akceptacji, jeśli naruszają warunek.
Nadal brak potwierdzenia wdrożenia Firebase oraz kontroli Auth/App Check.

## WP-07 — spójność wag zatwierdzonych profili (2026-10-24)

Kontrola przed Gemini odrzuca dodatkowe, pominięte lub podmienione
etykiety w wagach profilu WP-05, duplikaty etykiet i nieznane udziały
trudności. Rozkład trudności musi sumować się do 1 z tolerancją
zaokrągleń. Wcześniej dodatkowa etykieta o wadze zero mogła przejść
walidację jako zatwierdzona abstrakcyjna cecha i trafić do kontekstu AI.
Nie jest to semantyczne wykrywanie tekstu źródłowego ani dowód
konfiguracji Auth/App Check czy realnego wdrożenia.


## WP-07 — zatwierdzone cechy ReferenceProfile v1 (2026-10-24)

Przed wywołaniem modeli backend weryfikuje nie tylko nazwy pól
wrażliwych i limity struktury, lecz również dozwolony format
`features` opisany w `shared/contracts/v1/reference-profile.schema.json`.
Nieznane rodziny cech, brak wymaganych rozkładów, błędne typy
umiejętności albo wagi spoza przedziału 0–1 powodują
`PROFILE_UNSUPPORTED` jeszcze przed płatnym wywołaniem Gemini.
Sprawdzenie dotyczy także profili już oznaczonych jako zatwierdzone.
Nie oznacza to przeprowadzenia audytu treści wszystkich etykiet ani
rzeczywistego wdrożenia Firebase.

## Klasy danych

MatKonkurs rozdziela dane na dwie grupy.

### Dane prywatne — aktualnie lokalne w Androidzie

Do tej grupy należą:

- imię ucznia,
- historia testów,
- odpowiedzi,
- wyniki,
- statystyki umiejętności,
- pełne wygenerowane testy,
- własne wytyczne użytkownika,
- profile typu CUSTOM.

Nie są one publikowane do legacy `reference_library_v1`. Do czasu WP-09/WP-10 obecny Android nadal przechowuje historię i statystyki lokalnie. WP-02 wprowadza już docelowe prywatne kolekcje Firestore, ale synchronizacja klientów nastąpi później.

Uwaga dotycząca kopii systemowych: obecny manifest Androida ma `android:allowBackup="true"`, a `backup_rules.xml` i `data_extraction_rules.xml` są nadal praktycznie szablonowe. Oznacza to, że zależnie od wersji Androida i ustawień konta system może uwzględnić lokalne dane aplikacji w Android Auto Backup / transferze urządzenia. Przed wydaniem produkcyjnym trzeba świadomie zdecydować, czy historia Room ma być odzyskiwalna, czy należy ją wykluczyć albo całkowicie wyłączyć backup.

### Wspólna wiedza o konkursach

Do Firestore może trafić wyłącznie oczyszczony, abstrakcyjny profil standardowego konkursu.

Nie wolno publikować:

- PDF,
- pełnej treści zadania,
- tekstu polecenia,
- lokalnej nazwy pliku,
- URL źródłowego,
- tokenów z URL,
- danych ucznia,
- historii prób,
- odpowiedzi użytkownika.


### WP-07 — granica zatwierdzonej polityki generatora

Sam znacznik `approved` w `referenceProfiles` nie oznacza, że dowolna
zawartość `policy` może trafić do AI. Backend dopuszcza wyłącznie jawne pola
polityki punktacji kontraktu v1 (tytuł, liczba pytań, punkty, wartości
start/max, czas, instrukcje i opcjonalna wersja rubryki). Dodatkowe klucze,
nawet jeśli ukrywają prywatne źródła lub dane właściciela, są odrzucane
zanim zostanie uruchomiony również alternatywny port modelu. Każde nowe
pole wymaga osobnego przeglądu i aktualizacji kontraktu. Nie jest to
potwierdzenie wdrożenia ani realnej konfiguracji Firebase Auth/App Check.

### WP-07 — granica planu generowania (blueprint)

Nawet zaufany adapter planera może otrzymać błędny wynik modelu. Rdzeń
backendu przed wywołaniem piszącego modelu sprawdza jawny kształt planu
(tylko `slots` i cztery pola slotu), liczbę pozycji, dopuszczone formaty,
trudność, ograniczone etykiety i duplikaty po normalizacji. Dodatkowe
metadane, w tym potencjalne informacje o Sources, właścicielu i dziecku,
nie mogą zostać przeniesione przez plan do kolejnego adaptera. Błędny
plan nie powoduje kolejnego płatnego wywołania writer/verifier, a odpowiedzi
pozostają osobno na serwerze. To utwardzenie kodu nie zastępuje
sprawdzenia rzeczywistych SDK i Firebase App Check.

### WP-07 — limit i integralność prywatnych kluczy odpowiedzi

Backend ogranicza długość pól `correctAnswer`, `solution`, `rubric`
i uzasadnień, ich liczbę oraz pełny rozmiar JSON klucza do 600 000
bajtów UTF-8. Weryfikuje klucz przed dalszym kosztem AI i ponownie
przed transakcją Firestore, zachowując oddzielenie go od PublicTest.
Nie zastępuje to Security Rules, prawdziwego App Check ani wdrożenia.

### WP-07 — weryfikacja arkuszy w partiach

Gemini verifier otrzymuje wyłącznie publiczne pytania z aktywnego arkusza.
Przy zbyt dużym wejściu pytania są dzielone na całe partie, bez przekazania
PrivateAnswerKey. Przed pierwszym wywołaniem kontrolowane są również pola
wszystkich późniejszych partii, aby nie doszło do częściowo płatnego wysłania
zanim wykryte zostaną prywatne dane. Niepoprawny lub ponadlimitowy payload
jest odrzucany; nie publikuje się częściowo zweryfikowanego testu. Limit
8 wywołań chroni przed niekontrolowanym kosztem, ale wymaga manualnej
akceptacji kosztów w przypadku większych arkuszy. Testy rzeczywistych SDK
oraz Auth/App Check pozostają niewykonane.

## Import PDF

`ReferenceArchiveService` stosuje kilka warstw ochrony:

- limit rozmiaru PDF,
- sprawdzenie nagłówka PDF,
- tylko HTTPS dla importu URL,
- brak automatycznych redirectów po stronie klienta HTTP,
- jawna obsługa ograniczonej liczby przekierowań,
- ponowna walidacja hosta po przekierowaniu,
- blokowanie localhost i adresów prywatnych/lokalnych,
- blokowanie link-local, multicast i IPv6 ULA.

Ma to ograniczać ryzyko SSRF i przypadkowego dostępu do zasobów sieci lokalnej.

## Prompt injection w PDF

PDF i jego nazwa są traktowane jako niezaufane dane.

Prompt analityczny jawnie nakazuje ignorowanie instrukcji znajdujących się w analizowanym materiale.

Dodatkowo wynik modelu nie jest zapisywany bezpośrednio. `ReferenceArchiveService.parseAnalysis()` buduje od nowa dozwolony schemat i odrzuca pola spoza whitelisty.

Ochrona nie opiera się więc wyłącznie na zachowaniu modelu.

## Platformowy model dostępu WP-02

Security Rules stosują least privilege:

- `users` i `students` są dostępne wyłącznie właścicielowi,
- `attempts` i `skillStats` wymagają właściciela oraz powiązania z jego profilem ucznia,
- `tests` są czytelne tylko dla właściciela, a zapisywane wyłącznie przez backend,
- `privateAnswerKeys` i `sourceMetadata` są całkowicie niedostępne klientom,
- `contestProfiles` i `referenceProfiles` są publicznie czytelne jako abstrakcyjne profile, ale tylko backend może je publikować,
- `rankings` są backend-write-only; klient czyta tylko wpisy jawnie rankingEligible i niedemonstracyjne,
- domyślna reguła dla innych kolekcji to deny.

Aktywny `PublicTest` i `PrivateAnswerKey` są zapisywane oddzielnie. Sam dostęp do `tests` nie daje klientowi dostępu do poprawnych odpowiedzi, solution ani rubric.

### Wydruk i udostępnianie podczas aktywnego testu

Ta sama granica obowiązuje eksport klienta. Podczas aktywnego podejścia Android
może udostępnić lub wydrukować treść arkusza i pustą kartę odpowiedzi, ale nie
może wyrenderować poprawnych odpowiedzi ani pełnych rozwiązań. Uprawnienie do
wariantu z rozwiązaniami jest nadawane dopiero po przejściu do zakończonego
`Screen.Result`. Funkcje drukowania i udostępniania ponownie sanitizują żądany
tryb, niezależnie od stanu selektora UI.

To zabezpieczenie jest warstwą kompatybilności obecnej aplikacji, w której lokalny
`GeneratedTest` nadal zawiera klucz. Docelowa granica zaufania pozostaje silniejsza:
aktywny `PublicTest` z WP-06/WP-07 nie może w ogóle dostarczać klientowi
`correctAnswer`, `solution`, `fullSolution` ani rubryki.

Cloud Storage jest prywatny: `storage.rules` blokuje read/write dla Androida i WWW. Oryginalne PDF-y i artefakty źródłowe może obsługiwać tylko uprzywilejowany backend/Admin SDK.

Legacy `reference_library_v1` pozostaje kompatybilne z obecnymi klientami do późniejszego pakietu migracyjnego i nadal przechowuje wyłącznie abstrakcyjne profile, nie PDF-y ani answer keys.

## Firestore

Reguły znajdują się w `firestore.rules`.

Dla `reference_library_v1`:

- odczyt jest dozwolony dla aplikacji,
- nowy dokument można utworzyć tylko przy zgodnym schemacie,
- istniejącego dokumentu klient nie może aktualizować,
- klient nie może usuwać dokumentu,
- inne kolekcje są domyślnie zablokowane przez ten ruleset.

Document ID musi odpowiadać `contentHash`.

Identyfikator jest sprawdzany jako 64 małe cyfry szesnastkowe, a lista klas ma ograniczony format i zakres odpowiedni dla konkursu. To ogranicza możliwość nadpisania wspólnego profilu przez inną instalację.

Testy emulatora sprawdzają odmowę zapisu pól spoza schematu, typy, zakresy, brak aktualizacji/usunięcia oraz konflikt równoczesnego utworzenia. Nie sprawdzają App Check ani poprawności semantycznej tekstu w polach JSON i tytule. Złośliwy klient nadal mógłby wpisać prywatną treść do dozwolonego pola tekstowego; publikacja dla szerokiej grupy wymaga moderacji po stronie backendu.

## App Check

Aplikacja instaluje:

- Play Integrity App Check provider w buildzie release,
- Debug App Check provider w buildzie debug.

Dla produkcji należy włączyć egzekwowanie App Check również po stronie Cloud Firestore.

App Check nie zastępuje autoryzacji administracyjnej. Jeżeli aplikacja stanie się publiczna dla dużej, niekontrolowanej grupy użytkowników, bezpośrednie publikowanie do wspólnej biblioteki powinno zostać zastąpione moderowanym backendem.

## Firebase AI Logic

Aplikacja nie powinna zawierać zwykłego klucza Gemini API w APK.

Konfiguracja projektu Firebase jest dostarczana przez `app/google-services.json`, który jest ignorowany przez Git.

## Prawa do materiałów

Repozytorium i Firestore nie powinny być używane do masowego publikowania kopii historycznych arkuszy bez odpowiednich praw.

Preferowany model:

1. PDF jest analizowany,
2. generowany jest abstrakcyjny profil,
3. sam materiał źródłowy nie jest przechowywany przez aplikację jako część wspólnej biblioteki.

## Logowanie

Nie dodawaj do logów:

- pełnych URL zawierających tokeny,
- treści PDF,
- imion uczniów wraz z wynikami,
- odpowiedzi użytkownika,
- `google-services.json`,
- sekretów podpisu release.

## Sekrety i pliki lokalne

Nie commitować:

- `app/google-services.json`,
- `google-services.json`,
- `.env`,
- keystore,
- haseł do keystore,
- prywatnych tokenów Firebase/GitHub.

Obecny `.gitignore` obejmuje najważniejsze pliki lokalne.

## Dalsze utwardzenie

Przed szeroką publiczną dystrybucją należy rozważyć:

- backend moderujący nowe profile Firestore,
- rate limiting dla importów,
- testy reguł Firestore w emulatorze,
- alerty kosztowe Firebase,
- monitoring błędów bez przechowywania prywatnych treści,
- okresowy przegląd zależności i reguł sieciowych,
- jawna polityka Android Auto Backup / device transfer dla bazy Room i preferencji użytkownika.


## Serwerowy port Gemini — WP-07 (PARTIAL)

Porty Gemini przyjmują wyłącznie zaufany kontekst abstrakcyjnych profili i jawnie odrzucają pola identyfikujące ucznia, dane Sources i klucz odpowiedzi w promptach. Niezależny weryfikator otrzymuje tylko publiczny test; właściwy klucz pozostaje osobno w backendzie. Zakres wejścia i wyniku jest ograniczony, a błędy dostawcy są maskowane. Zewnętrzny model nadal przetwarza treść **nowo wygenerowanych** zadań, co wymaga oceny warunków usługi oraz akceptacji prywatności przed produkcją. Integracja Vertex używa ADC i nie umieszcza sekretów w repo; nie oznacza to wykonanej weryfikacji IAM, Firebase App Check ani bezpieczeństwa w środowisku live.


## Monitoring wywołań generatora — WP-07 (PARTIAL)

Serwerowa warstwa Firebase v2 Callable emituje minimalny rekord telemetryczny wyłącznie po przejściu wywołania do handlera. Przekazuje stałe pole zdarzenia, numer wersji, status, kontrolowany kod błędu i licznik. Nie loguje UID, requestId, identyfikatorów dzieci, pytań, promptów, danych źródłowych, odpowiedzi, tokenów ani treści wyjątku. Nieznane kody są mapowane na `INTERNAL`; błędy sinka nie wpływają na odpowiedź. Zdarzenia zatrzymane przez infrastrukturę Firebase przed handlerem (np. App Check) mogą nie być widoczne. Szczegóły i ręczny plan konfiguracji log-based metrics/alertów: `backend/MONITORING_WP07.md`. Wdrażanie/retencja Cloud Logging i uprawnienia do logów wymagają zatwierdzenia operatora; nie skonfigurowano automatycznie monitoringu produkcyjnego.

## WP-07 — zagnieżdżone metadane grafik w publicznym teście

Odpowiedź modelu może zawierać ustrukturyzowaną grafikę, lecz nie jest to
zaufany kanał publikowania innych danych. Serwerowy adapter Gemini odrzuca
nieograniczone i zagnieżdżone pola prywatne w `visual` (klucz odpowiedzi,
rubryka, identyfikatory właściciela/dziecka, Sources i poświadczenia). Wspólny
walidator odpowiedzi blokuje te pola ponownie, również dla innych portów
generatora. Grafika z bezpiecznymi etykietami i punktami pozostaje obsługiwana.
Walidacja nie udowadnia prawidłowości matematycznej wygenerowanego rysunku;
przed produkcją potrzebne są osobne testy Node, Emulator i przegląd treści.

## WP-07 — wspólna blokada wariantów prywatnych pól (2026-10-23)

Walidacja `PublicTest` i wejścia/wyjścia adaptera Gemini używa jednej
funkcji sprawdzającej nazwy pól. NFKC, pominięcie separatorów i ignorowanie
wielkości liter zapobiegają omijaniu istniejącej listy prywatnych pól przez
zapisy typu `Correct_Answer`, `SOURCE-TEXT`, `owner_uid` lub znaki
pełnoszerokie. Dotyczy to także metadanych zagnieżdżonych w grafice.

Walidacja nie odgadnie sekretu zapisanego w zwykłej etykiecie pod dozwolonym
kluczem. Nadal potrzebne są oddzielenie prywatnych danych i answer key po
stronie backendu, niezależna weryfikacja generowanego arkusza oraz testy
App Check i Firebase przed produkcją. Brak zmian reguł i uprawnień Firebase.

### WP-07 — approved abstract metadata passed to Gemini (2026-10-24)

Even an approved `referenceProfile` from Firestore is revalidated by the
backend before a paid model call. The core rejects private-field aliases
(including nested, separator/case and Unicode variants), overly deep or large
features, nonfinite numbers and cycles, before passing a `features` object to
any planner port. This is defense in depth alongside the Gemini adapter and
does not authorize client access to private Sources or answer keys. Rejected
profiles return the existing sanitized `PROFILE_UNSUPPORTED` response.


### WP-07 — kontrola lease między partiami niezależnego weryfikatora

Długi PublicTest może wymagać kilku osobno rozliczanych wywołań Gemini.
Zaufany backend przekazuje kontrolę bieżącej dzierżawy, sprawdzaną przez
adapter przed każdą kolejną partią. Błąd lub utrata lease zatrzymuje
kolejne wywołania i zapis wyniku. Callback nie jest przesyłany do modelu
ani klienta. Prywatne odpowiedzi pozostają serwerowe, a transakcja
Firestore nadal wymaga zgodnego tokenu dzierżawy. Jest to dodatkowe
zabezpieczenie przy awarii, nie dowód przeprowadzenia produkcyjnych testów
Vertex, Firebase Auth/App Check lub Firestore Emulator.

### WP-07 — aktualny Firestore lease przed kosztownym wywołaniem AI (2026-10-24)

Sam brak błędu odnowienia heartbeat nie dowodzi, że worker nadal posiada
ważną dzierżawę. Port backendowy odczytuje bieżący dokument `generationJobs`
i sprawdza identyfikator właściciela, odcisk żądania, token dzierżawy,
status i czas wygaśnięcia. Nieudany odczyt albo cudzy/wygasły lease
zatrzymują kolejne płatne etapy bez ujawniania metadanych Firestore,
answer key, danych dziecka czy Sources. Metoda jest tylko do odczytu
i nie osłabia finalnego warunku transakcyjnego zapisu odpowiedzi.
Nie zastępuje to Firebase Auth/App Check, konfiguracji uprawnień IAM,
testów prawdziwego Admin SDK i Emulator Suite ani akceptacji kosztów
dodatkowych odczytów. WP-07 pozostaje PARTIAL.

### WP-07 — spójność maksimum punktów zatwierdzonej polityki (2026-10-24)

Zatwierdzony referenceProfile nie może zawyżać ani zaniżać maksymalnego
wyniku względem punktów startowych i sumy punktów za pytania. Backend
odrzuca także zerowe, nieskończone i nierealnie duże maksima przed
przekazaniem policy do modelu AI. Tolerancja 1e-7 służy wyłącznie
arytmetyce liczb ułamkowych, bez zmian w regułach ujemnych punktów
lub przyznawania części punktów. Chroni to procenty, porównywalność
wyników i ranking przed niespójną polityką w Firestore; nie zastępuje
audytu rzeczywistej punktacji konkursu. Bez zmian prywatnych danych,
uprawnień, schematu PublicTest v1 i źródłowych arkuszy.

### WP-07 — wskazówki o odpowiedzi ukryte w metadanych grafiki (2026-10-24)

Model AI potrafi umieścić rozwiązanie pod inną nazwą pola niż
`correctAnswer`: np. `visual.answer`, `correct_choice`, `isCorrect`
lub `answerText`. Poprzedni walidator akceptował taki publiczny JSON,
a niezależny Gemini verifier mógł otrzymać podpowiedź mimo oddzielnego
PrivateAnswerKey. Wspólna, normalizowana (NFKC, wielkość liter,
separatory) lista zastrzeżonych nazw odrzuca teraz także jednoznaczne
aliasy odpowiedzi, oznaczeń właściwego wariantu i rozwiązania w
publicznym `visual`. Sprawdzenie obowiązuje również przy użyciu
alternatywnego portu writer. Adapter Gemini nie przesyła już takich
wejściowych grafik do niezależnego weryfikatora.

Nie wolno traktować tego jako semantycznego dowodu szczelności: wynik
może zostać wpisany przez model jako zwykły `label` albo element treści.
Potrzebne są nadal kontrola jakości zadań, przegląd przykładów, rzeczywisty
Firebase/Vertex/App Check i ręczny odbiór. Nie dodano uprawnień klienta,
sekretów, zadań Sources ani wdrożenia.


## WP-07 — homoglify w nazwach metadanych publicznej grafiki (2026-10-25)

Tekst w obiekcie visual widzi uczeń podczas aktywnej próby.
Dotychczasowa kanonizacja nazw pól prywatnych nie rozpoznaje wszystkich
Unicode-homoglifów nazw takich jak correctAnswer lub solution.
Dlatego w nowo generowanych grafikach serwerowy adapter i zaufany
generator wymagają drukowalnych znaków ASCII dla **kluczy JSON**
na każdej głębokości. Polskie opisy i emoji w **wartościach**
pozostają prawidłowe; istniejące dokumenty Firestore/Room nie są
przepisywane. To dodatkowa bramka jakości/prywatności obok kontroli
pól prywatnych, nie zamiennik Auth/App Check, Firestore Rules ani
testów prawdziwego modelu.

## WP-07 — shared PublicTest: nazwy pól grafik tylko ASCII (2026-10-25)

Kontrola po stronie backendowego adaptera Gemini nie wystarcza jako
ostatnia granica ochrony aktywnego testu: inny producent PublicTest mógł
przekazać metadane `visual` z cyrylickim/greckim homoglifem w nazwie
prywatnego pola. Wspólny walidator `shared/generator-protocol.mjs` wymaga
teraz drukowalnych nazw kluczy ASCII na każdej głębokości, niezależnie
od pochodzenia arkusza. Wartości (polskie opisy, znaki matematyczne,
emoji) pozostają Unicode. Działa też istniejący zakaz pól typu
`correctAnswer`, `solution` i `rubric`.

Nie przepisuje to starych rekordów ani schematu Firestore/Room. Historyczny
payload z kluczami Unicode należy ręcznie przejrzeć, a nie automatycznie
zmieniać. Filtr nie rozpoznaje odpowiedzi ukrytej w zwykłej wartości
`label`; potrzebny pozostaje audyt jakości i rzeczywiste testy Firebase,
Auth/App Check oraz modelu AI.


## WP-07 — druga granica czytelności odpowiedzi w PublicTest (2026-10-25)

Walidacja `shared/generator-protocol.mjs` odrzuca teraz niewidoczne tytuły,
instrukcje, polecenia i opcje, niebezpieczne znaki sterujące oraz wizualnie
identyczne ID/treści odpowiedzi po normalizacji porównawczej. Zabezpiecza
aktywny `PublicTest` także wtedy, gdy producentem nie jest adapter Gemini.
Nie ujawnia, nie oblicza ani nie dołącza poprawnej odpowiedzi; prywatny
`PrivateAnswerKey` pozostaje odrębny i niedostępny klientowi.

To bezpiecznik runtime bez zmiany schematu v1 ani bazy. Historyczne
nieczytelne payloady mogą nie przejść ponownej walidacji i wymagają
przeglądu zamiast niejawnego czyszczenia/niszczenia danych. Natywne
testy nowego helpera wykonano (4/4); testy całego protokołu w V8
(25/25) nie zastępują pełnej suity Node, emulatora i live Auth/App Check.

## WP-07 — format controls in fresh numeric private keys (2026-10-28)

A new `numeric` key with an invisible Unicode marker could previously
pass the lexical generation preflight and blind verifier when both model
outputs contained identical hidden bytes. It could then be displayed as
a normal number while the Android/WWW deterministic scorer rejected it.
The shared generation-time numeric helper now rejects default-ignorable
codepoints and nonrendering C0/C1/DEL markers, except TAB/LF/CR.
Both writer acceptance and independent verification use this boundary.
No new client permission, answer-key exposure, schema migration,
Firestore/Room change, dependency or source-PDF publication is involved.

This is not mathematical validation and is not a substitute for a real
Firebase Auth/App Check/Rules Emulator test or reviewing complete papers.
Old stored attempts are left untouched. Full integration and manual
privacy/security evidence remain pending; WP-07 stays PARTIAL.


## WP-07 — wydruk WWW: brak rozwiązań przed zakończeniem (2026-10-29)

Eksport PDF/druk to osobna granica ujawnienia. Poprzedni warunek
`finishedAt === null` przepuszczał stan z pominiętym, błędnym lub
niezgodnym znacznikiem ukończenia. W `web/src/print.js` eksport
z rozwiązaniami wymaga teraz skończonych znaczników czasowych,
`startedAt > 0`, `finishedAt >= startedAt` oraz istniejącego
nie-tablicowego obiektu `result`. Zwykły wydruk pozostaje bez klucza.
Sprawdzenie uruchamia się przed otwarciem okna drukowania.

To zabezpieczenie dla starego klienta WWW, nie autoryzacja serwerowa:
odpowiedzi treningowe nadal znajdują się w danych JS klienta, a
zmodyfikowany lokalny kod może ominąć warunek. W docelowym WP-07
PublicTest bez answer key podczas aktywnej próby i zaufany backend
pozostają obowiązkowe. Nie zmieniono Firestore Rules, schematów,
Room, danych dzieci ani biblioteki prywatnych Sources.

## WP-10 — immutable SkillDelta v1

Nowy klient zapisuje wyłącznie zagregowane liczniki po ukonczeniu proby, bez materialow referencyjnych, answer key, rubric i rozwiazan. Rules wymuszaja biezacego wlasciciela Student v1 oraz zgodnosc danych z parent Attempt v1 i zabraniaja zmian/usuwania `skillDeltas` i `attemptsV2` przez klienta. Admin cleanup musi uwzglednic te podkolekcje (WP-09 MANUAL), a stare `skillStats` i historyczna luka odczytu przy transferze studenta wymagaja osobnej migracji WP-20. Nie traktuj delty z klienta jako certyfikowanego scoringu.
