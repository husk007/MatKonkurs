package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.Source

/** Read-only server snapshot; never imports name-keyed local skill_stats into a cloud student. */
class AndroidCloudSkillStats(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore
) {
    private fun ownedAtServer(profile: DocumentSnapshot?, ownerUid: String, studentId: String): Boolean =
        profile != null && profile.exists() && !profile.metadata.isFromCache &&
            !profile.metadata.hasPendingWrites() && profile.id == studentId &&
            profile.getString("schemaVersion") == "1.0" &&
            profile.getString("studentId") == studentId &&
            profile.getString("ownerUserId") == ownerUid

    fun read(ownerUid: String, studentId: String, onDone: (Result<List<CloudSkillStat>>) -> Unit) {
        if (ownerUid.isBlank() || studentId.isBlank() || auth.currentUser?.uid != ownerUid) {
            onDone(Result.failure(IllegalStateException("Wybierz ucznia na zalogowanym koncie.")))
            return
        }
        val studentRef = firestore.collection("students").document(studentId)
        // Current ownership is verified at the server, not from cached student names.
        studentRef.get(Source.SERVER).addOnCompleteListener studentListener@{ task ->
            if (auth.currentUser?.uid != ownerUid) {
                onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                return@studentListener
            }
            val profile = if (task.isSuccessful) task.result else null
            if (!ownedAtServer(profile, ownerUid, studentId)) {
                onDone(Result.failure(IllegalStateException("Brak potwierdzenia własności ucznia.")))
                return@studentListener
            }
            // Current legacy SkillStat v1 lives at top-level /skillStats; no writes here.
            firestore.collection("skillStats")
                .whereEqualTo("ownerUserId", ownerUid)
                .whereEqualTo("payload.studentId", studentId)
                .limit((CLOUD_SKILL_STATS_LIMIT + 1).toLong())
                .get(Source.SERVER).addOnCompleteListener statsListener@{ statsTask ->
                    if (auth.currentUser?.uid != ownerUid) {
                        onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                        return@statsListener
                    }
                    val snapshot = if (statsTask.isSuccessful) statsTask.result else null
                    if (snapshot == null || snapshot.metadata.isFromCache ||
                        snapshot.metadata.hasPendingWrites()) {
                        onDone(Result.failure(IllegalStateException("Brak potwierdzonych statystyk z serwera.")))
                        return@statsListener
                    }
                    val records = mutableListOf<Pair<String, Map<String, Any?>>>()
                    for (doc in snapshot.documents) {
                        if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites()) {
                            onDone(Result.failure(IllegalStateException("Niepotwierdzona strona statystyk.")))
                            return@statsListener
                        }
                        val data = doc.data
                        if (data == null) {
                            onDone(Result.failure(IllegalStateException("Nieprawidłowy dokument statystyk.")))
                            return@statsListener
                        }
                        records += doc.id to data
                    }
                    val verified = validateCloudSkillStatPage(records, ownerUid, studentId)
                    if (verified == null) {
                        onDone(Result.failure(IllegalStateException("Niekompletne lub sprzeczne statystyki.")))
                    } else {
                        // Legacy root skillStats read rules also allow the stored owner. Recheck
                        // current Student ownership after the query so a transferred profile
                        // is never displayed from an earlier successful preflight.
                        studentRef.get(Source.SERVER).addOnCompleteListener finalOwner@{ finalTask ->
                            val latest = if (finalTask.isSuccessful) finalTask.result else null
                            if (auth.currentUser?.uid != ownerUid ||
                                !ownedAtServer(latest, ownerUid, studentId)) {
                                onDone(Result.failure(IllegalStateException("Nie można potwierdzić bieżącego właściciela.")))
                            } else {
                                onDone(Result.success(verified))
                            }
                        }
                    }
                }
        }
    }
}
