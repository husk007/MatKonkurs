package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [AttemptEntity::class, SkillStatEntity::class],
    version = 2,
    exportSchema = false
)
abstract class MatKonkursDatabase : RoomDatabase() {

    abstract fun attemptDao(): AttemptDao

    companion object {
        @Volatile
        private var INSTANCE: MatKonkursDatabase? = null

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                migrateAttemptsIfNeeded(db)
                migrateSkillStatsIfNeeded(db)
            }
        }

        private fun migrateAttemptsIfNeeded(db: SupportSQLiteDatabase) {
            val columns = columnNames(db, "attempts")
            val currentColumns = setOf("category", "stage", "profileVersion", "testJson")
            if (columns.containsAll(currentColumns)) return

            db.execSQL("ALTER TABLE attempts RENAME TO attempts_legacy_v1")
            db.execSQL(
                """
                CREATE TABLE attempts (
                    id TEXT NOT NULL,
                    studentName TEXT NOT NULL,
                    contestId TEXT NOT NULL,
                    contestName TEXT NOT NULL,
                    grade INTEGER NOT NULL,
                    category TEXT,
                    stage TEXT,
                    profileVersion TEXT NOT NULL,
                    mode TEXT NOT NULL,
                    scoringModel TEXT NOT NULL,
                    startPoints INTEGER NOT NULL,
                    earnedPoints REAL NOT NULL,
                    totalPoints REAL NOT NULL,
                    maxPoints INTEGER NOT NULL,
                    percentage REAL NOT NULL,
                    correctCount INTEGER NOT NULL,
                    wrongCount INTEGER NOT NULL,
                    skippedCount INTEGER NOT NULL,
                    totalQuestions INTEGER NOT NULL,
                    durationSeconds INTEGER NOT NULL,
                    completedAt TEXT NOT NULL,
                    isDemoOffline INTEGER NOT NULL,
                    evaluationsJson TEXT NOT NULL,
                    testJson TEXT NOT NULL,
                    PRIMARY KEY(id)
                )
                """.trimIndent()
            )

            db.execSQL(
                """
                INSERT INTO attempts (
                    id, studentName, contestId, contestName, grade,
                    category, stage, profileVersion, mode, scoringModel,
                    startPoints, earnedPoints, totalPoints, maxPoints, percentage,
                    correctCount, wrongCount, skippedCount, totalQuestions,
                    durationSeconds, completedAt, isDemoOffline, evaluationsJson, testJson
                )
                SELECT
                    id, studentName, contestId, contestName, grade,
                    NULL, NULL, 'legacy-v1', mode, scoringModel,
                    startPoints, earnedPoints, totalPoints, maxPoints, percentage,
                    correctCount, wrongCount, skippedCount, totalQuestions,
                    durationSeconds, completedAt, isDemoOffline, evaluationsJson, ''
                FROM attempts_legacy_v1
                """.trimIndent()
            )
        }

        private fun migrateSkillStatsIfNeeded(db: SupportSQLiteDatabase) {
            val columns = columnNames(db, "skill_stats")
            val currentColumns = setOf(
                "studentNameNormalized", "contestId", "grade", "skillName",
                "attempts", "correct", "wrong", "skipped", "lastAttemptTimestamp"
            )
            if (columns.containsAll(currentColumns)) return

            db.execSQL("ALTER TABLE skill_stats RENAME TO skill_stats_legacy_v1")
            db.execSQL(
                """
                CREATE TABLE skill_stats (
                    studentNameNormalized TEXT NOT NULL,
                    contestId TEXT NOT NULL,
                    grade INTEGER NOT NULL,
                    skillName TEXT NOT NULL,
                    attempts INTEGER NOT NULL,
                    correct INTEGER NOT NULL,
                    wrong INTEGER NOT NULL,
                    skipped INTEGER NOT NULL,
                    lastAttemptTimestamp INTEGER NOT NULL,
                    PRIMARY KEY(studentNameNormalized, contestId, grade, skillName)
                )
                """.trimIndent()
            )

            db.execSQL(
                """
                INSERT INTO skill_stats (
                    studentNameNormalized, contestId, grade, skillName,
                    attempts, correct, wrong, skipped, lastAttemptTimestamp
                )
                SELECT
                    'legacy', '', 0, skillName,
                    attempts, correct, wrong, 0, lastAttemptTimestamp
                FROM skill_stats_legacy_v1
                """.trimIndent()
            )
        }

        private fun columnNames(db: SupportSQLiteDatabase, tableName: String): Set<String> {
            val result = mutableSetOf<String>()
            db.query("PRAGMA table_info(" + tableName + ")").use { cursor ->
                val nameIndex = cursor.getColumnIndex("name")
                while (cursor.moveToNext()) {
                    if (nameIndex >= 0) result += cursor.getString(nameIndex)
                }
            }
            return result
        }

        fun getDatabase(context: Context): MatKonkursDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    MatKonkursDatabase::class.java,
                    "matkonkurs_database"
                )
                    .addMigrations(MIGRATION_1_2)
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
