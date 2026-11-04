package com.example.data.account

import java.security.MessageDigest

/** Answer-free counters from completed attempts, never a source for ranking or Room writes. */
data class CloudSkillDeltaTotal(
    val contestId: String,
    val grade: Int,
    val skillId: String,
    val skillLabel: String,
    val attempts: Int,
    val correct: Int,
    val wrong: Int,
    val skipped: Int
)

internal data class CloudSkillDeltaRow(
    val attemptId: String,
    val contestId: String,
    val grade: Int,
    val skillId: String,
    val skillLabel: String,
    val attempts: Int,
    val correct: Int,
    val wrong: Int,
    val skipped: Int
)

internal const val CLOUD_DELTA_ATTEMPT_LIMIT = 20
internal const val CLOUD_DELTA_PER_ATTEMPT_LIMIT = 100
private val deltaKeys = setOf("schemaVersion", "studentId", "attemptId", "contestId",
    "grade", "skillId", "skillLabel", "attempts", "correct", "wrong", "skipped", "completedAt")
private val sha256Pattern = Regex("^[a-f0-9]{64}$")

private fun count(value: Any?, min: Int = 0, max: Int = CLOUD_DELTA_PER_ATTEMPT_LIMIT): Int? {
    val n = value as? Number ?: return null
    val x = n.toDouble()
    if (!x.isFinite() || x % 1.0 != 0.0 || x < min || x > max) return null
    return x.toInt()
}

private fun labelId(label: String): String =
    MessageDigest.getInstance("SHA-256").digest(label.toByteArray(Charsets.UTF_8))
        .joinToString("") { "%02x".format(it.toInt() and 255) }

/** Validate the complete envelope and its immutable parent identity, not only client-visible fields. */
internal fun parseCloudSkillDelta(
    documentId: String, data: Map<String, Any?>, ownerUid: String,
    parent: CloudAttemptSummary
): CloudSkillDeltaRow? {
    if (ownerUid.isBlank() || parent.studentId.isBlank() ||
        data.keys != setOf("ownerUserId", "payload") || data["ownerUserId"] != ownerUid ||
        !sha256Pattern.matches(documentId)) return null
    val payload = data["payload"] as? Map<*, *> ?: return null
    if (payload.keys != deltaKeys || payload["schemaVersion"] != "1.0" ||
        payload["studentId"] != parent.studentId || payload["attemptId"] != parent.attemptId ||
        payload["contestId"] != parent.contestId || payload["completedAt"] != parent.completedAt ||
        payload["skillId"] != documentId || count(payload["grade"], 1, 12) != parent.grade) return null
    val label = payload["skillLabel"] as? String ?: return null
    if (label.isBlank() || label.length > 100 || label.trim() != label ||
        label.indexOf('\u0000') >= 0 || labelId(label) != documentId) return null
    val attempts = count(payload["attempts"], 1) ?: return null
    val correct = count(payload["correct"]) ?: return null
    val wrong = count(payload["wrong"]) ?: return null
    val skipped = count(payload["skipped"]) ?: return null
    if (correct + wrong + skipped != attempts) return null
    return CloudSkillDeltaRow(parent.attemptId, parent.contestId, parent.grade,
        documentId, label, attempts, correct, wrong, skipped)
}

/** No partial skill page is displayed; the sum must equal the parent's question count. */
internal fun validateCloudSkillDeltaPage(
    records: List<Pair<String, Map<String, Any?>>>,
    ownerUid: String, parent: CloudAttemptSummary, totalQuestions: Int
): List<CloudSkillDeltaRow>? {
    if (totalQuestions !in 0..CLOUD_DELTA_PER_ATTEMPT_LIMIT ||
        records.size > CLOUD_DELTA_PER_ATTEMPT_LIMIT) return null
    val seen = mutableSetOf<String>()
    val rows = records.map { (id, data) ->
        if (!seen.add(id)) return null
        parseCloudSkillDelta(id, data, ownerUid, parent) ?: return null
    }
    if (rows.sumOf { it.attempts } != totalQuestions) return null
    return rows
}

/** Aggregate by stable (contest, grade, skillId). Never mix legacy or name-keyed Room stats. */
internal fun aggregateCloudSkillDeltas(rows: List<CloudSkillDeltaRow>): List<CloudSkillDeltaTotal>? {
    if (rows.size > CLOUD_DELTA_ATTEMPT_LIMIT * CLOUD_DELTA_PER_ATTEMPT_LIMIT) return null
    val grouped = linkedMapOf<Triple<String, Int, String>, CloudSkillDeltaTotal>()
    for (row in rows) {
        val key = Triple(row.contestId, row.grade, row.skillId)
        val old = grouped[key]
        if (old != null && old.skillLabel != row.skillLabel) return null
        grouped[key] = if (old == null)
            CloudSkillDeltaTotal(row.contestId, row.grade, row.skillId, row.skillLabel,
                row.attempts, row.correct, row.wrong, row.skipped)
        else old.copy(attempts = old.attempts + row.attempts,
            correct = old.correct + row.correct, wrong = old.wrong + row.wrong,
            skipped = old.skipped + row.skipped)
    }
    return grouped.values.sortedWith(compareByDescending<CloudSkillDeltaTotal> { it.wrong }
        .thenBy { it.contestId }.thenBy { it.grade }.thenBy { it.skillLabel })
}
