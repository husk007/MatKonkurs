package com.example.data.local

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

/**
 * WP-10: local-only durable upload intent. It contains no answers or test payload.
 * ownerUserId comes from the authenticated session at the moment the result is saved.
 * Never infer a student from its display name or reassign an intent on account switch.
 */
@Entity(
    tableName = "attempt_sync_outbox",
    foreignKeys = [ForeignKey(
        entity = AttemptEntity::class,
        parentColumns = ["id"],
        childColumns = ["attemptId"],
        onDelete = ForeignKey.CASCADE
    )],
    indices = [Index(value = ["ownerUserId", "queuedAt"])]
)
data class AttemptSyncOutboxEntity(
    @PrimaryKey val attemptId: String,
    val ownerUserId: String,
    val studentId: String,
    val queuedAt: Long
)

/** Historical/unlinked results stay in Room until WP-20's explicit migration. */
internal fun newAttemptOutboxEntry(
    attemptId: String,
    studentId: String?,
    ownerUid: String?,
    queuedAt: Long
): AttemptSyncOutboxEntity? {
    if (attemptId.isBlank() || studentId.isNullOrBlank() || ownerUid.isNullOrBlank()) return null
    return AttemptSyncOutboxEntity(attemptId, ownerUid, studentId, queuedAt)
}
