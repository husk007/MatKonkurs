package com.example.data.account

import com.example.data.local.AttemptEntity
import com.example.data.local.AttemptSyncOutboxEntity
import java.security.MessageDigest

/** Minimal result projection. Private question, answer and rubric data never enters this type. */
internal data class SkillOutcome(val skill: String, val correct: Boolean, val skipped: Boolean)

/** A versioned immutable contribution for one completed attempt and one skill. */
internal data class AttemptSkillDelta(val documentId: String, val envelope: Map<String, Any?>)

private const val MAX_SKILL_DELTA_QUESTIONS = 100

/** Only attempts explicitly linked to an owner/student may produce cloud contributions. */
internal fun attemptSkillDeltas(
    attempt: AttemptEntity,
    intent: AttemptSyncOutboxEntity,
    outcomes: List<SkillOutcome>
): List<AttemptSkillDelta> {
    require(intent.attemptId.isNotBlank() && intent.ownerUserId.isNotBlank() && intent.studentId.isNotBlank())
    require(attempt.id == intent.attemptId && attempt.studentId == intent.studentId)
    require(attempt.grade in 1..12 && attempt.contestId.isNotBlank() && attempt.contestId.length <= 100)
    require(attempt.completedAt.isNotBlank() && attempt.completedAt.length <= 64)
    require(attempt.totalQuestions in 0..MAX_SKILL_DELTA_QUESTIONS && outcomes.size == attempt.totalQuestions)

    val groups = linkedMapOf<String, IntArray>()
    for (outcome in outcomes) {
        val label = outcome.skill.trim()
        require(label.isNotEmpty() && label.length <= 100 && !label.contains('\u0000'))
        require(!outcome.correct || !outcome.skipped)
        val counts = groups.getOrPut(label) { IntArray(3) }
        when {
            outcome.skipped -> counts[2]++
            outcome.correct -> counts[0]++
            // Partial credit is still not a fully correct answer for this three-way breakdown.
            else -> counts[1]++
        }
    }
    return groups.entries.sortedBy { it.key }.map { (label, counts) ->
        val digest = MessageDigest.getInstance("SHA-256").digest(label.toByteArray(Charsets.UTF_8))
        val skillId = digest.joinToString("") { "%02x".format(it.toInt() and 0xff) }
        val payload = mapOf<String, Any?>(
            "schemaVersion" to "1.0",
            "studentId" to intent.studentId,
            "attemptId" to intent.attemptId,
            "contestId" to attempt.contestId,
            "grade" to attempt.grade,
            "skillId" to skillId,
            "skillLabel" to label,
            "attempts" to counts.sum(),
            "correct" to counts[0],
            "wrong" to counts[1],
            "skipped" to counts[2],
            "completedAt" to attempt.completedAt
        )
        AttemptSkillDelta(skillId, mapOf("ownerUserId" to intent.ownerUserId, "payload" to payload))
    }
}
