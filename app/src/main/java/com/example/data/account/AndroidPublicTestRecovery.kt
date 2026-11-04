package com.example.data.account

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.functions.FirebaseFunctions

/**
 * Read-only client of the (not yet deployed) completed-test recovery Callable.
 * Never reads Firestore tests or privateAnswerKeys directly and never caches the response in Room.
 */
class AndroidPublicTestRecovery(
    private val auth: FirebaseAuth,
    private val functions: FirebaseFunctions
) {
    fun read(ownerUid: String, studentId: String, attemptId: String,
             onDone: (Result<RecoveredPublicTest>) -> Unit) {
        val id = Regex("[A-Za-z0-9_-]{1,128}")
        if (auth.currentUser?.uid != ownerUid || ownerUid.isBlank() ||
            !id.matches(studentId) || !id.matches(attemptId)) {
            onDone(Result.failure(IllegalStateException("Wybierz ucznia na zalogowanym koncie.")))
            return
        }
        // Name is a versioned deploy contract; backend must explicitly export it after manual approval.
        functions.getHttpsCallable("recoverPublicTestV1")
            .call(mapOf("schemaVersion" to "1.0", "studentId" to studentId, "attemptId" to attemptId))
            .addOnCompleteListener { task ->
                if (auth.currentUser?.uid != ownerUid) {
                    onDone(Result.failure(IllegalStateException("Konto zmieniło się podczas odczytu.")))
                    return@addOnCompleteListener
                }
                if (!task.isSuccessful) {
                    onDone(Result.failure(IllegalStateException("Odzyskanie testu jest teraz niedostępne.")))
                    return@addOnCompleteListener
                }
                val raw = task.result?.data as? Map<*, *>
                if (raw?.keys == setOf("schemaVersion", "status") &&
                    raw["schemaVersion"] == "1.0" && raw["status"] == "not_found") {
                    onDone(Result.failure(IllegalStateException("Nie znaleziono ukończonego testu dla tego profilu.")))
                    return@addOnCompleteListener
                }
                val test = raw?.let { parseRecoveredPublicTestResponse(it, attemptId) }
                if (test == null) {
                    onDone(Result.failure(IllegalStateException("Serwer zwrócił nieprawidłowy publiczny test.")))
                } else {
                    onDone(Result.success(test))
                }
            }
    }
}
