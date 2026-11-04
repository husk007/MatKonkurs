package com.example.data.account

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CloudAttemptSummaryTest {
    private val ranking = mapOf<String, Any?>(
        "schemaVersion" to "1.0", "contestId" to "kangur", "editionId" to null,
        "grade" to 3L, "category" to null, "stage" to null, "mode" to "full",
        "scoringModel" to "score-v1", "profileVersion" to "4.0"
    )
    private val payload = mapOf<String, Any?>(
        "schemaVersion" to "1.0", "attemptId" to "attempt-a", "studentId" to "student-a",
        "testId" to "attempt-a", "rankingKey" to ranking, "startPoints" to 0L,
        "earnedPoints" to 5.0, "totalPoints" to 5.0, "maxPoints" to 10L,
        "percentage" to 50.0, "correctCount" to 1L, "wrongCount" to 1L,
        "skippedCount" to 0L, "totalQuestions" to 2L, "durationSeconds" to 180L,
        "completedAt" to "2026-11-04T00:00:00Z", "isDemoOffline" to false,
        "rankingEligible" to false, "source" to "android-room-v3"
    )
    private fun envelope(data: Map<String, Any?> = payload) =
        mapOf<String, Any?>("ownerUserId" to "guardian-a", "payload" to data)

    @Test fun readsOnlyPublicServerEnvelopeAndDeduplicatesByStudentAndAttempt() {
        val result = parseCloudAttemptSummary("attempt-a", envelope(), "guardian-a", "student-a")
        requireNotNull(result)
        assertEquals("kangur", result.contestId)
        assertEquals(180L, result.durationSeconds)
        assertTrue(cloudOnlyAttempts(listOf(result), setOf("student-a" to "attempt-a")).isEmpty())
        assertEquals(1, cloudOnlyAttempts(listOf(result), setOf("student-b" to "attempt-a")).size)
    }

    @Test fun rejectsOtherOwnerStudentDocumentOrPrivateFields() {
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(), "guardian-b", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(), "guardian-a", "student-b"))
        assertNull(parseCloudAttemptSummary("attempt-b", envelope(), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("correctAnswer" to "SECRET")), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("rankingEligible" to true)), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("schemaVersion" to "2.0")), "guardian-a", "student-a"))
    }

    @Test fun rejectsMalformedNumericAndRankingFields() {
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("percentage" to Double.NaN)), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("durationSeconds" to -1L)), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("rankingKey" to ranking + ("rubric" to "SECRET"))), "guardian-a", "student-a"))
        assertNull(parseCloudAttemptSummary("attempt-a", envelope(payload + ("rankingKey" to ranking + ("grade" to 3.5))), "guardian-a", "student-a"))
    }

    @Test fun pageWindowUsesLookaheadButNeverIncludesCursorLookahead() {
        val first = cloudPageWindow((1..51).toList())
        assertEquals((1..50).toList(), first.visible)
        assertTrue(first.hasMore)
        val last = cloudPageWindow((51..75).toList())
        assertEquals((51..75).toList(), last.visible)
        assertTrue(!last.hasMore)
        assertTrue(cloudPageWindow(emptyList<Int>()).visible.isEmpty())
        assertTrue(!cloudPageWindow(emptyList<Int>()).hasMore)
    }

    @Test fun appendingOlderPagesQuarantinesContradictoryScores() {
        val first = requireNotNull(parseCloudAttemptSummary(
            "attempt-a", envelope(), "guardian-a", "student-a"))
        val older = first.copy(attemptId = "attempt-b", completedAt = "2026-11-03T00:00:00Z")
        val conflicting = first.copy(totalPoints = 999.0)
        val result = reconcileCloudAttemptPages(listOf(first),
            listOf(conflicting, older, older))
        assertEquals(listOf(older), result.attempts)
        assertEquals(setOf("student-a" to "attempt-a"), result.conflictingKeys)
        val repeated = reconcileCloudAttemptPages(result.attempts,
            listOf(first, older), result.conflictingKeys)
        assertEquals(result.attempts, repeated.attempts)
        assertEquals(result.conflictingKeys, repeated.conflictingKeys)
        // Different students do not collide just because their attemptId is the same.
        assertEquals(2, reconcileCloudAttemptPages(listOf(first),
            listOf(first.copy(studentId = "student-b"))).attempts.size)
    }
}
