package com.example.data.generator

import com.example.data.model.ClockSpec
import com.example.data.model.VisualSpec
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test

class SharedAttemptEvaluationContractTest {
    private fun q(id: String, n: Int, points: Double = 3.0, visual: Map<String, Any?>? = null) = RemotePublicQuestion(
        id, n, "single_choice", "Która?", listOf(RemoteOption("A", "1"), RemoteOption("B", "2")), emptyList(),
        points, 1, "s", emptyList(), visual)
    private fun paper(vararg qs: RemotePublicQuestion, start: Double = 2.0) = RemotePublicTest(
        "test-1", "kangur", "2026", 3, "Maluch", null, "practice", "Trening", 20, "kangur", "p-1", "g-1",
        start, 8.0, "2026-11-04T06:00:00Z", emptyList(), qs.toList())
    private val clock: (Map<String, Any?>) -> VisualSpec? = { m ->
        require(m["type"] == "clock"); VisualSpec("clock", clock = ClockSpec((m["hours"] as Number).toInt(), 0)) }

    @Test
    fun backendPaperMapsToScreenModelWithoutAnswersOrFallsBack() {
        val test = paper(q("q1", 1), q("q2", 2, visual = mapOf("type" to "clock", "hours" to 3)))
            .toClientTest("Kangur", clock)!!
        assertEquals(listOf("q1", "q2"), test.questions.map { it.id })
        assertEquals(3, test.questions[1].visual?.clock?.hours)
        assertEquals(false, test.isDemoOffline)
        // Unrenderable graphic or fractional points: never show a broken task.
        assertNull(paper(q("q1", 1, visual = mapOf("type" to "hologram"))).toClientTest("Kangur", clock))
        assertNull(paper(q("q1", 1, points = 2.5)).toClientTest("Kangur", clock))
        assertNull(paper(q("q1", 1), start = 0.5).toClientTest("Kangur", clock))
    }

    @Test
    fun requestsAreStrictAndFinishNeverCarriesReviews() {
        assertEquals(mapOf("schemaVersion" to "1.0", "action" to "finish", "attemptId" to "a-1"), attemptFinishRequest("a-1"))
        assertEquals("pupil-1", attemptStartRequest("a-1", "test-1", "pupil-1")!!["studentId"])
        assertNull(attemptStartRequest("../a", "test-1", "pupil-1"))
        assertNull(attemptStartRequest("a-1", "test-1", ""))
        assertNull(attemptSubmitRequest("a-1", mapOf("q1" to "x".repeat(2049))))
        assertEquals(mapOf("q1" to "B"), attemptSubmitRequest("a-1", mapOf("q1" to "B"))!!["responses"])
    }

    private fun finished(points: List<Double> = listOf(3.0, -0.75), total: Double = 4.25) = mapOf(
        "schemaVersion" to "1.0", "status" to "finished", "attemptId" to "a-1",
        "result" to mapOf("schemaVersion" to "1.0", "status" to "scored", "evaluationVersion" to "attempt-evaluation-v1",
            "testId" to "test-1", "scoringModel" to "kangur", "profileVersion" to "p-1", "rubricVersion" to null,
            "startPoints" to 2, "earnedPoints" to points.sum(), "totalPoints" to total, "maxPoints" to 8,
            "percentage" to 100 * total / 8, "correctCount" to 1, "wrongCount" to 1, "skippedCount" to 0,
            "totalQuestions" to 2, "questions" to listOf(
                mapOf("questionId" to "q1", "status" to "correct", "pointsAwarded" to points[0], "review" to null),
                mapOf("questionId" to "q2", "status" to "wrong", "pointsAwarded" to points[1], "review" to null))),
        "solutions" to listOf(
            mapOf("questionId" to "q1", "correctAnswer" to "B", "solution" to "Bo 2.", "distractorReason" to null),
            mapOf("questionId" to "q2", "correctAnswer" to "A", "solution" to "Bo 1.", "distractorReason" to "Pomyłka.")))

    @Test
    fun finishedResultIsConsistentAndRevealsSolutionsOnlyAfterFinish() {
        val outcome = parseAttemptEvaluationResponse(finished(), "a-1") as AttemptEvaluationOutcome.Finished
        assertEquals(4.25, outcome.result.totalPoints, 0.0)
        assertEquals("Pomyłka.", outcome.solutions[1].distractorReason)
        // Forged/garbled totals are rejected rather than displayed.
        assertSame(AttemptEvaluationOutcome.Rejected, parseAttemptEvaluationResponse(finished(total = 8.0), "a-1"))
        assertSame(AttemptEvaluationOutcome.Rejected, parseAttemptEvaluationResponse(finished(), "a-2"))
    }

    @Test
    fun activeAwaitingAndExpiredResponsesMustNotCarryAnswers() {
        assertEquals(AttemptEvaluationOutcome.Active(2), parseAttemptEvaluationResponse(
            mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to "a-1", "savedCount" to 2), "a-1"))
        assertEquals(AttemptEvaluationOutcome.AwaitingReview(listOf("q5")), parseAttemptEvaluationResponse(
            mapOf("schemaVersion" to "1.0", "status" to "awaiting_review", "attemptId" to "a-1", "pendingQuestionIds" to listOf("q5")), "a-1"))
        assertSame(AttemptEvaluationOutcome.Expired, parseAttemptEvaluationResponse(
            mapOf("schemaVersion" to "1.0", "status" to "expired", "attemptId" to "a-1"), "a-1"))
        assertSame(AttemptEvaluationOutcome.NotFound, parseAttemptEvaluationResponse(
            mapOf("schemaVersion" to "1.0", "status" to "not_found"), "a-1"))
        for (leak in listOf(
            mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to "a-1", "savedCount" to 2, "solution" to "x"),
            mapOf("schemaVersion" to "1.0", "status" to "awaiting_review", "attemptId" to "a-1",
                "pendingQuestionIds" to listOf("q5"), "rubric" to "x"),
            mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to "a-1",
                "publicTest" to mapOf("questions" to listOf(mapOf("correctAnswer" to "B"))))))
            assertSame(AttemptEvaluationOutcome.Rejected, parseAttemptEvaluationResponse(leak, "a-1"))
        assertTrue(parseAttemptEvaluationResponse(null, "a-1") === AttemptEvaluationOutcome.Rejected)
    }
}
