package com.example.data.generator

import com.example.data.model.Question
import com.example.data.model.QuestionStatement
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class OmjIndependentProofGateTest {
    private val question = Question(
        id = "omj-pairs", number = 1, type = "true_false_statements",
        prompt = "Ze zbioru liczb od 1 do 20 wybrano 11 różnych liczb.",
        points = 1, difficulty = 3, skill = "kombinatoryka",
        statements = listOf(
            QuestionStatement("a", "Czy musi istnieć para o sumie 21?"),
            QuestionStatement("b", "Czy musi istnieć para o różnicy 10?"),
            QuestionStatement("c", "Czy zawsze wybrano liczbę większą od 11?")
        ),
        correctAnswer = "a:T,b:T,c:N",
        fullSolution = "Initial model output, replaced by independent proof."
    )

    private val proof =
        "a) Dziesięć par o sumie 21 dzieli wszystkie 20 liczb; 11 wybranych liczb zawiera całą parę. " +
        "b) Dziesięć par (1,11), ..., (10,20) ma różnicę 10; wybór 11 liczb daje co najmniej jedną parę. " +
        "c) Fałsz: wystarczy wybrać liczby od 1 do 11 i nie ma żadnej liczby większej od 11."

    private fun response(answer: String, reasoning: String): String =
        JSONObject().put("distinctMechanisms", true)
            .put("answers", JSONArray().put(JSONObject()
                .put("number", 1)
                .put("answer", answer)
                .put("solution", reasoning)
                .put("unambiguous", true)
                .put("correctPolish", true)
                .put("gradeAppropriate", true)))
            .toString()

    @Test fun blindVerifierProofIsAttachedToReadyPaper() {
        val validated = GeminiExamService.validateVerification(
            response("a:T,b:T,c:N", proof), listOf(question)
        )
        assertEquals(proof, validated.single().fullSolution)
    }

    @Test fun bareTruthKeyDoesNotPassVerification() {
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateVerification(response("a:T,b:T,c:N", ""), listOf(question))
        }
    }

    @Test fun aiKeyAndIndependentKeyDisagreementRejectsPaper() {
        assertThrows(GenerationQualityException::class.java) {
            GeminiExamService.validateVerification(response("a:T,b:N,c:N", proof), listOf(question))
        }
    }
}
