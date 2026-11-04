package com.example.data.generator

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class SharedGeneratorContractTest {
    // Mirrors shared/fixtures/v1/generator-request-online.json and generator-response-*.json.
    private val request = buildSharedGeneratorRequest(
        "req_Kangur_2026_AAAAA1", "kangur", "2026", 3, "Maluch", null, "practice", null, "kangur-2026-v1"
    )!!

    private fun question(id: String, number: Int, format: String = "numeric", extra: Map<String, Any?> = emptyMap()) =
        linkedMapOf<String, Any?>(
            "id" to id, "number" to number, "formatId" to format, "prompt" to "Oblicz 7 + 8.",
            "options" to emptyList<Any>(), "statements" to emptyList<Any>(), "points" to 3,
            "difficulty" to 1, "skill" to "arytmetyka", "subskills" to emptyList<Any>(), "visual" to null
        ).apply { putAll(extra) }

    private fun paper(questions: List<Map<String, Any?>> = listOf(
        question("q1", 1, "single_choice", mapOf("options" to listOf(
            mapOf("id" to "A", "text" to "12"), mapOf("id" to "B", "text" to "21"), mapOf("id" to "C", "text" to "18")))),
        question("q2", 2)
    )) = linkedMapOf<String, Any?>(
        "schemaVersion" to "1.0", "testId" to "test-kangur-3-demo-001", "contestId" to "kangur",
        "editionId" to "2026", "grade" to 3, "category" to "Maluch", "stage" to null, "mode" to "practice",
        "title" to "Trening Kangur", "durationMinutes" to 20, "scoringModel" to "kangur",
        "profileVersion" to "kangur-2026-v1", "generatorVersion" to "shared-fixture-v1",
        "startPoints" to 2, "maxPoints" to 10, "generatedAt" to "2026-10-04T20:00:00Z",
        "instructions" to listOf("Wybierz najlepszą odpowiedź."), "questions" to questions,
        "isDemoOffline" to false
    )

    private fun ok(test: Map<String, Any?> = paper(), extra: Map<String, Any?> = emptyMap()) = linkedMapOf<String, Any?>(
        "schemaVersion" to "1.0", "requestId" to "req_Kangur_2026_AAAAA1", "status" to "ok",
        "origin" to "backend", "publicTest" to test
    ).apply { putAll(extra) }

    @Test
    fun requestWireMatchesSharedOnlineFixture() {
        assertEquals(linkedMapOf<String, Any?>(
            "schemaVersion" to "1.0", "requestId" to "req_Kangur_2026_AAAAA1", "contestId" to "kangur",
            "editionId" to "2026", "grade" to 3, "category" to "Maluch", "stage" to null, "mode" to "practice",
            "difficulty" to "mixed", "profileVersion" to "kangur-2026-v1", "executionMode" to "online"
        ), request.toWire())
        assertNull(buildSharedGeneratorRequest("short", "kangur", null, 3, null, null, "practice", null, "v"))
        assertNull(buildSharedGeneratorRequest("req_Kangur_2026_AAAAA1", "Kangur", null, 3, null, null, "practice", null, "v"))
        assertNull(buildSharedGeneratorRequest("req_Kangur_2026_AAAAA1", "kangur", null, 13, null, null, "practice", null, "v"))
        assertNull(buildSharedGeneratorRequest("req_Kangur_2026_AAAAA1", "kangur", null, 3, null, null, "practice", 6, "v"))
    }

    @Test
    fun backendSuccessBecomesOnlinePublicTestWithoutAnswers() {
        val outcome = parseSharedGeneratorResponse(ok(), request)
        assertTrue(outcome is SharedGeneratorOutcome.Online)
        val test = (outcome as SharedGeneratorOutcome.Online).test
        assertEquals(2, test.questions.size)
        assertEquals(listOf("A", "B", "C"), test.questions[0].options.map { it.id })
        assertFalse(outcome.allowsOfflineFallback())
    }

    @Test
    fun anyPrivateFieldAnywhereIsRejected() {
        val leaks = listOf(
            ok(paper(listOf(question("q1", 1, extra = mapOf("correctAnswer" to "15"))))),
            ok(paper(listOf(question("q1", 1, extra = mapOf("visual" to mapOf("labels" to listOf(mapOf("Correct_Answer" to "15")))))))),
            ok(paper(listOf(question("q1", 1, extra = mapOf("visual" to mapOf("ｓｏｌｕｔｉｏｎ" to "x"))))))  ,
            ok(extra = mapOf("rubric" to null)),
            ok(paper().apply { put("fullSolution", "x") })
        )
        for (leak in leaks) assertSame(SharedGeneratorOutcome.Rejected, parseSharedGeneratorResponse(leak, request))
    }

    @Test
    fun responseMustBeCorrelatedOnlineAndWellFormed() {
        val bad = listOf(
            ok().apply { put("requestId", "req_Other_2026_AAAAAA") },
            ok().apply { put("origin", "offline") },
            ok(paper().apply { put("isDemoOffline", true) }),
            ok(paper().apply { put("grade", 4) }),
            ok(paper().apply { put("profileVersion", "kangur-2025-v1") }),
            ok(paper().apply { put("generatedAt", "yesterday") }),
            ok(paper(emptyList())),
            ok(paper(listOf(question("q1", 2)))),
            ok(paper(listOf(question("q1", 1), question("q1", 2)))),
            ok(paper(listOf(question("q1", 1, "multiple_choice", mapOf("options" to listOf(
                mapOf("id" to "1", "text" to "a"), mapOf("id" to "2", "text" to "b"))))))),
            ok(paper(listOf(question("q1", 1, "true_false_statements")))),
            ok(paper(listOf(question("q1", 1, extra = mapOf("points" to Double.NaN))))),
            ok(paper(listOf(question("q1", 1, extra = mapOf("unknown" to 1))))),
            null, "ok", emptyMap<String, Any?>()
        )
        for (raw in bad) assertSame(SharedGeneratorOutcome.Rejected, parseSharedGeneratorResponse(raw, request))
    }

    @Test
    fun protocolErrorsAllowOfflineFallbackWithRetryMetadata() {
        val error = { code: String, retryable: Boolean, after: Int? -> mapOf(
            "schemaVersion" to "1.0", "requestId" to "req_Kangur_2026_AAAAA1", "status" to "error",
            "error" to mapOf("code" to code, "message" to "Too many requests.", "retryable" to retryable,
                "retryAfterSeconds" to after)) }
        val limited = parseSharedGeneratorResponse(error("RATE_LIMITED", true, 60), request)
        assertEquals(SharedGeneratorOutcome.Failed("RATE_LIMITED", true, 60), limited)
        assertTrue(limited.allowsOfflineFallback())
        assertEquals(SharedGeneratorOutcome.Failed("GENERATION_FAILED", false, null),
            parseSharedGeneratorResponse(error("GENERATION_FAILED", false, null), request))
        assertSame(SharedGeneratorOutcome.Rejected, parseSharedGeneratorResponse(error("GENERATION_FAILED", false, 30), request))
        assertSame(SharedGeneratorOutcome.Rejected, parseSharedGeneratorResponse(error("RATE_LIMITED", false, null), request))
        assertSame(SharedGeneratorOutcome.Rejected, parseSharedGeneratorResponse(error("BOOM", false, null), request))
        assertTrue(SharedGeneratorOutcome.Rejected.allowsOfflineFallback())
    }
}
