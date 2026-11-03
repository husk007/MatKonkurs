package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "attempts")
data class AttemptEntity(
    @PrimaryKey val id: String,
    val studentName: String,
    val studentId: String? = null, // Linked only after explicit cloud selection; legacy rows are null.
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
    val isDemoOffline: Boolean,
    val evaluationsJson: String,
    val testJson: String = "" // Full GeneratedTest serialized to JSON
)

@Entity(
    tableName = "skill_stats",
    primaryKeys = ["studentNameNormalized", "contestId", "grade", "skillName"]
)
data class SkillStatEntity(
    val studentNameNormalized: String,
    val contestId: String,
    val grade: Int,
    val skillName: String,
    val attempts: Int = 0,
    val correct: Int = 0,
    val wrong: Int = 0,
    val skipped: Int = 0,
    val lastAttemptTimestamp: Long = System.currentTimeMillis()
)


@Entity(
    tableName = "reference_sheets",
    indices = [
        androidx.room.Index(value = ["contestId"]),
        androidx.room.Index(value = ["contentHash"], unique = true)
    ]
)
data class ReferenceSheetEntity(
    @PrimaryKey val id: String,
    val contentHash: String,
    val title: String,
    val sourceType: String,
    val sourceLabel: String,
    val sourceUrl: String? = null,
    val contestId: String? = null,
    val gradesCsv: String = "",
    val stage: String? = null,
    val year: Int? = null,
    val confidence: Double = 0.0,
    val isConfirmed: Boolean = false,
    val questionCount: Int? = null,
    val analysisJson: String,
    val generationProfile: String,
    val importedAt: Long = System.currentTimeMillis()
)
