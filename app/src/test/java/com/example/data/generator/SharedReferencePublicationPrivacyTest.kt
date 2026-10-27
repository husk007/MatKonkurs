package com.example.data.generator

import com.example.data.local.ReferenceSheetEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class SharedReferencePublicationPrivacyTest {
    private fun sheet(analysisJson: String, generationProfile: String = "{}") =
        ReferenceSheetEntity(
            id = "local-reference",
            contentHash = "a".repeat(64),
            title = "Próbny arkusz",
            sourceType = "file",
            sourceLabel = "Prywatny plik",
            contestId = "kangur",
            gradesCsv = "3",
            confidence = 0.9,
            isConfirmed = true,
            analysisJson = analysisJson,
            generationProfile = generationProfile
        )

    @Test
    fun publishRebuildsBothJsonFieldsFromWhitelistedAnalysis() {
        val raw = """
            {
              "title": "Arkusz treningowy",
              "contestId": "kangur",
              "grades": [3],
              "sourceUrl": "PRIVATE_SOURCE_URL",
              "correctAnswer": "PRIVATE_ANSWER",
              "profile": {
                "formatSummary": "Opis struktury",
                "sourcePath": "PRIVATE_SOURCE_PATH",
                "questionPatterns": [
                  {"number": 1, "skill": "liczenie", "mechanism": "dodawanie",
                   "question": "PRIVATE_ORIGINAL_QUESTION", "correctAnswer": "PRIVATE_KEY"}
                ]
              }
            }
        """.trimIndent()
        val original = sheet(raw, """{"privateAnswerKey":"PRIVATE_GENERATION_KEY"}""")
        assertTrue(SharedReferenceLibraryService.isShareable(original))

        val payload = SharedReferenceLibraryService.toFirestorePayload(original, 1_700_000_000_000L)
        val normalized = ReferenceArchiveService.parseAnalysis(raw)
        assertEquals(normalized.analysisJson, payload["analysisJson"])
        assertEquals(normalized.generationProfile, payload["generationProfile"])
        assertEquals("kangur", payload["contestId"])

        val publishedJson = (payload["analysisJson"] as String) +
            (payload["generationProfile"] as String)
        assertFalse(publishedJson.contains("PRIVATE_"))
        assertTrue(publishedJson.contains("Opis struktury"))
    }

    @Test
    fun invalidCachedAnalysisCannotBePublished() {
        val invalid = sheet("{not valid JSON")
        assertFalse(SharedReferenceLibraryService.isShareable(invalid))
        try {
            SharedReferenceLibraryService.toFirestorePayload(invalid, 1_700_000_000_000L)
            fail("Malformed cached analysis must not be uploaded")
        } catch (_: IllegalArgumentException) {
            // The existing fail-closed publication contract is preserved.
        }
    }

    @Test
    fun manuallyConfirmedContestAndGradesRemainAuthoritative() {
        // A parent may correct misidentified metadata without re-running AI.
        val raw = """{"contestId":"leon","grades":[4],"profile":{"formatSummary":"liczby"}}"""
        val confirmed = sheet(raw)
        assertTrue(SharedReferenceLibraryService.isShareable(confirmed))
        val payload = SharedReferenceLibraryService.toFirestorePayload(confirmed, 1_700_000_000_000L)
        assertEquals("kangur", payload["contestId"])
        assertEquals("3", payload["gradesCsv"])
    }
}
