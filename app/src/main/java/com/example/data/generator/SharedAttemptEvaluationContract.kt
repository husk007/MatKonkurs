package com.example.data.generator

import com.example.data.model.ClientQuestion
import com.example.data.model.ClientTest
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.data.model.VisualSpec

/**
 * WP-11: pure-Kotlin side of the WP-08 attempt evaluation Callable
 * (backend/src/attempt-evaluation-firestore.mjs) and the mapping of a backend
 * PublicTest to the existing exam screen model. No answer key exists on the device
 * for a backend paper: scoring and solutions come only from `finish`.
 */
const val ATTEMPT_EVALUATION_CALLABLE_NAME = "attemptEvaluationV1"

private val attemptIdPattern = Regex("[A-Za-z0-9_-]{1,128}")

private fun wholeInt(value: Double): Int? =
    if (value.isFinite() && value == Math.floor(value) && value in -1_000_000.0..1_000_000.0) value.toInt() else null

/**
 * Map a validated backend paper to the screen model. Returns null (=> offline fallback)
 * when the paper cannot be shown faithfully: fractional points or a graphic the app cannot
 * render. A task is never shown without its required image.
 */
fun RemotePublicTest.toClientTest(
    contestName: String,
    parseVisual: (Map<String, Any?>) -> VisualSpec?
): ClientTest? {
    val start = wholeInt(startPoints) ?: return null
    val max = wholeInt(maxPoints) ?: return null
    val mapped = questions.map { q ->
        val visual = q.visual?.let { raw -> runCatching { parseVisual(raw) }.getOrNull() ?: return null }
        ClientQuestion(
            id = q.id, number = q.number, type = q.formatId, prompt = q.prompt,
            options = q.options.map { QuestionOption(it.id, it.text) },
            statements = q.statements.map { QuestionStatement(it.id, it.text) },
            points = wholeInt(q.points) ?: return null,
            difficulty = q.difficulty, skill = q.skill, visual = visual
        )
    }
    return ClientTest(
        testId = testId, contestId = contestId, contestName = contestName,
        profileVersion = profileVersion, grade = grade, category = category, stage = stage,
        mode = mode, title = title, durationMinutes = durationMinutes, scoringModel = scoringModel,
        startPoints = start, maxPoints = max, generatedAt = generatedAt,
        instructions = instructions, questions = mapped, isDemoOffline = false
    )
}

/** [studentId] is the owner's pupil profile; the server writes the shared Attempt v1 under it. */
fun attemptStartRequest(attemptId: String, testId: String, studentId: String): Map<String, Any?>? =
    if (attemptIdPattern.matches(attemptId) && attemptIdPattern.matches(testId) && attemptIdPattern.matches(studentId))
        linkedMapOf("schemaVersion" to "1.0", "action" to "start", "attemptId" to attemptId, "testId" to testId,
            "studentId" to studentId)
    else null

fun attemptSubmitRequest(attemptId: String, responses: Map<String, String>): Map<String, Any?>? =
    if (attemptIdPattern.matches(attemptId) && responses.size <= 200 &&
        responses.all { (k, v) -> attemptIdPattern.matches(k) && v.length <= 2048 })
        linkedMapOf("schemaVersion" to "1.0", "action" to "submit", "attemptId" to attemptId, "responses" to responses)
    else null

/** The client never sends reviews: open answers are reviewed only by the trusted backend. */
fun attemptFinishRequest(attemptId: String): Map<String, Any?>? =
    if (attemptIdPattern.matches(attemptId))
        linkedMapOf("schemaVersion" to "1.0", "action" to "finish", "attemptId" to attemptId)
    else null

data class RemoteQuestionOutcome(
    val questionId: String,
    /** correct | wrong | partial | skipped */
    val status: String,
    val pointsAwarded: Double,
    val rubricVersion: String?,
    val modelId: String?,
    val modelVersion: String?
)

