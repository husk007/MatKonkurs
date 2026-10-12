package com.example.ui.screens

import com.example.data.model.Question
import com.example.data.model.QuestionStatement
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ResultAnswerFormatTest {
    private val question = Question(
        id = "omj-example", number = 1, type = "true_false_statements",
        prompt = "Oceń stwierdzenia", points = 1, difficulty = 3,
        skill = "kombinatoryka i logika",
        statements = listOf(
            QuestionStatement("a", "Zdanie pierwsze"),
            QuestionStatement("b", "Zdanie drugie"),
            QuestionStatement("c", "Zdanie trzecie")
        ),
        correctAnswer = "a:T,b:T,c:N",
        fullSolution = "Niezależne rozwiązanie"
    )

    @Test fun truthKeyIsHumanReadable() {
        assertEquals(
            "a) Prawda; b) Prawda; c) Fałsz",
            formatExplicitAnswer(question, "a:T,b:T,c:N")
        )
        assertEquals("a) Prawda", formatExplicitAnswer(question, "a:T"))
        assertEquals("(brak odpowiedzi - pominięto)", formatExplicitAnswer(question, null))
    }

    @Test fun printableMathEscapesUntrustedHtml() {
        assertEquals("3 × 4 × 5", mathForPrint("""3 \times 4 \times 5"""))
        assertTrue(mathForPrint("<script>bad</script>").contains("&lt;script&gt;"))
        assertEquals("x<sup>2</sup>", mathForPrint("x^2"))
    }
}
