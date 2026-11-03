package com.example.data.account

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class StudentAttemptIdentityTest {
    private val selected = SelectedStudentIdentity("student-a", "guardian-1", "Zosia")

    @Test fun onlyExplicitCurrentOwnersIdentityIsLinked() {
        assertEquals("student-a", cloudStudentIdForAttempt(selected, "guardian-1", "Zosia"))
        assertNull(cloudStudentIdForAttempt(null, "guardian-1", "Zosia"))
        assertNull(cloudStudentIdForAttempt(selected, null, "Zosia"))
        assertNull(cloudStudentIdForAttempt(selected, "guardian-2", "Zosia"))
        assertNull(cloudStudentIdForAttempt(selected, "guardian-1", "Ania"))
        assertNull(cloudStudentIdForAttempt(selected.copy(studentId = " "), "guardian-1", "Zosia"))
    }

    @Test fun identicalNicknamesNeverIdentifyTheStudent() {
        val other = SelectedStudentIdentity("student-b", "guardian-2", "Zosia")
        assertNull(cloudStudentIdForAttempt(other, "guardian-1", "Zosia"))
        assertEquals("student-b", cloudStudentIdForAttempt(other, "guardian-2", "Zosia"))
        assertEquals("student-a", cloudStudentIdForAttempt(selected, "guardian-1", "Zosia"))
    }
}
