package com.example.data.local

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AttemptSyncOutboxTest {
    @Test fun freezesOwnerAndStudentWithoutPersistingAnswerData() {
        val entry = newAttemptOutboxEntry("attempt-123", "student-5", "guardian-A", 1234)
        requireNotNull(entry)
        assertEquals("attempt-123", entry.attemptId)
        assertEquals("student-5", entry.studentId)
        assertEquals("guardian-A", entry.ownerUserId)
        assertEquals(1234L, entry.queuedAt)
    }

    @Test fun doesNotQueueAnonymousOrUnlinkedHistory() {
        assertNull(newAttemptOutboxEntry("attempt", null, "guardian", 1))
        assertNull(newAttemptOutboxEntry("attempt", "student", null, 1))
        assertNull(newAttemptOutboxEntry("attempt", " ", "guardian", 1))
        assertNull(newAttemptOutboxEntry("", "student", "guardian", 1))
        assertNull(newAttemptOutboxEntry("attempt", "student", "", 1))
    }
}
