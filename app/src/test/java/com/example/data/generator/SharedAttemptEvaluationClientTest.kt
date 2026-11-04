package com.example.data.generator

import org.junit.Assert.assertEquals
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class SharedAttemptEvaluationClientTest {
    private val active = mapOf(
        "schemaVersion" to "1.0", "status" to "active",
        "attemptId" to "attempt-1", "savedCount" to 2
    )

    @Test fun acceptsAtMostOneAuthenticatedCallback() {
        var uid = "owner-1"
        var callback: ((Result<Any?>) -> Unit)? = null
        var delivered = 0
        val client = SharedAttemptEvaluationClient(
            currentOwnerUid = { uid },
            invoke = { _, onDone -> callback = onDone }
        )
        client.submit("owner-1", "attempt-1", mapOf("q1" to "A")) {
            assertEquals(SharedAttemptCallResult.Received(AttemptEvaluationOutcome.Active(2)), it)
            delivered++
        }
        callback!!(Result.success(active))
        callback!!(Result.success(active))
        assertEquals(1, delivered)
    }

    @Test fun accountSwitchBeforeDeliveryNeverPublishesPreviousOwnerData() {
        var uid = "owner-1"
        var callback: ((Result<Any?>) -> Unit)? = null
        var received: SharedAttemptCallResult? = null
        val client = SharedAttemptEvaluationClient({ uid }, { _, onDone -> callback = onDone })
        client.start("owner-1", "attempt-1", "test-1") { received = it }
        uid = "owner-2"
        callback!!(Result.success(active))
        assertSame(SharedAttemptCallResult.Unauthenticated, received)
    }

    @Test fun wrongOwnerNeverCallsBackend() {
        var called = false
        val client = SharedAttemptEvaluationClient({ "owner-2" }, { _, _ -> called = true })
        var received: SharedAttemptCallResult? = null
        client.finish("owner-1", "attempt-1") { received = it }
        assertTrue(!called)
        assertSame(SharedAttemptCallResult.Unauthenticated, received)
    }

    @Test fun malformedRequestsAreRejectedBeforeNetwork() {
        var called = false
        val client = SharedAttemptEvaluationClient({ "owner-1" }, { _, _ -> called = true })
        var received: SharedAttemptCallResult? = null
        client.start("owner-1", "wrong/id", "test-1") { received = it }
        assertSame(SharedAttemptCallResult.InvalidRequest, received)
        client.submit("owner-1", "attempt-1", mapOf("q1" to "x".repeat(2049))) { received = it }
        assertSame(SharedAttemptCallResult.InvalidRequest, received)
        assertTrue(!called)
    }

    @Test fun networkFailureCannotFabricateOfflineOrLocalGrade() {
        var callback: ((Result<Any?>) -> Unit)? = null
        val client = SharedAttemptEvaluationClient({ "owner-1" }, { _, onDone -> callback = onDone })
        var received: SharedAttemptCallResult? = null
        client.finish("owner-1", "attempt-1") { received = it }
        callback!!(Result.failure(IllegalStateException("unavailable")))
        assertSame(SharedAttemptCallResult.TransportFailure, received)
    }

    @Test fun transportExceptionIsNotReportedAsSuccessfulAttempt() {
        val client = SharedAttemptEvaluationClient({ "owner-1" }, { _, _ -> error("offline") })
        var received: SharedAttemptCallResult? = null
        client.finish("owner-1", "attempt-1") { received = it }
        assertSame(SharedAttemptCallResult.TransportFailure, received)
    }

    @Test fun callableActionsAreBuiltOnlyByVersionedRequestBuilders() {
        val seen = mutableListOf<Map<String, Any?>>()
        val client = SharedAttemptEvaluationClient({ "owner-1" }, { req, _ -> seen += req })
        client.start("owner-1", "attempt-1", "test-1") {}
        client.submit("owner-1", "attempt-1", mapOf("q1" to "B")) {}
        client.finish("owner-1", "attempt-1") {}
        assertEquals(listOf("start", "submit", "finish"), seen.map { it["action"] })
        assertTrue(seen.all { it["schemaVersion"] == "1.0" })
        assertTrue(seen.last().keys.none { it.contains("review", ignoreCase = true) })
    }
}
