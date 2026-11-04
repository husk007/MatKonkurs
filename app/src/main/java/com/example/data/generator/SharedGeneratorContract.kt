package com.example.data.generator

import java.text.Normalizer

/**
 * WP-11: Android side of the shared GeneratorRequest/GeneratorResponse v1 contract
 * (shared/contracts/v1, shared/generator-protocol.mjs). Pure Kotlin: no Firebase or
 * Android imports, so it is unit-testable on the JVM. The online test is produced only
 * by the backend; this file never carries answers, solutions or rubrics.
 */
data class SharedGeneratorRequest(
    val requestId: String,
    val contestId: String,
    val editionId: String?,
    val grade: Int,
    val category: String?,
    val stage: String?,
    val mode: String,
    /** 1..5 or null for "mixed". */
    val difficulty: Int?,
    val profileVersion: String
) {
    fun toWire(): Map<String, Any?> = linkedMapOf(
        "schemaVersion" to "1.0", "requestId" to requestId, "contestId" to contestId,
        "editionId" to editionId, "grade" to grade, "category" to category, "stage" to stage,
        "mode" to mode, "difficulty" to (difficulty ?: "mixed"),
        "profileVersion" to profileVersion, "executionMode" to "online"
    )
}

data class RemoteOption(val id: String, val text: String)

/** Public question only. `visual` is the validated raw public graphic (no private fields). */
data class RemotePublicQuestion(
    val id: String,
    val number: Int,
    val formatId: String,
    val prompt: String,
    val options: List<RemoteOption>,
    val statements: List<RemoteOption>,
    val points: Double,
    val difficulty: Int,
    val skill: String,
    val subskills: List<String>,
    val visual: Map<String, Any?>?
)

data class RemotePublicTest(
    val testId: String,
    val contestId: String,
    val editionId: String?,
    val grade: Int,
    val category: String?,
    val stage: String?,
    val mode: String,
    val title: String,
    val durationMinutes: Int?,
    val scoringModel: String,
    val profileVersion: String,
    val generatorVersion: String,
    val startPoints: Double,
    val maxPoints: Double,
    val generatedAt: String,
    val instructions: List<String>,
    val questions: List<RemotePublicQuestion>
)

sealed interface SharedGeneratorOutcome {
    /** Backend-produced online test; answers stay on the server until the attempt is finished. */
    data class Online(val test: RemotePublicTest) : SharedGeneratorOutcome
    /** Server refused or failed; the local offline generator may run, marked isDemoOffline. */
    data class Failed(val code: String, val retryable: Boolean, val retryAfterSeconds: Int?) : SharedGeneratorOutcome
    /** Response violated the contract (including any answer-key leak); never shown to the pupil. */
    object Rejected : SharedGeneratorOutcome
}

/** Every non-Online outcome falls back to the existing local offline generator. */
fun SharedGeneratorOutcome.allowsOfflineFallback(): Boolean = this !is SharedGeneratorOutcome.Online

private val requestIdPattern = Regex("[A-Za-z0-9_-]{12,128}")
private val contestIdPattern = Regex("[a-z][a-z0-9_-]{1,63}")
private val questionIdPattern = Regex("[A-Za-z0-9_-]{1,128}")
private val timestampPattern = Regex("""\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z""")
private val formats = setOf(
    "single_choice", "multiple_choice", "true_false_statements", "numeric", "short_text", "open_reasoning"
)
private val errorCodes = setOf(
    "INVALID_REQUEST", "UNAUTHENTICATED", "PERMISSION_DENIED", "PROFILE_NOT_FOUND",
    "PROFILE_UNSUPPORTED", "REQUEST_CONFLICT", "RATE_LIMITED", "TEMPORARILY_UNAVAILABLE",
    "GENERATION_FAILED", "OFFLINE_ONLY"
)
private val retryableCodes = setOf("RATE_LIMITED", "TEMPORARILY_UNAVAILABLE")
private val testKeys = setOf(
    "schemaVersion", "testId", "contestId", "editionId", "grade", "category", "stage", "mode", "title",
    "durationMinutes", "scoringModel", "profileVersion", "generatorVersion", "startPoints", "maxPoints",
    "generatedAt", "instructions", "questions", "isDemoOffline"
)
private val questionKeys = setOf(
    "id", "number", "formatId", "prompt", "options", "statements", "points", "difficulty",
    "skill", "subskills", "visual"
)

/** Same list as BAD in shared/generator-protocol.mjs, compared by canonical signature. */
private val forbiddenFieldSignatures = listOf(
    "correctAnswer", "solution", "fullSolution", "rubric", "scoringRubric", "distractorReasons",
    "answerKey", "privateAnswerKey", "sourcePath", "sourceUrl", "sourcePdf", "studentName",
    "studentEmail", "privateKey", "apiKey", "sourceContent", "sourceText", "answer", "answerText",
    "answerValue", "answerLetter", "expectedAnswer", "correctOption", "correctOptionId",
    "correctChoice", "correctChoiceId", "correctIndex", "correctOptionIndex", "isCorrect",
    "isAnswer", "correctValue", "solutionText", "answerExplanation", "ownerUid", "ownerUserId",
    "studentId", "credentials", "__proto__", "constructor", "prototype"
).map(::fieldSignature).toSet()

