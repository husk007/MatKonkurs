package com.example.data.account

/** Client-owned projection of a completed PublicTest v1. No raw payload is retained. */
data class RecoveredPublicQuestion(
    val number: Int,
    val prompt: String,
    val options: List<String>,
    val statements: List<String>,
    val hasVisual: Boolean
)

data class RecoveredPublicTest(
    val attemptId: String,
    val title: String,
    val contestId: String,
    val grade: Int,
    val instructions: List<String>,
    val questions: List<RecoveredPublicQuestion>
)

private val recoveryEnvelopeKeys = setOf("schemaVersion", "status", "attemptId", "publicTest")
private val publicTestKeys = setOf(
    "schemaVersion", "testId", "contestId", "editionId", "grade", "category", "stage", "mode",
    "title", "durationMinutes", "scoringModel", "profileVersion", "generatorVersion",
    "startPoints", "maxPoints", "generatedAt", "instructions", "questions", "isDemoOffline"
)
private val publicQuestionKeys = setOf(
    "id", "number", "formatId", "prompt", "options", "statements", "points",
    "difficulty", "skill", "subskills", "visual"
)
private val allowedQuestionFormats = setOf(
    "single_choice", "multiple_choice", "true_false_statements", "numeric", "short_text", "open_reasoning"
)
private val forbiddenVisualFields = listOf(
    "answer", "solution", "rubric", "evaluation", "correctchoice", "markscheme", "grading"
)
private val idPattern = Regex("[A-Za-z0-9_-]{1,128}")

private fun safeText(value: Any?, max: Int = 12000): String? =
    (value as? String)?.takeIf { it.isNotBlank() && it.length <= max &&
        it.none { ch -> ch.isISOControl() && ch != '\n' && ch != '\t' } }

private fun wholeNumber(value: Any?, min: Int, max: Int): Int? {
    val n = (value as? Number)?.toDouble() ?: return null
    if (!n.isFinite() || n < min || n > max || n != n.toInt().toDouble()) return null
    return n.toInt()
}

private fun safeFinite(value: Any?, min: Double): Boolean =
    (value as? Number)?.toDouble()?.let { it.isFinite() && it >= min } == true

/** Inspect ignored graphics too: a recursive private answer key is never an acceptable payload. */
private fun safeVisual(node: Any?, depth: Int = 0): Boolean {
    if (depth > 12) return false
    return when (node) {
        null, is Boolean, is Number -> true
        is String -> node.length <= 12000
        is List<*> -> node.size <= 200 && node.all { safeVisual(it, depth + 1) }
        is Map<*, *> -> node.size <= 200 && node.all { (key, value) ->
            key is String && key.length <= 120 &&
                forbiddenVisualFields.none { forbidden ->
                    key.lowercase().filter { it in 'a'..'z' }.contains(forbidden)
                } && safeVisual(value, depth + 1)
        }
        else -> false
    }
}

private fun safeOptionList(value: Any?, max: Int): List<String>? {
    val values = value as? List<*> ?: return null
    if (values.size > max) return null
    val ids = mutableSetOf<String>()
    return values.map { element ->
        val row = element as? Map<*, *> ?: return null
        if (row.keys != setOf("id", "text")) return null
        val id = safeText(row["id"], 32) ?: return null
        val text = safeText(row["text"]) ?: return null
        if (!ids.add(id)) return null
        "$id. $text"
    }
}

/**
 * Strict, versioned projection for the read-only History preview. A malformed response is rejected,
 * not partially rendered; no JSON or question metadata can start an exam or become a Room record.
 */
fun parseRecoveredPublicTestResponse(data: Map<*, *>, expectedAttemptId: String): RecoveredPublicTest? {
    if (!idPattern.matches(expectedAttemptId) || data.keys != recoveryEnvelopeKeys ||
        data["schemaVersion"] != "1.0" || data["status"] != "ok" ||
        data["attemptId"] != expectedAttemptId) return null
    val test = data["publicTest"] as? Map<*, *> ?: return null
    if (test.keys != publicTestKeys || test["schemaVersion"] != "1.0" ||
        test["isDemoOffline"] != false ||
        !idPattern.matches(test["testId"] as? String ?: "") ||
        safeText(test["contestId"], 128) == null ||
        safeText(test["title"], 200) == null ||
        safeText(test["mode"], 128) == null ||
        safeText(test["scoringModel"], 128) == null ||
        safeText(test["profileVersion"], 128) == null ||
        safeText(test["generatorVersion"], 128) == null ||
        safeText(test["generatedAt"], 64) == null ||
        !safeFinite(test["startPoints"], -100000.0) ||
        !safeFinite(test["maxPoints"], 0.0) ||
        (test["durationMinutes"] != null && wholeNumber(test["durationMinutes"], 1, 10000) == null) ||
        listOf("editionId", "category", "stage").any { field ->
            test[field] != null && safeText(test[field], 128) == null
        }) return null
    val grade = wholeNumber(test["grade"], 1, 12) ?: return null
    val instructions = test["instructions"] as? List<*> ?: return null
    if (instructions.size > 100) return null
    val safeInstructions = instructions.map { safeText(it) ?: return null }
    val rows = test["questions"] as? List<*> ?: return null
    if (rows.isEmpty() || rows.size > 200) return null
    val ids = mutableSetOf<String>()
    val numbers = mutableSetOf<Int>()
    val questions = rows.map { raw ->
        val row = raw as? Map<*, *> ?: return null
        if (row.keys != publicQuestionKeys) return null
        val id = safeText(row["id"], 128) ?: return null
        val number = wholeNumber(row["number"], 1, 1000) ?: return null
        if (!ids.add(id) || !numbers.add(number) || row["formatId"] !in allowedQuestionFormats ||
            !safeFinite(row["points"], 0.0) ||
            wholeNumber(row["difficulty"], 1, 5) == null || safeText(row["skill"], 128) == null)
            return null
        val subskills = row["subskills"] as? List<*> ?: return null
        if (subskills.size > 50 || subskills.any { safeText(it, 128) == null }) return null
        val options = safeOptionList(row["options"], 20) ?: return null
        val statements = safeOptionList(row["statements"], 20) ?: return null
        val visual = row["visual"]
        if (visual != null && (visual !is Map<*, *> || !safeVisual(visual))) return null
        RecoveredPublicQuestion(number, safeText(row["prompt"]) ?: return null,
            options, statements, visual != null)
    }
    return RecoveredPublicTest(expectedAttemptId, test["title"] as String,
        test["contestId"] as String, grade, safeInstructions, questions)
}
