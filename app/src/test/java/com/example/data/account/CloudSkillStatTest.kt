package com.example.data.account

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class CloudSkillStatTest {
    private val payload = mapOf<String, Any?>(
        "schemaVersion" to "1.0", "studentId" to "kid-a", "contestId" to "kangur",
        "grade" to 3L, "skillId" to "geometry", "attempts" to 3L,
        "correct" to 1L, "wrong" to 1L, "skipped" to 1L,
        "lastAttemptAt" to "2026-11-04T03:00:00Z"
    )
    private fun envelope(fields: Map<String, Any?> = payload) =
        mapOf<String, Any?>("ownerUserId" to "parent-a", "payload" to fields)
    private fun read(fields: Map<String, Any?> = payload) =
        parseCloudSkillStat("stat-1", envelope(fields), "parent-a", "kid-a")

    @Test fun validVersionedStat() {
        val stat = requireNotNull(read())
        assertEquals(3, stat.attempts)
        assertEquals("geometry", stat.skillId)
        assertEquals(1, stat.wrong)
    }

    @Test fun rejectsForeignOwnerAndStudent() {
        assertNull(parseCloudSkillStat("stat-1", envelope(), "parent-b", "kid-a"))
        assertNull(parseCloudSkillStat("stat-1", envelope(), "parent-a", "kid-b"))
        assertNull(parseCloudSkillStat("", envelope(), "parent-a", "kid-a"))
    }

    @Test fun rejectsAnswerKeyAndUnexpectedEnvelopeFields() {
        assertNull(read(payload + ("correctAnswer" to "SECRET")))
        assertNull(read(payload + ("rubric" to "SECRET")))
        assertNull(parseCloudSkillStat("stat-1", envelope() + ("debug" to true), "parent-a", "kid-a"))
    }

    @Test fun rejectsMalformedSchemaAndDate() {
        assertNull(read(payload + ("schemaVersion" to "2.0")))
        assertNull(read(payload + ("lastAttemptAt" to "not-a-date")))
        assertNull(read(payload - "grade"))
    }

    @Test fun rejectsInvalidCountsAndInconsistentTotal() {
        assertNull(read(payload + ("grade" to 3.5)))
        assertNull(read(payload + ("wrong" to Double.NaN)))
        assertNull(read(payload + ("skipped" to -1)))
        assertNull(read(payload + ("correct" to 5L)))
        assertNull(read(payload + ("attempts" to Long.MAX_VALUE)))
    }

    @Test fun pageIsAllOrNothingIncludingDuplicates() {
        val one = "stat-1" to envelope()
        val second = "stat-2" to envelope(payload + ("skillId" to "fractions"))
        val result = requireNotNull(validateCloudSkillStatPage(listOf(one, second), "parent-a", "kid-a"))
        assertEquals(listOf("fractions", "geometry"), result.map { it.skillId })
        assertNull(validateCloudSkillStatPage(listOf(one, "stat-3" to envelope()), "parent-a", "kid-a"))
        assertNull(validateCloudSkillStatPage(listOf(one, "stat-4" to envelope(payload + ("studentId" to "kid-b"))), "parent-a", "kid-a"))
        assertNull(validateCloudSkillStatPage(List(201) { "stat-$it" to envelope() }, "parent-a", "kid-a"))
        assertTrue(requireNotNull(validateCloudSkillStatPage(emptyList(), "parent-a", "kid-a")).isEmpty())
    }
}
