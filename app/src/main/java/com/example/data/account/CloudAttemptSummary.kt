package com.example.data.account

/** Read-only public score summary. Never materialize an active test or private answers. */
data class CloudAttemptSummary(
    val attemptId: String,
    val studentId: String,
    val contestId: String,
    val grade: Int,
    val mode: String,
    val completedAt: String,
    val totalPoints: Double,
    val maxPoints: Double,
    val percentage: Double,
    val durationSeconds: Long
)

private val attemptKeys = setOf(
    "schemaVersion", "attemptId", "studentId", "testId", "rankingKey", "startPoints",
    "earnedPoints", "totalPoints", "maxPoints", "percentage", "correctCount", "wrongCount",
    "skippedCount", "totalQuestions", "durationSeconds", "completedAt", "isDemoOffline",
    "rankingEligible", "source"
)
private val rankingKeys = setOf(
    "schemaVersion", "contestId", "editionId", "grade", "category", "stage", "mode",
    "scoringModel", "profileVersion"
)

/** Fail closed on unexpected fields, including answer keys and unversioned payloads. */
fun parseCloudAttemptSummary(
    documentId: String, data: Map<String, Any?>, ownerUid: String, studentId: String
): CloudAttemptSummary? {
    if (data.keys != setOf("ownerUserId", "payload") || data["ownerUserId"] != ownerUid) return null
    val payload = data["payload"] as? Map<*, *> ?: return null
    if (payload.keys != attemptKeys || payload["schemaVersion"] != "1.0" ||
        payload["attemptId"] != documentId || payload["studentId"] != studentId ||
        payload["rankingEligible"] != false) return null
    val ranking = payload["rankingKey"] as? Map<*, *> ?: return null
    if (ranking.keys != rankingKeys || ranking["schemaVersion"] != "1.0") return null
    val contest = ranking["contestId"] as? String ?: return null
    val mode = ranking["mode"] as? String ?: return null
    val gradeNumber = ranking["grade"] as? Number ?: return null
    val grade = gradeNumber.toInt()
    if (grade !in 1..12 || gradeNumber.toDouble() != grade.toDouble() ||
        contest.isBlank() || mode.isBlank()) return null
    val totalPoints = (payload["totalPoints"] as? Number)?.toDouble() ?: return null
    val maxPoints = (payload["maxPoints"] as? Number)?.toDouble() ?: return null
    val percentage = (payload["percentage"] as? Number)?.toDouble() ?: return null
    val duration = payload["durationSeconds"] as? Number ?: return null
    val seconds = duration.toLong()
    val completedAt = payload["completedAt"] as? String ?: return null
    if (!totalPoints.isFinite() || !maxPoints.isFinite() || maxPoints < 0 ||
        !percentage.isFinite() || percentage !in 0.0..100.0 ||
        duration.toDouble() != seconds.toDouble() || seconds < 0 ||
        completedAt.isBlank() || completedAt.length > 64) return null
    return CloudAttemptSummary(documentId, studentId, contest, grade, mode, completedAt,
        totalPoints, maxPoints, percentage, seconds)
}

/** Keep local detail view canonical; a cloud summary cannot open a solution/review. */
fun cloudOnlyAttempts(
    remote: List<CloudAttemptSummary>, localKeys: Set<Pair<String, String>>
): List<CloudAttemptSummary> = remote.filterNot { (it.studentId to it.attemptId) in localKeys }


/** The lookahead row signals another page; only visible rows can become the next cursor. */
internal const val CLOUD_HISTORY_PAGE_SIZE = 50

internal data class CloudPageWindow<T>(val visible: List<T>, val hasMore: Boolean)

internal fun <T> cloudPageWindow(rows: List<T>): CloudPageWindow<T> =
    CloudPageWindow(rows.take(CLOUD_HISTORY_PAGE_SIZE), rows.size > CLOUD_HISTORY_PAGE_SIZE)

/** Keep first-seen server summary across overlapping pages; never replace a local detail. */
fun mergeCloudAttemptPages(
    previous: List<CloudAttemptSummary>, next: List<CloudAttemptSummary>
): List<CloudAttemptSummary> {
    val seen = previous.mapTo(mutableSetOf()) { it.studentId to it.attemptId }
    return previous + next.filter { seen.add(it.studentId to it.attemptId) }
}
