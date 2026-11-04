package com.example.data.generator

import java.util.concurrent.atomic.AtomicBoolean

/**
 * WP-11 owner-bound Android bridge for the WP-08 attempt Callable.
 * It never evaluates a response locally and never substitutes a dummy score.
 * In particular, a network failure after `start` is NOT an offline exam.
 */
sealed interface SharedAttemptCallResult {
    data class Received(val value: AttemptEvaluationOutcome) : SharedAttemptCallResult
    object Unauthenticated : SharedAttemptCallResult
    object InvalidRequest : SharedAttemptCallResult
    object TransportFailure : SharedAttemptCallResult
}

/**
 * Pure Kotlin coordinator: the port runs the Callable, while the authenticated
 * owner is rechecked both before dispatch and at callback delivery time.
 */
class SharedAttemptEvaluationClient(
    private val currentOwnerUid: () -> String?,
    private val invoke: (Map<String, Any?>, (Result<Any?>) -> Unit) -> Unit
) {
    fun start(ownerUid: String, attemptId: String, testId: String,
              onDone: (SharedAttemptCallResult) -> Unit) =
        dispatch(ownerUid, attemptId, attemptStartRequest(attemptId, testId), onDone)

    fun submit(ownerUid: String, attemptId: String, responses: Map<String, String>,
               onDone: (SharedAttemptCallResult) -> Unit) =
        dispatch(ownerUid, attemptId, attemptSubmitRequest(attemptId, responses), onDone)

    fun finish(ownerUid: String, attemptId: String,
               onDone: (SharedAttemptCallResult) -> Unit) =
        dispatch(ownerUid, attemptId, attemptFinishRequest(attemptId), onDone)

    private fun dispatch(ownerUid: String, attemptId: String, payload: Map<String, Any?>?,
                         onDone: (SharedAttemptCallResult) -> Unit) {
        if (ownerUid.isBlank() || currentOwnerUid() != ownerUid) {
            onDone(SharedAttemptCallResult.Unauthenticated)
            return
        }
        if (payload == null) {
            onDone(SharedAttemptCallResult.InvalidRequest)
            return
        }
        val delivered = AtomicBoolean(false)
        fun complete(result: SharedAttemptCallResult) {
            if (delivered.compareAndSet(false, true)) onDone(result)
        }
        try {
            invoke(payload) { response ->
                if (currentOwnerUid() != ownerUid) {
                    complete(SharedAttemptCallResult.Unauthenticated)
                } else {
                    complete(response.fold(
                        onSuccess = { SharedAttemptCallResult.Received(parseAttemptEvaluationResponse(it, attemptId)) },
                        onFailure = { SharedAttemptCallResult.TransportFailure }
                    ))
                }
            }
        } catch (_: Exception) {
            complete(SharedAttemptCallResult.TransportFailure)
        }
    }
}
