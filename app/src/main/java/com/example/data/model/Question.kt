package com.example.data.model

import com.squareup.moshi.JsonClass

enum class QuestionType(val typeId: String) {
    SINGLE_CHOICE("single_choice"),
    MULTIPLE_CHOICE("multiple_choice"),
    TRUE_FALSE_STATEMENTS("true_false_statements"),
    NUMERIC("numeric"),
    SHORT_TEXT("short_text"),
    OPEN_REASONING("open_reasoning");

    companion object {
        fun fromId(id: String): QuestionType =
            entries.find { it.typeId.equals(id, ignoreCase = true) } ?: SINGLE_CHOICE
    }
}

@JsonClass(generateAdapter = true)
data class QuestionOption(
    val id: String, // "A", "B", "C", "D", "E"
    val text: String
)

@JsonClass(generateAdapter = true)
data class QuestionStatement(
    val id: String, // "a", "b", "c"
    val text: String
)

@JsonClass(generateAdapter = true)
data class OpenEvaluationResult(
    val awardedPoints: Double,
    val maxPoints: Double,
    val matchedCriteria: List<String> = emptyList(),
    val missingCriteria: List<String> = emptyList(),
    val feedbackForStudent: String = "",
    val needsHumanReview: Boolean = false
)

@JsonClass(generateAdapter = true)
data class Question(
    val id: String,
    val number: Int,
    val type: String, // "single_choice", "multiple_choice", "true_false_statements", "numeric", "short_text", "open_reasoning"
    val prompt: String,
    val options: List<QuestionOption> = emptyList(),
    val statements: List<QuestionStatement> = emptyList(),
    val points: Int,
    val difficulty: Int, // 1 to 5
    val skill: String,
    val subskills: List<String> = emptyList(),
    val visual: VisualSpec? = null,
    // Hidden until exam is submitted:
    val correctAnswer: String, // e.g. "B", "A,C", "a:T,b:N,c:T", "14"
    val fullSolution: String, // step by step
    val distractorReasons: Map<String, String> = emptyMap(),
    val scoringRubric: String? = null
) {
    fun toClientQuestion(): ClientQuestion {
        return ClientQuestion(
            id = id,
            number = number,
            type = type,
            prompt = prompt,
            options = options,
            statements = statements,
            points = points,
            difficulty = difficulty,
            skill = skill,
            visual = visual
        )
    }
}

/**
 * Sanitized question model safe for the active solving screen.
 * Contains no correct answers, solutions, or distractor hints.
 */
@JsonClass(generateAdapter = true)
data class ClientQuestion(
    val id: String,
    val number: Int,
    val type: String,
    val prompt: String,
    val options: List<QuestionOption> = emptyList(),
    val statements: List<QuestionStatement> = emptyList(),
    val points: Int,
    val difficulty: Int,
    val skill: String,
    val visual: VisualSpec? = null
)

@JsonClass(generateAdapter = true)
data class GeneratedTest(
    val testId: String,
    val contestId: String,
    val contestName: String,
    val profileVersion: String = "4.0",
    val grade: Int,
    val category: String? = null,
    val stage: String? = null,
    val mode: String, // "full", "quick", "practice", "mistake_training", "open_training"
    val title: String,
    val durationMinutes: Int?,
    val scoringModel: String, // "kangur", "alfik", "olimpus", "omj_test", "omj_open", "puchacz", "leon", "standard"
    val startPoints: Int,
    val maxPoints: Int,
    val generatedAt: String,
    val instructions: List<String> = emptyList(),
    val questions: List<Question> = emptyList(),
    val isDemoOffline: Boolean = false
) {
    val totalQuestions: Int get() = questions.size

    fun toClientTest(): ClientTest {
        return ClientTest(
            testId = testId,
            contestId = contestId,
            contestName = contestName,
            profileVersion = profileVersion,
            grade = grade,
            category = category,
            stage = stage,
            mode = mode,
            title = title,
            durationMinutes = durationMinutes,
            scoringModel = scoringModel,
            startPoints = startPoints,
            maxPoints = maxPoints,
            generatedAt = generatedAt,
            instructions = instructions,
            questions = questions.map { it.toClientQuestion() },
            isDemoOffline = isDemoOffline
        )
    }
}

@JsonClass(generateAdapter = true)
data class ClientTest(
    val testId: String,
    val contestId: String,
    val contestName: String,
    val profileVersion: String,
    val grade: Int,
    val category: String?,
    val stage: String?,
    val mode: String,
    val title: String,
    val durationMinutes: Int?,
    val scoringModel: String,
    val startPoints: Int,
    val maxPoints: Int,
    val generatedAt: String,
    val instructions: List<String>,
    val questions: List<ClientQuestion>,
    val isDemoOffline: Boolean
)
