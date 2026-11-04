package com.example.data.generator

import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.functions.FirebaseFunctions

/**
 * WP-11: Android client of the shared backend generator Callable. Dormant until the
 * backend explicitly exports `generatePublicTestV1` after the manual WP-07 deploy gate.
 * Any non-Online outcome means the caller keeps using the local offline generator
 * (marked isDemoOffline and never ranking-eligible). Answers are never requested here.
 */
class AndroidSharedGenerator(
    private val auth: FirebaseAuth,
    private val functions: FirebaseFunctions
) {
    fun generate(ownerUid: String, request: SharedGeneratorRequest,
                 onDone: (SharedGeneratorOutcome) -> Unit) {
        if (ownerUid.isBlank() || auth.currentUser?.uid != ownerUid) {
            onDone(SharedGeneratorOutcome.Failed("UNAUTHENTICATED", retryable = false, retryAfterSeconds = null))
            return
        }
        functions.getHttpsCallable(GENERATOR_CALLABLE_NAME)
            .call(request.toWire())
            .addOnCompleteListener { task ->
                // Never deliver a paper to a different signed-in account.
                if (auth.currentUser?.uid != ownerUid) {
                    onDone(SharedGeneratorOutcome.Failed("UNAUTHENTICATED", retryable = false, retryAfterSeconds = null))
                    return@addOnCompleteListener
                }
                if (!task.isSuccessful) {
                    onDone(SharedGeneratorOutcome.Failed(TRANSPORT_FAILURE, retryable = true, retryAfterSeconds = null))
                    return@addOnCompleteListener
                }
                onDone(parseSharedGeneratorResponse(task.result?.data, request))
            }
    }

    companion object {
        /** Versioned deploy contract; the backend must export it explicitly. */
        const val GENERATOR_CALLABLE_NAME = "generatePublicTestV1"
        /** Client-side code for network/Functions failures (not a protocol error code). */
        const val TRANSPORT_FAILURE = "TRANSPORT_FAILURE"
    }
}
