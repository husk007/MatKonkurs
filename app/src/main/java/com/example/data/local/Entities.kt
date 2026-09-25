package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "attempts")
data class AttemptEntity(
    @PrimaryKey val id: String,
    val studentName: String,
    val contestId: String,
    val contestName: String,
    val grade: Int,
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
    val evaluationsJson: String
)

@Entity(tableName = "skill_stats")
data class SkillStatEntity(
    @PrimaryKey val skillName: String,
    val attempts: Int = 0,
    val correct: Int = 0,
    val wrong: Int = 0,
    val lastAttemptTimestamp: Long = System.currentTimeMillis()
)
