package com.example.data.account

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class StudentAliasTest {
    @Test fun acceptsPolishAliasesAndNfc() {
        assertEquals("Zosia", validatedStudentAlias("  Zosia  "))
        assertEquals("Zósia", validatedStudentAlias("Zo\u0301sia"))
        assertEquals("😀", validatedStudentAlias("😀"))
    }

    @Test fun rejectsEmptyControlAndInvalidUtf16() {
        listOf(" ", "a".repeat(81), "Ewa\nAdam", "Ewa\u200B", "Ewa\u202E", "\uD800", "A\uDC00")
            .forEach { raw -> assertThrows(IllegalArgumentException::class.java) { validatedStudentAlias(raw) } }
    }

    @Test fun preNormalizationLimitCannotBeBypassed() {
        assertThrows(IllegalArgumentException::class.java) {
            validatedStudentAlias("a".repeat(79) + "o\u0301")
        }
    }
}