private fun fieldSignature(key: String): String =
    Normalizer.normalize(key, Normalizer.Form.NFKC).filter { it in 'a'..'z' || it in 'A'..'Z' || it in '0'..'9' }
        .lowercase()

fun isForbiddenGeneratorField(key: String): Boolean = fieldSignature(key) in forbiddenFieldSignatures

private fun label(value: Any?, max: Int = 128): String? = (value as? String)?.takeIf {
    it.isNotBlank() && it.length <= max && it.none { ch -> ch.code < 0x20 }
}
private fun nullableLabel(value: Any?): Pair<Boolean, String?> =
    if (value == null) true to null else label(value, 64)?.let { true to it } ?: (false to null)
private fun prose(value: Any?, max: Int = 4096): String? = (value as? String)?.takeIf {
    it.isNotBlank() && it.length <= max &&
        it.none { ch -> ch.code < 0x20 && ch != '\n' && ch != '\t' && ch != '\r' }
}
private fun integer(value: Any?, min: Int, max: Int): Int? {
    val d = (value as? Number)?.toDouble() ?: return null
    if (!d.isFinite() || d != Math.floor(d) || d < min || d > max) return null
    return d.toInt()
}
private fun finite(value: Any?, min: Double? = null): Double? =
    (value as? Number)?.toDouble()?.takeIf { it.isFinite() && (min == null || it >= min) }

/** Recursive guard over the whole response, mirroring the shared `safe()` check. */
private fun noPrivateFields(node: Any?, depth: Int = 0, budget: IntArray = intArrayOf(4096)): Boolean {
    if (depth > 24 || --budget[0] < 0) return false
    return when (node) {
        null, is Boolean, is String -> true
        is Number -> node.toDouble().isFinite()
        is List<*> -> node.size <= 200 && node.all { noPrivateFields(it, depth + 1, budget) }
        is Map<*, *> -> node.size <= 200 && node.all { (k, v) ->
            k is String && k.all { it.code in 0x20..0x7e } && !isForbiddenGeneratorField(k) &&
                noPrivateFields(v, depth + 1, budget)
        }
        else -> false
    }
}

fun buildSharedGeneratorRequest(
    requestId: String, contestId: String, editionId: String?, grade: Int, category: String?,
    stage: String?, mode: String, difficulty: Int?, profileVersion: String
): SharedGeneratorRequest? {
    if (!requestIdPattern.matches(requestId) || !contestIdPattern.matches(contestId) ||
        grade !in 1..12 || label(mode, 64) == null || label(profileVersion) == null ||
        (difficulty != null && difficulty !in 1..5) ||
        listOf(editionId, category, stage).any { it != null && label(it, 64) == null }) return null
    return SharedGeneratorRequest(requestId, contestId, editionId, grade, category, stage, mode,
        difficulty, profileVersion)
}

private fun choices(value: Any?, max: Int): List<RemoteOption>? {
    val rows = value as? List<*> ?: return null
    if (rows.size > max) return null
    val seenIds = mutableSetOf<String>()
    val seenTexts = mutableSetOf<String>()
    return rows.map { row ->
        val map = row as? Map<*, *> ?: return null
        if (map.keys != setOf("id", "text")) return null
        val id = label(map["id"], 64) ?: return null
        val text = prose(map["text"], 2048) ?: return null
        if (!seenIds.add(id.uppercase()) || !seenTexts.add(text.trim().lowercase())) return null
        RemoteOption(id, text)
    }
}

private fun question(raw: Any?, expectedNumber: Int): RemotePublicQuestion? {
    val q = raw as? Map<*, *> ?: return null
    if (q.keys != questionKeys) return null
    val format = (q["formatId"] as? String)?.takeIf { it in formats } ?: return null
    val options = choices(q["options"], 5) ?: return null
    val statements = choices(q["statements"], 3) ?: return null
    when (format) {
        "single_choice" -> if (options.size < 2) return null
        "multiple_choice" -> if (options.size < 2 ||
            options.any { !Regex("[A-Ea-e]").matches(it.id) }) return null
        "true_false_statements" -> if (statements.map { it.id }.toSet() != setOf("a", "b", "c")) return null
    }
    val visual = q["visual"]
    if (visual != null && visual !is Map<*, *>) return null
    @Suppress("UNCHECKED_CAST")
    return RemotePublicQuestion(
        id = (q["id"] as? String)?.takeIf { questionIdPattern.matches(it) } ?: return null,
        number = integer(q["number"], 1, 500)?.takeIf { it == expectedNumber } ?: return null,
        formatId = format,
        prompt = prose(q["prompt"]) ?: return null,
        options = options, statements = statements,
        points = finite(q["points"], 0.0) ?: return null,
        difficulty = integer(q["difficulty"], 1, 5) ?: return null,
        skill = label(q["skill"]) ?: return null,
        subskills = (q["subskills"] as? List<*>)?.map { label(it) ?: return null } ?: return null,
        visual = visual as Map<String, Any?>?
    )
}

