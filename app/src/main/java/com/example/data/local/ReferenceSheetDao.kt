package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface ReferenceSheetDao {

    @Query("SELECT * FROM reference_sheets ORDER BY importedAt DESC")
    fun observeAll(): Flow<List<ReferenceSheetEntity>>

    @Query("SELECT * FROM reference_sheets WHERE contentHash = :contentHash LIMIT 1")
    suspend fun getByContentHash(contentHash: String): ReferenceSheetEntity?

    @Query("""
        SELECT * FROM reference_sheets
        WHERE isConfirmed = 1
          AND contestId = :contestId
          AND (',' || gradesCsv || ',') LIKE '%,' || CAST(:grade AS TEXT) || ',%'
          AND (
              :stage IS NULL OR :stage = '' OR
              stage IS NULL OR stage = '' OR
              LOWER(stage) = LOWER(:stage)
          )
        ORDER BY importedAt DESC
    """)
    suspend fun getForGeneration(
        contestId: String,
        grade: Int,
        stage: String?
    ): List<ReferenceSheetEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(sheet: ReferenceSheetEntity)

    @Query("""
        UPDATE reference_sheets
        SET contestId = :contestId,
            gradesCsv = :gradesCsv,
            stage = :stage,
            year = :year,
            isConfirmed = 1
        WHERE id = :id
    """)
    suspend fun confirmMetadata(
        id: String,
        contestId: String,
        gradesCsv: String,
        stage: String?,
        year: Int?
    )

    @Query("SELECT * FROM reference_sheets WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): ReferenceSheetEntity?

    @Query("""
        SELECT * FROM reference_sheets
        WHERE isConfirmed = 1
          AND sourceType != 'shared'
        ORDER BY importedAt ASC
    """)
    suspend fun getConfirmedLocalSheets(): List<ReferenceSheetEntity>

    @Query("SELECT COUNT(*) FROM reference_sheets WHERE sourceType = 'shared' AND isConfirmed = 1")
    suspend fun countSharedSheets(): Int

    @Query("DELETE FROM reference_sheets WHERE id = :id")
    suspend fun deleteById(id: String)
}
