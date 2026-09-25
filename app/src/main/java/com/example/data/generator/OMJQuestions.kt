package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object OMJQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // O1: Podzielność przez 9 i suma cyfr
            { num, pts, _, rng ->
                val base = rng.nextInt(20, 50) * 9
                buildChoice(
                    num = num,
                    prompt = "W liczbie czterocyfrowej 2X73 w miejsce cyfry X należy wpisać taką cyfrę, aby liczba ta była podzielna przez 9. Ile wynosi cyfra X?",
                    correctText = "Cyfra 6",
                    wrongOptions = listOf(
                        "Cyfra 3" to "Daje sumę cyfr 15, co nie dzieli się przez 9.",
                        "Cyfra 0" to "Daje sumę cyfr 12.",
                        "Cyfra 9" to "Daje sumę cyfr 21.",
                        "Cyfra 5" to "Daje sumę cyfr 17."
                    ),
                    points = pts, difficulty = 2, skill = "Cechy podzielności i reszty",
                    fullSolution = "Suma cyfr to 2 + X + 7 + 3 = 12 + X. Najbliższa wielokrotność 9 to 18, skąd X = 18 - 12 = 6.",
                    rng = rng
                )
            },

            // O2: Zasada szufladkowa Dirichleta
            { num, pts, _, rng ->
                val socks = rng.nextInt(8, 16)
                buildChoice(
                    num = num,
                    prompt = "W ciemnym pokoju w szufladzie leży $socks czarnych i $socks granatowych skarpetek. Ile minimalnie skarpetek trzeba wyciągnąć po ciemku, aby mieć absolutną pewność, że wśród wyciągniętych jest przynajmniej jedna para tego samego koloru?",
                    correctText = "Dokładnie 3 skarpetki",
                    wrongOptions = listOf(
                        "2 skarpetki" to "Można wyciągnąć jedną czarną i jedną granatową.",
                        "${socks + 1} skarpetek" to "Pomylono z warunkiem wylosowania konkretnego koloru.",
                        "4 skarpetki" to "Wystarczą już 3 skarpetki.",
                        "$socks skarpetek" to "Zbędne wyciąganie całej połowy szuflady."
                    ),
                    points = pts, difficulty = 2, skill = "Zasada szufladkowa Dirichleta",
                    fullSolution = "Są 2 kolory. Zgodnie z zasadą Dirichleta, wyciągając 2 + 1 = 3 skarpetki, przynajmniej dwie muszą mieć ten sam kolor.",
                    rng = rng
                )
            },

            // O3: Kąty w trójkącie
            { num, pts, _, rng ->
                val a = rng.nextInt(35, 60)
                val b = rng.nextInt(40, 75)
                val c = 180 - a - b
                buildChoice(
                    num = num,
                    prompt = "W trójkącie dwa kąty wewnętrzne mają miary $a° oraz $b°. Ile wynosi miara trzeciego kąta tego trójkąta?",
                    correctText = "$c°",
                    wrongOptions = listOf(
                        "${c + 10}°" to "Pomyłka rachunkowa przy odejmowaniu od 180°.",
                        "${180 - a}°" to "Zapomniano odjąć drugi kąt $b°.",
                        "90°" to "Pochopne założenie trójkąta prostokątnego.",
                        "${c - 10}°" to "Błąd w sumowaniu miar kątów."
                    ),
                    points = pts, difficulty = 2, skill = "Planimetria i kąty",
                    fullSolution = "Suma kątów w trójkącie to 180°. Trzeci kąt: 180° - ($a° + $b°) = 180° - ${a + b}° = $c°.",
                    rng = rng
                )
            },

            // O4: Podzielność przez 11 (naprzemienna suma cyfr)
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Liczba 7X32 jest podzielna przez 11. Jaka cyfra znajduje się na miejscu X?",
                    correctText = "Cyfra 8",
                    wrongOptions = listOf(
                        "Cyfra 2" to "Naprzemienna suma cyfr nie dzieli się przez 11.",
                        "Cyfra 5" to "Błędne zastosowanie cechy podzielności przez 11.",
                        "Cyfra 0" to "Daje resztę przy dzieleniu przez 11.",
                        "Cyfra 6" to "Pomyłka rachunkowa."
                    ),
                    points = pts, difficulty = 3, skill = "Podzielność przez 11",
                    fullSolution = "Naprzemienna suma cyfr: (7 + 3) - (X + 2) = 10 - X - 2 = 8 - X. Aby różnica była podzielna przez 11, 8 - X = 0, skąd X = 8 (liczba 7832 = 11 * 712).",
                    rng = rng
                )
            },

            // O5: Trójki pitagorejskie
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Boki trójkąta prostokątnego wyrażają się liczbami całkowitymi. Przyprostokątne mają długości 5 cm i 12 cm. Ile wynosi długość przeciwprostokątnej tego trójkąta?",
                    correctText = "13 cm",
                    wrongOptions = listOf(
                        "17 cm" to "Dodano długości przyprostokątnych (5 + 12) zamiast ich kwadratów.",
                        "15 cm" to "Błędne oszacowanie.",
                        "14 cm" to "Pomyłka przy wyciąganiu pierwiastka z 169.",
                        "11 cm" to "Długość mniejsza od dłuższej przyprostokątnej (niemożliwe)."
                    ),
                    points = pts, difficulty = 2, skill = "Twierdzenie Pitagorasa",
                    fullSolution = "Z twierdzenia Pitagorasa: c² = 5² + 12² = 25 + 144 = 169. Zatem c = √169 = 13 cm.",
                    rng = rng
                )
            },

            // O6: Nierówność trójkąta
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Dwa boki trójkąta mają długości 4 cm i 9 cm. Która z poniższych długości MOŻE być długością trzeciego boku tego trójkąta?",
                    correctText = "7 cm",
                    wrongOptions = listOf(
                        "5 cm" to "4 + 5 = 9 (suma dwóch boków musi być ściśle większa od trzeciego).",
                        "13 cm" to "4 + 9 = 13 (nie spełnia nierówności trójkąta).",
                        "14 cm" to "Trzeci bok byłby dłuższy niż suma pozostałych dwóch (4 + 9 = 13 < 14).",
                        "4 cm" to "4 + 4 = 8 < 9 (trójkąt nie mógłby się domknąć)."
                    ),
                    points = pts, difficulty = 2, skill = "Nierówność trójkąta",
                    fullSolution = "Z nierówności trójkąta: 9 - 4 < c < 9 + 4, czyli 5 < c < 13. Jedyną wartością w tym przedziale jest 7 cm.",
                    rng = rng
                )
            },

            // O7: Iloczyn trzech kolejnych liczb naturalnych
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Iloczyn dowolnych trzech kolejnych liczb całkowitych dodatnich (np. n * (n+1) * (n+2)) jest ZAWSZE podzielny przez jaką największą z poniższych liczb?",
                    correctText = "Przez 6",
                    wrongOptions = listOf(
                        "Przez 12" to "Nie każdy taki iloczyn dzieli się przez 12 (np. 1*2*3 = 6).",
                        "Przez 24" to "Zbyt duży dzielnik.",
                        "Tylko przez 2" to "Wśród trzech kolejnych liczb zawsze jest też wielokrotność 3, więc dzieli się przez 2*3=6.",
                        "Przez 9" to "Nie ma gwarancji podzielności przez 9."
                    ),
                    points = pts, difficulty = 2, skill = "Teoria liczb i iloczyny",
                    fullSolution = "Wśród trzech kolejnych liczb przynajmniej jedna jest parzysta (dzieli się przez 2) i dokładnie jedna dzieli się przez 3. Zatem iloczyn zawsze dzieli się przez 2 * 3 = 6.",
                    rng = rng
                )
            },

            // O8: Przekątne w sześciokącie wypukłym
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Ile wszystkich przekątnych ma sześciokąt wypukły?",
                    correctText = "Dokładnie 9 przekątnych",
                    wrongOptions = listOf(
                        "6 przekątnych" to "Pomylono liczbę przekątnych z liczbą boków sześciokąta.",
                        "12 przekątnych" to "Zapomniano podzielić przez 2 (każda przekątna liczona podwójnie).",
                        "8 przekątnych" to "Pomyłka rachunkowa.",
                        "15 przekątnych" to "Podano liczbę wszystkich odcinków łączących wierzchołki łącznie z bokami."
                    ),
                    points = pts, difficulty = 2, skill = "Kombinatoryka i wielokąty",
                    fullSolution = "Wzór na liczbę przekątnych n-kąta to n(n - 3) / 2. Dla n=6: 6 * 3 / 2 = 9 przekątnych.",
                    rng = rng
                )
            },

            // O9: Suma kątów w czworokącie
            { num, pts, _, rng ->
                val k1 = 70
                val k2 = 110
                val k3 = 85
                val k4 = 360 - k1 - k2 - k3
                buildChoice(
                    num = num,
                    prompt = "Trzy kąty wewnętrzne czworokąta wypukłego mają miary $k1°, $k2° i $k3°. Jaka jest miara czwartego kąta tego czworokąta?",
                    correctText = "$k4°",
                    wrongOptions = listOf(
                        "${k4 + 10}°" to "Pomyłka przy odejmowaniu od 360°.",
                        "${180 - k3}°" to "Pomylono sumę kątów czworokąta (360°) z trójkątem (180°).",
                        "${k4 - 15}°" to "Błąd rachunkowy.",
                        "90°" to "Pochopne założenie kąta prostego."
                    ),
                    points = pts, difficulty = 1, skill = "Suma kątów w czworokącie",
                    fullSolution = "Suma kątów w każdym czworokącie wypukłym wynosi 360°. Czwarty kąt to 360° - ($k1° + $k2° + $k3°) = 360° - ${k1+k2+k3}° = $k4°.",
                    rng = rng
                )
            },

            // O10: Równanie z dwiema niewiadomymi (diofantyczne)
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Ile par liczb naturalnych dodatnich (x, y) spełnia równanie x + 2y = 10?",
                    correctText = "Dokładnie 4 pary",
                    wrongOptions = listOf(
                        "5 par" to "Zaliczono parę (10, 0), ale liczby miały być dodatnie (większe od zera).",
                        "3 pary" to "Pominięto jedno z rozwiązań.",
                        "Nieskończenie wiele" to "Dla liczb naturalnych dodatnich zbiór rozwiązań jest skończony.",
                        "2 pary" to "Zbyt mało par."
                    ),
                    points = pts, difficulty = 3, skill = "Równania diofantyczne",
                    fullSolution = "y może przyjmować wartości: 1 (x=8), 2 (x=6), 3 (x=4), 4 (x=2). Dla y≥5 x nie jest dodatnie. Są dokładnie 4 takie pary.",
                    rng = rng
                )
            }
        )
    }
}