/**
 * Accept a backend GeneratorResponse v1 only when it is correlated with [request],
 * originates from the backend, is not a demo/offline paper and contains no private field
 * anywhere. Any violation is [SharedGeneratorOutcome.Rejected].
 */
fun parseSharedGeneratorResponse(raw: Any?, request: SharedGeneratorRequest): SharedGeneratorOutcome {
    val r = raw as? Map<*, *> ?: return SharedGeneratorOutcome.Rejected
    if (!noPrivateFields(r) || r["schemaVersion"] != "1.0" || r["requestId"] != request.requestId)
        return SharedGeneratorOutcome.Rejected
    return when (r["status"]) {
        "error" -> parseError(r)
        "ok" -> parseOk(r, request)
        else -> SharedGeneratorOutcome.Rejected
    }
}

private fun parseError(r: Map<*, *>): SharedGeneratorOutcome {
    if (r.keys != setOf("schemaVersion", "requestId", "status", "error")) return SharedGeneratorOutcome.Rejected
    val e = r["error"] as? Map<*, *> ?: return SharedGeneratorOutcome.Rejected
    if (e.keys != setOf("code", "message", "retryable", "retryAfterSeconds")) return SharedGeneratorOutcome.Rejected
    val code = (e["code"] as? String)?.takeIf { it in errorCodes } ?: return SharedGeneratorOutcome.Rejected
    val retryable = code in retryableCodes
    if (e["retryable"] != retryable || prose(e["message"], 256) == null) return SharedGeneratorOutcome.Rejected
    val after = e["retryAfterSeconds"]
    val retryAfter = if (after == null) null else integer(after, 1, 3600) ?: return SharedGeneratorOutcome.Rejected
    if (!retryable && retryAfter != null) return SharedGeneratorOutcome.Rejected
    return SharedGeneratorOutcome.Failed(code, retryable, retryAfter)
}

private fun parseOk(r: Map<*, *>, request: SharedGeneratorRequest): SharedGeneratorOutcome {
    val rejected = SharedGeneratorOutcome.Rejected
    if (r.keys != setOf("schemaVersion", "requestId", "status", "origin", "publicTest") ||
        r["origin"] != "backend") return rejected
    val t = r["publicTest"] as? Map<*, *> ?: return rejected
    if (t.keys != testKeys || t["schemaVersion"] != "1.0" || t["isDemoOffline"] != false) return rejected
    val (editionOk, edition) = nullableLabel(t["editionId"])
    val (categoryOk, category) = nullableLabel(t["category"])
    val (stageOk, stage) = nullableLabel(t["stage"])
    if (!editionOk || !categoryOk || !stageOk || t["contestId"] != request.contestId ||
        edition != request.editionId || category != request.category || stage != request.stage ||
        t["mode"] != request.mode || t["profileVersion"] != request.profileVersion ||
        integer(t["grade"], 1, 12) != request.grade) return rejected
    val rawQuestions = t["questions"] as? List<*> ?: return rejected
    if (rawQuestions.isEmpty() || rawQuestions.size > 50) return rejected
    val questions = rawQuestions.mapIndexed { i, q -> question(q, i + 1) ?: return rejected }
    if (questions.map { it.id }.toSet().size != questions.size) return rejected
    val duration = t["durationMinutes"]
    val generatedAt = (t["generatedAt"] as? String)?.takeIf { timestampPattern.matches(it) } ?: return rejected
    return SharedGeneratorOutcome.Online(RemotePublicTest(
        testId = label(t["testId"]) ?: return rejected,
        contestId = request.contestId, editionId = edition, grade = request.grade,
        category = category, stage = stage, mode = request.mode,
        title = prose(t["title"], 256) ?: return rejected,
        durationMinutes = if (duration == null) null else integer(duration, 1, 600) ?: return rejected,
        scoringModel = label(t["scoringModel"]) ?: return rejected,
        profileVersion = request.profileVersion,
        generatorVersion = label(t["generatorVersion"]) ?: return rejected,
        startPoints = finite(t["startPoints"]) ?: return rejected,
        maxPoints = finite(t["maxPoints"], 0.0) ?: return rejected,
        generatedAt = generatedAt,
        instructions = (t["instructions"] as? List<*>)?.map { prose(it) ?: return rejected } ?: return rejected,
        questions = questions
    ))
}
