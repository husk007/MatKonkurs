package com.example.data.account

/** Read-only SkillStat v1 from a currently owned Student v1; never merge these counters into Room. */
data class CloudSkillStat(
    val contestId: String,
    val grade: Int,
    val skillId: String,
    val attempts: Int,
    val correct: Int,
    val wrong: Int,
    val skipped: Int,
    val lastAttemptAt: String
)

internal const val CLOUD_SKILL_STATS_LIMIT = 200
private val skillKeys = setOf("schemaVersion", "studentId", "contestId", "grade", "skillId",
    "attempts", "correct", "wrong", "skipped", "lastAttemptAt")
private val rfc3339Date = Regex("""^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$""")

private fun safeCount(value: Any?): Int? {
    val number = value as? Number ?: return null
    val converted = number.toDouble()
    if (!converted.isFinite() || converted < 0.0 || converted > Int.MAX_VALUE || converted % 1.0 != 0.0) return null
    return converted.toInt()
}

/** Strict allowlist: reject private answers, mismatched owner, malformed counters or old schema. */
fun parseCloudSkillStat(
    documentId: String, data: Map<String, Any?>, ownerUid: String, studentId: String
): CloudSkillStat? {
    if (documentId.isBlank() || ownerUid.isBlank() || studentId.isBlank() ||
        data.keys != setOf("ownerUserId", "payload") || data["ownerUserId"] != ownerUid) return null
    val payload = data["payload"] as? Map<*, *> ?: return null
    if (payload.keys != skillKeys || payload["schemaVersion"] != "1.0" ||
        payload["studentId"] != studentId) return null
    val contestId = payload["contestId"] as? String ?: return null
    val skillId = payload["skillId"] as? String ?: return null
    val grade = safeCount(payload["grade"]) ?: return null
    val attempts = safeCount(payload["attempts"]) ?: return null
    val correct = safeCount(payload["correct"]) ?: return null
    val wrong = safeCount(payload["wrong"]) ?: return null
    val skipped = safeCount(payload["skipped"]) ?: return null
    val lastAttemptAt = payload["lastAttemptAt"] as? String ?: return null
    if (contestId.isBlank() || skillId.isBlank() || contestId.length > 100 || skillId.length > 100 ||
        grade !in 1..12 || lastAttemptAt.length > 64 || !rfc3339Date.matches(lastAttemptAt) ||
        correct.toLong() + wrong + skipped != attempts.toLong()) return null
    return CloudSkillStat(contestId, grade, skillId, attempts, correct, wrong, skipped, lastAttemptAt)
}

/** All-or-nothing response: never display partial, oversized or contradictory snapshots. */
fun validateCloudSkillStatPage(
    records: List<Pair<String, Map<String, Any?>>>, ownerUid: String, studentId: String
): List<CloudSkillStat>? {
    if (records.size > CLOUD_SKILL_STATS_LIMIT) return null
    val identities = mutableSetOf<Triple<String, Int, String>>()
    val result = mutableListOf<CloudSkillStat>()
    for ((docId, data) in records) {
        val stat = parseCloudSkillStat(docId, data, ownerUid, studentId) ?: return null
        if (!identities.add(Triple(stat.contestId, stat.grade, stat.skillId))) return null
        result += stat
    }
    return result.sortedWith(compareByDescending<CloudSkillStat> { it.wrong }
        .thenBy { it.contestId }.thenBy { it.grade }.thenBy { it.skillId })
}
