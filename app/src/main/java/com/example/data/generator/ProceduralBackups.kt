package com.example.data.generator

import com.example.data.generator.QuestionBuilder.NAMES
import com.example.data.generator.QuestionBuilder.buildChoice
import com.example.data.model.Question
import kotlin.random.Random

object ProceduralBackups {

    fun getGenerators(): List<(Int, Int, Int, Random) -> Question> {
        return listOf(
            // B1: Skarbonki dwóch osób
            { num, pts, _, rng ->
                val name1 = NAMES.random(rng)
                val name2 = NAMES.filter { it != name1 }.random(rng)
                val diff = rng.nextInt(4, 14)
                val base = rng.nextInt(10, 30)
                val sum = 2 * base + diff
                buildChoice(
                    num = num,
                    prompt = "W skarbonce $name1 jest o $diff zł więcej niż w skarbonce $name2. Razem mają $sum zł. Ile pieniędzy znajduje się w skarbonce $name2?",
                    correctText = "$base zł",
                    wrongOptions = listOf(
                        "${base + diff} zł" to "Wskazano kwotę ze skarbonki $name1 zamiast $name2.",
                        "${sum / 2} zł" to "Podzielono sumę na pół bez uwzględnienia różnicy $diff zł.",
                        "${base - 2} zł" to "Pomyłka rachunkowa.",
                        "${sum - diff} zł" to "Zapomniano podzielić wynik przez 2."
                    ),
                    points = pts, difficulty = 2, skill = "Równania z treścią i finanse",
                    fullSolution = "Odejmując różnicę $diff zł od sumy $sum zł: $sum - $diff = ${sum - diff}. Po równym podziale na dwie skarbonki: ${sum - diff} / 2 = $base zł.",
                    rng = rng
                )
            },

            // B2: Winda w wieżowcu
            { num, pts, _, rng ->
                val start = rng.nextInt(2, 6)
                val up1 = rng.nextInt(5, 10)
                val down1 = rng.nextInt(2, 5)
                val finalFloor = start + up1 - down1
                buildChoice(
                    num = num,
                    prompt = "Winda w wieżowcu ruszyła z $start. piętra, wjechała o $up1 pięter w górę, a następnie zjechała o $down1 piętra w dół. Na którym piętrze zatrzymała się winda?",
                    correctText = "Na $finalFloor. piętrze",
                    wrongOptions = listOf(
                        "Na ${finalFloor + 2}. piętrze" to "Błąd przy zjeżdżaniu w dół.",
                        "Na ${start + up1}. piętrze" to "Zapomniano o zjechaniu w dół o $down1 piętra.",
                        "Na ${finalFloor - 1}. piętrze" to "Pomyłka o jedno piętro.",
                        "Na ${start + down1}. piętrze" to "Pomylono kierunki jazdy windy."
                    ),
                    points = pts, difficulty = 1, skill = "Liczby całkowite i operacje",
                    fullSolution = "Pozycja windy: $start + $up1 - $down1 = $finalFloor. piętro.",
                    rng = rng
                )
            },

            // B3: Samochody i motocykle (koła)
            { num, pts, _, rng ->
                val cars = rng.nextInt(3, 7)
                val bikes = rng.nextInt(2, 6)
                val totalWheels = cars * 4 + bikes * 2
                buildChoice(
                    num = num,
                    prompt = "Na parkingu stoi $cars samochodów osobowych oraz $bikes motocykle. Ile łącznie kół mają te wszystkie zaparkowane pojazdy?",
                    correctText = "$totalWheels kół",
                    wrongOptions = listOf(
                        "${(cars + bikes) * 4} kół" to "Policzono motocyklom po 4 koła.",
                        "${(cars + bikes) * 2} kół" to "Policzono samochodom po 2 koła.",
                        "${totalWheels - 2} kół" to "Zapomniano o kołach jednego motocykla.",
                        "${cars + bikes} kół" to "Podano łączną liczbę pojazdów zamiast kół."
                    ),
                    points = pts, difficulty = 1, skill = "Mnożenie i dodawanie w zadaniach z treścią",
                    fullSolution = "Samochody: $cars * 4 = ${cars * 4} kół. Motocykle: $bikes * 2 = ${bikes * 2} kół. Razem: ${cars * 4} + ${bikes * 2} = $totalWheels kół.",
                    rng = rng
                )
            },

            // B4: Czytanie książki przez 3 dni
            { num, pts, _, rng ->
                val day1 = rng.nextInt(12, 20)
                val day2 = day1 + rng.nextInt(3, 7)
                val day3 = day2 + rng.nextInt(2, 6)
                val totalPages = day1 + day2 + day3
                val child = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "$child czytał lekturę przez 3 dni: w piątek przeczytał $day1 stron, w sobotę o ${day2 - day1} stron więcej niż w piątek, a w niedzielę o ${day3 - day2} stron więcej niż w sobotę. Ile łącznie stron przeczytał $child w ten weekend?",
                    correctText = "$totalPages stron",
                    wrongOptions = listOf(
                        "${day1 * 3} stron" to "Założono taką samą liczbę stron każdego dnia.",
                        "$day3 stron" to "Podano wynik z samej niedzieli.",
                        "${totalPages - 4} stron" to "Błąd w sumowaniu stron.",
                        "${totalPages + 10} stron" to "Zawyżona suma stron."
                    ),
                    points = pts, difficulty = 1, skill = "Dodawanie i zadania tekstowe",
                    fullSolution = "Piątek: $day1, sobota: $day2, niedziela: $day3. Razem: $day1 + $day2 + $day3 = $totalPages stron.",
                    rng = rng
                )
            },

            // B5: Boisko szkolne – obwód
            { num, pts, _, rng ->
                val w = rng.nextInt(40, 70)
                val h = rng.nextInt(20, 35)
                val laps = rng.nextInt(2, 4)
                val perim = 2 * (w + h)
                val totalRun = laps * perim
                val runner = NAMES.random(rng)
                buildChoice(
                    num = num,
                    prompt = "Prostokątne boisko szkolne ma wymiary $w m na $h m. Na lekcji WF $runner obiegł całe boisko dookoła dokładnie $laps razy. Jaki dystans pokonał $runner?",
                    correctText = "$totalRun m",
                    wrongOptions = listOf(
                        "$perim m" to "Policzono dystans tylko jednego okrążenia boiska.",
                        "${(w + h) * laps} m" to "Zapomniano, że obwód prostokąta ma 4 boki, a nie 2.",
                        "${totalRun - 50} m" to "Niedoszacowanie dystansu.",
                        "${w * h} m" to "Pomylono obwód z polem powierzchni boiska."
                    ),
                    points = pts, difficulty = 2, skill = "Geometria i obwód prostokąta",
                    fullSolution = "Jedno okrążenie to obwód: 2 * ($w + $h) = $perim m. Po $laps okrążeniach: $laps * $perim m = $totalRun m.",
                    rng = rng
                )
            }
        )
    }
}
