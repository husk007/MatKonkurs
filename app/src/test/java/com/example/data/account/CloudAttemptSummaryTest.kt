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
}
