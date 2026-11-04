package com.example.data.generator

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.functions.FirebaseFunctions

/** Dormant until the server explicitly exports WP-08 attemptEvaluationV1. */
class AndroidSharedAttemptEvaluator(auth: FirebaseAuth, functions: FirebaseFunctions) {
    private val client = SharedAttemptEvaluationClient(
        currentOwnerUid = { auth.currentUser?.uid },
        invoke = { payload, onDone ->
            functions.getHttpsCallable(ATTEMPT_EVALUATION_CALLABLE_NAME)
                .call(payload)
                .addOnCompleteListener { task ->
                    if (task.isSuccessful) onDone(Result.success(task.result?.data))
                    else onDone(Result.failure(task.exception ?: IllegalStateException("Callable failed")))
                }
        }
    )

    fun start(ownerUid: String, attemptId: String, testId: String,
              onDone: (SharedAttemptCallResult) -> Unit) = client.start(ownerUid, attemptId, testId, onDone)

    fun submit(ownerUid: String, attemptId: String, responses: Map<String, String>,
               onDone: (SharedAttemptCallResult) -> Unit) = client.submit(ownerUid, attemptId, responses, onDone)

    fun finish(ownerUid: String, attemptId: String,
               onDone: (SharedAttemptCallResult) -> Unit) = client.finish(ownerUid, attemptId, onDone)
}
