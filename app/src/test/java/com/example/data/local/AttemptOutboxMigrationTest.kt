package com.example.data.local

import android.database.sqlite.SQLiteDatabase
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

/** SQL migration smoke tests; Room's full schema validation still needs Gradle. */
@RunWith(RobolectricTestRunner::class)
class AttemptOutboxMigrationTest {
    @Test fun v4ToV5KeepsAllHistoryAndStartsWithEmptyOutbox() {
        val db = SQLiteDatabase.create(null)
        try {
            db.execSQL("PRAGMA foreign_keys = ON")
            db.execSQL("CREATE TABLE attempts (id TEXT NOT NULL PRIMARY KEY, studentName TEXT NOT NULL, studentId TEXT)")
            db.execSQL("INSERT INTO attempts VALUES ('old-attempt', 'Jola', NULL)")
            db.execSQL("INSERT INTO attempts VALUES ('new-attempt', 'Ola', 'student-a')")
            db.execSQL(CREATE_ATTEMPT_SYNC_OUTBOX_TABLE_SQL)
            db.execSQL(CREATE_ATTEMPT_SYNC_OUTBOX_INDEX_SQL)
            db.rawQuery("SELECT COUNT(*) FROM attempts", null).use {
                assertTrue(it.moveToFirst())
                assertEquals(2, it.getInt(0))
            }
            db.rawQuery("SELECT COUNT(*) FROM attempt_sync_outbox", null).use {
                assertTrue(it.moveToFirst())
                assertEquals(0, it.getInt(0))
            }
            db.execSQL("INSERT INTO attempt_sync_outbox VALUES ('new-attempt', 'owner-a', 'student-a', 7)")
            db.execSQL("INSERT OR IGNORE INTO attempt_sync_outbox VALUES ('new-attempt', 'owner-b', 'student-b', 8)")
            db.rawQuery("SELECT ownerUserId FROM attempt_sync_outbox", null).use {
                assertTrue(it.moveToFirst())
                assertEquals("owner-a", it.getString(0))
                assertFalse(it.moveToNext())
            }
            db.execSQL("DELETE FROM attempts WHERE id = 'new-attempt'")
            db.rawQuery("SELECT COUNT(*) FROM attempt_sync_outbox", null).use {
                assertTrue(it.moveToFirst())
                assertEquals(0, it.getInt(0))
            }
            db.rawQuery("SELECT studentId FROM attempts WHERE id='old-attempt'", null).use {
                assertTrue(it.moveToFirst())
                assertTrue(it.isNull(0))
            }
        } finally { db.close() }
    }
}
