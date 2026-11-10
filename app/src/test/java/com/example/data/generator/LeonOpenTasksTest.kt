package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Audit 2026-11-10 (task 7): LEON full papers end with three open 2-point tasks, scored without AI. */
class LeonOpenTasksTest {
    @Test fun lastThreeTasksAreOpenAndWorthTwoPoints() {
        for (grade in 1..8) {
            val p = ContestRegistry.getProfile(ContestType.LEON, grade)
            val test = OfflineQuestionBank.generateOfflineTest(ContestType.LEON, grade, "full", null)
            assertEquals(p.totalQuestions + 3, p.maxPoints)
            val open = test.questions.takeLast(3)
            assertTrue(open.all { it.type == "numeric" && it.points == 2 && it.options.isEmpty() && it.correctAnswer.toIntOrNull() != null })
            assertTrue(test.questions.dropLast(3).maxOf { it.difficulty } <= open.minOf { it.difficulty })
            val total = DeterministicScorer.scoreTest("t", "u", "leon", "LEON", grade, mode = "full", scoringModel = test.scoringModel,
                startPoints = test.startPoints, maxPoints = test.maxPoints, questions = test.questions,
                studentAnswers = test.questions.associate { it.id to it.correctAnswer }, durationSeconds = 60).totalPoints
            assertEquals(p.maxPoints.toDouble(), total, 0.0)
        }
    }
}
