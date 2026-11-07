package com.example.data.generator

import com.example.data.model.ContestType
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

/** Field report 2026-11-07: a build without google-services.json showed a misleading generic AI error. */
class FirebaseMissingGenerationTest {
    @After fun restore() { GenerationEnvironment.firebaseConfigured = true; GenerationEnvironment.clearFailure() }

    @Test fun `build without Firebase fails before any AI call with a specific message`() = runBlocking {
        GenerationEnvironment.firebaseConfigured = false
        try {
            GeminiExamService.generateExam(ContestType.KANGUR, 3, "quick", null, 6, null, emptyList()) { _, _, _ -> }
            fail("generation must not succeed without Firebase")
        } catch (expected: FirebaseNotConfiguredException) { }
        val message = GenerationEnvironment.failure.value ?: ""
        assertTrue(message, message.contains("nie ma konfiguracji Firebase"))
        assertTrue(message.contains("treningu offline"))
    }

    @Test fun `message for missing Firebase differs from the generic provider error`() {
        GenerationEnvironment.showFailure("firebase_missing")
        val missing = GenerationEnvironment.failure.value
        GenerationEnvironment.showFailure("provider")
        assertTrue(missing != GenerationEnvironment.failure.value)
        assertEquals(false, missing!!.contains("App Check"))
    }
}
