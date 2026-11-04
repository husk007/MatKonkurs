package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Query
import com.google.firebase.firestore.Source

/**
 * Bounded, server-confirmed view of NEW per-attempt skill contributions.
 * Never writes SkillStat, Room, tests or rankable data.
 */
class AndroidCloudSkillDeltas(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore
) {
    data class Summary(
        val totals: List<CloudSkillDeltaTotal>,
        val examinedAttempts: Int,
        val attemptsWithoutDeltas: Int,
        val hasOlderAttempts: Boolean
    )

    private fun owns(profile: DocumentSnapshot?, uid: String, studentId: String): Boolean =
        profile != null && profile.exists() && !profile.metadata.isFromCache &&
            !profile.metadata.hasPendingWrites() && profile.id == studentId &&
            profile.getString("schemaVersion") == "1.0" &&
            profile.getString("studentId") == studentId &&
            profile.getString("ownerUserId") == uid

    fun read(ownerUid: String, studentId: String, onDone: (Result<Summary>) -> Unit) {
        fun fail(message: String) = onDone(Result.failure(IllegalStateException(message)))
        if (ownerUid.isBlank() || studentId.isBlank() || auth.currentUser?.uid != ownerUid) {
            fail("Wybierz ucznia na zalogowanym koncie.")
            return
        }
        val student = firestore.collection("students").document(studentId)
        student.get(Source.SERVER).addOnCompleteListener ownerPreflight@{ profileTask ->
            if (auth.currentUser?.uid != ownerUid ||
                !owns(if (profileTask.isSuccessful) profileTask.result else null, ownerUid, studentId)) {
                fail("Brak potwierdzenia bieżącego właściciela.")
                return@ownerPreflight
            }
            student.collection("attemptsV2")
                .whereEqualTo("ownerUserId", ownerUid)
                .whereEqualTo("payload.studentId", studentId)
                .orderBy("payload.completedAt", Query.Direction.DESCENDING)
                .limit((CLOUD_DELTA_ATTEMPT_LIMIT + 1).toLong())
                .get(Source.SERVER).addOnCompleteListener attemptList@{ queryTask ->
                    if (auth.currentUser?.uid != ownerUid) {
                        fail("Konto zmieniło się podczas odczytu.")
                        return@attemptList
                    }
                    val page = if (queryTask.isSuccessful) queryTask.result else null
                    if (page == null || page.metadata.isFromCache || page.metadata.hasPendingWrites()) {
                        fail("Niepotwierdzona historia z serwera.")
                        return@attemptList
                    }
                    val selected = page.documents.take(CLOUD_DELTA_ATTEMPT_LIMIT)
                    val parents = mutableListOf<Triple<DocumentSnapshot, CloudAttemptSummary, Int>>()
                    for (doc in selected) {
                        if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites()) {
                            fail("Niepotwierdzony wynik próby.")
                            return@attemptList
                        }
                        val data = doc.data
                        val summary = data?.let { parseCloudAttemptSummary(doc.id, it, ownerUid, studentId) }
                        val questions = (data?.get("payload") as? Map<*, *>)?.get("totalQuestions") as? Number
                        val total = questions?.toDouble()
                        if (summary == null || total == null || !total.isFinite() ||
                            total % 1.0 != 0.0 || total < 0.0 || total > CLOUD_DELTA_PER_ATTEMPT_LIMIT) {
                            fail("Niezgodny format próby.")
                            return@attemptList
                        }
                        parents += Triple(doc, summary, total.toInt())
                    }

                    val deltas = mutableListOf<CloudSkillDeltaRow>()
                    var withoutDeltas = 0
                    fun next(index: Int) {
                        if (auth.currentUser?.uid != ownerUid) {
                            fail("Konto zmieniło się podczas odczytu.")
                            return
                        }
                        if (index == parents.size) {
                            val totals = aggregateCloudSkillDeltas(deltas)
                            if (totals == null) {
                                fail("Sprzeczne statystyki umiejętności.")
                                return
                            }
                            // A transfer may happen during a multi-query read. Revalidate after ALL pages.
                            student.get(Source.SERVER).addOnCompleteListener ownerPostflight@{ finalTask ->
                                if (auth.currentUser?.uid != ownerUid ||
                                    !owns(if (finalTask.isSuccessful) finalTask.result else null, ownerUid, studentId)) {
                                    fail("Nie można potwierdzić aktualnego właściciela.")
                                } else {
                                    onDone(Result.success(Summary(totals, parents.size,
                                        withoutDeltas, page.documents.size > CLOUD_DELTA_ATTEMPT_LIMIT)))
                                }
                            }
                            return
                        }
                        val (parentDoc, parent, totalQuestions) = parents[index]
                        parentDoc.reference.collection("skillDeltas")
                            .limit((CLOUD_DELTA_PER_ATTEMPT_LIMIT + 1).toLong())
                            .get(Source.SERVER).addOnCompleteListener deltaList@{ deltaTask ->
                                if (auth.currentUser?.uid != ownerUid) {
                                    fail("Konto zmieniło się podczas odczytu.")
                                    return@deltaList
                                }
                                val snapshot = if (deltaTask.isSuccessful) deltaTask.result else null
                                if (snapshot == null || snapshot.metadata.isFromCache ||
                                    snapshot.metadata.hasPendingWrites()) {
                                    fail("Niepotwierdzone delty statystyk.")
                                    return@deltaList
                                }
                                val records = mutableListOf<Pair<String, Map<String, Any?>>>()
                                for (doc in snapshot.documents) {
                                    val raw = doc.data
                                    if (doc.metadata.isFromCache || doc.metadata.hasPendingWrites() ||
                                        raw == null) {
                                        fail("Nieprawidłowy rekord statystyk.")
                                        return@deltaList
                                    }
                                    records += doc.id to raw
                                }
                                // Pre-WP10 attempts can have no deltas: report explicitly; never invent them.
                                if (records.isEmpty() && totalQuestions > 0) {
                                    withoutDeltas++
                                } else {
                                    val validated = validateCloudSkillDeltaPage(
                                        records, ownerUid, parent, totalQuestions)
                                    if (validated == null) {
                                        fail("Niepełne lub sprzeczne statystyki próby.")
                                        return@deltaList
                                    }
                                    deltas += validated
                                }
                                next(index + 1)
                            }
                    }
                    next(0)
                }
        }
    }
}