data class RemoteAttemptResult(
    val testId: String,
    val evaluationVersion: String,
    val scoringModel: String,
    val profileVersion: String,
    val rubricVersion: String?,
    val startPoints: Double,
    val earnedPoints: Double,
    val totalPoints: Double,
    val maxPoints: Double,
    val percentage: Double,
    val correctCount: Int,
    val wrongCount: Int,
    val skippedCount: Int,
    val questions: List<RemoteQuestionOutcome>
)

data class RemoteSolution(
    val questionId: String,
    val correctAnswer: String,
    val solution: String,
    val distractorReason: String?
)

sealed interface AttemptEvaluationOutcome {
    data class Active(val savedCount: Int?) : AttemptEvaluationOutcome
    data class AwaitingReview(val pendingQuestionIds: List<String>) : AttemptEvaluationOutcome
    data class Finished(val result: RemoteAttemptResult, val solutions: List<RemoteSolution>) : AttemptEvaluationOutcome
    object Expired : AttemptEvaluationOutcome
    object NotFound : AttemptEvaluationOutcome
    /** Contract violation, including any private field before `finished`. */
    object Rejected : AttemptEvaluationOutcome
}

private fun str(value: Any?, max: Int = 128): String? =
    (value as? String)?.takeIf { it.isNotBlank() && it.length <= max }
private fun num(value: Any?): Double? = (value as? Number)?.toDouble()?.takeIf { it.isFinite() }
private fun count(value: Any?): Int? = num(value)?.takeIf { it >= 0 && it == Math.floor(it) && it <= 10_000 }?.toInt()

/** Same recursive privacy guard as the generator parser, used for every pre-finish response. */
private fun noPrivate(node: Any?, depth: Int = 0): Boolean = when {
    depth > 24 -> false
    node is Map<*, *> -> node.all { (k, v) -> k is String && !isForbiddenGeneratorField(k) && noPrivate(v, depth + 1) }
    node is List<*> -> node.all { noPrivate(it, depth + 1) }
    else -> true
}

/**
 * Parse a WP-08 Callable response for [attemptId]. Solutions are accepted ONLY inside a
 * `finished` response; any private field in an active/awaiting/expired response is a violation.
 * A `start` response's publicTest is parsed separately by [parseSharedGeneratorResponse] rules.
 */
fun parseAttemptEvaluationResponse(raw: Any?, attemptId: String): AttemptEvaluationOutcome {
    val r = raw as? Map<*, *> ?: return AttemptEvaluationOutcome.Rejected
    if (r["schemaVersion"] != "1.0") return AttemptEvaluationOutcome.Rejected
    val status = r["status"]
    if (status == "not_found")
        return if (r.keys == setOf("schemaVersion", "status")) AttemptEvaluationOutcome.NotFound
        else AttemptEvaluationOutcome.Rejected
    if (r["attemptId"] != attemptId) return AttemptEvaluationOutcome.Rejected
    if (status != "finished" && !noPrivate(r)) return AttemptEvaluationOutcome.Rejected
    return when (status) {
        "active" -> when {
            r.keys == setOf("schemaVersion", "status", "attemptId", "savedCount") ->
                count(r["savedCount"])?.let { AttemptEvaluationOutcome.Active(it) } ?: AttemptEvaluationOutcome.Rejected
            r.keys == setOf("schemaVersion", "status", "attemptId", "publicTest") -> AttemptEvaluationOutcome.Active(null)
            else -> AttemptEvaluationOutcome.Rejected
        }
        "expired" -> if (r.keys == setOf("schemaVersion", "status", "attemptId")) AttemptEvaluationOutcome.Expired
            else AttemptEvaluationOutcome.Rejected
        "awaiting_review" -> {
            val ids = (r["pendingQuestionIds"] as? List<*>)?.map { (it as? String)?.takeIf(attemptIdPattern::matches) ?: return AttemptEvaluationOutcome.Rejected }
            if (r.keys == setOf("schemaVersion", "status", "attemptId", "pendingQuestionIds") && ids != null)
                AttemptEvaluationOutcome.AwaitingReview(ids) else AttemptEvaluationOutcome.Rejected
        }
        "finished" -> parseFinished(r)
        else -> AttemptEvaluationOutcome.Rejected
    }
}

