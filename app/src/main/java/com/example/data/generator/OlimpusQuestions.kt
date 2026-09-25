package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object OlimpusQuestions {

    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // OL1: Turniej szachowy i liczba partii
            { num, pts, _, rng ->
                val players = rng.nextInt(6, 11)
                val matches = (players * (players - 1)) / 2
                buildChoice(
                    num = num,
                    prompt = "W turnieju szachowym bierze udział $players zawodników. Każdy gra z każdym dokładnie jedną partię. Ile partii zostanie łącznie rozegranych w całym turnieju?",
                    correctText = "$matches partii",
                    wrongOptions = listOf(
                        "${players * (players - 1)} partii" to "Zapomniano podzielić przez 2 (każdy mecz liczono podwójnie).",
                        "${players * 2} partii" to "Błędne pomnożenie liczby graczy.",
                        "${matches + players} partii" to "Doliczono nieistniejące rundy rewanżowe.",
                        "${players * 4} partii" to "Brak zastosowania wzoru na liczbę par."
                    ),
                    points = pts, difficulty = 2, skill = "Kombinatoryka i zliczanie par",
                    fullSolution = "Liczba par z $players uczestników to ($players * (${players - 1})) / 2 = $matches partii.",
                    rng = rng
                )
            },

            // OL2: Kolejka do kasy
            { num, pts, _, rng ->
                val fromFront = rng.nextInt(5, 12)
                val fromBack = rng.nextInt(6, 14)
                val total = fromFront + fromBack - 1
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "W kolejce po bilety stoi $child. Licząc od początku kolejki, $child jest na miejscu $fromFront., a licząc od końca kolejki, zajmuje miejsce $fromBack. Ile osób stoi łącznie w tej kolejce?",
                    correctText = "$total osób",
                    wrongOptions = listOf(
                        "${fromFront + fromBack} osób" to "Dodano pozycje bez odjęcia podwójnie policzonego $child.",
                        "${total - 1} osób" to "Odjęto za dużo osób.",
                        "${fromFront * 2} osób" to "Podwojono pozycję początkową.",
                        "${total + 2} osób" to "Błąd zliczania zbioru."
                    ),
                    points = pts, difficulty = 1, skill = "Zbiory i zliczanie",
                    fullSolution = "$child jest liczony zarówno od przodu, jak i od tyłu. Razem: $fromFront + $fromBack - 1 = $total osób.",
                    rng = rng
                )
            },

            // OL3: Ciąg geometryczny podwajany
            { num, pts, _, rng ->
                val start = rng.nextInt(2, 5)
                val step4 = start * 8 // start, start*2, start*4, start*8
                buildChoice(
                    num = num,
                    prompt = "W ciągu liczb każda kolejna liczba jest dwa razy większa od poprzedniej: $start, ${start*2}, ${start*4}, ... Jaka liczba jest czwartym wyrazem tego ciągu?",
                    correctText = "$step4",
                    wrongOptions = listOf(
                        "${start * 6}" to "Dodano 2 zamiast pomnożyć przez 2.",
                        "${step4 + 2}" to "Błąd w mnożeniu.",
                        "${start * 16}" to "Wskazano piąty wyraz ciągu.",
                        "${step4 - 4}" to "Za mała wartość."
                    ),
                    points = pts, difficulty = 1, skill = "Ciągi liczbowe",
                    fullSolution = "Czwarty wyraz to $start * 2 * 2 * 2 = $step4.",
                    rng = rng
                )
            },

            // OL4: Szyfr literowy
            { num, pts, _, rng ->
                buildChoice(
                    num = num,
                    prompt = "Słowo KOT zaszyfrowano jako 11-15-20 (numery liter w alfabecie). Jak w tym samym szyfrze zostanie zapisane słowo LAS (L to 12. litera, A to 1., a S to 19.)?",
                    correctText = "12-1-19",
                    wrongOptions = listOf(
                        "12-1-18" to "Błędny numer litery S.",
                        "1-12-19" to "Przestawiono litery L i A.",
                        "11-2-19" to "Błędne kodowanie liter.",
                        "19-1-12" to "Zapisano słowo wspak."
                    ),
                    points = pts, difficulty = 1, skill = "Szyfry i kodowanie",
                    fullSolution = "L odpowiada liczbie 12, A liczbie 1, a S liczbie 19. Zapis szyfrowy: 12-1-19.",
                    rng = rng
                )
            },

            // OL5: Waga owoców na szalce
            { num, pts, _, rng ->
                val apple = 150 // g
                val count = rng.nextInt(3, 6)
                val totalG = count * apple
                buildChoice(
                    num = num,
                    prompt = "Jedno jabłko waży średnio $apple g. Ile waży torebka zawierająca $count takich jednakowych jabłek?",
                    correctText = "$totalG g",
                    wrongOptions = listOf(
                        "${totalG - 50} g" to "Niedoszacowanie wagi owoców.",
                        "${totalG + 100} g" to "Zawyżona waga.",
                        "${totalG / 2} g" to "Podzielono zamiast pomnożyć.",
                        "1000 g" to "Pochopne zaokrąglenie do kilograma."
                    ),
                    points = pts, difficulty = 1, skill = "Masa i mnożenie",
                    fullSolution = "$count jabłek po $apple g waży $count * $apple g = $totalG g.",
                    rng = rng
                )
            }
        )
    }
}
