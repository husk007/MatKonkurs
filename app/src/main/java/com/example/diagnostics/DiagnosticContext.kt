package com.example.diagnostics

/**
 * Bounded, privacy-preserving context for a generation or review operation.
 * Never pass prompts, answers, names, account IDs, provider messages, URLs or tokens.
 */
/** Safe symbolic diagnostic reason, never an exception or user-facing message. */
interface DiagnosticFailure { val diagnosticCode: String }

data class DiagnosticContext(
    val run: String? = null,
    val source: String? = null,
    val contest: String? = null,
    val grade: Int? = null,
    val stage: String? = null,
    val mode: String? = null,
    val difficulty: String? = null,
    val questions: Int? = null,
    val reviewQuestions: Int? = null,
    val model: String? = null,
    val phase: String? = null,
    val attempt: Int? = null,
    val batch: Int? = null,
    val batches: Int? = null,
    val errorCode: String? = null,
    val elapsedMs: Long? = null
) {
    /** No free-form value is copied into the exported log line. */
    fun safeFields(): String = buildList {
        fun addToken(key: String, value: String?, allowed: Set<String>) {
            if (value != null) add(key + "=" + (if (value in allowed) value else "other"))
        }
        fun addCount(key: String, value: Int?, range: IntRange) {
            if (value != null) add(key + "=" + (if (value in range) value.toString() else "out-of-range"))
        }
        if (run != null) add("run=" + (if (run.matches(Regex("[a-f0-9]{8}"))) run else "invalid"))
        addToken("source", source, setOf("ai", "offline", "review"))
        addToken("contest", contest, setOf("kangur", "alfik", "leon", "puchacz", "olimpus", "logika", "omj", "custom"))
        addCount("grade", grade, 1..8)
        if (stage != null) {
            // Derive a category only. A custom/user-entered stage is never logged.
            val normalized = stage.trim().lowercase(java.util.Locale.ROOT)
            val category = when {
                normalized.matches(Regex("[123]")) -> "stage_" + normalized
                normalized.startsWith("etap 1") -> "stage_1"
                normalized.startsWith("etap 2") -> "stage_2"
                normalized.startsWith("etap 3") -> "stage_3"
                normalized == "test omj" -> "omj_test"
                normalized == "zadania otwarte" -> "omj_open"
                normalized == "sesja jesienna" -> "autumn"
                else -> "other"
            }
            add("stage=" + category)
        }
        addToken("mode", mode, setOf("full", "quick", "practice", "mistake_training", "open_training"))
        addToken("difficulty", difficulty, setOf("gentle", "contest", "hard"))
        addCount("questions", questions, 1..40)
        addCount("reviewQuestions", reviewQuestions, 0..40)
        addToken("model", model, setOf("gemini-3.5-flash-lite", "gemini-3.8-flash"))
        addToken("phase", phase, setOf("prepare", "write", "verify", "review_key", "review_blind", "score", "save"))
        addCount("attempt", attempt, 1..2)
        addCount("batch", batch, 1..40)
        addCount("batches", batches, 1..40)
        if (errorCode != null) add("reason=" +
            (if (errorCode.matches(Regex("[a-z][a-z0-9-]{0,79}"))) errorCode else "other"))
        if (elapsedMs != null) add("elapsedMs=" + (elapsedMs.takeIf { it in 0L..900_000L }?.toString() ?: "out-of-range"))
    }.joinToString(" ")
}
