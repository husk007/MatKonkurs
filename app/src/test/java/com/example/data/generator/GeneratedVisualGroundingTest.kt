package com.example.data.generator

import com.example.data.model.*
import org.junit.Assert.assertThrows
import org.junit.Test

class GeneratedVisualGroundingTest {
    private fun q(prompt: String, visual: VisualSpec?, answer: String = "5") = Question(
        id = "case", number = 1, type = "numeric", prompt = prompt,
        points = 1, difficulty = 1, skill = "logika",
        correctAnswer = answer, fullSolution = "Poprawne rozwiązanie testowe.",
        visual = visual
    )

    private fun grid(rows: Int, cols: Int, filled: List<List<Int>>) =
        VisualSpec("grid", "Schemat zadania", grid = GridSpec(rows, cols, filled))

    @Test fun pencilProblemCannotUseFictionalCheckerboard() {
        val item = q("W piórniku było 8 kredek. Wyjęto 3. Ile zostało?",
            grid(2, 4, (0 until 6).map { listOf(it / 4, it % 4) }))
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun repeatingShapeSequenceCannotBeRepresentedByUnrelatedBars() {
        val item = q("Koraliki na sznurku tworzą rytm: koło, kwadrat, trójkąt. Jaki jest następny?",
            VisualSpec("bar_chart", "Liczba kształtów",
                barChart = BarChartSpec(categories = listOf("Koło", "Kwadrat", "Trójkąt"),
                    values = listOf(3f, 3f, 2f), yMax = 3f)))
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun tableCannotReplaceShapeSequence() {
        val item = q("Na sznurku układamy powtarzający się wzór: koło, kwadrat, trójkąt, koło. Co dalej?",
            VisualSpec("table", "Niezwiązana tabela",
                table = TableSpec(headers = listOf("Kształt", "Liczba"),
                    rows = listOf(listOf("Koło", "2"), listOf("Trójkąt", "1")))))
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun anonymousNumberLineIsRejected() {
        val item = q("Żabka stoi na liczbie 3 i skacze 4 pola w prawo. Gdzie jest?",
            VisualSpec("number_line", "Oś liczbowa",
                numberLine = NumberLineSpec(0.0, 10.0, 1.0)))
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun mismatchedStartingCoordinateIsRejected() {
        val item = q("Żabka stoi na liczbie 3 i skacze 4 pola w prawo. Gdzie jest?",
            VisualSpec("number_line", "Oś",
                numberLine = NumberLineSpec(0.0, 10.0, 1.0, mapOf("start" to 4.0))))
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun highlightedAnswerCellIsRejected() {
        val item = q("Pionek stoi na planszy 3 na 3 w pozycji: wiersz 1, kolumna 1. " +
            "Przesuwa się o 1 w dół i 2 w prawo. W którym polu skończy?",
            grid(3, 3, listOf(listOf(1, 2))), "2,3")
        assertThrows(GenerationQualityException::class.java) {
            GeneratedVisualGrounding.validate(item)
        }
    }

    @Test fun onlyStartingCellMayBeHighlightedForMovementTask() {
        val item = q("Pionek stoi na planszy 3 na 3 w pozycji: wiersz 1, kolumna 1. " +
            "Przesuwa się o 1 w dół i 2 w prawo. W którym polu skończy?",
            grid(3, 3, listOf(listOf(0, 0))), "2,3")
        GeneratedVisualGrounding.validate(item)
    }

    @Test fun diagramIsOptional() {
        GeneratedVisualGrounding.validate(q("Oblicz 8 - 3.", null))
    }
}