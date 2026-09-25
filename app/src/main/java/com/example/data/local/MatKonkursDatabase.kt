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

        /**
         * Version 2 introduces contest/category-aware rankings, serialized tests in history,
         * and per-student/per-contest/per-grade skill statistics.
         *
         * An intermediate development build briefly used the new columns while still declaring
         * database version 1. The migration therefore first inspects the existing schema and
         * only rebuilds a table when it is actually the legacy variant.
         */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                fun hasColumn(table: String, column: String): Boolean {
                    db.query("PRAGMA table_info($table)").use { cursor ->
                        val nameIndex = cursor.getColumnIndex("name")
                        while (cursor.moveToNext()) {
                            if (nameIndex >= 0 && cursor.getString(nameIndex) == column) {
                                return true
                            }
                        }
                    }
                    return false
                }

                if (!hasColumn("attempts", "profileVersion") ||
                    !hasColumn("attempts", "testJson")
                ) {
                    db.execSQL(
                        """
                        CREATE TABLE attempts_new (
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
                        INSERT INTO attempts_new (
                            id, studentName, contestId, contestName, grade,
                            category, stage, profileVersion, mode, scoringModel,
                            startPoints, earnedPoints, totalPoints, maxPoints, percentage,
                            correctCount, wrongCount, skippedCount, totalQuestions,
                            durationSeconds, completedAt, isDemoOffline, evaluationsJson, testJson
                        )
                        SELECT
                            id, studentName, contestId, contestName, grade,
                            NULL, NULL, '4.0', mode, scoringModel,
                            startPoints, earnedPoints, totalPoints, maxPoints, percentage,
                            correctCount, wrongCount, skippedCount, totalQuestions,
                            durationSeconds, completedAt, isDemoOffline, evaluationsJson, ''
                        FROM attempts
                        """.trimIndent()
                    )
                    db.execSQL("DROP TABLE attempts")
                    db.execSQL("ALTER TABLE attempts_new RENAME TO attempts")
                }

                if (!hasColumn("skill_stats", "studentNameNormalized")) {
                    db.execSQL(
                        """
                        CREATE TABLE skill_stats_new (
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
                        INSERT INTO skill_stats_new (
                            studentNameNormalized, contestId, grade, skillName,
                            attempts, correct, wrong, skipped, lastAttemptTimestamp
                        )
                        SELECT
                            'legacy', 'all', 0, skillName,
                            attempts, correct, wrong, 0, lastAttemptTimestamp
                        FROM skill_stats
                        """.trimIndent()
                    )
                    db.execSQL("DROP TABLE skill_stats")
                    db.execSQL("ALTER TABLE skill_stats_new RENAME TO skill_stats")
                }
            }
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
