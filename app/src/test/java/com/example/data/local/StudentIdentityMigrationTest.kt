package com.example.data.local

import android.database.sqlite.SQLiteDatabase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class StudentIdentityMigrationTest {
    @Test fun nullableColumnKeepsLegacyAttemptWithoutInventingStudentId() {
        val db = SQLiteDatabase.create(null)
        try {
            db.execSQL("CREATE TABLE attempts (id TEXT NOT NULL PRIMARY KEY, studentName TEXT NOT NULL)")
            db.execSQL("INSERT INTO attempts (id, studentName) VALUES ('legacy-id', 'Zosia')")
            db.execSQL(ADD_STUDENT_ID_COLUMN_SQL)
            db.rawQuery("SELECT studentName, studentId FROM attempts WHERE id = 'legacy-id'", null).use {
                assertTrue(it.moveToFirst())
                assertEquals("Zosia", it.getString(0))
                assertTrue(it.isNull(1))
            }
            db.execSQL("UPDATE attempts SET studentId = 'student-a' WHERE id = 'legacy-id'")
            db.rawQuery("SELECT studentId FROM attempts WHERE id = 'legacy-id'", null).use {
                assertTrue(it.moveToFirst())
                assertEquals("student-a", it.getString(0))
            }
        } finally {
            db.close()
        }
    }
}
