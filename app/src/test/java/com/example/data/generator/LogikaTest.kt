package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Audit 2026-11-10 (task 6): Olimpus Logika per the 2026/27 rules, same catalog as WWW. */
class LogikaTest {
    @Test fun papersFollowTheRulesAndScoring() {
        assertEquals((1..8).toList(), ContestType.LOGIKA.grades)
        assertEquals(listOf(1, 1, 1, 2, 2, 2, 3, 3), (1..8).map(LogikaCore::level))
        for (grade in 1..8) {
            val p = ContestRegistry.getProfile(ContestType.LOGIKA, grade)
            assertEquals(45, p.durationMinutes); assertEquals(104, p.startPoints); assertEquals(208, p.maxPoints)
            val test = OfflineQuestionBank.generateOfflineTest(ContestType.LOGIKA, grade, "full", null)
            assertEquals(26, test.questions.size)
            for (q in test.questions) {
                assertEquals("multiple_choice", q.type); assertEquals(4, q.options.size)
                assertTrue(q.correctAnswer.split(",").size in 1..4)
                assertFalse(q.prompt.contains('{') || q.fullSolution.contains('{'))
            }
            fun score(a: Map<String, String>) = DeterministicScorer.scoreTest("t", "u", "logika", "Logika", grade, mode = "full",
                scoringModel = test.scoringModel, startPoints = test.startPoints, maxPoints = test.maxPoints, questions = test.questions,
                studentAnswers = a, durationSeconds = 60).totalPoints
            assertEquals(208.0, score(test.questions.associate { it.id to it.correctAnswer }), 0.0)
            assertEquals(104.0, score(emptyMap()), 0.0)
        }
    }
    @Test fun statementPatternsAreBalanced() {
        val counts = IntArray(5)
        for (seed in 0L until 2000L) { val (_, correct) = LogikaCore.statements(17, 3, LogikaCore.Random32(seed)); counts[correct.size]++ }
        assertEquals(0, counts[0]); assertTrue(counts[4] in 80..200); assertTrue(counts[2] > counts[1])
    }
}
