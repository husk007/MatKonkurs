package com.example.data.generator

import com.example.data.model.Question
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertThrows
import org.junit.Test

class GeminiCombinedPlanTest {
    private fun question(number: Int, mechanism: String): Question = Question(
        id = "example-$number", number = number, type = "numeric",
        prompt = "Wykonaj działanie dla zadania $number.", points = 1,
        difficulty = 2, skill = "liczby",
        subskills = listOf("mechanism:$mechanism"),
        correctAnswer = "5", fullSolution = "Wynik to 5."
    )

    private fun plan(vararg slugs: String): JSONArray = JSONArray().apply {
        slugs.forEachIndexed { i, name -> put(JSONObject()
            .put("number", i + 1).put("mechanism", name)
            .put("topic", "Różne umiejętności").put("representation", "Opis słowny")) }
    }

    @Test fun twoDistinctPlannedMethodsAccepted() {
        GeminiExamService.validateCombinedPlan(
            plan("pairing-pigeonhole", "different-number-pattern"),
            listOf(question(1, "pairing-pigeonhole"), question(2, "different-number-pattern"))
        )
    }

    @Test fun aMissingOrWrongPlanIsRejected() {
        val tasks = listOf(question(1, "pairing-pigeonhole"), question(2, "different-number-pattern"))
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateCombinedPlan(null, tasks)
        }
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateCombinedPlan(plan("pairing-pigeonhole"), tasks)
        }
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateCombinedPlan(plan("pairing-pigeonhole", "pairing-pigeonhole"), tasks)
        }
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateCombinedPlan(plan("pairing-pigeonhole", "wrong-method"), tasks)
        }
    }
}
