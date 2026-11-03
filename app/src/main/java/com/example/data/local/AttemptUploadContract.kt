package com.example.data.local

/** Public Attempt v1 only. Local evaluationsJson/testJson and child nickname must never cross this boundary. */
internal fun attemptV1Envelope(
    attempt: AttemptEntity,
    intent: AttemptSyncOutboxEntity
): Map<String, Any?> {
    require(intent.attemptId.isNotBlank() && intent.ownerUserId.isNotBlank() && intent.studentId.isNotBlank())
    require(attempt.id == intent.attemptId && attempt.studentId == intent.studentId) {
        "Outbox identity differs from stored attempt."
    }
    require(attempt.contestId.isNotBlank() && attempt.mode.isNotBlank() &&
        attempt.scoringModel.isNotBlank() && attempt.profileVersion.isNotBlank())
    require(attempt.grade in 1..12 && attempt.maxPoints >= 0 && attempt.durationSeconds >= 0)
    require(attempt.totalQuestions >= 0 && attempt.correctCount >= 0 &&
        attempt.wrongCount >= 0 && attempt.skippedCount >= 0 &&
        attempt.correctCount + attempt.wrongCount + attempt.skippedCount == attempt.totalQuestions)
    require(attempt.startPoints >= 0 && attempt.earnedPoints.isFinite() &&
        attempt.totalPoints.isFinite() && attempt.percentage.isFinite() &&
        attempt.percentage in 0.0..100.0)
    require(attempt.completedAt.isNotBlank() && attempt.completedAt.length <= 64)
    val key = linkedMapOf<String, Any?>(
        "schemaVersion" to "1.0",
        "contestId" to attempt.contestId,
        "editionId" to null,
        "grade" to attempt.grade,
        "category" to attempt.category,
        "stage" to attempt.stage,
        "mode" to attempt.mode,
        "scoringModel" to attempt.scoringModel,
        "profileVersion" to attempt.profileVersion
    )
    val payload = linkedMapOf<String, Any?>(
        "schemaVersion" to "1.0",
        "attemptId" to attempt.id,
        "studentId" to intent.studentId,
        "testId" to attempt.id,
        "rankingKey" to key,
        "startPoints" to attempt.startPoints,
        "earnedPoints" to attempt.earnedPoints,
        "totalPoints" to attempt.totalPoints,
        "maxPoints" to attempt.maxPoints,
        "percentage" to attempt.percentage,
        "correctCount" to attempt.correctCount,
        "wrongCount" to attempt.wrongCount,
        "skippedCount" to attempt.skippedCount,
        "totalQuestions" to attempt.totalQuestions,
        "durationSeconds" to attempt.durationSeconds,
        "completedAt" to attempt.completedAt,
        "isDemoOffline" to attempt.isDemoOffline,
        "rankingEligible" to false,
        "source" to "android-room-v3"
    )
    return mapOf("ownerUserId" to intent.ownerUserId, "payload" to payload)
}

/** Firestore decodes integer fields to Long; equality must not produce false conflicts after retry. */
internal fun sameAttemptEnvelope(expected: Any?, stored: Any?): Boolean = when {
    expected is Number && stored is Number ->
        expected.toDouble().isFinite() && expected.toDouble() == stored.toDouble()
    expected is Map<*, *> && stored is Map<*, *> ->
        expected.keys == stored.keys && expected.all { (k, v) -> sameAttemptEnvelope(v, stored[k]) }
    else -> expected == stored
}
