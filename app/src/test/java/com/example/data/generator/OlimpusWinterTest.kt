package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Audit 2026-11-10 (task 5): winter session = 30 single-choice A-D, 80 min, start 30, +1/-1/0. */
class OlimpusWinterTest {
    @Test fun winterPapersAreSingleChoiceWithPlusMinusScoring() {
        for (grade in 4..8) {
            val p = ContestRegistry.getProfile(ContestType.OLIMPUS, grade, "Sesja zimowa")
            assertEquals(80, p.durationMinutes); assertEquals(30, p.startPoints); assertEquals(60, p.maxPoints); assertEquals("olimpus_winter", p.scoringModel)
            val test = OfflineQuestionBank.generateOfflineTest(ContestType.OLIMPUS, grade, "full", "Sesja zimowa")
            assertEquals(30, test.questions.size)
            assertTrue(test.questions.all { q -> q.type == "single_choice" && q.options.size == 4 && q.options.map { it.text }.toSet().size == 4 && q.correctAnswer in setOf("A", "B", "C", "D") })
            fun score(answers: Map<String, String>) = DeterministicScorer.scoreTest("t", "u", "olimpus", "Olimpus", grade, mode = "full",
                scoringModel = test.scoringModel, startPoints = test.startPoints, maxPoints = test.maxPoints, questions = test.questions,
                studentAnswers = answers, durationSeconds = 60).totalPoints
            assertEquals(60.0, score(test.questions.associate { it.id to it.correctAnswer }), 0.0)
            assertEquals(0.0, score(test.questions.associate { q -> q.id to q.options.first { it.id != q.correctAnswer }.id }), 0.0)
            assertEquals(30.0, score(emptyMap()), 0.0)
        }
        assertEquals("multiple_choice", OfflineQuestionBank.generateOfflineTest(ContestType.OLIMPUS, 5, "full", null).questions.first().type)
    }
}
