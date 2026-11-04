package com.example.data.account

/**
 * Read-only conflict policy for student-scoped cloud history. A changed public
 * score under the same student+attempt key is NOT an ordinary duplicate.
 * Neither Firestore nor Room is overwritten during reconciliation.
 */
data class CloudPageReconciliation(
    val attempts: List<CloudAttemptSummary>,
    val conflictingKeys: Set<Pair<String, String>>
)

fun reconcileCloudAttemptPages(
    previous: List<CloudAttemptSummary>,
    next: List<CloudAttemptSummary>,
    previousConflicts: Set<Pair<String, String>> = emptySet()
): CloudPageReconciliation {
    val conflicts = previousConflicts.toMutableSet()
    val visible = linkedMapOf<Pair<String, String>, CloudAttemptSummary>()
    for (item in previous + next) {
        val key = item.studentId to item.attemptId
        if (key in conflicts) continue
        val existing = visible[key]
        if (existing == null) visible[key] = item
        else if (existing != item) {
            visible.remove(key)
            conflicts.add(key)
        }
    }
    return CloudPageReconciliation(visible.values.toList(), conflicts)
}

/**
 * A local full result wins over a conflicting cloud summary. This computes only
 * a warning marker; it does not merge points, copy answers or update storage.
 * Caller supplies data for the currently selected student only.
 */
fun localCloudConflictKeys(
    local: List<CloudAttemptSummary>,
    cloud: List<CloudAttemptSummary>
): Set<Pair<String, String>> {
    val remoteByKey = cloud.associateBy { it.studentId to it.attemptId }
    return local.mapNotNull { attempt ->
        val key = attempt.studentId to attempt.attemptId
        val remote = remoteByKey[key]
        if (remote != null && remote != attempt) key else null
    }.toSet()
}
