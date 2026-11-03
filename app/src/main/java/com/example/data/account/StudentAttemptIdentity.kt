package com.example.data.account

/** Local attempt identity is neither proof of access nor an owner-transfer authorization. */
data class SelectedStudentIdentity(
    val studentId: String,
    val ownerUserId: String,
    val displayName: String
)

/** Never infer child identity from the nickname. A failed check produces unlinked offline history. */
internal fun cloudStudentIdForAttempt(
    selected: SelectedStudentIdentity?,
    currentOwnerUid: String?,
    resultStudentName: String
): String? {
    if (selected == null || currentOwnerUid.isNullOrBlank()) return null
    return selected.studentId.takeIf {
        it.isNotBlank() &&
            selected.ownerUserId == currentOwnerUid &&
            selected.displayName == resultStudentName
    }
}
