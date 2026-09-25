package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [AttemptEntity::class, SkillStatEntity::class],
    version = 1,
    exportSchema = false
)
abstract class MatKonkursDatabase : RoomDatabase() {

    abstract fun attemptDao(): AttemptDao

    companion object {
        @Volatile
        private var INSTANCE: MatKonkursDatabase? = null

        fun getDatabase(context: Context): MatKonkursDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    MatKonkursDatabase::class.java,
                    "matkonkurs_database"
                ).fallbackToDestructiveMigration().build()
                INSTANCE = instance
                instance
            }
        }
    }
}
