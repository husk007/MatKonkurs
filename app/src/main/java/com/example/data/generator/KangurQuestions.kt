package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.*
import kotlin.random.Random

object KangurQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // K1: Skaczący kangur
            { num, pts, _, rng ->
                val start = rng.nextInt(0, 12)
                val forward = rng.nextInt(4, 9)
                val backward = rng.nextInt(1, 3)
                val jumps = rng.nextInt(3, 7)
                val net = forward - backward
                val finalPos = start + jumps * net
                val kangur = listOf("Kangu", "Roo", "Skoczek", "Kuki").random(rng)
                buildChoice(
                    num = num,
                    prompt = "Kangur $kangur stoi na osi liczbowej na liczbie $start. Wykonuje cykl skoków: skacze o $forward jednostki w prawo, a następnie cofa się o $backward w lewo. Na jakiej liczbie znajdzie się po wykonaniu $jumps takich pełnych cykli?",
                    correctText = "$finalPos",
                    wrongOptions = listOf(
                        "${start + jumps * forward}" to "Zapomniano uwzględnić cofania się o $backward.",
                        "${finalPos - net}" to "Wykonano o jeden cykl za mało.",
                        "${finalPos + backward}" to "Błąd przy ostatnim skoku.",
                        "${start + jumps * backward}" to "Policzono tylko cofnięcia."
                    ),
                    points = pts, difficulty = 2, skill = "Oś liczbowa i cykle",
                    fullSolution = "W jednym cyklu kangur przemieszcza się o $forward - $backward = $net. Po $jumps cyklach: $start + $jumps * $net = $finalPos.",
                    rng = rng
                )
            },

            // K2: Kostka do gry - przeciwległe ściany dają 7
            { num, pts, _, rng ->
                val v1 = rng.nextInt(1, 4)
                val v2 = rng.nextInt(4, 6)
                val v3 = listOf(1, 2, 3, 4, 5, 6).filter { it != v1 && it != (7 - v1) && it != v2 && it != (7 - v2) }.random(rng)
                val sumSeen = v1 + v2 + v3
                val sumHidden = (7 - v1) + (7 - v2) + (7 - v3)
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "Na standardowej kostce do gry suma oczek na przeciwległych ścianach wynosi 7. $child widzi trzy ściany kostki o liczbach oczek: $v1, $v2 i $v3. Ile wynosi suma oczek na pozostałych trzech, niewidocznych ścianach?",
                    correctText = "$sumHidden",
                    wrongOptions = listOf(
                        "$sumSeen" to "Podano sumę ścian widocznych zamiast niewidocznych.",
                        "${21 - sumSeen - 2}" to "Błąd w odejmowaniu od łącznej sumy oczek 21.",
                        "7" to "Założono, że suma wszystkich niewidocznych ścian to 7.",
                        "${sumHidden + 2}" to "Pomyłka rachunkowa przy sumowaniu oczek."
                    ),
                    points = pts, difficulty = 2, skill = "Kostki i wyobraźnia przestrzenna",
                    fullSolution = "Łączna suma oczek na kostce to 21. Ściany widoczne dają $sumSeen, więc niewidoczne to 21 - $sumSeen = $sumHidden.",
                    rng = rng
                )
            },

            // K3: Kolorowa wieża z klocków
            { num, pts, _, rng ->
                val colors = listOf("czerwony", "niebieski", "zielony", "żółty", "biały", "pomarańczowy").shuffled(rng)
                val bottom = colors[0]
                val mid1 = colors[1]
                val mid2 = colors[2]
                val top = colors[3]
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child zbudował wieżę z 4 klocków: na samym dole $bottom, wyżej $mid1, nad nim $mid2, a na samej górze $top. Następnie zamienił miejscami klocek ze środka ($mid2) z klockiem z samego dołu ($bottom). Jaki klocek znajduje się teraz na samym dole wieży?",
                    correctText = mid2.replaceFirstChar { it.uppercase() },
                    wrongOptions = listOf(
                        bottom.replaceFirstChar { it.uppercase() } to "Wskazano klocek początkowy przed zamianą.",
                        top.replaceFirstChar { it.uppercase() } to "Wskazano klocek z samego wierzchołka wieży.",
                        mid1.replaceFirstChar { it.uppercase() } to "Wskazano drugi klocek ze środka.",
                        "Czarny" to "Wybrano kolor nienależący do wieży."
                    ),
                    points = pts, difficulty = 1, skill = "Wyobraźnia przestrzenna",
                    fullSolution = "Klocek $mid2 zajął miejsce na samym dole wieży na skutek bezpośredniej zamiany z klockiem $bottom.",
                    rng = rng
                )
            },

            // K4: Kwadrat rozcięty na dwa jednakowe prostokąty
            { num, pts, _, rng ->
                val side = rng.nextInt(3, 9) * 2
                val half = side / 2
                val perim = 2 * side + 2 * half
                buildChoice(
                    num = num,
                    prompt = "Kwadrat o boku $side cm rozcięto prostym cięciem na dwa jednakowe prostokąty. Ile wynosi obwód jednego z tych powstałych prostokątów?",
                    correctText = "$perim cm",
                    wrongOptions = listOf(
                        "${side * 2} cm" to "Podzielono obwód kwadratu na pół bez uwzględnienia nowej krawędzi cięcia.",
                        "${side * 4} cm" to "Podano obwód całego wyjściowego kwadratu.",
                        "${perim - half} cm" to "Pominięto jeden z krótszych boków.",
                        "${side * 3} cm" to "Błędne zsumowanie boków prostokąta."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria i obwody",
                    visual = VisualSpec("polygon", "Kwadrat i cięcie", polygon = PolygonSpec(shapeType = "square", sideLabels = mapOf("top" to "$side cm", "left" to "$side cm"))),
                    fullSolution = "Boki każdego prostokąta to $side cm oraz $half cm. Obwód: 2 * $side + 2 * $half = $perim cm.",
                    rng = rng
                )
            },

            // K5: Zegar tarczowy i kąt o wpół do...
            { num, pts, _, rng ->
                val hour = rng.nextInt(1, 6)
                val angle = Math.abs((hour * 30 + 30 * 0.5) - 180).toInt()
                buildChoice(
                    num = num,
                    prompt = "Zegar ze wskazówkami pokazuje dokładnie godzinę $hour:30. Jaki kąt (mniejszy od 180°) tworzą w tym momencie wskazówka godzinowa i minutowa?",
                    correctText = "$angle°",
                    wrongOptions = listOf(
                        "${angle + 15}°" to "Założono, że mała wskazówka stoi nieruchomo na cyfrze $hour.",
                        "${angle - 15}°" to "Błąd odliczania pozycji małej wskazówki.",
                        "90°" to "Pochopne uznanie kąta za prosty.",
                        "${angle + 30}°" to "Pominięto ruch małej wskazówki o połowę godziny."
                    ),
                    points = pts, difficulty = 3, skill = "Kąty i tarcza zegarowa",
                    visual = VisualSpec("clock", "Godzina $hour:30", clock = ClockSpec(hour, 30)),
                    fullSolution = "O $hour:30 minutowa wskazuje 6 (180°), a godzinowa przebyła połowę drogi między $hour a ${hour + 1} (${hour * 30 + 15}°). Różnica: 180° - ${hour * 30 + 15}° = $angle°.",
                    rng = rng
                )
            },

            // K6: Łamigłówka z zapałkami
            { num, pts, _, rng ->
                val eq = listOf("VI + IV = IX", "VII - III = V", "V + II = VIII", "IV + II = VII").random(rng)
                buildChoice(
                    num = num,
                    prompt = "Z zapałek ułożono na stole równanie: $eq. Ile minimalnie zapałek należy przełożyć w inne miejsce, aby równanie stało się matematycznie poprawne?",
                    correctText = "Dokładnie 1 zapałkę",
                    wrongOptions = listOf(
                        "Dokładnie 2 zapałki" to "Nie znaleziono optymalnego ruchu pojedynczą zapałką.",
                        "3 zapałki" to "Za dużo niepotrzebnych ruchów.",
                        "Nie da się tego zrobić" to "Pochopne uznanie zagadki za nierozwiązywalną.",
                        "Żadnej – równanie już jest poprawne" to "Nie zauważono błędu w równaniu początkowym."
                    ),
                    points = pts, difficulty = 3, skill = "Zapałki i łamigłówki logiczne",
                    visual = VisualSpec("matchsticks", "Układ zapałek", matchsticks = MatchsticksSpec(eq)),
                    fullSolution = "Przekładając dokładnie 1 zapałkę uzyskujemy w pełni poprawną równość rzymską.",
                    rng = rng
                )
            },

            // K7: Siatka i wierzchołki wielościanów
            { num, pts, _, rng ->
                val shapes = listOf("Czworościan foremny", "Sześcian", "Graniastosłup trójkątny", "Ostrosłup czworokątny").shuffled(rng)
                val target = shapes.first()
                val (v, e, f) = when (target) {
                    "Czworościan foremny" -> Triple(4, 6, 4)
                    "Sześcian" -> Triple(8, 12, 6)
                    "Graniastosłup trójkątny" -> Triple(6, 9, 5)
                    else -> Triple(5, 8, 5)
                }
                buildChoice(
                    num = num,
                    prompt = "Ile wierzchołków i ile krawędzi ma $target?",
                    correctText = "$v wierzchołków i $e krawędzi",
                    wrongOptions = listOf(
                        "$f wierzchołków i $e krawędzi" to "Pomylono wierzchołki ze ścianami.",
                        "$e wierzchołków i $v krawędzi" to "Zamieniono miejscami liczbę krawędzi i wierzchołków.",
                        "${v + 2} wierzchołków i ${e - 2} krawędzi" to "Błędne zliczenie elementów bryły.",
                        "$v wierzchołków i ${e + 2} krawędzi" to "Doliczono nieistniejące krawędzie."
                    ),
                    points = pts, difficulty = 2, skill = "Stereometria i bryły",
                    fullSolution = "$target posiada dokładnie $v wierzchołków, $e krawędzi oraz $f ścian.",
                    rng = rng
                )
            },

            // K8: Liczba czterocyfrowa abab
            { num, pts, _, rng ->
                val sample = rng.nextInt(14, 75)
                buildChoice(
                    num = num,
                    prompt = "Dowolną liczbę dwucyfrową zapisano dwukrotnie obok siebie, tworząc liczbę czterocyfrową (np. z $sample powstało $sample$sample). Ile razy większa od wyjściowej liczby dwucyfrowej jest nowo powstała liczba czterocyfrowa?",
                    correctText = "101 razy",
                    wrongOptions = listOf(
                        "10 razy" to "Pomylono z dopisaniem zera na końcu.",
                        "11 razy" to "Pomylono mnożnik 101 z 11.",
                        "100 razy" to "Zapomniano o dodaniu pojedynczej liczby do setek.",
                        "1001 razy" to "Pomylono liczbę 4-cyfrową z 6-cyfrową."
                    ),
                    points = pts, difficulty = 3, skill = "Układ dziesiątkowy i podzielność",
                    fullSolution = "Liczba czterocyfrowa abab to 100 * ab + ab = 101 * ab. Zatem jest zawsze 101 razy większa.",
                    rng = rng
                )
            },

            // K9: Koła zębate w szeregu
            { num, pts, _, rng ->
                val gears = rng.nextInt(5, 11)
                val isEven = gears % 2 == 0
                val dir1 = "zgodnie z ruchem wskazówek zegara"
                val dirOpposite = "przeciwnie do ruchu wskazówek zegara"
                val expected = if (isEven) dirOpposite else dir1
                buildChoice(
                    num = num,
                    prompt = "W mechanizmie połączono w jeden prosty ciąg $gears kół zębatych (każde koło zazębia się z sąsiednim). Pierwsze koło obraca się $dir1. W jakim kierunku obraca się ostatnie, $gears. koło zębate?",
                    correctText = expected,
                    wrongOptions = listOf(
                        (if (isEven) dir1 else dirOpposite) to "Zapomniano, że każde kolejne koło zmienia kierunek obrotu na przeciwny.",
                        "To koło nie może się obracać" to "Mechanizm liniowy nie blokuje się.",
                        "Kierunek zależy od liczby zębów kół" to "Kierunek obrotu zależy wyłącznie od parzystości liczby przekładni, a nie od liczby zębów."
                    ),
                    points = pts, difficulty = 2, skill = "Mechanizmy i parzystość",
                    fullSolution = "Sąsiednie koła obracają się w przeciwnych kierunkach. Koła o numerach nieparzystych obracają się w prawo, a parzyste w lewo. $gears jest liczbą ${if (isEven) "parzystą" else "nieparzystą"}, stąd kierunek: $expected.",
                    rng = rng
                )
            },

            // K10: Wagi szalkowe ze zwierzętami
            { num, pts, _, rng ->
                val fruit = listOf("jabłka", "gruszki", "śliwki").shuffled(rng)
                val a = fruit[0]
                val b = fruit[1]
                val ratio1 = rng.nextInt(2, 4) // 1 b = ratio1 a
                val totalB = rng.nextInt(2, 4)
                val neededA = totalB * ratio1
                buildChoice(
                    num = num,
                    prompt = "Na wadze szalkowej 1 duża ${b.dropLast(1)}a idealnie równoważy $ratio1 dorodne $a. Ile takich samych $a potrzeba, aby zrównoważyć $totalB takie ${b.dropLast(1)}i?",
                    correctText = "$neededA $a",
                    wrongOptions = listOf(
                        "${neededA - 1} $a" to "Pomyłka przy mnożeniu wag.",
                        "${totalB + ratio1} $a" to "Dodano liczby zamiast je pomnożyć.",
                        "${neededA + 2} $a" to "Zawyżona liczba owoców.",
                        "$totalB $a" to "Przyjęto wagę 1:1."
                    ),
                    points = pts, difficulty = 1, skill = "Równoważenie wag szalkowych",
                    fullSolution = "Skoro 1 ${b.dropLast(1)}a = $ratio1 $a, to $totalB ${b.dropLast(1)}i = $totalB * $ratio1 = $neededA $a.",
                    rng = rng
                )
            },

            // K11: Dziurkowanie zgiętej kartki
            { num, pts, _, rng ->
                val folds = rng.nextInt(1, 3) // 1 fold = 2 layers, 2 folds = 4 layers
                val holesPunched = rng.nextInt(1, 3)
                val layers = if (folds == 1) 2 else 4
                val totalHoles = holesPunched * layers
                buildChoice(
                    num = num,
                    prompt = "Kwadratową kartkę papieru zgięto na pół ${if (folds == 1) "jeden raz" else "dwa razy z rzędu (uzyskując 4 warstwy)"}. Następnie dziurkaczem przebito złożoną kartkę, robiąc w niej $holesPunched ${if (holesPunched == 1) "otwór" else "otwory"}. Ile otworów będzie widocznych na tej kartce po jej całkowitym rozprostowaniu?",
                    correctText = "$totalHoles ${if (totalHoles == 4) "otwory" else "otworów"}",
                    wrongOptions = listOf(
                        "$holesPunched ${if (holesPunched == 1) "otwór" else "otwory"}" to "Zapomniano o powieleniu dziurek przez złożone warstwy papieru.",
                        "${totalHoles - 1} otworów" to "Błędne zliczenie warstw.",
                        "${totalHoles * 2} otworów" to "Dwukrotnie za dużo warstw.",
                        "${holesPunched + folds} otwory" to "Dodano liczbę zagięć zamiast pomnożyć przez warstwy."
                    ),
                    points = pts, difficulty = 2, skill = "Wyobraźnia przestrzenna i symetria",
                    fullSolution = "Każde zgięcie podwaja liczbę warstw. $folds zgięcia = $layers warstwy. Wybicie $holesPunched otworów daje łącznie $holesPunched * $layers = $totalHoles otworów.",
                    rng = rng
                )
            },

            // K12: Dzieci stojące w kółku
            { num, pts, _, rng ->
                val totalChildren = rng.nextInt(6, 12) * 2 // 12, 14, 16...
                val half = totalChildren / 2
                val posA = rng.nextInt(1, half)
                val posOpposite = posA + half
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "W kółku stoi równomiernie rozmieszczonych $totalChildren dzieci ponumerowanych kolejno od 1 do $totalChildren. Dziecko z numerem $posA stoi dokładnie naprzeciwko którego dziecka?",
                    correctText = "Dziecka z numerem $posOpposite",
                    wrongOptions = listOf(
                        "Dziecka z numerem ${posOpposite - 1}" to "Pomyłka o jedno miejsce w kółku.",
                        "Dziecka z numerem ${posA + half + 1}" to "Błąd odliczania połowy okręgu.",
                        "Dziecka z numerem $half" to "Wskazano po prostu połowę liczby dzieci.",
                        "Dziecka z numerem ${totalChildren - posA}" to "Błędne odbicie symetryczne."
                    ),
                    points = pts, difficulty = 2, skill = "Koło i symetria środkowa",
                    fullSolution = "Osoba stojąca naprzeciwko w kole $totalChildren dzieci znajduje się o połowę obwodu dalej: $posA + ($totalChildren / 2) = $posA + $half = $posOpposite.",
                    rng = rng
                )
            },

            // K13: Prawdomówni i kłamcy (Rycerze i Łgarze)
            { num, pts, _, rng ->
                val name1 = NAMES.random(rng)
                val name2 = NAMES.filter { it != name1 }.random(rng)
                buildChoice(
                    num = num,
                    prompt = "Na wyspie mieszkają wyłącznie Rycerze (którzy zawsze mówią prawdę) i Łgarze (którzy zawsze kłamią). $name1 mówi: „Przynajmniej jeden z nas jest Łgarzem”. Kim są $name1 i $name2?",
                    correctText = "$name1 jest Rycerzem, a $name2 jest Łgarzem",
                    wrongOptions = listOf(
                        "Obydwaj są Rycerzami" to "Gdyby obaj byli Rycerzami, zdanie $name1 byłoby fałszem, co jest niemożliwe dla Rycerza.",
                        "Obydwaj są Łgarzami" to "Gdyby $name1 był Łgarzem, jego zdanie musiałoby być fałszem, ale wtedy byłoby prawdą (sprzeczność).",
                        "$name1 jest Łgarzem, a $name2 jest Rycerzem" to "Zdanie powiedziane przez $name1 wyklucza, by był on Łgarzem.",
                        "Nie da się tego jednoznacznie rozstrzygnąć" to "Prawa logiki jednoznacznie wyznaczają tożsamość obu postaci."
                    ),
                    points = pts, difficulty = 3, skill = "Logika matematyczna i dowodzenie",
                    fullSolution = "Gdyby $name1 był Łgarzem, to zdanie „przynajmniej jeden z nas jest Łgarzem” byłoby prawdą, co niemożliwe dla Łgarza. Zatem $name1 jest Rycerzem. Skoro mówi prawdę, to ktoś musi być Łgarzem – jest nim $name2.",
                    rng = rng
                )
            },

            // K14: Przecięcia wstążki nożyczkami
            { num, pts, _, rng ->
                val cuts = rng.nextInt(4, 9)
                val pieces = cuts + 1
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child ma długą wstążkę. Rozcina ją prostymi cięciami nożyczek na kawałki. Wykonał dokładnie $cuts cięć w poprzek wstążki. Ile kawałków wstążki otrzymał?",
                    correctText = "$pieces kawałków",
                    wrongOptions = listOf(
                        "$cuts kawałków" to "Zapomniano, że pojedyncze cięcie dzieli wstążkę na 2 kawałki (zawsze kawałków = cięcia + 1).",
                        "${cuts - 1} kawałków" to "Odjęto zamiast dodać 1.",
                        "${cuts * 2} kawałków" to "Założono zgięcie wstążki przed cięciem.",
                        "${cuts + 2} kawałków" to "Zawyżona liczba kawałków."
                    ),
                    points = pts, difficulty = 1, skill = "Podziały i odcinki",
                    fullSolution = "Każde cięcie prostej wstążki zwiększa liczbę kawałków o 1. Początkowo jest 1 wstążka. Po $cuts cięciach mamy 1 + $cuts = $pieces kawałków.",
                    rng = rng
                )
            },

            // K15: Obrót kafelka podłogowego o 90 stopni
            { num, pts, _, rng ->
                val turns = rng.nextInt(3, 7)
                val effectiveTurns = turns % 4
                val desc = when (effectiveTurns) {
                    0 -> "w pozycji wyjściowej (obrót o 0° / 360°)"
                    1 -> "obrócony o 90° w prawo"
                    2 -> "obrócony do góry nogami (o 180°)"
                    else -> "obrócony o 90° w lewo (270° w prawo)"
                }
                buildChoice(
                    num = num,
                    prompt = "Kwadratowy kafelek z asymetrycznym wzorem obrócono $turns razy z rzędu o 90° w prawo. W jakiej pozycji znajduje się teraz ten kafelek?",
                    correctText = "W pozycji: $desc",
                    wrongOptions = listOf(
                        "Zawsze w pozycji wyjściowej" to "Obrót o 360° zachodzi tylko po wielokrotności 4 obrotów.",
                        "W pozycji odbicia lustrzanego" to "Obrót na płaszczyźnie nie daje odbicia lustrzanego.",
                        "W pozycji obróconej o 45°" to "Wszystkie obroty były kątami prostymi 90°."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria płaska i obroty",
                    fullSolution = "Obrót o 90° wykonany 4 razy daje pełen obrót 360° (powrót do początku). $turns mod 4 = $effectiveTurns, więc odpowiada to pozycji: $desc.",
                    rng = rng
                )
            },

            // K16: Domino i zliczanie oczek na stykach
            { num, pts, _, rng ->
                val left = rng.nextInt(1, 6)
                buildChoice(
                    num = num,
                    prompt = "Łańcuch złożony z 5 kostek domina ułożono zgodnie z regułą: stykające się połówki sąsiednich kostek mają zawsze tę samą liczbę oczek. Na skrajnym lewym końcu łańcucha znajduje się $left oczek. Jeśli suma oczek na obydwu skrajnych końcach całego łańcucha wynosi 7, to ile oczek jest na skrajnym prawym końcu?",
                    correctText = "${7 - left} oczek",
                    wrongOptions = listOf(
                        "$left oczek" to "Założono, że oba końce mają identyczną liczbę oczek bez sprawdzenia sumy 7.",
                        "${7 - left + 1} oczek" to "Błąd rachunkowy w odejmowaniu od 7.",
                        "7 oczek" to "Podano sumę zamiast prawego końca.",
                        "0 oczek" to "Pochopne założenie puste pole."
                    ),
                    points = pts, difficulty = 2, skill = "Domino i zależności",
                    fullSolution = "Skoro lewy koniec to $left oczek, a suma skrajnych końców wynosi 7, prawy koniec ma 7 - $left = ${7 - left} oczek.",
                    rng = rng
                )
            },

            // K17: Klocki w pudełku (prostopadłościan)
            { num, pts, _, rng ->
                val a = rng.nextInt(2, 4)
                val b = rng.nextInt(3, 5)
                val c = rng.nextInt(2, 4)
                val totalCapacity = a * b * c
                val inside = rng.nextInt(totalCapacity / 2, totalCapacity - 2)
                val missing = totalCapacity - inside
                buildChoice(
                    num = num,
                    prompt = "Do pudełka w kształcie prostopadłościanu o wymiarach $a × $b × $c cm można włożyć idealnie kostki o boku 1 cm. W pudełku ułożono już $inside takich kostek. Ile jeszcze kostek należy dołożyć, aby całkowicie wypełnić pudełko?",
                    correctText = "$missing kostek",
                    wrongOptions = listOf(
                        "${missing + 2} kostek" to "Błąd przy odejmowaniu od łącznej pojemności.",
                        "$totalCapacity kostek" to "Wskazano łączną pojemność pudełka.",
                        "${missing - 1} kostek" to "Niedoszacowanie brakujących klocków.",
                        "${a * b} kostek" to "Policzono tylko jedną warstwę klocków."
                    ),
                    points = pts, difficulty = 2, skill = "Objętość i stereometria",
                    fullSolution = "Pojemność pudełka wynosi $a * $b * $c = $totalCapacity kostek. Brakuje: $totalCapacity - $inside = $missing kostek.",
                    rng = rng
                )
            },

            // K18: Obwód figury schodkowej
            { num, pts, _, rng ->
                val w = rng.nextInt(6, 12)
                val h = rng.nextInt(4, 9)
                val perim = 2 * (w + h)
                buildChoice(
                    num = num,
                    prompt = "Z prostokąta o wymiarach $w cm na $h cm wycięto z jednego narożnika mały prostokąt. Jak zmienił się obwód tak powstałej figury schodkowej w porównaniu z wyjściowym prostokątem?",
                    correctText = "Obwód nie zmienił się (wynosi nadal $perim cm)",
                    wrongOptions = listOf(
                        "Obwód zmniejszył się o wycięte boki" to "Błędne założenie – nowe krawędzie wewnętrzne zastępują krawędzie wycięte.",
                        "Obwód zwiększył się o pole narożnika" to "Pomylono obwód z polem powierzchni.",
                        "Obwód zmniejszył się dokładnie o połowę" to "Nieprawda – suma rzutów pionowych i poziomych jest stała."
                    ),
                    points = pts, difficulty = 3, skill = "Niezmienniki geometryczne i obwód",
                    fullSolution = "Cięcie schodkowe w narożniku przesuwa boki do wnętrza figury: suma poziomych krawędzi to nadal $w cm, a pionowych $h cm. Obwód wynosi dokładnie tyle samo: 2 * ($w + $h) = $perim cm.",
                    rng = rng
                )
            },

            // K19: Pudełka w pudełkach
            { num, pts, _, rng ->
                val big = rng.nextInt(2, 4)
                val insideEach = rng.nextInt(3, 5)
                val totalBoxes = 1 + big + big * insideEach
                buildChoice(
                    num = num,
                    prompt = "Na stole stoi 1 duże pudło. W nim znajduje się $big średnie pudełka, a w każdym ze średnich pudełek schowano po $insideEach małe pudełeczka. Ile łącznie pudełek (wszystkich rozmiarów) znajduje się na stole?",
                    correctText = "$totalBoxes pudełek",
                    wrongOptions = listOf(
                        "${big * insideEach} pudełek" to "Policzono tylko najmniejsze pudełeczka.",
                        "${totalBoxes - 1} pudełek" to "Zapomniano doliczyć największe wyjściowe pudło.",
                        "${1 + big + insideEach} pudełek" to "Dodano $insideEach jednokrotnie zamiast dla każdego ze średnich pudełek.",
                        "${totalBoxes + 2} pudełek" to "Błąd w zliczaniu zagnieżdżonych pudełek."
                    ),
                    points = pts, difficulty = 2, skill = "Hierarchie i zliczanie",
                    fullSolution = "Mamy: 1 duże + $big średnie + ($big * $insideEach = ${big * insideEach}) małych = $totalBoxes pudełek.",
                    rng = rng
                )
            },

            // K20: Zbiegające się pociągi (prędkość i spotkanie)
            { num, pts, _, rng ->
                val dist = rng.nextInt(6, 12) * 10 // 60..120 km
                val v1 = rng.nextInt(4, 7) * 10 // 40..60 km/h
                val v2 = rng.nextInt(3, 6) * 10
                val vRel = v1 + v2
                val hours = dist / vRel.coerceAtLeast(1)
                val actualDist = hours * vRel
                buildChoice(
                    num = num,
                    prompt = "Dwa pociągi wyjechały naprzeciwko siebie z dwóch miast odległych o $actualDist km. Pierwszy pociąg jedzie ze stałą prędkością $v1 km/h, a drugi $v2 km/h. Po ilu godzinach pociągi miną się na trasie?",
                    correctText = "$hours godz.",
                    wrongOptions = listOf(
                        "${hours + 1} godz." to "Za późne oszacowanie czasu minięcia.",
                        "${actualDist / v1} godz." to "Uwzględniono prędkość tylko jednego pociągu.",
                        "${hours * 2} godz." to "Podwojono czas spotkania.",
                        "${hours - 1} godz." to "Za wczesny czas minięcia."
                    ),
                    points = pts, difficulty = 2, skill = "Prędkość, droga i czas",
                    fullSolution = "Prędkość zbliżania pociągów to $v1 + $v2 = $vRel km/h. Czas do spotkania: $actualDist km / $vRel km/h = $hours godz.",
                    rng = rng
                )
            },

            // K21: Trójkąt i liczba kwadratów na kracie
            { num, pts, _, rng ->
                val base = rng.nextInt(3, 6) * 2
                val height = rng.nextInt(3, 6) * 2
                val area = (base * height) / 2
                buildChoice(
                    num = num,
                    prompt = "Na papierze w kratkę o boku kratki 1 cm narysowano trójkąt prostokątny o przyprostokątnych $base cm i $height cm. Jakie jest pole tego trójkąta?",
                    correctText = "$area cm²",
                    wrongOptions = listOf(
                        "${base * height} cm²" to "Zapomniano podzielić iloczyn przyprostokątnych przez 2.",
                        "${base + height} cm²" to "Dodano boki zamiast obliczyć pole trójkąta.",
                        "${area + 2} cm²" to "Pomyłka rachunkowa przy dzieleniu.",
                        "${(base * height) / 4} cm²" to "Podzielono przez 4 zamiast przez 2."
                    ),
                    points = pts, difficulty = 1, skill = "Geometria kratowa i pole trójkąta",
                    fullSolution = "Pole trójkąta prostokątnego: (a * b) / 2 = ($base * $height) / 2 = ${base * height} / 2 = $area cm².",
                    rng = rng
                )
            },

            // K22: Suma cyfr na elektronicznym zegarku
            { num, pts, _, rng ->
                val h = rng.nextInt(12, 19)
                val m = rng.nextInt(20, 58)
                val sumDigits = (h / 10) + (h % 10) + (m / 10) + (m % 10)
                val timeStr = String.format("%02d:%02d", h, m)
                buildChoice(
                    num = num,
                    prompt = "Zegarek elektroniczny wyświetla godzinę w formacie 24-godzinnym: $timeStr. Ile wynosi suma wszystkich czterech cyfr widocznych na wyświetlaczu tego zegarka?",
                    correctText = "$sumDigits",
                    wrongOptions = listOf(
                        "${sumDigits + 1}" to "Błąd w dodawaniu cyfr.",
                        "${h + m}" to "Dodano liczby godzin i minut zamiast pojedynczych cyfr.",
                        "${sumDigits - 2}" to "Pominięto jedną z cyfr dziesiątek.",
                        "${h % 10 + m % 10}" to "Zsumowano tylko cyfry jedności."
                    ),
                    points = pts, difficulty = 1, skill = "System dziesiątkowy i zegar",
                    fullSolution = "Cyfry to ${h/10}, ${h%10}, ${m/10}, ${m%10}. Ich suma: ${h/10} + ${h%10} + ${m/10} + ${m%10} = $sumDigits.",
                    rng = rng
                )
            },

            // K23: Odbicie lustrzane wyrazu KANGUR
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Która z poniższych liter w wyrazie KANGUR posiada pionową oś symetrii (jej odbicie w pionowym lusterku wygląda dokładnie tak samo jak litera wyjściowa)?",
                    correctText = "Litera A",
                    wrongOptions = listOf(
                        "Litera K" to "Litera K nie jest symetryczna względem pionowej osi.",
                        "Litera N" to "Litera N ma symetrię środkową, ale nie ma pionowej osi symetrii.",
                        "Litera G" to "Litera G jest całkowicie asymetryczna.",
                        "Litera R" to "Litera R nie ma żadnej osi symetrii."
                    ),
                    points = pts, difficulty = 1, skill = "Symetria osiowa liter",
                    fullSolution = "Jedyną literą w słowie KANGUR posiadającą pionową oś symetrii jest litera A.",
                    rng = rng
                )
            },

            // K24: Rozcinanie pizzy prostymi cięciami
            { num, pts, _, rng ->
                val cuts = rng.nextInt(3, 5)
                val maxPieces = when (cuts) {
                    3 -> 7
                    4 -> 11
                    else -> 16
                }
                buildChoice(
                    num = num,
                    prompt = "Jaka jest największa możliwa liczba kawałków, na jakie można podzielić okrągłą pizzę wykonując dokładnie $cuts prostych cięć nożem przez całą pizzę?",
                    correctText = "$maxPieces kawałków",
                    wrongOptions = listOf(
                        "${cuts * 2} kawałków" to "Tyle kawałków powstaje tylko wtedy, gdy wszystkie cięcia przecinają się w jednym środkowym punkcie.",
                        "${maxPieces - 2} kawałków" to "Nie wykorzystano optymalnego przecinania się linii.",
                        "${cuts * cuts} kawałków" to "Błędne oszacowanie kwadratowe.",
                        "${cuts + 1} kawałków" to "Założono cięcia równoległe."
                    ),
                    points = pts, difficulty = 3, skill = "Kombinatoryka i cięcia płaszczyzny",
                    fullSolution = "Wzór na maksymalną liczbę obszarów przy n cięciach to n(n+1)/2 + 1. Dla n=$cuts: ($cuts * ${cuts + 1}) / 2 + 1 = $maxPieces.",
                    rng = rng
                )
            },

            // K25: Tocząca się kostka
            { num, pts, _, rng ->
                val topStart = rng.nextInt(1, 6)
                val bottomOpposite = 7 - topStart
                buildChoice(
                    num = num,
                    prompt = "Standardowa kostka do gry leży na stole tak, że na górnej ścianie jest $topStart oczek. Jaką liczbę oczek ma ściana stykająca się bezpośrednio ze stołem?",
                    correctText = "$bottomOpposite oczek",
                    wrongOptions = listOf(
                        "$topStart oczek" to "Przeciwległe ściany standardowej kostki nigdy nie mają tej samej liczby oczek.",
                        "${topStart + 1} oczek" to "Nie zastosowano zasady sumy 7 na przeciwległych ścianach.",
                        "${7 - topStart + 1} oczek" to "Błąd rachunkowy.",
                        "6 oczek" to "Pochopne wskazanie największej liczby oczek."
                    ),
                    points = pts, difficulty = 1, skill = "Kostka i przeciwległe ściany",
                    fullSolution = "Suma przeciwległych ścian w standardowej kostce wynosi zawsze 7. Skoro na górze jest $topStart, na dole jest 7 - $topStart = $bottomOpposite.",
                    rng = rng
                )
            }
        )
    }
}
