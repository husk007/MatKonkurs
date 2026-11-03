package com.example.data.account

import com.example.data.local.AttemptDao
import com.example.data.local.attemptV1Envelope
import com.example.data.local.sameAttemptEnvelope
import com.google.android.gms.tasks.Tasks
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

/** Runs on explicit app/auth/connectivity signals, never from a background Firestore offline queue. */
class AndroidAttemptUploader(
    private val auth: FirebaseAuth,
    private val firestore: FirebaseFirestore,
    private val dao: AttemptDao
) {
    suspend fun uploadPending(ownerUid: String): Int = withContext(Dispatchers.IO) {
        if (ownerUid.isBlank() || auth.currentUser?.uid != ownerUid) return@withContext 0
        var acknowledged = 0
        for (intent in dao.getPendingAttemptUploads(ownerUid, 20)) {
            if (auth.currentUser?.uid != ownerUid) break
            if (intent.ownerUserId != ownerUid) break
            val local = dao.getAttemptById(intent.attemptId) ?: continue // FK cascade removes vanished rows.
            val envelope = try { attemptV1Envelope(local, intent) }
                catch (_: IllegalArgumentException) { break }
            val studentRef = firestore.collection("students").document(intent.studentId)
            val remoteRef = studentRef.collection("attemptsV2").document(intent.attemptId)
            try {
                // Firestore transactions fail offline instead of queuing writes under a later login.
                // The read set makes current student ownership and duplicate detection server-backed.
                val committed = firestore.runTransaction { tx ->
                    check(auth.currentUser?.uid == ownerUid) { "Auth session changed." }
                    val student = tx.get(studentRef)
                    check(student.exists() && student.getString("ownerUserId") == ownerUid &&
                        student.getString("studentId") == intent.studentId &&
                        student.getString("schemaVersion") == "1.0") { "Student is not owned." }
                    val remote = tx.get(remoteRef)
                    if (remote.exists()) {
                        check(sameAttemptEnvelope(envelope, remote.data)) { "Attempt collision." }
                    } else {
                        tx.set(remoteRef, envelope)
                    }
                    true
                }
                // A timeout is NOT success; the server may still commit. Retry will read it.
                check(Tasks.await(committed, 30, TimeUnit.SECONDS))
            } catch (_: Exception) {
                // Keep the durable intent for retry/diagnosis, without logging student data.
                break
            }
            if (auth.currentUser?.uid != ownerUid) break
            // Re-read immediately before ACK: never acknowledge a replaced local attempt.
            if (dao.getAttemptById(intent.attemptId) != local) break
            acknowledged += dao.ackSyncedAttempt(intent.attemptId, ownerUid, intent.studentId)
        }
        acknowledged
    }
}
