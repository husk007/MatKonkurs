package com.example.data.generator

import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SharedOnlineExamFlowTest {
    private val request = buildSharedGeneratorRequest(
        "req_Kangur_2026_AAAAA1", "kangur", "2026", 3, "Maluch", null, "practice", null, "kangur-2026-v1")!!
    private val paper = RemotePublicTest("test-1", "kangur", "2026", 3, "Maluch", null, "practice", "Trening", 20,
        "kangur", "kangur-2026-v1", "g", 0.0, 3.0, "2026-11-04T06:00:00Z", emptyList(), listOf(
            RemotePublicQuestion("q1", 1, "numeric", "Oblicz 1+2.", emptyList(), emptyList(), 3.0, 1, "s", emptyList(), null)))

    /** Minimal fake of the WP-08 backend state machine (attempt-evaluation.mjs). */
    private class FakeBackend(var expired: Boolean = false) {
        val calls = mutableListOf<String>()
        var status = "none"; var saved = emptyMap<String, String>()
        fun call(req: Map<String, Any?>): Any? {
            val action = req["action"] as String; calls += action
            val id = req["attemptId"]
            return when (action) {
                "start" -> { status = "active"; mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to id,
                    "publicTest" to mapOf("testId" to "test-1")) }
                "submit" -> when {
                    status != "active" -> mapOf("schemaVersion" to "1.0", "status" to status, "attemptId" to id)
                    expired -> mapOf("schemaVersion" to "1.0", "status" to "expired", "attemptId" to id)
                    else -> { @Suppress("UNCHECKED_CAST") run { saved = req["responses"] as Map<String, String> }
                        mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to id, "savedCount" to saved.size) }
                }
                else -> { status = "finished"; val ok = saved["q1"] == "3"; val pts = if (ok) 3.0 else -0.75
                    mapOf("schemaVersion" to "1.0", "status" to "finished", "attemptId" to id,
                        "result" to mapOf("schemaVersion" to "1.0", "status" to "scored", "evaluationVersion" to "attempt-evaluation-v1",
                            "testId" to "test-1", "scoringModel" to "kangur", "profileVersion" to "kangur-2026-v1", "rubricVersion" to null,
                            "startPoints" to 0, "earnedPoints" to pts, "totalPoints" to maxOf(0.0, pts), "maxPoints" to 3,
                            "percentage" to 100 * maxOf(0.0, pts) / 3, "correctCount" to (if (ok) 1 else 0),
                            "wrongCount" to (if (ok) 0 else 1), "skippedCount" to 0, "totalQuestions" to 1,
                            "questions" to listOf(mapOf("questionId" to "q1", "status" to (if (ok) "correct" else "wrong"),
                                "pointsAwarded" to pts, "review" to null))),
                        "solutions" to listOf(mapOf("questionId" to "q1", "correctAnswer" to "3", "solution" to "1+2=3.",
                            "distractorReason" to null)))
                }
            }
        }
    }

    private fun flow(backend: FakeBackend, enabled: Boolean = true,
                     outcome: SharedGeneratorOutcome = SharedGeneratorOutcome.Online(paper)) =
        SharedOnlineExamFlow({ enabled }, { outcome }, { backend.call(it) }, { null })

    @Test
    fun onlinePaperIsServedWithoutAnswersAndScoredOnlyByBackend() = runBlocking {
        val backend = FakeBackend()
        val prepared = flow(backend).prepare(request, "Kangur", "a-1", "pupil-1") as PreparedExam.Online
        assertEquals("q1", prepared.test.questions.single().id)
        val done = flow(backend).finish("a-1", mapOf("q1" to "3")) as OnlineFinish.Done
        val finished = done.outcome as AttemptEvaluationOutcome.Finished
        assertEquals(3.0, finished.result.totalPoints, 0.0)
        assertEquals("1+2=3.", finished.solutions.single().solution)
        // Retried finish on a locked attempt is idempotent, not an error.
        assertTrue((flow(backend).finish("a-1", mapOf("q1" to "3")) as OnlineFinish.Done).outcome is AttemptEvaluationOutcome.Finished)
    }

    @Test
    fun everyPreExamFailureFallsBackToOffline() = runBlocking {
        assertEquals(PreparedExam.UseOffline("disabled"), flow(FakeBackend(), enabled = false).prepare(request, "K", "a-1", "pupil-1"))
        assertEquals(PreparedExam.UseOffline("RATE_LIMITED", 60), flow(FakeBackend(),
            outcome = SharedGeneratorOutcome.Failed("RATE_LIMITED", true, 60)).prepare(request, "K", "a-1", "pupil-1"))
        assertEquals(PreparedExam.UseOffline("rejected"), flow(FakeBackend(),
            outcome = SharedGeneratorOutcome.Rejected).prepare(request, "K", "a-1", "pupil-1"))
        val visual = paper.copy(questions = paper.questions.map { it.copy(visual = mapOf("type" to "hologram")) })
        assertEquals(PreparedExam.UseOffline("unrenderable"), flow(FakeBackend(),
            outcome = SharedGeneratorOutcome.Online(visual)).prepare(request, "K", "a-1", "pupil-1"))
        val throwing = SharedOnlineExamFlow({ true }, { error("network") }, { null }, { null })
        assertEquals(PreparedExam.UseOffline("transport"), throwing.prepare(request, "K", "a-1", "pupil-1"))
        val badStart = SharedOnlineExamFlow({ true }, { SharedGeneratorOutcome.Online(paper) },
            { mapOf("schemaVersion" to "1.0", "status" to "active", "attemptId" to "a-1", "solution" to "x") }, { null })
        assertEquals(PreparedExam.UseOffline("attempt-start"), badStart.prepare(request, "K", "a-1", "pupil-1"))
    }

    @Test
    fun lateOrFailedSubmitNeverProducesAFalseZero() = runBlocking {
        val backend = FakeBackend()
        flow(backend).prepare(request, "K", "a-1", "pupil-1")
        backend.expired = true
        assertEquals(OnlineFinish.Done(AttemptEvaluationOutcome.Expired), flow(backend).finish("a-1", mapOf("q1" to "3")))
        assertEquals("finish is not called after an expired submit", listOf("start", "submit"), backend.calls)
        val offline = SharedOnlineExamFlow({ true }, { SharedGeneratorOutcome.Online(paper) }, { error("down") }, { null })
        assertEquals(OnlineFinish.Unavailable, offline.finish("a-1", mapOf("q1" to "3")))
    }
}
