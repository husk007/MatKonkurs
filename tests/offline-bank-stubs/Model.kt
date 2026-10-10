// Test doubles ONLY: this source is never packaged in the Android app.
package com.example.data.model

enum class DifficultyLevel { CONTEST }
enum class ContestType(val id: String) {
    KANGUR("kangur"), ALFIK("alfik"), LEON("leon"), PUCHACZ("puchacz"),
    OMJ("omj"), OLIMPUS("olimpus"), CUSTOM("custom");
    val displayName get() = id
    val shortName get() = id
}
enum class QuestionType(val typeId: String) {
    SINGLE_CHOICE("single_choice"), MULTIPLE_CHOICE("multiple_choice"),
    TRUE_FALSE_STATEMENTS("true_false_statements"), NUMERIC("numeric"),
    SHORT_TEXT("short_text"), OPEN_REASONING("open_reasoning")
}
data class QuestionOption(val id: String, val text: String)
data class QuestionStatement(val id: String, val text: String)
data class Question(
    val number: Int, val type: String, val prompt: String,
    val points: Int, val difficulty: Int, val correctAnswer: String,
    val options: List<QuestionOption> = emptyList(),
    val statements: List<QuestionStatement> = emptyList(),
    val distractorReasons: Map<String, String> = emptyMap(),
    val scoringRubric: String? = null
)
data class GeneratedTest(
    val testId: String, val contestId: String, val contestName: String,
    val profileVersion: String, val grade: Int, val category: String?,
    val stage: String?, val mode: String, val title: String,
    val durationMinutes: Int?, val scoringModel: String, val startPoints: Int,
    val maxPoints: Int, val generatedAt: String, val instructions: List<String>,
    val questions: List<Question>, val isDemoOffline: Boolean
)
