package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Audit 2026-11-10 (task 4): archive-shaped Puchacz papers, numeric answers, no AI needed for scoring. */
class PuchaczFormatTest {
    @Test fun fullPapersFollowTheSharedSchedule() {
        for (stage in 1..3) for (grade in 1..3) {
            val plan = PuchaczFormat.schedule(stage.toString(), grade)
            val profile = ContestRegistry.getProfile(ContestType.PUCHACZ, grade, "Etap $stage")
            assertEquals(60, profile.durationMinutes); assertEquals(plan.sum(), profile.maxPoints)
            repeat(10) {
                val test = OfflineQuestionBank.generateOfflineTest(ContestType.PUCHACZ, grade, "full", "Etap $stage")
                assertEquals(plan, test.questions.map { it.points })
                assertTrue(test.questions.all { it.type == "numeric" && it.correctAnswer.toIntOrNull() != null })
                val mechanisms = test.questions.flatMap { it.subskills }
                if (grade == 3) assertTrue(mechanisms.containsAll(listOf("mechanism:fraction-remaining", "mechanism:roman-value")))
            }
        }
    }
}
