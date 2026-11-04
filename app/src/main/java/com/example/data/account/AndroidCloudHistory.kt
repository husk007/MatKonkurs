package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.Source

/** Read-only, server-confirmed history for one explicitly selected, currently owned Student v1. */
class AndroidCloudHistory(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore
) {
    /** Opaque, in-memory cursor. It must never be reused for a different account or student. */
    class Cursor internal constructor(
        internal val lastDocument: DocumentSnapshot,
        val ownerUid: String,
        val studentId: String
    )

    data class Page(
        val attempts: List<CloudAttemptSummary>,
        val hasMore: Boolean,
        val nextCursor: Cursor?
    )

    fun read(
        ownerUid: String,
        studentId: String,
        cursor: Cursor? = null,
        onDone: (Result<Page>) -> Unit
    ) {
        if (ownerUid.isBlank() || studentId.isBlank() || auth.currentUser?.uid != ownerUid) {
            onDone(Result.failure(IllegalStateException("Wybierz profil ucznia na zalogowanym koncie.")))
            return
        }
        if (cursor != null && (cursor.ownerUid != ownerUid || cursor.studentId != studentId ||
            cursor.lastDocument.reference.path !=
                "students/$studentId/attemptsV2/${cursor.lastDocument.id}" ||
            cursor.lastDocument.metadata.isFromCache || cursor.lastDocument.metadata.hasPendingWrites())) {
            onDone(Result.failure(IllegalStateException("Kursor historii nie odpowiada wybranemu profilowi.")))
            return
        }

        val student = firestore.collection("students").document(studentId)
        // Revalidate ownership against SERVER on *every* page, not only on initial load.
        student.get(Source.SERVER).addOnCompleteListener studentListener@{ studentTask ->
            if (auth.currentUser?.uid != ownerUid) {
                onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                return@studentListener
            }
            val profile = if (studentTask.isSuccessful) studentTask.result else null
            if (profile == null || !profile.exists() || profile.metadata.isFromCache ||
                profile.metadata.hasPendingWrites() || profile.id != studentId ||
                profile.getString("ownerUserId") != ownerUid ||
                profile.getString("studentId") != studentId ||
                profile.getString("schemaVersion") != "1.0") {
                onDone(Result.failure(IllegalStateException("Nie udało się potwierdzić właściciela profilu.")))
                return@studentListener
            }
            val baseQuery = student.collection("attemptsV2")
                .whereEqualTo("ownerUserId", ownerUid)
                .whereEqualTo("payload.studentId", studentId)
                .orderBy("payload.completedAt", Query.Direction.DESCENDING)
                .limit((CLOUD_HISTORY_PAGE_SIZE + 1).toLong())
            // DocumentSnapshot cursor includes the document-ID tie-break for equal completedAt.
            val query = if (cursor == null) baseQuery else baseQuery.startAfter(cursor.lastDocument)
            query.get(Source.SERVER).addOnCompleteListener historyListener@{ attemptsTask ->
                if (auth.currentUser?.uid != ownerUid) {
                    onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                    return@historyListener
                }
                val snapshot = if (attemptsTask.isSuccessful) attemptsTask.result else null
                if (snapshot == null || snapshot.metadata.isFromCache || snapshot.metadata.hasPendingWrites()) {
                    onDone(Result.failure(IllegalStateException("Nie udało się pobrać historii z serwera.")))
                    return@historyListener
                }
                val window = cloudPageWindow(snapshot.documents)
                val summaries = window.visible.map { doc ->
                    if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites()) null
                    else doc.data?.let { parseCloudAttemptSummary(doc.id, it, ownerUid, studentId) }
                }
                if (summaries.any { it == null }) {
                    onDone(Result.failure(IllegalStateException("Nieprawidłowy format historii z serwera.")))
                } else {
                    val nextCursor = if (window.hasMore) {
                        Cursor(window.visible.last(), ownerUid, studentId)
                    } else null
                    onDone(Result.success(Page(summaries.filterNotNull(), window.hasMore, nextCursor)))
                }
            }
        }
    }
}
