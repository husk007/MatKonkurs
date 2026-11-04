package com.example.data.account

import com.example.data.local.AttemptEntity
import com.example.data.local.AttemptSyncOutboxEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class AttemptSkillDeltaTest {
    private fun attempt(count: Int = 4, student: String? = "kid-a") = AttemptEntity(
        id = "attempt-1", studentName = "Local only", studentId = student,
        contestId = "kangur", contestName = "Kangur", grade = 3, mode = "quick",
        scoringModel = "kangur", startPoints = 0, earnedPoints = 1.0,
        totalPoints = 1.0, maxPoints = 10, percentage = 10.0,
        correctCount = 1, wrongCount = 2, skippedCount = 1,
        totalQuestions = count, durationSeconds = 12, completedAt = "2026-11-04T05:00:00",
        isDemoOffline = false, evaluationsJson = "private answer"
    )
    private val intent = AttemptSyncOutboxEntity("attempt-1", "owner-a", "kid-a", 10)
    private val outcomes = listOf(
        SkillOutcome("Geometria / figury", true, false),
        SkillOutcome("Geometria / figury", false, false),
        SkillOutcome(" Geometria / figury ", false, true),
        SkillOutcome("Ulamki", false, false)
    )

    @Test fun aggregatesWithoutPrivateAnswersAndIsStableAcrossRetries() {
        val first = attemptSkillDeltas(attempt(), intent, outcomes)
        val retry = attemptSkillDeltas(attempt(), intent, outcomes)
        assertEquals(first, retry)
        assertEquals(2, first.size)
        assertTrue(first.all { it.documentId.matches(Regex("[a-f0-9]{64}")) })
        val geometry = first.single { (it.envelope["payload"] as Map<*, *>)["skillLabel"] == "Geometria / figury" }
        val payload = geometry.envelope["payload"] as Map<*, *>
        assertEquals(3, payload["attempts"])
        assertEquals(1, payload["correct"])
        assertEquals(1, payload["wrong"])
        assertEquals(1, payload["skipped"])
        assertEquals(geometry.documentId, payload["skillId"])
        assertFalse(first.toString().contains("private answer"))
        assertFalse(first.toString().contains("correctAnswer"))
        assertFalse(first.toString().contains("rubric"))
    }

    @Test fun rejectsForeignOrUnlinkedIdentityAndPartialEvaluation() {
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(student = "kid-b"), intent, outcomes)
        }
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(student = null), intent, outcomes)
        }
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(), intent, outcomes.dropLast(1))
        }
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(), intent, outcomes.map { it.copy(correct = true, skipped = true) })
        }
    }

    @Test fun rejectsOversizedOrUnidentifiedSkillsAndAllowsEmptyExam() {
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(), intent, outcomes.map { it.copy(skill = " ") })
        }
        assertThrows(IllegalArgumentException::class.java) {
            attemptSkillDeltas(attempt(101), intent, List(101) { SkillOutcome("x", true, false) })
        }
        assertTrue(attemptSkillDeltas(attempt(0), intent, emptyList()).isEmpty())
    }
}
