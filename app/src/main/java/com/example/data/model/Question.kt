package com.example.data.model

import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class QuestionOption(
    val id: String, // "A", "B", "C", "D", "E"
    val text: String
)

@JsonClass(generateAdapter = true)
data class Question(
    val id: String,
    val number: Int,
    val type: String, // "single_choice", "multiple_choice", "numeric", "short_text", "open_reasoning"
    val prompt: String,
    val options: List<QuestionOption> = emptyList(),
    val points: Int,
    val difficulty: Int, // 1 to 5
    val skill: String,
    val subskills: List<String> = emptyList(),
    val visual: VisualSpec? = null,
    // Hidden until exam is submitted:
    val correctAnswer: String, // e.g. "B" or "14" or "A,C"
    val fullSolution: String, // step by step
    val distractorReasons: Map<String, String> = emptyMap(), // "A" -> "Dodano zamiast pomnożyć"
    val scoringRubric: String? = null
) {
    fun toClientQuestion(): ClientQuestion {
        return ClientQuestion(
            id = id,
            number = number,
            type = type,
            prompt = prompt,
            options = options,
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
    val profileVersion: String = "1.0",
    val grade: Int,
    val category: String? = null,
    val stage: String? = null,
    val mode: String, // "full", "quick", "mistake_training", "open_training"
    val title: String,
    val durationMinutes: Int?,
    val scoringModel: String, // "kangur", "alfik", "standard", "leon", "puchacz", "omj"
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
