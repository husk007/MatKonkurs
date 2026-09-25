package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object AlfikQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // A1: Ślimak na drzewie
            { num, pts, _, rng ->
                val treeH = rng.nextInt(11, 19)
                val dayClimb = rng.nextInt(3, 5)
                val nightSlide = rng.nextInt(1, dayClimb - 1)
                val netDaily = dayClimb - nightSlide
                var currentH = 0
                var days = 0
                while (currentH < treeH) {
                    days++
                    currentH += dayClimb
                    if (currentH >= treeH) break
                    currentH -= nightSlide
                }
                val snail = listOf("Kajtek", "Błyskawica", "Tuptuś", "Gucio").random(rng)
                buildChoice(
                    num = num,
                    prompt = "Ślimak $snail wspina się na drzewo o wysokości $treeH m. W ciągu dnia wchodzi o $dayClimb m w górę, a w nocy, gdy śpi, zsuwa się o $nightSlide m w dół. Którego dnia ślimak po raz pierwszy osiągnie wierzchołek drzewa?",
                    correctText = "$days. dnia",
                    wrongOptions = listOf(
                        "${days + 1}. dnia" to "Założono zsuwanie się ślimaka również po osiągnięciu szczytu.",
                        "${(treeH + netDaily - 1) / netDaily}. dnia" to "Podzielono wysokość przez przyrost dobowy bez uwzględnienia finiszu za dnia.",
                        "${days - 1}. dnia" to "Za wcześnie zatrzymano odliczanie.",
                        "${treeH / dayClimb}. dnia" to "Zignorowano całkowicie nocne zsuwanie się."
                    ),
                    points = pts, difficulty = 3, skill = "Ruch i etapy dobowe",
                    fullSolution = "Ślimak zyskuje na dobę $dayClimb - $nightSlide = $netDaily m. Ostatniego, $days. dnia osiąga szczyt $treeH m w dzień przed nastaniem nocy.",
                    rng = rng
                )
            },

            // A2: Sprytne sumowanie Gaussa
            { num, pts, _, rng ->
                val n = rng.nextInt(16, 32)
                val sum = (n * (n + 1)) / 2
                buildChoice(
                    num = num,
                    prompt = "Ile wynosi suma wszystkich kolejnych liczb naturalnych od 1 do $n (1 + 2 + 3 + ... + $n)?",
                    correctText = "$sum",
                    wrongOptions = listOf(
                        "${sum - n}" to "Zapomniano dodać ostatniej liczby $n.",
                        "${(n * n) / 2}" to "Użyto wzoru n²/2 zamiast n(n+1)/2.",
                        "${sum + 10}" to "Pomyłka rachunkowa przy łączeniu w pary.",
                        "${n * 10}" to "Przybliżone szacowanie rzędu wielkości."
                    ),
                    points = pts, difficulty = 2, skill = "Sprytne sumowanie i ciągi",
                    fullSolution = "Łącząc liczby w pary o równej sumie: $n * ($n + 1) / 2 = $sum.",
                    rng = rng
                )
            },

            // A3: Magiczny kwadrat 3x3
            { num, pts, _, rng ->
                val center = rng.nextInt(4, 9)
                val magicSum = center * 3
                buildChoice(
                    num = num,
                    prompt = "W magicznym kwadracie 3x3 sumy liczb w każdym wierszu, kolumnie i na obu przekątnych są równe. W samym środkowym polu stoi liczba $center. Ile wynosi suma liczb w dowolnym wierszu tego kwadratu?",
                    correctText = "$magicSum",
                    wrongOptions = listOf(
                        "${center * 2}" to "Pomnożono liczbę środkową przez 2 zamiast przez 3.",
                        "${center * 4}" to "Błędne powiązanie z liczbą rogów.",
                        "${magicSum + 3}" to "Błąd rachunkowy.",
                        "${center * 9}" to "Zsumowano wszystkie 9 pól zamiast jednego wiersza."
                    ),
                    points = pts, difficulty = 3, skill = "Magiczne kwadraty",
                    fullSolution = "W każdym kwadracie magicznym 3x3 suma rzędu jest równa trzykrotności środkowej liczby: 3 * $center = $magicSum.",
                    rng = rng
                )
            },

            // A4: Zegar elektroniczny i palindrom
            { num, pts, _, rng ->
                val h = rng.nextInt(10, 15)
                val m = (h % 10) * 10 + (h / 10)
                val timeStr = String.format("%02d:%02d", h, m)
                buildChoice(
                    num = num,
                    prompt = "Elektroniczny zegar pokazuje godzinę $timeStr, którą czyta się tak samo od lewej i od prawej (palindrom). Za ile dokładnie minut zegar po raz kolejny pokaże godzinę będącą palindromem?",
                    correctText = "66 minut",
                    wrongOptions = listOf(
                        "60 minut" to "Założono pełną godzinę, ignorując przesunięcie minut palindromu.",
                        "70 minut" to "Błędne dodawanie minut.",
                        "110 minut" to "Pominięto najbliższą godzinę palindromiczną.",
                        "15 minut" to "Zbyt wczesna godzina."
                    ),
                    points = pts, difficulty = 3, skill = "Symetria czasowa i zegary",
                    fullSolution = "Kolejny palindrom nastąpi o ${h+1}:${(h+1)%10}${(h+1)/10}. Różnica wynosi dokładnie 66 minut.",
                    rng = rng
                )
            },

            // A5: Ponumerowanie stron książki
            { num, pts, _, rng ->
                val pages = rng.nextInt(26, 48)
                val digits = 9 + (pages - 9) * 2
                buildChoice(
                    num = num,
                    prompt = "Książka ma dokładnie $pages stron ponumerowanych od 1 do $pages. Ile łącznie pojedynczych cyfr użyto do ponumerowania wszystkich stron tej książki?",
                    correctText = "$digits cyfr",
                    wrongOptions = listOf(
                        "${pages * 2} cyfr" to "Założono, że każda strona ma dwie cyfry, pomijając strony 1-9.",
                        "${digits - 9} cyfr" to "Pominięto cyfry stron jednocyfrowych.",
                        "${digits + 4} cyfr" to "Błąd zliczania stron dwucyfrowych.",
                        "$pages cyfr" to "Pomylono liczbę stron z liczbą cyfr."
                    ),
                    points = pts, difficulty = 2, skill = "System dziesiątkowy i zliczanie cyfr",
                    fullSolution = "Strony 1-9: 9 stron po 1 cyfrze = 9 cyfr. Strony 10-$pages: ${pages - 9} stron po 2 cyfry = ${(pages - 9) * 2}. Razem: 9 + ${(pages - 9) * 2} = $digits cyfr.",
                    rng = rng
                )
            },

            // A6: Cechy podzielności przez 3 i 9
            { num, pts, _, rng ->
                val base = rng.nextInt(12, 45) * 9
                val blankPos = "3_5"
                val sumDigits = 3 + 5
                val needed = (9 - (sumDigits % 9)) % 9
                buildChoice(
                    num = num,
                    prompt = "W liczbie trzycyfrowej 3X5 w miejsce litery X należy wstawić cyfrę tak, aby cała liczba była podzielna przez 9. Jaka to musi być cyfra?",
                    correctText = "Cyfra $needed",
                    wrongOptions = listOf(
                        "Cyfra ${(needed + 3) % 10}" to "Daje sumę cyfr niepodzielną przez 9.",
                        "Cyfra 0" to "Suma cyfr wynosi 8, co nie dzieli się przez 9.",
                        "Dowolna cyfra nieparzysta" to "Podzielność przez 9 zależy od sumy cyfr, a nie od parzystości.",
                        "Cyfra 9" to "Suma cyfr wynosi 17."
                    ),
                    points = pts, difficulty = 2, skill = "Cechy podzielności przez 9",
                    fullSolution = "Liczba dzieli się przez 9, gdy suma jej cyfr jest podzielna przez 9: 3 + X + 5 = 8 + X. Zatem X = $needed (8 + $needed = 9).",
                    rng = rng
                )
            },

            // A7: Ostatnia cyfra potęgi (cykliczność)
            { num, pts, _, rng ->
                val base = listOf(2, 3, 7, 8).random(rng)
                val exp = rng.nextInt(20, 50)
                val cycle = when (base) {
                    2 -> listOf(2, 4, 8, 6)
                    3 -> listOf(3, 9, 7, 1)
                    7 -> listOf(7, 9, 3, 1)
                    else -> listOf(8, 4, 2, 6)
                }
                val lastDigit = cycle[(exp - 1) % 4]
                buildChoice(
                    num = num,
                    prompt = "Jaka jest ostatnia cyfra (cyfra jedności) liczby $base podniesionej do potęgi $exp ($base^$exp)?",
                    correctText = "$lastDigit",
                    wrongOptions = listOf(
                        "${cycle[exp % 4]}" to "Pomyłka w indeksowaniu cyklu reszt.",
                        "${(lastDigit + 2) % 10}" to "Błędne wyznaczenie cyklu potęg.",
                        "$base" to "Założono, że ostatnia cyfra jest zawsze równa podstawie.",
                        "0" to "Liczba nie kończy się na 0."
                    ),
                    points = pts, difficulty = 3, skill = "Cykliczność reszt i potęgowanie",
                    fullSolution = "Ostatnie cyfry potęg liczby $base powtarzają się w 4-elementowym cyklu: ${cycle.joinToString(", ")}. Reszta z dzielenia $exp przez 4 wskazuje na cyfrę $lastDigit.",
                    rng = rng
                )
            },

            // A8: Zagadka z wiekiem ojca i syna
            { num, pts, _, rng ->
                val sonNow = rng.nextInt(7, 12)
                val dadNow = sonNow + rng.nextInt(24, 30)
                val diff = dadNow - sonNow
                val years = diff - sonNow
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child ma obecnie $sonNow lat, a jego tata ma $dadNow lata. Za ile lat tata będzie dokładnie dwa razy starszy od $child?",
                    correctText = "Za $years lat",
                    wrongOptions = listOf(
                        "Za ${years + 2} lat" to "Pomyłka w bilansie wieku.",
                        "Za $sonNow lat" to "Wtedy syn będzie miał podwojony wiek, ale tata nie.",
                        "Za ${years - 1} lat" to "Za wczesny termin.",
                        "Za ${diff / 2} lat" to "Błędne podzielenie różnicy wieku."
                    ),
                    points = pts, difficulty = 2, skill = "Równania i zadania z wiekiem",
                    fullSolution = "Różnica wieku między ojcem a synem jest stała i wynosi $dadNow - $sonNow = $diff lat. Tata będzie 2 razy starszy, gdy syn osiągnie wiek równy tej różnicy ($diff lat). Zatem za: $diff - $sonNow = $years lat.",
                    rng = rng
                )
            },

            // A9: Średnia arytmetyczna
            { num, pts, _, rng ->
                val count = 4
                val avg = rng.nextInt(4, 5)
                val sumInitial = count * avg
                val newGrade = 6
                val newSum = sumInitial + newGrade
                val newCount = count + 1
                val newAvg = newSum.toDouble() / newCount
                val formattedAvg = String.format(java.util.Locale.US, "%.1f", newAvg).replace(".", ",")
                val student = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$student otrzymał z czterech sprawdzianów średnią ocen dokładnie $avg,0. Z piątego sprawdzianu dostał ocenę $newGrade. Ile wynosi teraz nowa średnia ocen $student ze wszystkich 5 sprawdzianów?",
                    correctText = "$formattedAvg",
                    wrongOptions = listOf(
                        "${avg + 1},0" to "Założono, że ocena 6 podnosi średnią o cały 1 stopień.",
                        "$avg,0" to "Zignorowano wpływ nowej oceny.",
                        "5,0" to "Błędne uśrednienie.",
                        "${formattedAvg.replace(',', '.').toDouble() - 0.2}".replace(".", ",") to "Błąd w dzieleniu sumy."
                    ),
                    points = pts, difficulty = 2, skill = "Średnia arytmetyczna",
                    fullSolution = "Suma pierwszych 4 ocen to 4 * $avg = $sumInitial. Po dodaniu oceny $newGrade łączna suma to $sumInitial + $newGrade = $newSum. Nowa średnia: $newSum / 5 = $formattedAvg.",
                    rng = rng
                )
            },

            // A10: Skarpetki w szufladzie (Dirichlet)
            { num, pts, _, rng ->
                val pairs = rng.nextInt(7, 14)
                buildChoice(
                    num = num,
                    prompt = "W szufladzie leży $pairs par czarnych skarpetek oraz $pairs par białych skarpetek (wszystkie wymieszane luzem). Ile minimalnie skarpetek trzeba wyciągnąć w ciemności, aby mieć gwarancję posiadania przynajmniej jednej pary skarpetek tego samego koloru?",
                    correctText = "Dokładnie 3 skarpetki",
                    wrongOptions = listOf(
                        "2 skarpetki" to "Można wyciągnąć 1 czarną i 1 białą.",
                        "${pairs + 1} skarpetek" to "Tyle potrzeba na gwarancję konkretnego koloru, a nie dowolnej pary.",
                        "4 skarpetki" to "3 skarpetki już w zupełności wystarczą.",
                        "${pairs * 2} skarpetki" to "Wyciąganie całej zawartości szuflady jest zbędne."
                    ),
                    points = pts, difficulty = 2, skill = "Zasada szufladkowa Dirichleta",
                    fullSolution = "Mamy tylko 2 kolory (czarny i biały). Zgodnie z zasadą szufladkową, 2 + 1 = 3 wyciągnięte skarpetki gwarantują parę jednokolorową.",
                    rng = rng
                )
            },

            // A11: Drabina i środkowy szczebel
            { num, pts, _, rng ->
                val midStep = rng.nextInt(8, 15)
                val totalSteps = 2 * midStep - 1
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child stoi na środkowym szczeblu drabiny. Pod sobą ma dokładnie ${midStep - 1} szczebli. Ile łącznie szczebli ma ta drabina?",
                    correctText = "$totalSteps szczebli",
                    wrongOptions = listOf(
                        "${totalSteps - 1} szczebli" to "Zapomniano doliczyć szczebel, na którym stoi $child.",
                        "${(midStep - 1) * 2} szczebli" to "Zsumowano tylko szczeble powyżej i poniżej.",
                        "${midStep * 2} szczebli" to "Podwojono pozycję środkową.",
                        "${totalSteps + 2} szczebli" to "Doliczono zbędne szczeble."
                    ),
                    points = pts, difficulty = 1, skill = "Symetria i zliczanie punktów",
                    fullSolution = "Poniżej jest ${midStep - 1}, powyżej również ${midStep - 1}, plus 1 szczebel środkowy: ${midStep - 1} + 1 + ${midStep - 1} = $totalSteps szczebli.",
                    rng = rng
                )
            },

            // A12: Dni tygodnia za N dni
            { num, pts, _, rng ->
                val daysAhead = rng.nextInt(20, 60)
                val rem = daysAhead % 7
                val weekDays = listOf("poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota", "niedziela")
                val startDayIdx = rng.nextInt(0, 5)
                val startDay = weekDays[startDayIdx]
                val targetDay = weekDays[(startDayIdx + rem) % 7]
                buildChoice(
                    num = num,
                    prompt = "Jeżeli dzisiaj jest $startDay, to jaki dzień tygodnia będzie dokładnie za $daysAhead dni?",
                    correctText = targetDay.replaceFirstChar { it.uppercase() },
                    wrongOptions = listOf(
                        weekDays[(startDayIdx + rem + 1) % 7].replaceFirstChar { it.uppercase() } to "Pomyłka o jeden dzień w przód.",
                        weekDays[(startDayIdx + rem + 6) % 7].replaceFirstChar { it.uppercase() } to "Pomyłka o jeden dzień wstecz.",
                        startDay.replaceFirstChar { it.uppercase() } to "Założono pełne wielokrotności tygodni bez reszty.",
                        "Niedziela" to "Niepoprawne odliczenie dni."
                    ),
                    points = pts, difficulty = 2, skill = "Kalendarz i reszty z dzielenia",
                    fullSolution = "Tydzień ma 7 dni. Dzielimy $daysAhead przez 7: $daysAhead = ${daysAhead / 7} * 7 + $rem. Przesuwamy się o $rem dni od $startDay, co daje: $targetDay.",
                    rng = rng
                )
            },

            // A13: Liczby dwucyfrowe i odwrócenie cyfr
            { num, pts, _, rng ->
                val diffDigits = rng.nextInt(2, 6)
                val diffVal = diffDigits * 9
                buildChoice(
                    num = num,
                    prompt = "W pewnej liczbie dwucyfrowej cyfra dziesiątek jest o $diffDigits większa od cyfry jedności. O ile zmniejszy się ta liczba, jeśli przestawimy jej cyfry miejscami?",
                    correctText = "O $diffVal",
                    wrongOptions = listOf(
                        "O $diffDigits" to "Podano samą różnicę cyfr zamiast wartości liczbowej.",
                        "O ${diffVal - 9}" to "Błąd w mnożeniu przez 9.",
                        "O ${diffDigits * 10}" to "Założono zmianę tylko rzędu dziesiątek.",
                        "O 99" to "Błędne oszacowanie."
                    ),
                    points = pts, difficulty = 3, skill = "System dziesiątkowy i algebra cyfr",
                    fullSolution = "Liczba wyjściowa to 10a + b. Po przestawieniu: 10b + a. Różnica: (10a + b) - (10b + a) = 9(a - b) = 9 * $diffDigits = $diffVal.",
                    rng = rng
                )
            },

            // A14: Dzielenie z resztą i reszta maksymalna
            { num, pts, _, rng ->
                val divisor = rng.nextInt(6, 13)
                val maxRem = divisor - 1
                buildChoice(
                    num = num,
                    prompt = "Dzieląc pewną liczbę naturalną przez $divisor z resztą, jaka jest największa możliwa reszta, jaką można otrzymać?",
                    correctText = "$maxRem",
                    wrongOptions = listOf(
                        "$divisor" to "Reszta równa dzielnikowi oznacza, że liczba dzieli się bez reszty.",
                        "${divisor + 1}" to "Reszta nigdy nie może być większa od dzielnika.",
                        "${maxRem - 1}" to "Można uzyskać resztę jeszcze o 1 większą ($maxRem).",
                        "1" to "Wskazano najmniejszą niezerową resztę."
                    ),
                    points = pts, difficulty = 1, skill = "Dzielenie z resztą",
                    fullSolution = "W dzieleniu z resztą przez $divisor reszta musi być mniejsza od dzielnika (od 0 do $maxRem). Największa to $divisor - 1 = $maxRem.",
                    rng = rng
                )
            },

            // A15: Ścieżki na siatce 2x2
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Na siatce kwadratowej 2×2 poruszamy się wyłącznie w prawo lub w dół wzdłuż linii siatki. Na ile różnych sposobów można przejść z lewego górnego wierzchołka do prawego dolnego wierzchołka?",
                    correctText = "Na 6 sposobów",
                    wrongOptions = listOf(
                        "Na 4 sposoby" to "Pominięto trasy mieszane.",
                        "Na 8 sposobów" to "Doliczono niedozwolone cofanie się.",
                        "Na 5 sposobów" to "Pominięto jedną ze ścieżek.",
                        "Na 2 sposoby" to "Uwzględniono tylko trasy skrajne."
                    ),
                    points = pts, difficulty = 3, skill = "Kombinatoryka na kracie (drogi)",
                    fullSolution = "Trasa składa się z 2 kroków w prawo i 2 w dół. Liczba permutacji z powtórzeniami: 4! / (2! * 2!) = 24 / 4 = 6 sposobów.",
                    rng = rng
                )
            },

            // A16: Sklepowa obniżka i podwyżka
            { num, pts, _, rng ->
                val initial = 100
                buildChoice(
                    num = num,
                    prompt = "Cenę gry planszowej obniżono najpierw o 20%, a po miesiącu nową cenę podniesiono o 20%. Jaka jest ostateczna cena w porównaniu z ceną początkową?",
                    correctText = "Jest o 4% niższa niż cena początkowa",
                    wrongOptions = listOf(
                        "Jest dokładnie taka sama jak początkowa" to "Błędne założenie – procenty liczy się od różnych podstaw kwotowych.",
                        "Jest o 4% wyższa niż początkowa" to "Pomylono kierunek zmiany ceny.",
                        "Jest o 2% niższa" to "Niedokładne obliczenia procentowe.",
                        "Zależy od wyjściowej kwoty" to "Względna zmiana procentowa jest niezmienna."
                    ),
                    points = pts, difficulty = 3, skill = "Obliczenia procentowe",
                    fullSolution = "Po obniżce o 20%: 0,80 ceny. Po podwyżce o 20%: 0,80 * 1,20 = 0,96 ceny wyjściowej. Cena spadła o 4%.",
                    rng = rng
                )
            },

            // A17: Kąty wierzchołkowe i przyległe
            { num, pts, _, rng ->
                val angle = rng.nextInt(35, 75)
                val supp = 180 - angle
                buildChoice(
                    num = num,
                    prompt = "Dwie proste przecinają się, tworząc cztery kąty. Jeden z tych kątów ma miarę $angle°. Ile wynosi miara kąta przyległego do niego?",
                    correctText = "$supp°",
                    wrongOptions = listOf(
                        "$angle°" to "Podano miarę kąta wierzchołkowego zamiast przyległego.",
                        "${supp + 10}°" to "Pomyłka rachunkowa przy odejmowaniu od 180°.",
                        "${90 - angle}°" to "Pomylono kąty przyległe (180°) z dopełniającymi (90°).",
                        "${180 + angle}°" to "Błędne dodawanie."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria kątów przyległych",
                    fullSolution = "Kąty przyległe uzupełniają się do 180°. Zatem kąt przyległy: 180° - $angle° = $supp°.",
                    rng = rng
                )
            },

            // A18: Podwajanie liczby bakterii
            { num, pts, _, rng ->
                val hours = 10
                val halfVolumeHours = hours - 1
                buildChoice(
                    num = num,
                    prompt = "Liczba bakterii w naczyniu podwaja się co 1 godzinę. Po $hours godzinach naczynie było całkowicie zapełnione. Po ilu godzinach naczynie było zapełnione dokładnie w połowie?",
                    correctText = "Po $halfVolumeHours godzinach",
                    wrongOptions = listOf(
                        "Po ${hours / 2} godzinach" to "Pochopne podzielenie czasu na pół przy wzroście wykładniczym.",
                        "Po ${hours - 2} godzinach" to "Wtedy naczynie było wypełnione tylko w 1/4.",
                        "Po 1 godzinie" to "Zbyt wczesny czas.",
                        "Po ${hours - 0.5} godziny" to "Podwojenie następuje w pełnym interwale 1 godziny."
                    ),
                    points = pts, difficulty = 3, skill = "Wzrost wykładniczy i myślenie wsteczne",
                    fullSolution = "Skoro liczba bakterii podwaja się co godzinę, to 1 godzinę przed pełnym zapełnieniem ($halfVolumeHours godz.) naczynie miało dokładnie połowę zawartości.",
                    rng = rng
                )
            },

            // A19: Ułamki – która liczba jest największa
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Który z poniższych ułamków zwykłych ma największą wartość?",
                    correctText = "3/4",
                    wrongOptions = listOf(
                        "2/3" to "2/3 ≈ 0,67, co jest mniejsze od 3/4 = 0,75.",
                        "5/8" to "5/8 = 0,625, co jest mniejsze od 0,75.",
                        "7/12" to "7/12 ≈ 0,58.",
                        "1/2" to "1/2 = 0,50."
                    ),
                    points = pts, difficulty = 2, skill = "Porównywanie ułamków zwykłych",
                    fullSolution = "Sprowadzając do wspólnego mianownika 24: 3/4 = 18/24, 2/3 = 16/24, 5/8 = 15/24, 7/12 = 14/24. Największy jest 3/4.",
                    rng = rng
                )
            },

            // A20: Liczby pierwsze w przedziale
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Ile liczb pierwszych znajduje się w przedziale liczbowym od 20 do 30?",
                    correctText = "Dokładnie 2 liczby (23 i 29)",
                    wrongOptions = listOf(
                        "1 liczba" to "Pominięto jedną z liczb pierwszych (23 lub 29).",
                        "3 liczby" to "Uznano błędnie liczbę złożoną (np. 21 lub 27) za pierwszą.",
                        "4 liczby" to "Zawyżona liczba.",
                        "Żadna" to "Zarówno 23 jak i 29 są liczbami pierwszymi."
                    ),
                    points = pts, difficulty = 2, skill = "Liczby pierwsze i dzielniki",
                    fullSolution = "Liczby od 20 do 30 to: 20(złożona), 21(3*7), 22(2*11), 23(pierwsza), 24(złożona), 25(5*5), 26(2*13), 27(3*9), 28(złożona), 29(pierwsza), 30(złożona). Są dokładnie 2 liczby pierwsze: 23 i 29.",
                    rng = rng
                )
            },

            // A21: Trzy paczki na wadze dwójkami
            { num, pts, _, rng ->
                val p1 = rng.nextInt(3, 6)
                val p2 = rng.nextInt(6, 9)
                val p3 = rng.nextInt(9, 12)
                val w12 = p1 + p2
                val w23 = p2 + p3
                val w13 = p1 + p3
                val sumAll = p1 + p2 + p3
                buildChoice(
                    num = num,
                    prompt = "Ważono parami trzy paczki: paczka A i B ważą razem $w12 kg, paczki B i C ważą $w23 kg, a paczki A i C ważą $w13 kg. Ile łącznie ważą wszystkie trzy paczki (A + B + C)?",
                    correctText = "$sumAll kg",
                    wrongOptions = listOf(
                        "${w12 + w23 + w13} kg" to "Zsumowano wyniki ważeń bez podzielenia przez 2 (każda paczka wystąpiła dwukrotnie).",
                        "${sumAll + 2} kg" to "Pomyłka rachunkowa przy dzieleniu sumy.",
                        "${sumAll - 3} kg" to "Niedoszacowanie wagi paczek.",
                        "${w23} kg" to "Podano wagę tylko dwóch paczek."
                    ),
                    points = pts, difficulty = 3, skill = "Układy wagowe i sumowanie par",
                    fullSolution = "Dodając wszystkie trzy ważenia: 2*(A + B + C) = $w12 + $w23 + $w13 = ${2 * sumAll}. Dzieląc przez 2 otrzymujemy wagę trzech paczek: $sumAll kg.",
                    rng = rng
                )
            },

            // A22: Obwód prostokąta złożonego z 3 jednakowych kwadratów
            { num, pts, _, rng ->
                val side = rng.nextInt(3, 8)
                val perim = 8 * side
                buildChoice(
                    num = num,
                    prompt = "Z trzech jednakowych kwadratów o boku $side cm ułożono w jednym rzędzie prostokąt. Ile wynosi obwód tego prostokąta?",
                    correctText = "$perim cm",
                    wrongOptions = listOf(
                        "${side * 12} cm" to "Zsumowano obwody trzech kwadratów, nie odejmując złączonych boków wewnętrznych.",
                        "${side * 6} cm" to "Pominięto boki krótsze prostokąta.",
                        "${perim - 2} cm" to "Błąd rachunkowy.",
                        "${side * side * 3} cm" to "Pomylono obwód z polem powierzchni."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria figur składanych",
                    fullSolution = "Prostokąt ma boki o długości ${3 * side} cm oraz $side cm. Obwód to 2 * (${3 * side} + $side) = 2 * ${4 * side} = $perim cm.",
                    rng = rng
                )
            },

            // A23: Skracanie ułamków i suma licznika z mianownikiem
            { num, pts, _, rng ->
                val mult = rng.nextInt(3, 7)
                val numOriginal = 2 * mult
                val denOriginal = 5 * mult
                buildChoice(
                    num = num,
                    prompt = "Po skróceniu ułamka $numOriginal/$denOriginal do postaci nieskracalnej otrzymujemy ułamek a/b. Ile wynosi suma a + b?",
                    correctText = "7",
                    wrongOptions = listOf(
                        "${numOriginal + denOriginal}" to "Podano sumę przed skróceniem ułamka.",
                        "${7 * mult}" to "Nie podzielono licznika i mianownika przez NWD.",
                        "10" to "Błędne skrócenie ułamka.",
                        "3" to "Podano różnicę zamiast sumy."
                    ),
                    points = pts, difficulty = 1, skill = "Ułamki zwykłe i postać nieskracalna",
                    fullSolution = "$numOriginal i $denOriginal dzielą się przez $mult, co daje ułamek 2/5. Suma licznika i mianownika wynosi 2 + 5 = 7.",
                    rng = rng
                )
            },

            // A24: Dzielniki liczby naturalnej
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Ile wszystkich dzielników naturalnych ma liczba 12?",
                    correctText = "Dokładnie 6 dzielników",
                    wrongOptions = listOf(
                        "4 dzielniki" to "Pominięto dzielniki 1 i 12.",
                        "5 dzielników" to "Pominięto jeden z dzielników.",
                        "3 dzielniki" to "Policzono tylko dzielniki pierwsze (2 i 3).",
                        "8 dzielników" to "Doliczono liczby niedzielące 12."
                    ),
                    points = pts, difficulty = 2, skill = "Teoria liczb i dzielniki",
                    fullSolution = "Dzielnikami liczby 12 są: 1, 2, 3, 4, 6 oraz 12. Jest ich dokładnie 6.",
                    rng = rng
                )
            },

            // A25: Prędkość pieszego i rowerzysty
            { num, pts, _, rng ->
                val vWalker = 4
                val vBike = 12
                val dist = 12
                val timeWalkerMin = (dist.toDouble() / vWalker * 60).toInt()
                val timeBikeMin = (dist.toDouble() / vBike * 60).toInt()
                val diffMin = timeWalkerMin - timeBikeMin
                buildChoice(
                    num = num,
                    prompt = "Trasa wycieczki liczy $dist km. Pieszy idzie z prędkością $vWalker km/h, a rowerzysta jedzie z prędkością $vBike km/h. O ile minut krócej pokona tę trasę rowerzysta niż pieszy?",
                    correctText = "O $diffMin minut",
                    wrongOptions = listOf(
                        "${diffMin + 30} minut" to "Błędne przeliczenie godzin na minuty.",
                        "${diffMin - 20} minut" to "Za mała różnica czasu.",
                        "60 minut" to "Podano czas przejazdu samego rowerzysty.",
                        "120 minut" to "Pomyłka rachunkowa."
                    ),
                    points = pts, difficulty = 2, skill = "Prędkość, droga, czas i zamiana jednostek",
                    fullSolution = "Pieszy potrzebuje $dist / $vWalker = 3 godz. = 180 min. Rowerzysta potrzebuje $dist / $vBike = 1 godz. = 60 min. Różnica: 180 - 60 = $diffMin min.",
                    rng = rng
                )
            }
        )
    }
}
