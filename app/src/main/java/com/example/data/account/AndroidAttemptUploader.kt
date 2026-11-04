package com.example.data.account

import com.example.data.local.AttemptDao
import com.example.data.local.attemptV1Envelope
import com.example.data.local.sameAttemptEnvelope
import com.example.data.model.QuestionEvaluation
import com.google.android.gms.tasks.Tasks
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

/** Flushes completed attempts and their immutable, answer-free per-skill contributions together. */
class AndroidAttemptUploader(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore,
    private val dao: AttemptDao
) {
    private val evaluationsType = Types.newParameterizedType(List::class.java, QuestionEvaluation::class.java)
    private val evaluationsAdapter = Moshi.Builder().build().adapter<List<QuestionEvaluation>>(evaluationsType)

    suspend fun uploadPending(ownerUid: String): Int = withContext(Dispatchers.IO) {
        if (ownerUid.isBlank() || auth.currentUser?.uid != ownerUid) return@withContext 0
        var acknowledged = 0
        for (intent in dao.getPendingAttemptUploads(ownerUid, 20)) {
            if (auth.currentUser?.uid != ownerUid) break
            if (intent.ownerUserId != ownerUid) break
            val local = dao.getAttemptById(intent.attemptId) ?: continue // FK cascade removes vanished rows.
            val envelope: Map<String, Any?>
            val deltas: List<AttemptSkillDelta>
            try {
                envelope = attemptV1Envelope(local, intent)
                val evaluations = requireNotNull(evaluationsAdapter.fromJson(local.evaluationsJson))
                deltas = attemptSkillDeltas(local, intent, evaluations.map {
                    SkillOutcome(it.skill, it.isCorrect, it.isSkipped)
                })
            } catch (_: Exception) {
                // Do not ACK if evaluation data is corrupt: preserve original local history.
                break
            }
            val studentRef = firestore.collection("students").document(intent.studentId)
            val remoteRef = studentRef.collection("attemptsV2").document(intent.attemptId)
            val deltaRefs = deltas.map { remoteRef.collection("skillDeltas").document(it.documentId) }
            try {
                // All transaction reads precede all writes. A lost ACK or timeout retries safely.
                val committed = firestore.runTransaction { tx ->
                    check(auth.currentUser?.uid == ownerUid) { "Auth session changed." }
                    val student = tx.get(studentRef)
                    check(student.exists() && student.getString("ownerUserId") == ownerUid &&
                        student.getString("studentId") == intent.studentId &&
                        student.getString("schemaVersion") == "1.0") { "Student is not owned." }
                    val remote = tx.get(remoteRef)
                    check(!remote.exists() || sameAttemptEnvelope(envelope, remote.data)) { "Attempt collision." }
                    val existingDeltas = deltaRefs.map { tx.get(it) }
                    for (index in deltas.indices) {
                        val existing = existingDeltas[index]
                        check(!existing.exists() || sameAttemptEnvelope(deltas[index].envelope, existing.data)) {
                            "Skill contribution collision."
                        }
                    }
                    if (!remote.exists()) tx.set(remoteRef, envelope)
                    for (index in deltas.indices) {
                        if (!existingDeltas[index].exists()) tx.set(deltaRefs[index], deltas[index].envelope)
                    }
                    true
                }
                check(Tasks.await(committed, 30, TimeUnit.SECONDS))
            } catch (_: Exception) {
                // Never delete Room intentions on server rejection, offline failure or timeout.
                break
            }
            if (auth.currentUser?.uid != ownerUid) break
            if (dao.getAttemptById(intent.attemptId) != local) break
            acknowledged += dao.ackSyncedAttempt(intent.attemptId, ownerUid, intent.studentId)
        }
        acknowledged
    }
}