private fun parseFinished(r: Map<*, *>): AttemptEvaluationOutcome {
    val rejected = AttemptEvaluationOutcome.Rejected
    if (r.keys != setOf("schemaVersion", "status", "attemptId", "result", "solutions")) return rejected
    val res = r["result"] as? Map<*, *> ?: return rejected
    // The result itself must stay free of the key; solutions are a separate list.
    if (!noPrivate(res) || res["schemaVersion"] != "1.0" || res["status"] != "scored") return rejected
    val outcomes = (res["questions"] as? List<*>)?.map { item ->
        val q = item as? Map<*, *> ?: return rejected
        val review = q["review"]
        val reviewMap = if (review == null) null else review as? Map<*, *> ?: return rejected
        RemoteQuestionOutcome(
            questionId = str(q["questionId"])?.takeIf(attemptIdPattern::matches) ?: return rejected,
            status = (q["status"] as? String)?.takeIf { it in setOf("correct", "wrong", "partial", "skipped") } ?: return rejected,
            pointsAwarded = num(q["pointsAwarded"]) ?: return rejected,
            rubricVersion = reviewMap?.let { str(it["rubricVersion"]) ?: return rejected },
            modelId = reviewMap?.let { str(it["modelId"]) ?: return rejected },
            modelVersion = reviewMap?.let { str(it["modelVersion"]) ?: return rejected }
        )
    } ?: return rejected
    val rubric = res["rubricVersion"]
    val result = RemoteAttemptResult(
        testId = str(res["testId"]) ?: return rejected,
        evaluationVersion = str(res["evaluationVersion"]) ?: return rejected,
        scoringModel = str(res["scoringModel"]) ?: return rejected,
        profileVersion = str(res["profileVersion"]) ?: return rejected,
        rubricVersion = if (rubric == null) null else str(rubric) ?: return rejected,
        startPoints = num(res["startPoints"]) ?: return rejected,
        earnedPoints = num(res["earnedPoints"]) ?: return rejected,
        totalPoints = num(res["totalPoints"])?.takeIf { it >= 0 } ?: return rejected,
        maxPoints = num(res["maxPoints"])?.takeIf { it >= 0 } ?: return rejected,
        percentage = num(res["percentage"])?.takeIf { it in 0.0..100.0 } ?: return rejected,
        correctCount = count(res["correctCount"]) ?: return rejected,
        wrongCount = count(res["wrongCount"]) ?: return rejected,
        skippedCount = count(res["skippedCount"]) ?: return rejected,
        questions = outcomes
    )
    if (count(res["totalQuestions"]) != outcomes.size) return rejected
    // Totals must be internally consistent: never display a forged/garbled score.
    if (Math.abs(result.earnedPoints - outcomes.sumOf { it.pointsAwarded }) > 1e-6 ||
        Math.abs(result.totalPoints - maxOf(0.0, result.startPoints + result.earnedPoints)) > 1e-6 ||
        result.correctCount != outcomes.count { it.status == "correct" } ||
        result.wrongCount != outcomes.count { it.status == "wrong" } ||
        result.skippedCount != outcomes.count { it.status == "skipped" }) return rejected
    val solutions = (r["solutions"] as? List<*>)?.map { item ->
        val s = item as? Map<*, *> ?: return rejected
        if (s.keys != setOf("questionId", "correctAnswer", "solution", "distractorReason")) return rejected
        val reason = s["distractorReason"]
        RemoteSolution(
            questionId = str(s["questionId"]) ?: return rejected,
            correctAnswer = str(s["correctAnswer"], 2048) ?: return rejected,
            solution = str(s["solution"], 8192) ?: return rejected,
            distractorReason = if (reason == null) null else str(reason, 2048) ?: return rejected
        )
    } ?: return rejected
    if (solutions.map { it.questionId } != outcomes.map { it.questionId }) return rejected
    return AttemptEvaluationOutcome.Finished(result, solutions)
}
