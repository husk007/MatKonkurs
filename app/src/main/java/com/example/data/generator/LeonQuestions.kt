package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object LeonQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // L1: Zakupy szkolne
            { num, pts, _, rng ->
                val notebooks = rng.nextInt(3, 7)
                val notebookPrice = rng.nextInt(3, 6)
                val penPrice = rng.nextInt(8, 15)
                val total = notebooks * notebookPrice + penPrice
                val banknote = 50
                val change = banknote - total
                val buyer = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$buyer kupił w sklepie papierniczym $notebooks zeszyty po $notebookPrice zł każdy oraz piórnik za $penPrice zł. Podał kasjerowi banknot $banknote zł. Ile reszty otrzymał $buyer?",
                    correctText = "$change zł",
                    wrongOptions = listOf(
                        "${change + notebookPrice} zł" to "Zapomniano o jednym zeszycie.",
                        "${banknote - notebooks * notebookPrice} zł" to "Zapomniano odliczyć cenę piórnika.",
                        "$total zł" to "Podano całkowity koszt zakupów zamiast reszty.",
                        "${change - 4} zł" to "Pomyłka rachunkowa przy wydawaniu reszty."
                    ),
                    points = pts, difficulty = 1, skill = "Obliczenia pieniężne i zakupy",
                    fullSolution = "Koszt zeszytów: $notebooks * $notebookPrice zł = ${notebooks * notebookPrice} zł. Koszt całości: ${notebooks * notebookPrice} + $penPrice = $total zł. Reszta z $banknote zł: $banknote - $total = $change zł.",
                    rng = rng
                )
            },

            // L2: Rozkład jazdy pociągu
            { num, pts, _, rng ->
                val depH = rng.nextInt(8, 14)
                val depM = rng.nextInt(1, 4) * 15
                val durM = rng.nextInt(45, 95)
                val totalM = depH * 60 + depM + durM
                val arrH = (totalM / 60) % 24
                val arrM = totalM % 60
                val depStr = String.format("%02d:%02d", depH, depM)
                val arrStr = String.format("%02d:%02d", arrH, arrM)
                buildChoice(
                    num = num,
                    prompt = "Pociąg wyruszył ze stacji początkowej dokładnie o godzinie $depStr. Czas podróży bez opóźnień wynosi $durM minut. O której godzinie pociąg dotrze na stację docelową?",
                    correctText = arrStr,
                    wrongOptions = listOf(
                        String.format("%02d:%02d", (arrH + 1) % 24, arrM) to "Dodano o 1 godzinę za dużo.",
                        String.format("%02d:%02d", arrH, (arrM + 15) % 60) to "Błąd w przeliczaniu minut.",
                        String.format("%02d:%02d", (arrH - 1 + 24) % 24, arrM) to "Zbyt wczesna godzina przyjazdu.",
                        String.format("%02d:%02d", depH, (depM + durM) % 60) to "Zapomniano zwiększyć godziny przy przekroczeniu 60 minut."
                    ),
                    points = pts, difficulty = 2, skill = "Czas i kalendarz",
                    fullSolution = "$durM minut to ${durM / 60} godz. i ${durM % 60} min. Dodając do $depStr: godzina docelowa to $arrStr.",
                    rng = rng
                )
            },

            // L3: Tabliczka czekolady
            { num, pts, _, rng ->
                val r = rng.nextInt(3, 6)
                val c = rng.nextInt(4, 8)
                val totalPieces = r * c
                val breaksNeeded = totalPieces - 1
                buildChoice(
                    num = num,
                    prompt = "Tabliczka czekolady składa się z $r rzędów po $c kostek w każdym rzędzie. Chcemy podzielić całą czekoladę na pojedyncze kostki. Każde pojedyncze przełamanie dzieli jeden kawałek na dwa. Jaka jest najmniejsza liczba przełamań potrzebna do uzyskania wszystkich pojedynczych kostek?",
                    correctText = "$breaksNeeded przełamań",
                    wrongOptions = listOf(
                        "$totalPieces przełamań" to "Policzono liczbę kostek zamiast liczbę cięć.",
                        "${(r - 1) + (c - 1)} przełamań" to "Założono, że łamiemy całe paski jednocześnie.",
                        "${breaksNeeded - 2} przełamań" to "Za mała liczba przełamań.",
                        "${r * (c - 1)} przełamań" to "Błędne zliczanie kolejnych kroków."
                    ),
                    points = pts, difficulty = 2, skill = "Podziały i operacje",
                    fullSolution = "Każde przełamanie zwiększa łączną liczbę kawałków o 1. Startujemy z 1 tabliczką, a kończymy z $totalPieces kostkami, więc potrzeba dokładnie $totalPieces - 1 = $breaksNeeded przełamań.",
                    rng = rng
                )
            },

            // L4: Ogrodzenie z furtką
            { num, pts, _, rng ->
                val w = rng.nextInt(14, 26)
                val h = rng.nextInt(8, 16)
                val gate = 2
                val fenceLen = 2 * (w + h) - gate
                buildChoice(
                    num = num,
                    prompt = "Prostokątny ogród ma wymiary $w m na $h m. Wokół ogrodu postawiono siatkę ogrodzeniową, zostawiając jedynie wejście na furtkę o szerokości $gate m. Jaka jest łączna długość siatki ogrodzeniowej?",
                    correctText = "$fenceLen m",
                    wrongOptions = listOf(
                        "${2 * (w + h)} m" to "Zapomniano odliczyć szerokość furtki $gate m.",
                        "${w + h - gate} m" to "Dodano tylko dwa boki zamiast czterech.",
                        "${fenceLen - gate} m" to "Odliczono furtkę dwukrotnie.",
                        "${w * h} m" to "Pomylono obwód z polem powierzchni działki."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria i obwód działki",
                    fullSolution = "Obwód prostokąta to 2 * ($w m + $h m) = ${2 * (w + h)} m. Długość siatki po odliczeniu furtki: ${2 * (w + h)} m - $gate m = $fenceLen m.",
                    rng = rng
                )
            },

            // L5: Sadzenie drzew wzdłuż alei (słupki i odstępy)
            { num, pts, _, rng ->
                val step = rng.nextInt(3, 6) // odstęp w metrach
                val count = rng.nextInt(6, 12)
                val totalDist = (count - 1) * step
                buildChoice(
                    num = num,
                    prompt = "Wzdłuż prostej parkowej alei o długości $totalDist m posadzono $count młodych lip, zachowując jednakowe odstępy między sąsiednimi drzewami (drzewa rosną również na obu końcach alei). Jaka jest odległość między dwoma sąsiednimi drzewami?",
                    correctText = "$step m",
                    wrongOptions = listOf(
                        "${totalDist / count} m" to "Podzielono długość alei przez liczbę drzew zamiast przez liczbę odstępów (drzewa - 1).",
                        "${step + 1} m" to "Błędne oszacowanie odstępu.",
                        "${step - 1} m" to "Za mały odstęp.",
                        "${totalDist / 2} m" to "Podział na pół."
                    ),
                    points = pts, difficulty = 2, skill = "Odstępy i słupki w alei",
                    fullSolution = "Gdy drzewa rosną na obu końcach, $count drzew wyznacza dokładnie $count - 1 odstępów. Odstęp wynosi: $totalDist m / ${count - 1} = $step m.",
                    rng = rng
                )
            },

            // L6: Skala na mapie
            { num, pts, _, rng ->
                val cmOnMap = rng.nextInt(3, 8)
                val kmReal = cmOnMap * 2 // skala 1:200 000 -> 1 cm = 2 km
                buildChoice(
                    num = num,
                    prompt = "Na mapie wykonanej w skali 1 : 200 000 odległość w linii prostej między dwoma miastami wynosi $cmOnMap cm. Ile kilometrów wynosi rzeczywista odległość między tymi miastami w terenie?",
                    correctText = "$kmReal km",
                    wrongOptions = listOf(
                        "${cmOnMap * 20} km" to "Błąd w przeliczaniu centymetrów na kilometry (pomylono zera).",
                        "${cmOnMap} km" to "Założono skalę 1 cm = 1 km.",
                        "${kmReal / 2} km" to "Podzielono przez 2 zamiast pomnożyć.",
                        "${cmOnMap * 200} km" to "Pominięto zamianę jednostek mianownika skali."
                    ),
                    points = pts, difficulty = 2, skill = "Skala mapy i odległości rzeczywiste",
                    fullSolution = "Skala 1 : 200 000 oznacza, że 1 cm na mapie to 200 000 cm = 2000 m = 2 km w terenie. Zatem $cmOnMap cm odpowiada $cmOnMap * 2 km = $kmReal km.",
                    rng = rng
                )
            },

            // L7: Zmiana temperatury
            { num, pts, _, rng ->
                val tMorning = rng.nextInt(1, 6) * -1
                val tNoon = rng.nextInt(4, 9)
                val diff = tNoon - tMorning
                buildChoice(
                    num = num,
                    prompt = "O godzinie 6:00 rano termometr za oknem wskazywał $tMorning°C. O godzinie 14:00 temperatura wzrosła i wynosiła +$tNoon°C. O ile stopni Celsjusza wzrosła temperatura w ciągu tego dnia?",
                    correctText = "O $diff°C",
                    wrongOptions = listOf(
                        "${tNoon + tMorning}°C" to "Odjęto wartości bezwzględne bez uwzględnienia znaku ujemnego temperatury porannej.",
                        "${diff - 2}°C" to "Błąd rachunkowy.",
                        "$tNoon°C" to "Wskazano temperaturę popołudniową.",
                        "${diff + 2}°C" to "Zawyżona różnica temperatur."
                    ),
                    points = pts, difficulty = 2, skill = "Liczby ujemne i termometr",
                    fullSolution = "Wzrost temperatury to temperatura końcowa minus początkowa: +$tNoon°C - ($tMorning°C) = $tNoon + ${-tMorning} = $diff°C.",
                    rng = rng
                )
            },

            // L8: Przepis na ciasto i proporcje
            { num, pts, _, rng ->
                val eggsBase = 3
                val flourBase = 300 // g
                val multiplier = 2
                val neededEggs = eggsBase * multiplier
                val neededFlour = flourBase * multiplier
                buildChoice(
                    num = num,
                    prompt = "W przepisie na ciasto dla 4 osób potrzeba $flourBase g mąki oraz $eggsBase jajka. Ile mąki i ile jajek potrzeba, aby upiec takie samo ciasto dla ${4 * multiplier} osób?",
                    correctText = "$neededFlour g mąki i $neededEggs jajek",
                    wrongOptions = listOf(
                        "${neededFlour - 100} g mąki i $neededEggs jajek" to "Zbyt mało mąki.",
                        "$neededFlour g mąki i ${neededEggs + 1} jajek" to "Za dużo jajek.",
                        "$flourBase g mąki i $neededEggs jajek" to "Zapomniano zwiększyć ilość mąki.",
                        "${neededFlour + 200} g mąki i ${neededEggs * 2} jajek" to "Podwójne przewymiarowanie składników."
                    ),
                    points = pts, difficulty = 1, skill = "Proporcje i zadania praktyczne",
                    fullSolution = "Liczba gości wzrosła $multiplier-krotnie (${4 * multiplier} / 4 = $multiplier). Wszystkie składniki mnożymy przez $multiplier: $flourBase g * $multiplier = $neededFlour g mąki oraz $eggsBase * $multiplier = $neededEggs jajek.",
                    rng = rng
                )
            },

            // L9: Płytki w łazience
            { num, pts, _, rng ->
                val floorW = 3 // m = 300 cm
                val floorH = 2 // m = 200 cm
                val tileSide = 50 // cm
                val tilesW = (floorW * 100) / tileSide
                val tilesH = (floorH * 100) / tileSide
                val totalTiles = tilesW * tilesH
                buildChoice(
                    num = num,
                    prompt = "Podłoga w łazience ma kształt prostokąta o wymiarach $floorW m na $floorH m. Chcemy wyłożyć ją kwadratowymi płytkami o boku $tileSide cm bez docinania. Ile takich płytek potrzeba do pokrycia całej podłogi?",
                    correctText = "$totalTiles płytek",
                    wrongOptions = listOf(
                        "${totalTiles / 2} płytek" to "Błędne przeliczenie pola płytek.",
                        "${totalTiles + 4} płytek" to "Doliczono niepotrzebny zapas.",
                        "${(floorW * floorH * 100) / tileSide} płytek" to "Błąd w zamianie metrów kwadratowych na centymetry kwadratowe.",
                        "${tilesW + tilesH} płytek" to "Dodano liczbę płytek w rzędach zamiast pomnożyć."
                    ),
                    points = pts, difficulty = 2, skill = "Pole powierzchni i płytkowanie",
                    fullSolution = "Wymiary podłogi w centymetrach to ${floorW * 100} cm na ${floorH * 100} cm. Wzdłuż zmieści się ${floorW * 100} / $tileSide = $tilesW płytek, a wszerz ${floorH * 100} / $tileSide = $tilesH płytek. Razem: $tilesW * $tilesH = $totalTiles płytek.",
                    rng = rng
                )
            },

            // L10: Zamiana jednostek masy (dag na kg)
            { num, pts, _, rng ->
                val kg = rng.nextInt(2, 6)
                val dag = rng.nextInt(3, 8) * 10
                val totalDag = kg * 100 + dag
                buildChoice(
                    num = num,
                    prompt = "Ile dekagramów (dag) to łącznie $kg kilogramy i $dag dekagramów?",
                    correctText = "$totalDag dag",
                    wrongOptions = listOf(
                        "${kg * 10 + dag} dag" to "Założono błędnie, że 1 kg to 10 dag zamiast 100 dag.",
                        "${totalDag + 10} dag" to "Błąd rachunkowy.",
                        "${kg * 1000 + dag} dag" to "Pomylono dekagramy z gramami.",
                        "${dag} dag" to "Pominięto kilogramy."
                    ),
                    points = pts, difficulty = 1, skill = "Jednostki masy i ich zamiana",
                    fullSolution = "1 kilogram to dokładnie 100 dekagramów. Zatem $kg kg to ${kg * 100} dag. Dodając $dag dag: ${kg * 100} + $dag = $totalDag dag.",
                    rng = rng
                )
            },

            // L11: Pojemność szklanek i karton soku
            { num, pts, _, rng ->
                val juiceLiters = 2
                val glassMl = 250
                val glasses = (juiceLiters * 1000) / glassMl
                buildChoice(
                    num = num,
                    prompt = "W dzbanku znajduje się $juiceLiters litry soku pomarańczowego. Ile szklanek o pojemności $glassMl ml można całkowicie napełnić sokiem z tego dzbanka?",
                    correctText = "$glasses szklanek",
                    wrongOptions = listOf(
                        "${glasses - 1} szklanek" to "Niedoszacowano liczby szklanek.",
                        "${glasses + 2} szklanek" to "Zawyżona liczba szklanek.",
                        "4 szklanki" to "Założono pojemność 1 litra zamiast 2 litrów.",
                        "10 szklanek" to "Pomyłka przy dzieleniu mililitrów."
                    ),
                    points = pts, difficulty = 1, skill = "Objętość i zamiana litrów na mililitry",
                    fullSolution = "$juiceLiters litry to $juiceLiters * 1000 ml = 2000 ml. Dzieląc przez pojemność szklanki: 2000 ml / $glassMl ml = $glasses szklanek.",
                    rng = rng
                )
            },

            // L12: Bilety do kina
            { num, pts, _, rng ->
                val childPrice = 18
                val adultPrice = 26
                val children = 2
                val adults = 2
                val totalCost = children * childPrice + adults * adultPrice
                val paid = 100
                val change = paid - totalCost
                buildChoice(
                    num = num,
                    prompt = "Bilet ulgowy do kina kosztuje $childPrice zł, a bilet normalny $adultPrice zł. Rodzina (dwoje dorosłych i dwoje dzieci) kupiła bilety na seans i zapłaciła banknotem $paid zł. Ile reszty otrzymała rodzina?",
                    correctText = "$change zł",
                    wrongOptions = listOf(
                        "${change + 10} zł" to "Błąd przy sumowaniu kosztów biletów.",
                        "$totalCost zł" to "Podano łączny koszt biletów zamiast reszty.",
                        "${paid - children * childPrice} zł" to "Zapomniano o biletach normalnych dla dorosłych.",
                        "${change - 4} zł" to "Pomyłka rachunkowa przy wydawaniu reszty."
                    ),
                    points = pts, difficulty = 2, skill = "Rachunki codzienne i zakupy",
                    fullSolution = "Koszt dzieci: 2 * $childPrice zł = ${children * childPrice} zł. Koszt dorosłych: 2 * $adultPrice zł = ${adults * adultPrice} zł. Całość: ${children * childPrice} + ${adults * adultPrice} = $totalCost zł. Reszta ze 100 zł: 100 - $totalCost = $change zł.",
                    rng = rng
                )
            },

            // L13: Działka w kształcie prostokąta – pole
            { num, pts, _, rng ->
                val a = rng.nextInt(20, 35)
                val b = rng.nextInt(15, 25)
                val area = a * b
                buildChoice(
                    num = num,
                    prompt = "Działka rekreacyjna ma kształt prostokąta o wymiarach $a m na $b m. Ile wynosi pole powierzchni tej działki?",
                    correctText = "$area m²",
                    wrongOptions = listOf(
                        "${2 * (a + b)} m²" to "Obliczono obwód działki zamiast jej pola powierzchni.",
                        "${area - 50} m²" to "Błąd przy mnożeniu wymiarów.",
                        "${(a * b) / 2} m²" to "Zastosowano wzór na pole trójkąta.",
                        "${area + 100} m²" to "Zawyżone pole."
                    ),
                    points = pts, difficulty = 1, skill = "Pole prostokąta",
                    fullSolution = "Pole prostokąta to iloczyn długości jego boków: $a m * $b m = $area m².",
                    rng = rng
                )
            },

            // L14: Zegar z kukułką
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Zegar z kukułką kuka o każdej pełnej godzinie tyle razy, ile wskazuje godzina (np. o 1:00 kuka 1 raz, o 5:00 kuka 5 razy itd. od 1:00 do 12:00). Dodatkowo o każdej w pół do kuka dokładnie 1 raz. Ile razy łącznie kukułka zakuka w ciągu 12 godzin (od 1:00 do 12:00 włącznie)?",
                    correctText = "90 razy",
                    wrongOptions = listOf(
                        "78 razy" to "Zapomniano doliczyć 12 kuknięć o wpół do każdej godziny.",
                        "84 razy" to "Doliczono tylko 6 kuknięć połówkowych.",
                        "102 razy" to "Błędne sumowanie godzin.",
                        "120 razy" to "Zawyżona liczba kuknięć."
                    ),
                    points = pts, difficulty = 3, skill = "Sumowanie ciągów i kalendarz",
                    fullSolution = "O pełnych godzinach: 1 + 2 + ... + 12 = (12 * 13) / 2 = 78 razy. O wpół do: 12 połówkowych kuknięć. Łącznie: 78 + 12 = 90 razy.",
                    rng = rng
                )
            },

            // L15: Raty za rower
            { num, pts, _, rng ->
                val total = 1200
                val upfront = 300
                val months = 6
                val perMonth = (total - upfront) / months
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child kupuje rower za łączną kwotę $total zł. Przy zakupie wpłacił $upfront zł, a pozostałą kwotę spłaci w $months równych ratach miesięcznych. Ile wynosi jedna miesięczna rata?",
                    correctText = "$perMonth zł",
                    wrongOptions = listOf(
                        "${total / months} zł" to "Zapomniano odliczyć początkową wpłatę $upfront zł.",
                        "${perMonth + 20} zł" to "Pomyłka rachunkowa przy dzieleniu.",
                        "${perMonth - 25} zł" to "Za niska rata.",
                        "100 zł" to "Zbyt niska kwota raty."
                    ),
                    points = pts, difficulty = 2, skill = "Raty i obliczenia finansowe",
                    fullSolution = "Do spłaty pozostało: $total zł - $upfront zł = ${total - upfront} zł. Dzieląc na $months równych rat: ${total - upfront} zł / $months = $perMonth zł.",
                    rng = rng
                )
            },

            // L16: Kalendarz – dni w miesiącach
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Ile łącznie dni mają razem trzy kolejne wakacyjne miesiące: czerwiec, lipiec i sierpień?",
                    correctText = "92 dni",
                    wrongOptions = listOf(
                        "90 dni" to "Założono błędnie, że każdy miesiąc ma po 30 dni.",
                        "91 dni" to "Założono, że tylko jeden z tych miesięcy ma 31 dni.",
                        "93 dni" to "Założono, że wszystkie trzy miesiące mają po 31 dni.",
                        "89 dni" to "Błędne zliczenie dni."
                    ),
                    points = pts, difficulty = 1, skill = "Kalendarz i długości miesięcy",
                    fullSolution = "Czerwiec ma 30 dni, lipiec 31 dni, a sierpień 31 dni. Razem: 30 + 31 + 31 = 92 dni.",
                    rng = rng
                )
            },

            // L17: Zużycie paliwa samochodu
            { num, pts, _, rng ->
                val per100 = rng.nextInt(6, 9)
                val dist = rng.nextInt(3, 7) * 100 // 300..600 km
                val neededLiters = (dist / 100) * per100
                buildChoice(
                    num = num,
                    prompt = "Samochód zużywa średnio $per100 litrów paliwa na 100 km. Ile litrów paliwa zużyje ten samochód na pokonanie trasy o długości $dist km?",
                    correctText = "$neededLiters litrów",
                    wrongOptions = listOf(
                        "${neededLiters + per100} litrów" to "Doliczono zbędne 100 km.",
                        "${neededLiters - per100} litrów" to "Niedoszacowano zużycia.",
                        "${(dist / 100) + per100} litrów" to "Dodano liczby zamiast je pomnożyć.",
                        "${neededLiters / 2} litrów" to "Za małe zużycie."
                    ),
                    points = pts, difficulty = 2, skill = "Proporcje i zużycie paliwa",
                    fullSolution = "Trasa liczy $dist km, czyli ${dist / 100} odcinków po 100 km. Spalanie to ${dist / 100} * $per100 l = $neededLiters litrów.",
                    rng = rng
                )
            },

            // L18: Obwód trójkąta równoramiennego
            { num, pts, _, rng ->
                val base = rng.nextInt(6, 12)
                val leg = rng.nextInt(base / 2 + 2, base + 6)
                val perim = base + 2 * leg
                buildChoice(
                    num = num,
                    prompt = "Trójkąt równoramienny ma podstawę o długości $base cm, a każde z jego dwóch ramion ma długość $leg cm. Ile wynosi obwód tego trójkąta?",
                    correctText = "$perim cm",
                    wrongOptions = listOf(
                        "${base + leg} cm" to "Dodano tylko jedno ramię zamiast dwóch.",
                        "${2 * base + leg} cm" to "Zdwojono podstawę zamiast ramienia.",
                        "${3 * leg} cm" to "Potraktowano trójkąt jako równoboczny o boku $leg cm.",
                        "${perim - 2} cm" to "Pomyłka rachunkowa."
                    ),
                    points = pts, difficulty = 1, skill = "Trójkąt równoramienny i obwód",
                    fullSolution = "Trójkąt ma 1 podstawę ($base cm) i 2 równe ramiona (po $leg cm). Obwód: $base + 2 * $leg = $perim cm.",
                    rng = rng
                )
            },

            // L19: Podział cukierków po równo z resztą
            { num, pts, _, rng ->
                val children = rng.nextInt(4, 7)
                val each = rng.nextInt(5, 9)
                val leftover = rng.nextInt(1, children - 1)
                val totalCandies = children * each + leftover
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child rozdzielił $totalCandies cukierków po równo pomiędzy $children swoich przyjaciół. Każdy przyjaciel otrzymał maksymalną możliwą jednakową liczbę cukierków. Ile cukierków zostało $child?",
                    correctText = "$leftover ${if (leftover == 1) "cukierek" else "cukierki"}",
                    wrongOptions = listOf(
                        "$each cukierków" to "Podano liczbę cukierków otrzymaną przez jednego przyjaciela.",
                        "${leftover + 1} cukierków" to "Błędna reszta z dzielenia.",
                        "0 cukierków" to "Założono podział bez reszty.",
                        "${children} cukierków" to "Podano liczbę przyjaciół."
                    ),
                    points = pts, difficulty = 1, skill = "Dzielenie z resztą w praktyce",
                    fullSolution = "Dzieląc $totalCandies przez $children: $totalCandies = $children * $each + $leftover. Zatem reszta wynosi dokładnie $leftover.",
                    rng = rng
                )
            },

            // L20: Pakowanie książek do kartonów
            { num, pts, _, rng ->
                val books = rng.nextInt(45, 80)
                val perBox = rng.nextInt(8, 12)
                val boxesNeeded = (books + perBox - 1) / perBox
                buildChoice(
                    num = num,
                    prompt = "W bibliotece szkolnej należy spakować $books książek do kartonów. W jednym kartonie mieści się maksymalnie $perBox książek. Jaka jest najmniejsza liczba kartonów potrzebna do spakowania wszystkich tych książek?",
                    correctText = "$boxesNeeded kartonów",
                    wrongOptions = listOf(
                        "${books / perBox} kartonów" to "Zapomniano o kartonie na pozostałe książki (zaokrąglono w dół).",
                        "${boxesNeeded + 1} kartonów" to "Jeden karton za dużo.",
                        "${boxesNeeded - 2} kartonów" to "Za mało kartonów, część książek by się nie zmieściła.",
                        "${books % perBox} kartonów" to "Podano resztę z dzielenia zamiast liczby kartonów."
                    ),
                    points = pts, difficulty = 2, skill = "Zaokrąglanie w górę i pojemność",
                    fullSolution = "$books podzielone przez $perBox to ${books / perBox} z resztą ${books % perBox}. Na pozostałe książki potrzebny jest kolejny karton. Razem: $boxesNeeded kartonów.",
                    rng = rng
                )
            },

            // L21: Godziny otwarcia biblioteki
            { num, pts, _, rng ->
                val openH = 9
                val closeH = 17
                val totalH = closeH - openH
                buildChoice(
                    num = num,
                    prompt = "Biblioteka miejska jest otwarta od godziny 9:00 do godziny 17:00. Ile godzin dziennie biblioteka jest otwarta dla czytelników?",
                    correctText = "$totalH godzin",
                    wrongOptions = listOf(
                        "${totalH + 1} godzin" to "Błędne odliczenie czasu otwarcia.",
                        "${totalH - 1} godzin" to "Za mało o godzinę.",
                        "9 godzin" to "Pomylono z godziną otwarcia.",
                        "12 godzin" to "Założono pół doby."
                    ),
                    points = pts, difficulty = 1, skill = "Rachuby czasu",
                    fullSolution = "Od 9:00 do 17:00 mija dokładnie 17 - 9 = $totalH godzin.",
                    rng = rng
                )
            },

            // L22: Długość boku kwadratu o danym obwodzie
            { num, pts, _, rng ->
                val side = rng.nextInt(6, 16)
                val perim = side * 4
                buildChoice(
                    num = num,
                    prompt = "Obwód kwadratowej serwetki wynosi $perim cm. Jaka jest długość boku tej serwetki?",
                    correctText = "$side cm",
                    wrongOptions = listOf(
                        "${perim / 2} cm" to "Podzielono obwód przez 2 zamiast przez 4.",
                        "${side + 2} cm" to "Błąd rachunkowy.",
                        "${side - 2} cm" to "Za mały bok.",
                        "${side * 2} cm" to "Podwojono długość boku."
                    ),
                    points = pts, difficulty = 1, skill = "Własności kwadratu i obwód",
                    fullSolution = "Kwadrat ma 4 równe boki. Długość boku: $perim cm / 4 = $side cm.",
                    rng = rng
                )
            },

            // L23: Akwarium i litry wody
            { num, pts, _, rng ->
                val aDm = rng.nextInt(4, 7) // 4 dm = 40 cm
                val bDm = rng.nextInt(3, 5) // 3 dm = 30 cm
                val hDm = rng.nextInt(3, 5) // 3 dm = 30 cm
                val volumeLiters = aDm * bDm * hDm
                buildChoice(
                    num = num,
                    prompt = "Akwarium ma wymiary: długość $aDm dm, szerokość $bDm dm i wysokość $hDm dm. Ile litrów wody zmieści się w tym akwarium po napełnieniu go do pełna (1 dm³ = 1 litr)?",
                    correctText = "$volumeLiters litrów",
                    wrongOptions = listOf(
                        "${volumeLiters / 2} litrów" to "Założono napełnienie do połowy.",
                        "${(aDm + bDm) * hDm} litrów" to "Dodano wymiary podstawy zamiast pomnożyć.",
                        "${volumeLiters + 10} litrów" to "Pomyłka przy mnożeniu.",
                        "${aDm * bDm} litrów" to "Obliczono samo pole dna akwarium."
                    ),
                    points = pts, difficulty = 2, skill = "Pojemność, objętość i decymetry sześcienne",
                    fullSolution = "Objętość prostopadłościanu to a * b * c = $aDm dm * $bDm dm * $hDm dm = $volumeLiters dm³ = $volumeLiters litrów.",
                    rng = rng
                )
            },

            // L24: Liczba nóg w zagrodzie
            { num, pts, _, rng ->
                val hens = rng.nextInt(4, 8)
                val sheep = rng.nextInt(3, 6)
                val totalLegs = hens * 2 + sheep * 4
                buildChoice(
                    num = num,
                    prompt = "W zagrodzie u gospodarza spaceruje $hens kur oraz $sheep owiec. Ile łącznie nóg mają wszystkie te zwierzęta?",
                    correctText = "$totalLegs nóg",
                    wrongOptions = listOf(
                        "${(hens + sheep) * 2} nóg" to "Policzono wszystkim zwierzętom po 2 nogi.",
                        "${(hens + sheep) * 4} nóg" to "Policzono kurom po 4 nogi.",
                        "${totalLegs - 2} nóg" to "Zapomniano o nogach jednej kury.",
                        "${hens + sheep} nóg" to "Podano łączną liczbę zwierząt zamiast nóg."
                    ),
                    points = pts, difficulty = 1, skill = "Zadania z treścią i arytmetyka",
                    fullSolution = "Kury mają po 2 nogi ($hens * 2 = ${hens * 2}), a owce po 4 nogi ($sheep * 4 = ${sheep * 4}). Razem: ${hens * 2} + ${sheep * 4} = $totalLegs nóg.",
                    rng = rng
                )
            },

            // L25: Szybki spacer na przystanek
            { num, pts, _, rng ->
                val distM = 600
                val speedMPerMin = 100
                val timeMin = distM / speedMPerMin
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child idzie z domu na przystanek autobusowy odległy o $distM metrów z równomierną prędkością $speedMPerMin metrów na minutę. Ile minut zajmie mu dojście na przystanek?",
                    correctText = "$timeMin minut",
                    wrongOptions = listOf(
                        "${timeMin + 2} minut" to "Za późne dotarcie.",
                        "${timeMin - 2} minut" to "Zbyt szybkie dotarcie.",
                        "10 minut" to "Błędne oszacowanie.",
                        "${distM / 60} minut" to "Podzielono przez 60 zamiast przez prędkość."
                    ),
                    points = pts, difficulty = 1, skill = "Prędkość, droga i czas (metry i minuty)",
                    fullSolution = "Czas to droga podzielona przez prędkość: $distM m / $speedMPerMin m/min = $timeMin minut.",
                    rng = rng
                )
            }
        )
    }
}
