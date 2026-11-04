package com.example.data.generator

import com.example.data.model.ClientTest
import com.example.data.model.VisualSpec
import kotlin.coroutines.cancellation.CancellationException

/**
 * WP-11: online exam orchestration over the shared backend (generator + WP-08 attempt
 * evaluation). Pure Kotlin with injected suspend transports so it is JVM-testable.
 * Every failure before the pupil sees a paper returns [PreparedExam.UseOffline]; the
 * caller then runs the existing local offline generator unchanged (isDemoOffline).
 * The device never holds an answer key for an online paper.
 */
sealed interface PreparedExam {
    data class Online(val test: ClientTest, val attemptId: String) : PreparedExam
    data class UseOffline(val reason: String, val retryAfterSeconds: Int? = null) : PreparedExam
}

sealed interface OnlineFinish {
    data class Done(val outcome: AttemptEvaluationOutcome) : OnlineFinish
    /** Network/Functions failure: answers stay on the device, nothing is scored as 0. */
    object Unavailable : OnlineFinish
}

class SharedOnlineExamFlow(
    private val enabled: () -> Boolean,
    private val generate: suspend (SharedGeneratorRequest) -> SharedGeneratorOutcome,
    private val callAttempt: suspend (Map<String, Any?>) -> Any?,
    private val parseVisual: (Map<String, Any?>) -> VisualSpec?
) {
    suspend fun prepare(request: SharedGeneratorRequest, contestName: String, attemptId: String,
                        studentId: String): PreparedExam {
        if (!enabled()) return PreparedExam.UseOffline("disabled")
        val outcome = try { generate(request) } catch (e: CancellationException) { throw e }
            catch (_: Exception) { return PreparedExam.UseOffline("transport") }
        val paper = when (outcome) {
            is SharedGeneratorOutcome.Online -> outcome.test
            is SharedGeneratorOutcome.Failed -> return PreparedExam.UseOffline(outcome.code, outcome.retryAfterSeconds)
            SharedGeneratorOutcome.Rejected -> return PreparedExam.UseOffline("rejected")
        }
        val test = paper.toClientTest(contestName, parseVisual) ?: return PreparedExam.UseOffline("unrenderable")
        val start = attemptStartRequest(attemptId, paper.testId, studentId) ?: return PreparedExam.UseOffline("invalid-attempt")
        val started = try { callAttempt(start) } catch (e: CancellationException) { throw e }
            catch (_: Exception) { return PreparedExam.UseOffline("transport") }
        return if (parseAttemptEvaluationResponse(started, attemptId) is AttemptEvaluationOutcome.Active)
            PreparedExam.Online(test, attemptId) else PreparedExam.UseOffline("attempt-start")
    }

    /** Submit the final answers, then finish. Only a `finished` outcome carries solutions. */
    suspend fun finish(attemptId: String, answers: Map<String, String>): OnlineFinish {
        val submit = attemptSubmitRequest(attemptId, answers)
            ?: return OnlineFinish.Done(AttemptEvaluationOutcome.Rejected)
        val finish = attemptFinishRequest(attemptId) ?: return OnlineFinish.Done(AttemptEvaluationOutcome.Rejected)
        return try {
            val raw = callAttempt(submit)
            // A locked attempt (retried finish) acknowledges submit without saving: finish is idempotent.
            if (!isLockedAck(raw, attemptId)) {
                when (val saved = parseAttemptEvaluationResponse(raw, attemptId)) {
                    is AttemptEvaluationOutcome.Active -> Unit
                    // Late answers were NOT saved: never finish, which would score them as skipped.
                    else -> return OnlineFinish.Done(saved)
                }
            }
            OnlineFinish.Done(parseAttemptEvaluationResponse(callAttempt(finish), attemptId))
        } catch (e: CancellationException) { throw e } catch (_: Exception) { OnlineFinish.Unavailable }
    }

    private fun isLockedAck(raw: Any?, attemptId: String): Boolean {
        val r = raw as? Map<*, *> ?: return false
        return r.keys == setOf("schemaVersion", "status", "attemptId") && r["schemaVersion"] == "1.0" &&
            r["attemptId"] == attemptId && (r["status"] == "finished" || r["status"] == "awaiting_review")
    }
}
