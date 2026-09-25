package com.example.data.local

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface AttemptDao {

    @Query("SELECT * FROM attempts ORDER BY completedAt DESC")
    fun getAllAttempts(): Flow<List<AttemptEntity>>

    @Query("SELECT * FROM attempts ORDER BY completedAt DESC LIMIT :limit")
    fun getRecentAttempts(limit: Int = 20): Flow<List<AttemptEntity>>

    @Query("SELECT * FROM attempts WHERE id = :id LIMIT 1")
    suspend fun getAttemptById(id: String): AttemptEntity?

    @Query("""
        SELECT * FROM attempts
        WHERE (:contestId IS NULL OR :contestId = '' OR contestId = :contestId)
          AND (:grade IS NULL OR :grade <= 0 OR grade = :grade)
          AND (:mode IS NULL OR :mode = '' OR :mode = 'all' OR mode = :mode)
          AND (:category IS NULL OR :category = '' OR category = :category)
          AND (:stage IS NULL OR :stage = '' OR stage = :stage)
          AND (:scoringModel IS NULL OR :scoringModel = '' OR scoringModel = :scoringModel)
          AND (:profileVersion IS NULL OR :profileVersion = '' OR profileVersion = :profileVersion)
          AND isDemoOffline = 0
        ORDER BY totalPoints DESC, percentage DESC, durationSeconds ASC
    """)
    fun getLeaderboard(
        contestId: String?,
        grade: Int?,
        mode: String?,
        category: String? = null,
        stage: String? = null,
        scoringModel: String? = null,
        profileVersion: String? = null
    ): Flow<List<AttemptEntity>>

    @Query("""
        SELECT COUNT(*) + 1 FROM attempts
        WHERE contestId = :contestId
          AND grade = :grade
          AND mode = :mode
          AND (:category IS NULL OR category = :category)
          AND (:stage IS NULL OR stage = :stage)
          AND scoringModel = :scoringModel
          AND profileVersion = :profileVersion
          AND isDemoOffline = 0
          AND (
              totalPoints > :points OR
              (totalPoints = :points AND percentage > :percentage) OR
              (totalPoints = :points AND percentage = :percentage AND durationSeconds < :durationSeconds)
          )
    """)
    suspend fun calculateRankPosition(
        contestId: String,
        grade: Int,
        mode: String,
        category: String?,
        stage: String?,
        scoringModel: String,
        profileVersion: String,
        points: Double,
        percentage: Double,
        durationSeconds: Long
    ): Int

    @Query("""
        SELECT COUNT(*) FROM attempts
        WHERE contestId = :contestId
          AND grade = :grade
          AND mode = :mode
          AND (:category IS NULL OR category = :category)
          AND (:stage IS NULL OR stage = :stage)
          AND scoringModel = :scoringModel
          AND profileVersion = :profileVersion
          AND isDemoOffline = 0
    """)
    suspend fun countParticipants(
        contestId: String,
        grade: Int,
        mode: String,
        category: String?,
        stage: String?,
        scoringModel: String,
        profileVersion: String
    ): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAttempt(attempt: AttemptEntity)

    @Query("DELETE FROM attempts WHERE id = :id")
    suspend fun deleteAttempt(id: String)

    @Query("DELETE FROM attempts")
    suspend fun clearAllAttempts()

    @Query("""
        SELECT * FROM skill_stats
        WHERE studentNameNormalized = :studentNameNormalized
          AND contestId = :contestId
          AND grade = :grade
        ORDER BY wrong DESC, attempts DESC
    """)
    fun getSkillStatsForContext(
        studentNameNormalized: String,
        contestId: String,
        grade: Int
    ): Flow<List<SkillStatEntity>>

    @Query("SELECT * FROM skill_stats ORDER BY wrong DESC")
    fun getAllSkillStats(): Flow<List<SkillStatEntity>>

    @Query("""
        SELECT * FROM skill_stats
        WHERE studentNameNormalized = :studentNameNormalized
          AND contestId = :contestId
          AND grade = :grade
          AND wrong > 0
        ORDER BY wrong DESC, attempts DESC
    """)
    suspend fun getWeakSkills(
        studentNameNormalized: String,
        contestId: String,
        grade: Int
    ): List<SkillStatEntity>

    @Query("""
        SELECT * FROM skill_stats
        WHERE studentNameNormalized = :studentNameNormalized
          AND contestId = :contestId
          AND grade = :grade
          AND skillName = :skill
        LIMIT 1
    """)
    suspend fun getSkillStat(
        studentNameNormalized: String,
        contestId: String,
        grade: Int,
        skill: String
    ): SkillStatEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSkillStat(skillStat: SkillStatEntity)
}
