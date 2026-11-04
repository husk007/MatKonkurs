package com.example.data.account

import java.security.MessageDigest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CloudSkillDeltasTest {
    private val parent = CloudAttemptSummary(
        "attempt-1", "kid-a", "kangur", 3, "quick", "2026-11-04T05:00:00",
        10.0, 12.0, 83.0, 33L
    )
    private fun hash(label: String): String = MessageDigest.getInstance("SHA-256")
        .digest(label.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it.toInt() and 255) }
    private fun record(label: String = "Geometria", amount: Int = 3): Pair<String, Map<String, Any?>> {
        val id = hash(label)
        return id to mapOf(
            "ownerUserId" to "owner-a",
            "payload" to mapOf(
                "schemaVersion" to "1.0", "studentId" to "kid-a", "attemptId" to "attempt-1",
                "contestId" to "kangur", "grade" to 3L, "skillId" to id,
                "skillLabel" to label, "attempts" to amount.toLong(),
                "correct" to 1L, "wrong" to (amount - 1).toLong(), "skipped" to 0L,
                "completedAt" to parent.completedAt
            )
        )
    }
    private fun alter(record: Pair<String, Map<String, Any?>>, change: Map<String, Any?>): Pair<String, Map<String, Any?>> {
        val payload = record.second["payload"] as Map<String, Any?>
        return record.first to (record.second + ("payload" to (payload + change)))
    }

    @Test fun validatesExactCompleteAndAnswerFreePage() {
        val rows = requireNotNull(validateCloudSkillDeltaPage(listOf(record()), "owner-a", parent, 3))
        assertEquals(1, rows.size)
        assertEquals(2, rows.first().wrong)
        assertTrue(rows.toString().contains("Geometria"))
        assertTrue(!rows.toString().contains("correctAnswer"))
    }

    @Test fun refusesCrossOwnerStudentAndParent() {
        val r = record()
        assertNull(validateCloudSkillDeltaPage(listOf(r), "owner-b", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("studentId" to "kid-b"))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("attemptId" to "attempt-2"))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("completedAt" to "2026-01-01"))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("grade" to 4L))), "owner-a", parent, 3))
    }

    @Test fun refusesForgedSkillIdsPrivateFieldsAndCounts() {
        val r = record()
        assertNull(validateCloudSkillDeltaPage(listOf("different-id" to r.second), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("skillLabel" to "Ułamki"))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("correctAnswer" to "PRIVATE"))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("wrong" to -1))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("wrong" to 3.5))), "owner-a", parent, 3))
        assertNull(validateCloudSkillDeltaPage(listOf(alter(r, mapOf("schemaVersion" to "2.0"))), "owner-a", parent, 3))
    }

    @Test fun preventsSilentPartialAndDuplicateCount() {
        val r = record()
        assertNull(validateCloudSkillDeltaPage(listOf(r), "owner-a", parent, 4))
        assertNull(validateCloudSkillDeltaPage(listOf(r, r), "owner-a", parent, 6))
        assertNull(validateCloudSkillDeltaPage(listOf(r), "owner-a", parent, 101))
        assertNull(validateCloudSkillDeltaPage(List(101) { r }, "owner-a", parent, 100))
        assertNotNull(validateCloudSkillDeltaPage(emptyList(), "owner-a", parent, 0))
    }

    @Test fun aggregatesAcrossAttemptsOnceAndSeparatesContests() {
        val row = requireNotNull(validateCloudSkillDeltaPage(listOf(record()), "owner-a", parent, 3)).single()
        val second = row.copy(attemptId = "attempt-2", attempts = 2, correct = 2, wrong = 0)
        val totals = requireNotNull(aggregateCloudSkillDeltas(listOf(row, second, row.copy(
            contestId = "alfik", grade = 4))))
        assertEquals(2, totals.size)
        val kangur = totals.single { it.contestId == "kangur" }
        assertEquals(5, kangur.attempts)
        assertEquals(3, kangur.correct)
        assertEquals(2, kangur.wrong)
        assertNull(aggregateCloudSkillDeltas(listOf(row, row.copy(skillLabel = "Different"))))
    }
}
