package com.example.data.model

import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class QuestionEvaluation(
    val question: Question,
    val studentAnswer: String?,
    val isCorrect: Boolean,
    val isSkipped: Boolean,
    val pointsAwarded: Double,
    val explanation: String,
    val distractorReason: String?,
    val skill: String,
    val openEvaluation: OpenEvaluationResult? = null
)

@JsonClass(generateAdapter = true)
data class TestResult(
    val testId: String,
    val studentName: String,
    val contestId: String,
    val contestName: String,
    val grade: Int,
    val category: String? = null,
    val stage: String? = null,
    val profileVersion: String = "4.0",
    val mode: String,
    val scoringModel: String,
    val startPoints: Int,
    val earnedPoints: Double,
    val totalPoints: Double,
    val maxPoints: Int,
    val percentage: Double,
    val correctCount: Int,
    val wrongCount: Int,
    val skippedCount: Int,
    val totalQuestions: Int,
    val durationSeconds: Long,
    val completedAt: String,
    val evaluations: List<QuestionEvaluation>,
    val isDemoOffline: Boolean = false,
    val rankingPosition: Int? = null,
    val totalRankParticipants: Int? = null
)
