package com.example.data.generator

import java.net.URI
import java.util.UUID

/** WP-18A: strict, transport-neutral public projection. Never accepts source bytes or answers. */
object PrivateSourceImportProtocol {
    const val VERSION = "1.0"
    const val MAX_PDF_BYTES = 20 * 1024 * 1024
    const val UPLOAD_HEADERS_RANGE = "1,20971520"
    const val UPLOAD_HEADERS_CREATE_ONLY = "0"
    val fields = setOf("contestId", "editionId", "grade", "category", "stage", "documentType")
    private val contests = setOf("alfik", "kangur", "leon", "omj", "puchacz", "olimpus")
    private val documentTypes = setOf("test", "answer_key", "solution", "statistics", "instructions", "poster")
    private val stages = setOf("stage-1", "stage-2", "stage-3")
    private val sha = Regex("[0-9a-f]{64}")
    private val uuidV4 = Regex("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}")
    private val label = Regex("[A-Za-z0-9][A-Za-z0-9_.-]{0,63}")
    private val edition = Regex("20[0-9]{2}([-_]20[0-9]{2})?")

    data class Metadata(
        val contestId: String?, val editionId: String?, val grade: Int?,
        val category: String?, val stage: String?, val documentType: String?
    ) {
        fun toWire(): Map<String, Any?> = mapOf(
            "contestId" to contestId, "editionId" to editionId, "grade" to grade,
            "category" to category, "stage" to stage, "documentType" to documentType
        )
        fun complete(): Boolean = contestId != null && editionId != null && grade != null &&
            documentType != null && (contestId !in setOf("omj", "puchacz") || stage != null)
    }

    data class Draft(
        val sourceSha256: String, val status: String, val candidate: Metadata,
        val confidence: Map<String, Double>, val reviewFields: List<String>,
        val confirmedMetadata: Metadata?
    )

    data class UploadTicket(val uploadId: String, val url: String, val expiresAtMs: Long)

    fun requireHttpsSourceUrl(input: String): String {
        require(input.length in 10..2048 && input == input.trim()) { "Invalid HTTPS URL" }
        val parsed = runCatching { URI(input) }.getOrNull()
        require(parsed?.scheme == "https" && !parsed.host.isNullOrBlank() &&
            parsed.rawUserInfo == null && parsed.rawFragment == null && parsed.port in -1..65535) {
            "Invalid HTTPS URL"
        }
        return input
    }

    fun requirePdf(bytes: ByteArray): ByteArray {
        require(bytes.size in 5..MAX_PDF_BYTES && bytes.take(5) == "%PDF-".toByteArray().toList()) {
            "Invalid PDF"
        }
        return bytes
    }

    private fun exact(raw: Any?, keys: Set<String>): Map<*, *>? {
        val obj = raw as? Map<*, *> ?: return null
        return obj.takeIf { it.keys == keys }
    }

    private fun valid(field: String, value: Any?): Boolean = when (field) {
        "contestId" -> value == null || value in contests
        "editionId" -> value == null || (value is String && edition.matches(value))
        "grade" -> value == null || (value is Number && value.toDouble().isFinite() &&
            value.toDouble() in 1.0..8.0 && value.toDouble() % 1.0 == 0.0)
        "category" -> value == null || (value is String && label.matches(value))
        "stage" -> value == null || value in stages
        "documentType" -> value == null || value in documentTypes
        else -> false
    }

    fun parseMetadata(raw: Any?): Metadata? {
        val m = exact(raw, fields) ?: return null
        if (fields.any { !valid(it, m[it]) }) return null
        val grade = (m["grade"] as? Number)?.toInt()
        return Metadata(m["contestId"] as? String, m["editionId"] as? String, grade,
            m["category"] as? String, m["stage"] as? String, m["documentType"] as? String)
    }

    fun reviewMetadata(form: Map<String, String>): Metadata {
        require(form.keys == fields) { "Incomplete metadata" }
        val values = form.mapValues { (k, v) ->
            val trimmed = v.trim().ifEmpty { null }
            if (k == "grade") trimmed?.toIntOrNull() ?: (if (trimmed == null) null else -1) else trimmed
        }
        return requireNotNull(parseMetadata(values)).also { require(it.complete()) { "Missing required metadata" } }
    }

    fun parseDraft(raw: Any?): Draft? {
        val fieldsTop = setOf("schemaVersion", "sourceSha256", "status", "candidate", "confidence",
            "reviewFields", "confirmedMetadata", "publishReady")
        val m = exact(raw, fieldsTop) ?: return null
        if (m["schemaVersion"] != VERSION || m["publishReady"] != false ||
            (m["sourceSha256"] as? String)?.let(sha::matches) != true ||
            m["status"] !in setOf("confirmed", "needs_confirmation")) return null
        val candidate = parseMetadata(m["candidate"]) ?: return null
        val confidence = exact(m["confidence"], fields) ?: return null
        if (confidence.values.any { it !is Number || !it.toDouble().isFinite() || it.toDouble() !in 0.0..1.0 }) return null
        val review = m["reviewFields"] as? List<*> ?: return null
        if (review.size > fields.size || review.any { it !in fields } || review.distinct().size != review.size) return null
        val confirmed = if (m["status"] == "confirmed") parseMetadata(m["confirmedMetadata"]) ?: return null
                        else { if (m["confirmedMetadata"] != null) return null; null }
        return Draft(m["sourceSha256"] as String, m["status"] as String, candidate,
            confidence.mapKeys { it.key as String }.mapValues { (it.value as Number).toDouble() },
            review.map { it as String }, confirmed)
    }

    fun parseUploadTicket(raw: Any?, nowMs: Long): UploadTicket? {
        val m = exact(raw, setOf("schemaVersion", "status", "uploadId", "uploadUrl", "method", "headers", "expiresAtMs")) ?: return null
        if (m["schemaVersion"] != VERSION || m["status"] != "issued" || m["method"] != "PUT" ||
            !(m["uploadId"] is String && uuidV4.matches(m["uploadId"] as String) &&
                runCatching { UUID.fromString(m["uploadId"] as String).version() == 4 }.getOrDefault(false))) return null
        val expiryValue = m["expiresAtMs"] as? Number ?: return null
        if (!expiryValue.toDouble().isFinite() || expiryValue.toDouble() % 1.0 != 0.0) return null
        val expires = expiryValue.toLong()
        if (expires <= nowMs || expires > nowMs + 600_000L) return null
        val headers = exact(m["headers"], setOf("content-type", "x-goog-content-length-range", "x-goog-if-generation-match")) ?: return null
        if (headers["content-type"] != "application/pdf" || headers["x-goog-content-length-range"] != UPLOAD_HEADERS_RANGE ||
            headers["x-goog-if-generation-match"] != UPLOAD_HEADERS_CREATE_ONLY) return null
        val url = m["uploadUrl"] as? String ?: return null
        val parsed = runCatching { URI(url) }.getOrNull() ?: return null
        val host = parsed.host?.lowercase() ?: return null
        if (parsed.scheme != "https" || parsed.rawUserInfo != null || parsed.rawFragment != null ||
            !(host == "storage.googleapis.com" || host.endsWith(".storage.googleapis.com"))) return null
        return UploadTicket(m["uploadId"] as String, url, expires)
    }
}
