package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.Source

/** Read-only, server-confirmed page for one explicitly selected, currently owned Student v1. */
class AndroidCloudHistory(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore
) {
    data class Page(val attempts: List<CloudAttemptSummary>, val hasMore: Boolean)

    fun read(ownerUid: String, studentId: String, onDone: (Result<Page>) -> Unit) {
        if (ownerUid.isBlank() || studentId.isBlank() || auth.currentUser?.uid != ownerUid) {
            onDone(Result.failure(IllegalStateException("Wybierz profil ucznia na zalogowanym koncie.")))
            return
        }
        val student = firestore.collection("students").document(studentId)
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
            student.collection("attemptsV2")
                .whereEqualTo("ownerUserId", ownerUid)
                .whereEqualTo("payload.studentId", studentId)
                .orderBy("payload.completedAt", Query.Direction.DESCENDING)
                .limit(51)
                .get(Source.SERVER)
                .addOnCompleteListener historyListener@{ attemptsTask ->
                    if (auth.currentUser?.uid != ownerUid) {
                        onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                        return@historyListener
                    }
                    val snapshot = if (attemptsTask.isSuccessful) attemptsTask.result else null
                    if (snapshot == null || snapshot.metadata.isFromCache || snapshot.metadata.hasPendingWrites()) {
                        onDone(Result.failure(IllegalStateException("Nie udało się pobrać historii z serwera.")))
                        return@historyListener
                    }
                    val rows = snapshot.documents.take(50).map { doc ->
                        if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites()) null
                        else doc.data?.let { parseCloudAttemptSummary(doc.id, it, ownerUid, studentId) }
                    }
                    if (rows.any { it == null }) {
                        onDone(Result.failure(IllegalStateException("Nieprawidłowy format historii z serwera.")))
                    } else {
                        onDone(Result.success(Page(rows.filterNotNull(), snapshot.documents.size > 50)))
                    }
                }
        }
    }
}
