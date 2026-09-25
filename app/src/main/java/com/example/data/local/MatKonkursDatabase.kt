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
         * The migration is deliberately defensive because an intermediate development build
         * briefly shipped the new schema while still declaring database version 1.
         */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                fun hasColumn(table: String, column: String): Boolean {
                    db.query("PRAGMA table_info(`$table`)").use { cursor ->
                        val nameIndex = cursor.getColumnIndex("name")
                        while (cursor.moveToNext()) {
                            if (nameIndex >= 0 && cursor.getString(nameIndex) == column) return true
                        }
                    }
                    return false
                }

                if (!hasColumn("attempts", "category")) {
                    db.execSQL("ALTER TABLE attempts ADD COLUMN category TEXT")
                }
                if (!hasColumn("attempts", "stage")) {
                    db.execSQL("ALTER TABLE attempts ADD COLUMN stage TEXT")
                }
                if (!hasColumn("attempts", "profileVersion")) {
                    db.execSQL("ALTER TABLE attempts ADD COLUMN profileVersion TEXT NOT NULL DEFAULT '4.0'")
                }
                if (!hasColumn("attempts", "testJson")) {
                    db.execSQL("ALTER TABLE attempts ADD COLUMN testJson TEXT NOT NULL DEFAULT ''")
                }

                if (!hasColumn("skill_stats", "studentNameNormalized")) {
                    db.execSQL(
                        """
                        CREATE TABLE IF NOT EXISTS skill_stats_new (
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
                        INSERT OR REPLACE INTO skill_stats_new (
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
