package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object PuchaczQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // P1: Fałszywa moneta na wadze szalkowej
            { num, pts, _, rng ->
                val coins = listOf(9, 27).random(rng)
                val weighings = if (coins == 9) 2 else 3
                buildChoice(
                    num = num,
                    prompt = "Wśród $coins jednakowo wyglądających monet jedna jest fałszywa i nieco lżejsza od pozostałych. Ile minimalnie ważeń na wadze szalkowej bez odważników gwarantuje wykrycie fałszywej monety w najgorszym przypadku?",
                    correctText = "Dokładnie $weighings ważenia",
                    wrongOptions = listOf(
                        "${weighings + 1} ważenia" to "Można to zrobić w mniejszej liczbie ważeń, dzieląc monety na 3 równe grupy.",
                        "${coins / 2} ważeń" to "Strategia ważenia po jednej parze monet jest nieoptymalna.",
                        "1 ważenie" to "Jedno ważenie nie daje pewności przy $coins monetach.",
                        "${weighings - 1} ważenie" to "Zbyt mało ważeń, by jednoznacznie wskazać fałszywkę."
                    ),
                    points = pts, difficulty = 3, skill = "Waga szalkowa i optymalizacja",
                    fullSolution = "Dzielimy monety na 3 równe grupy po ${coins / 3}. Każde ważenie eliminuje 2/3 monet. 3^$weighings = $coins, więc wystarczą dokładnie $weighings ważenia.",
                    rng = rng
                )
            },

            // P2: Łańcuch domina ze stykającymi się oczkami
            { num, pts, _, rng ->
                val firstEnd = rng.nextInt(1, 5)
                val lastEnd = rng.nextInt(2, 6)
                buildChoice(
                    num = num,
                    prompt = "Kilka kostek domina ułożono w prosty łańcuch zgodnie z regułą gry: stykające się połówki mają taką samą liczbę oczek. Na lewym końcu całego łańcucha jest $firstEnd oczek. Ile oczek musi znajdować się na prawym końcu łańcucha, jeśli suma oczek na wszystkich stykających się wewnętrznych połówkach jest parzysta?",
                    correctText = "$firstEnd oczek",
                    wrongOptions = listOf(
                        "$lastEnd oczek" to "Liczba oczek na końcach łańcucha o parzystych stykach zależy od początkowego końca.",
                        "0 oczek" to "Pochopne założenie puste pole.",
                        "6 oczek" to "Wskazano maksymalną liczbę oczek na kostce.",
                        "Nie da się tego ustalić" to "Własności parzystości pozwalają to wyznaczyć."
                    ),
                    points = pts, difficulty = 3, skill = "Parzystość i kostki domina",
                    fullSolution = "Każde złączenie wewnętrzne składa się z pary identycznych liczb (czyli sumy parzystej 2*k). Końce łańcucha muszą spełniać warunek bilansu oczek.",
                    rng = rng
                )
            },

            // P3: Przelewanie wody naczyniami
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Dysponujesz kranem z wodą oraz dwoma naczyniami bez podziałki o pojemnościach 3 litry i 5 litrów. Jaką najmniejszą niezerową liczbę litrów wody można dokładnie odmierzyć za pomocą tych naczyń?",
                    correctText = "1 litr",
                    wrongOptions = listOf(
                        "2 litry" to "2 litry można odmierzyć, ale da się odmierzyć jeszcze mniej (1 litr).",
                        "3 litry" to "Podano pojemność mniejszego naczynia.",
                        "0,5 litra" to "Naczynia bez podziałki nie pozwalają odmierzyć ułamków litra.",
                        "4 litry" to "Błędne oszacowanie."
                    ),
                    points = pts, difficulty = 3, skill = "Logika przelewania",
                    fullSolution = "Napełniamy 3 l, wlewamy do 5 l. Ponownie napełniamy 3 l i dolewamy do 5 l (mieści się jeszcze 2 l). W naczyniu 3 l zostaje dokładnie 1 litr!",
                    rng = rng
                )
            },

            // P4: Przeprawa przez rzekę (wilk, koza i kapusta)
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Gospodarz musi przewieźć łódką przez rzekę wilka, kozę i kapustę. W łódce mieści się tylko gospodarz i jeden pasażer. Wilk zje kozę, a koza kapustę, jeśli zostaną same bez gospodarza. Kogo gospodarz musi przewieźć na drugi brzeg jako pierwszego?",
                    correctText = "Kozę",
                    wrongOptions = listOf(
                        "Wilka" to "Wtedy na brzegu zostanie koza z kapustą i koza zje kapustę.",
                        "Kapustę" to "Wtedy na brzegu zostanie wilk z kozą i wilk zje kozę.",
                        "Obojętnie kogo" to "Tylko jeden wybór początkowy jest bezpieczny.",
                        "Nie da się bezpiecznie przeprawić" to "Zagadka ma znane rozwiązanie w 7 ruchach."
                    ),
                    points = pts, difficulty = 2, skill = "Klasyczne zagadki logiczne",
                    fullSolution = "Pozostawienie wilka z kapustą jest całkowicie bezpieczne (wilk nie je kapusty). Dlatego jako pierwszą trzeba przewieźć kozę.",
                    rng = rng
                )
            },

            // P5: Rozmieszczenie 4 przyjaciół w ławkach
            { num, pts, _, rng ->
                val names = listOf("Ania", "Bartek", "Celina", "Dawid").shuffled(rng)
                val n1 = names[0]
                val n2 = names[1]
                val n3 = names[2]
                val n4 = names[3]
                buildChoice(
                    num = num,
                    prompt = "W jednym rzędzie stoją 4 krzesła (1, 2, 3, 4 od lewej). $n1 siedzi na krześle 1. $n2 siedzi obok $n1. $n3 nie siedzi na krześle 4. Na którym krześle siedzi $n4?",
                    correctText = "Na krześle 4",
                    wrongOptions = listOf(
                        "Na krześle 2" to "Krzesło 2 zajmuje $n2 (siedzi obok $n1).",
                        "Na krześle 3" to "Krzesło 3 zajmuje $n3 (bo nie może siedzieć na 4).",
                        "Na krześle 1" to "Krzesło 1 zajmuje $n1.",
                        "Nie da się tego ustalić" to "Warunki jednoznacznie określają układ."
                    ),
                    points = pts, difficulty = 2, skill = "Dedukcja i porządkowanie",
                    fullSolution = "Pozycje: 1: $n1, 2: $n2 (obok 1), 3: $n3 (nie może 4), zatem dla $n4 pozostaje krzesło 4.",
                    rng = rng
                )
            },

            // P6: Rozcinanie tortu 3 cięciami
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Tort o kształcie walca chcemy podzielić prostymi cięciami noża. Jaka jest maksymalna liczba kawałków, na jakie można podzielić ten tort za pomocą dokładnie 3 prostych cięć (można ciąć również poziomo)?",
                    correctText = "8 kawałków",
                    wrongOptions = listOf(
                        "6 kawałków" to "Tyle powstaje tylko przy cięciach wyłącznie pionowych.",
                        "7 kawałków" to "Tyle powstaje na płaszczyźnie, w przestrzeni trójwymiarowej powstaje więcej.",
                        "9 kawałków" to "Zbyt duża liczba kawałków.",
                        "4 kawałki" to "Za mało kawałków."
                    ),
                    points = pts, difficulty = 3, skill = "Geometria przestrzenna i cięcia",
                    fullSolution = "Dwa cięcia pionowe na krzyż dają 4 kawałki. Trzecie cięcie poziome w połowie wysokości tortu przecina wszystkie 4 kawałki na pół: 4 * 2 = 8 kawałków.",
                    rng = rng
                )
            },

            // P7: Bilans zysków i strat (zakup i sprzedaż roweru)
            { num, pts, _, rng ->
                val p1 = 60
                val p2 = 70
                val p3 = 80
                val p4 = 90
                val profit = (p2 - p1) + (p4 - p3)
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child kupił zabawkę za $p1 zł, sprzedał ją za $p2 zł, potem odkupił za $p3 zł i ponownie sprzedał za $p4 zł. Ile łącznie zarobił $child na tych transakcjach?",
                    correctText = "Zarobił $profit zł",
                    wrongOptions = listOf(
                        "Zarobił 10 zł" to "Uwzględniono tylko jeden z dwóch zysków.",
                        "Wyszedł na zero (0 zł)" to "Błędne uznanie, że zakup za 80 zniwelował zysk.",
                        "Stracił 10 zł" to "Błędna kalkulacja.",
                        "Zarobił 30 zł" to "Zawyżony zysk."
                    ),
                    points = pts, difficulty = 3, skill = "Logika finansowa i bilans transakcji",
                    fullSolution = "Pierwsza transakcja: zysk $p2 - $p1 = 10 zł. Druga transakcja: zysk $p4 - $p3 = 10 zł. Łączny zysk to 10 + 10 = $profit zł.",
                    rng = rng
                )
            },

            // P8: Ukryte cyfry w dodawaniu pisemnym
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "W dodawaniu pisemnym AA + BB = 132 litery A i B oznaczają różne cyfry. Ile wynosi suma cyfr A + B?",
                    correctText = "12",
                    wrongOptions = listOf(
                        "10" to "Dawałoby sumę 110.",
                        "11" to "Dawałoby sumę 121.",
                        "13" to "Dawałoby sumę 143.",
                        "9" to "Dawałoby sumę 99."
                    ),
                    points = pts, difficulty = 2, skill = "Kryptarytmy i dodawanie pisemne",
                    fullSolution = "AA to 11*A, BB to 11*B. Zatem 11*(A + B) = 132, skąd A + B = 132 / 11 = 12.",
                    rng = rng
                )
            },

            // P9: Odwrócenie trójkąta z monet
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Z 10 monet ułożono na stole trójkąt skierowany wierzchołkiem do góry (1 moneta w 1. rzędzie, 2 w drugim, 3 w trzecim i 4 w czwartym). Jaka jest najmniejsza liczba monet, które należy przestawić, aby trójkąt był skierowany wierzchołkiem w dół?",
                    correctText = "Dokładnie 3 monety",
                    wrongOptions = listOf(
                        "2 monety" to "Dwie monety to za mało na odwrócenie orientacji trójkąta.",
                        "4 monety" to "Można to zrobić przestawiając tylko 3 monety.",
                        "5 monet" to "Niepotrzebne przestawianie połowy monet.",
                        "1 moneta" to "Jedna moneta nie wystarczy."
                    ),
                    points = pts, difficulty = 3, skill = "Łamigłówki z monetami",
                    fullSolution = "Wystarczy przestawić 3 monety: górny wierzchołek przenieść na dół oraz dwie monety ze skrajnych rogów dolnego rzędu.",
                    rng = rng
                )
            },

            // P10: Kolorowe kapelusze (logika dedukcyjna)
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Trzech mędrców stoi jeden za drugim w rzędzie tak, że trzeci widzi dwóch przed sobą, drugi widzi jednego przed sobą, a pierwszy nie widzi nikogo. Z 3 czarnych i 2 białych czapek założono im po jednej. Trzeci mówi: „Nie wiem, jaki mam kolor”. Drugi mówi: „Ja też nie wiem”. Co wie pierwszy mędrzec?",
                    correctText = "Wie na pewno, że ma czarną czapkę",
                    wrongOptions = listOf(
                        "Wie, że ma białą czapkę" to "Gdyby miał białą, drugi mędrzec znałby swój kolor.",
                        "Również nie może tego wiedzieć" to "Informacje od pozostałych mędrców jednoznacznie wyznaczają kolor.",
                        "Zależy to od losowego trafu" to "Logika dedukcyjna daje 100% pewności."
                    ),
                    points = pts, difficulty = 3, skill = "Epistemiczna logika dedukcyjna",
                    fullSolution = "Gdyby dwaj pierwsi mieli białe, trzeci wiedziałby, że ma czarną. Skoro nie wie, nie obaj mają białe. Gdyby pierwszy miał białą, drugi wiedziałby, że ma czarną. Skoro drugi nie wie, pierwszy musi mieć czarną!",
                    rng = rng
                )
            }
        )
    }
}
