package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test
import java.util.UUID

class PrivateSourceImportProtocolTest {
    private val p = PrivateSourceImportProtocol
    private fun candidate(): Map<String, Any?> = mapOf(
        "contestId" to "kangur", "editionId" to "2026", "grade" to 3,
        "category" to "zuch", "stage" to null, "documentType" to "test"
    )
    private fun draft(): Map<String, Any?> = mapOf(
        "schemaVersion" to "1.0", "sourceSha256" to "a".repeat(64),
        "status" to "needs_confirmation", "candidate" to candidate(),
        "confidence" to p.fields.associateWith { 0.75 }, "reviewFields" to listOf("stage"),
        "confirmedMetadata" to null, "publishReady" to false
    )

    @Test fun publicProjectionRejectsPrivateFieldsAndMalformedReview() {
        assertNotNull(p.parseDraft(draft()))
        assertNotNull(p.parseDraft(draft() + ("candidate" to candidate() + ("grade" to 3.0))))
        assertNull(p.parseDraft(draft() + ("solution" to "private")))
        assertNull(p.parseDraft(draft() + ("candidate" to candidate() + ("correctAnswer" to "private"))))
        assertNull(p.parseDraft(draft() + ("confidence" to p.fields.associateWith { Double.NaN })))
        assertNull(p.parseDraft(draft() + ("reviewFields" to listOf("stage", "stage"))))
        assertNull(p.parseDraft(draft() + ("status" to "confirmed")))
    }

    @Test fun editedMetadataRequiresValidContestEditionGradeAndStage() {
        val input = mapOf("contestId" to "omj", "editionId" to "2026", "grade" to "5",
            "category" to "", "stage" to "stage-1", "documentType" to "test")
        assertTrue(p.reviewMetadata(input).complete())
        assertTrue(runCatching { p.reviewMetadata(input + ("stage" to "")) }.isFailure)
        assertTrue(runCatching { p.reviewMetadata(input + ("grade" to "-1")) }.isFailure)
        assertTrue(runCatching { p.reviewMetadata(input + ("editionId" to "unknown")) }.isFailure)
    }

    @Test fun httpsAndPdfBoundariesAreStrict() {
        assertEquals("https://example.org/p.pdf", p.requireHttpsSourceUrl("https://example.org/p.pdf"))
        assertTrue(runCatching { p.requireHttpsSourceUrl("http://example.org/p.pdf") }.isFailure)
        assertTrue(runCatching { p.requireHttpsSourceUrl("https://a:b@example.org/p.pdf") }.isFailure)
        assertTrue(runCatching { p.requireHttpsSourceUrl("https://example.org/p.pdf#fragment") }.isFailure)
        assertEquals(6, p.requirePdf("%PDF-x".toByteArray()).size)
        assertTrue(runCatching { p.requirePdf("not-a-pdf".toByteArray()) }.isFailure)
    }

    @Test fun signedTicketIsRestrictedToGoogleStorageWithoutRedirects() {
        val ticket = mapOf("schemaVersion" to "1.0", "status" to "issued",
            "uploadId" to UUID.randomUUID().toString(), "method" to "PUT",
            "uploadUrl" to "https://storage.googleapis.com/bucket/file?X-Goog-Signature=1",
            "headers" to mapOf("content-type" to "application/pdf", "x-goog-content-length-range" to "1,20971520",
                "x-goog-if-generation-match" to "0"),
            "expiresAtMs" to 590_000L)
        assertNotNull(p.parseUploadTicket(ticket, 0L))
        assertNull(p.parseUploadTicket(ticket + ("uploadId" to "1234-0000-4000-8000-000000000000"), 0L))
        assertNull(p.parseUploadTicket(ticket + ("uploadUrl" to "https://storage.googleapis.com.evil.test/f"), 0L))
        assertNull(p.parseUploadTicket(ticket + ("expiresAtMs" to 0L), 0L))
        assertNull(p.parseUploadTicket(ticket + ("headers" to mapOf("content-type" to "application/pdf")), 0L))
        val headers = ticket["headers"] as Map<String, String>
        assertNull(p.parseUploadTicket(ticket + ("headers" to (headers - "x-goog-if-generation-match")), 0L))
        assertNull(p.parseUploadTicket(ticket + ("headers" to (headers + ("x-goog-if-generation-match" to "1"))), 0L))
    }
}
