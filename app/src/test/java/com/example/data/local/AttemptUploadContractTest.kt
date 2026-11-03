package com.example.data.local

import org.junit.Assert.*
import org.junit.Test

class AttemptUploadContractTest {
    private val row = AttemptEntity(
        id="test-1", studentName="dziecko", studentId="student-1", contestId="kangur",
        contestName="Kangur", grade=3, mode="full", scoringModel="kangur-v1", startPoints=0,
        earnedPoints=8.0, totalPoints=8.0, maxPoints=20, percentage=40.0,
        correctCount=2, wrongCount=1, skippedCount=1, totalQuestions=4,
        durationSeconds=200, completedAt="2026-11-03T23:00:00Z", isDemoOffline=false,
        evaluationsJson="SECRET_CORRECT_ANSWER", testJson="SECRET_TEST"
    )
    private val intent = AttemptSyncOutboxEntity("test-1", "parent-1", "student-1", 1L)

    @Test fun emitsExactPublicAttemptWithoutAnswersOrNickname() {
        val envelope = attemptV1Envelope(row, intent)
        assertEquals("parent-1", envelope["ownerUserId"])
        val payload = envelope["payload"] as Map<*, *>
        assertEquals("1.0", payload["schemaVersion"])
        assertEquals("android-room-v3", payload["source"])
        assertEquals(false, payload["rankingEligible"])
        assertEquals("student-1", payload["studentId"])
        assertEquals(null, (payload["rankingKey"] as Map<*, *>)["editionId"])
        assertFalse(envelope.toString().contains("SECRET"))
        assertFalse(envelope.toString().contains("dziecko"))
        assertEquals(setOf("ownerUserId", "payload"), envelope.keys)
    }

    @Test fun cannotReassignOrInventStudent() {
        try { attemptV1Envelope(row.copy(studentId="other"), intent); fail("accepted mismatch") }
        catch (_: IllegalArgumentException) {}
        try { attemptV1Envelope(row.copy(studentId=null), intent); fail("accepted legacy") }
        catch (_: IllegalArgumentException) {}
    }

    @Test fun rejectsInvalidTotalsAndNonfiniteNumbers() {
        try { attemptV1Envelope(row.copy(wrongCount=99), intent); fail("accepted counts") }
        catch (_: IllegalArgumentException) {}
        try { attemptV1Envelope(row.copy(earnedPoints=Double.NaN), intent); fail("accepted NaN") }
        catch (_: IllegalArgumentException) {}
    }

    @Test fun retriesTreatFirestoreLongsAsSameButNeverAcceptCollision() {
        val expected = attemptV1Envelope(row, intent)
        val payload = (expected["payload"] as Map<*, *>).toMutableMap()
        payload["correctCount"] = 2L
        val remote = expected.toMutableMap()
        remote["payload"] = payload
        assertTrue(sameAttemptEnvelope(expected, remote))
        payload["earnedPoints"] = 9.0
        assertFalse(sameAttemptEnvelope(expected, remote))
        payload["earnedPoints"] = 8.0
        remote["ownerUserId"] = "other-parent"
        assertFalse(sameAttemptEnvelope(expected, remote))
    }
}
