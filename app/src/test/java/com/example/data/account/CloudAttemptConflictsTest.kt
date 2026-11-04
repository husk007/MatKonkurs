package com.example.data.account

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CloudAttemptConflictsTest {
    private fun score(id: String = "attempt-a", student: String = "student-a", points: Double = 7.0) =
        CloudAttemptSummary(id, student, "kangur", 3, "full", "2026-11-04T00:00:00Z",
            points, 10.0, points * 10.0, 120)

    @Test fun identicalOverlappingPagesAreDeduplicated() {
        val a = score()
        val b = score("attempt-b")
        val result = reconcileCloudAttemptPages(listOf(a), listOf(a, b, b))
        assertEquals(listOf(a, b), result.attempts)
        assertTrue(result.conflictingKeys.isEmpty())
    }

    @Test fun conflictingServerVersionIsQuarantinedAndCannotReappear() {
        val a = score()
        val changed = score(points = 3.0)
        val first = reconcileCloudAttemptPages(listOf(a), listOf(changed))
        assertTrue(first.attempts.isEmpty())
        assertEquals(setOf("student-a" to "attempt-a"), first.conflictingKeys)
        val later = reconcileCloudAttemptPages(first.attempts, listOf(a), first.conflictingKeys)
        assertTrue(later.attempts.isEmpty())
        assertEquals(first.conflictingKeys, later.conflictingKeys)
    }

    @Test fun distinctStudentsCanReuseAttemptIdWithoutCollision() {
        val result = reconcileCloudAttemptPages(listOf(score()), listOf(score(student = "student-b")))
        assertEquals(2, result.attempts.size)
        assertTrue(result.conflictingKeys.isEmpty())
    }

    @Test fun sameLocalAndCloudScoreIsNotAConflict() {
        val a = score()
        assertTrue(localCloudConflictKeys(listOf(a), listOf(a)).isEmpty())
        assertTrue(localCloudConflictKeys(listOf(a), listOf(score("other"))).isEmpty())
    }

    @Test fun differentPublicScoreForSameKeyRequiresReviewWithoutDataMutation() {
        val local = score()
        val cloud = score(points = 5.0)
        assertEquals(setOf("student-a" to "attempt-a"),
            localCloudConflictKeys(listOf(local), listOf(cloud)))
        assertEquals(7.0, local.totalPoints, 0.0)
        assertEquals(5.0, cloud.totalPoints, 0.0)
    }

    @Test fun differentStudentsDoNotConflict() {
        assertTrue(localCloudConflictKeys(
            listOf(score(student = "student-a")),
            listOf(score(student = "student-b", points = 1.0))
        ).isEmpty())
    }
}
