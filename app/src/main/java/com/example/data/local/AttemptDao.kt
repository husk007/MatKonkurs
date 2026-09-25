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
        ORDER BY totalPoints DESC, percentage DESC, durationSeconds ASC
    """)
    fun getLeaderboard(contestId: String?, grade: Int?, mode: String?): Flow<List<AttemptEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAttempt(attempt: AttemptEntity)

    @Query("DELETE FROM attempts WHERE id = :id")
    suspend fun deleteAttempt(id: String)

    @Query("DELETE FROM attempts")
    suspend fun clearAllAttempts()

    // Skill statistics
    @Query("SELECT * FROM skill_stats ORDER BY wrong DESC")
    fun getAllSkillStats(): Flow<List<SkillStatEntity>>

    @Query("SELECT * FROM skill_stats WHERE wrong > 0 ORDER BY wrong DESC")
    suspend fun getWeakSkills(): List<SkillStatEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSkillStat(skillStat: SkillStatEntity)

    @Query("SELECT * FROM skill_stats WHERE skillName = :skill LIMIT 1")
    suspend fun getSkillStat(skill: String): SkillStatEntity?
}
