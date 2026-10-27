package com.example.data.generator

import com.example.data.local.ReferenceSheetEntity
import com.example.data.model.ContestType
import com.google.android.gms.tasks.Tasks
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Source
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

/**
 * Shared, privacy-safe reference library stored in Cloud Firestore.
 *
 * Firestore contains only derived statistical profiles and contest metadata.
 * PDFs, local filenames, source URLs, student data and attempt history never leave
 * the device through this service.
 */
object SharedReferenceLibraryService {

    const val COLLECTION_NAME = "reference_library_v1"
    const val SOURCE_TYPE_SHARED = "shared"
    const val SHARED_SOURCE_LABEL = "Wspólna baza MatKonkurs"
    const val SCHEMA_VERSION = 1

    private const val REQUEST_TIMEOUT_SECONDS = 20L
    private const val MAX_ANALYSIS_JSON_CHARS = 100_000
    private const val MAX_GENERATION_PROFILE_CHARS = 12_000

    private val hashRegex = Regex("^[0-9a-f]{64}$")

    // Old Room rows may contain pre-whitelist model output or edited JSON.
    // Never trust either cached JSON string as a publication-ready payload.
    private fun normalizedAnalysis(sheet: ReferenceSheetEntity): ImportedReferenceAnalysis? =
        runCatching { ReferenceArchiveService.parseAnalysis(sheet.analysisJson) }
            .getOrNull()
            ?.takeIf {
                it.analysisJson.length <= MAX_ANALYSIS_JSON_CHARS &&
                    it.generationProfile.length <= MAX_GENERATION_PROFILE_CHARS
            }

    private val firestore: FirebaseFirestore
        get() = FirebaseFirestore.getInstance()

    fun isShareable(sheet: ReferenceSheetEntity): Boolean {
        if (!sheet.isConfirmed) return false
        if (!hashRegex.matches(sheet.contentHash)) return false

        val contest = sheet.contestId?.let { id ->
            ContestType.entries.firstOrNull { it.id == id && it != ContestType.CUSTOM }
        } ?: return false

        val grades = ReferenceArchiveService.decodeGrades(sheet.gradesCsv)
        if (grades.isEmpty() || grades.any { it !in contest.grades }) return false

        val stageValid = when (contest) {
            ContestType.PUCHACZ ->
                sheet.stage in setOf("Etap 1", "Etap 2", "Etap 3 (Finał)")
            ContestType.OMJ ->
                sheet.stage in setOf("Test OMJ", "Zadania otwarte")
            else -> true
        }
        if (!stageValid) return false

        if (sheet.title.isBlank() || sheet.title.length > 180) return false
        if (sheet.analysisJson.isBlank() || sheet.analysisJson.length > MAX_ANALYSIS_JSON_CHARS) return false
        if (sheet.generationProfile.length > MAX_GENERATION_PROFILE_CHARS) return false
        if (sheet.confidence !in 0.0..1.0) return false
        return normalizedAnalysis(sheet) != null
    }

    /**
     * Publishes a confirmed profile once. Documents are keyed by PDF SHA-256 and
     * are intentionally immutable from mobile clients after creation.
     *
     * @return true when the document exists in the shared library after this call.
     */
    suspend fun publish(sheet: ReferenceSheetEntity): Boolean = withContext(Dispatchers.IO) {
        if (!isShareable(sheet)) return@withContext false

        val document = firestore
            .collection(COLLECTION_NAME)
            .document(sheet.contentHash)

        val existing = Tasks.await(
            document.get(),
            REQUEST_TIMEOUT_SECONDS,
            TimeUnit.SECONDS
        )
        if (existing.exists()) return@withContext true

        val payload = toFirestorePayload(sheet)

        try {
            Tasks.await(
                document.set(payload),
                REQUEST_TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )
            true
        } catch (firstFailure: Exception) {
            // Two devices can publish the same PDF at the same time. With create-only
            // Firestore rules one write may lose the race; treat an existing document
            // as success instead of overwriting it.
            val afterRace = runCatching {
                Tasks.await(
                    document.get(),
                    REQUEST_TIMEOUT_SECONDS,
                    TimeUnit.SECONDS
                )
            }.getOrNull()

            if (afterRace?.exists() == true) {
                true
            } else {
                throw firstFailure
            }
        }
    }

    data class DownloadResult(
        val sheets: List<ReferenceSheetEntity>,
        val remoteDocumentCount: Int
    ) {
        val rejectedDocumentCount: Int get() = remoteDocumentCount - sheets.size
    }

    /**
     * SERVER is deliberate: a cached empty query must not be reported as a
     * successful cloud synchronization when the network or App Check fails.
     * Invalid remote profiles are counted, not silently reported as an empty cloud.
     */
    suspend fun downloadSharedLibraryWithStatus(): DownloadResult = withContext(Dispatchers.IO) {
        val snapshot = Tasks.await(
            firestore.collection(COLLECTION_NAME).get(Source.SERVER),
            REQUEST_TIMEOUT_SECONDS,
            TimeUnit.SECONDS
        )
        DownloadResult(
            sheets = snapshot.documents.mapNotNull { document ->
                fromFirestorePayload(document.id, document.data.orEmpty())
            },
            remoteDocumentCount = snapshot.size()
        )
    }

    suspend fun downloadSharedLibrary(): List<ReferenceSheetEntity> =
        downloadSharedLibraryWithStatus().sheets

    suspend fun downloadSharedProfile(contentHash: String): ReferenceSheetEntity? =
        withContext(Dispatchers.IO) {
            if (!hashRegex.matches(contentHash)) return@withContext null

            val document = Tasks.await(
                firestore.collection(COLLECTION_NAME).document(contentHash).get(),
                REQUEST_TIMEOUT_SECONDS,
                TimeUnit.SECONDS
            )
            if (!document.exists()) return@withContext null
            fromFirestorePayload(document.id, document.data.orEmpty())
        }

    fun asSharedLocalCache(sheet: ReferenceSheetEntity): ReferenceSheetEntity =
        sheet.copy(
            sourceType = SOURCE_TYPE_SHARED,
            sourceLabel = SHARED_SOURCE_LABEL,
            sourceUrl = null,
            isConfirmed = true
        )

    internal fun toFirestorePayload(
        sheet: ReferenceSheetEntity,
        publishedAt: Long = System.currentTimeMillis()
    ): Map<String, Any> {
        require(isShareable(sheet)) { "Arkusz nie spełnia wymagań wspólnej biblioteki." }
        val normalized = requireNotNull(normalizedAnalysis(sheet)) {
            "Nie można opublikować niezweryfikowanej struktury analizy."
        }

        val payload = linkedMapOf<String, Any>(
            "schemaVersion" to SCHEMA_VERSION,
            "contentHash" to sheet.contentHash,
            "title" to sheet.title.trim(),
            "contestId" to requireNotNull(sheet.contestId),
            "gradesCsv" to ReferenceArchiveService.encodeGrades(
                ReferenceArchiveService.decodeGrades(sheet.gradesCsv)
            ),
            "confidence" to sheet.confidence,
            "isConfirmed" to true,
            "analysisJson" to normalized.analysisJson,
            "generationProfile" to normalized.generationProfile,
            "publishedAt" to publishedAt
        )

        sheet.stage?.trim()?.takeIf { it.isNotBlank() }?.take(100)?.let { payload["stage"] = it }
        sheet.year?.takeIf { it in 1990..2100 }?.let { payload["year"] = it }
        sheet.questionCount?.takeIf { it in 1..100 }?.let { payload["questionCount"] = it }

        return payload
    }

    internal fun fromFirestorePayload(
        documentId: String,
        data: Map<String, Any?>
    ): ReferenceSheetEntity? {
        if (!hashRegex.matches(documentId)) return null
        if ((data["schemaVersion"] as? Number)?.toInt() != SCHEMA_VERSION) return null

        val contentHash = (data["contentHash"] as? String)
            ?.lowercase()
            ?.takeIf { it == documentId && hashRegex.matches(it) }
            ?: return null

        val title = (data["title"] as? String)
            ?.trim()
            ?.takeIf { it.isNotBlank() }
            ?.take(180)
            ?: return null

        val contestId = (data["contestId"] as? String)
            ?.lowercase()
            ?.takeIf { id ->
                ContestType.entries.any { it.id == id && it != ContestType.CUSTOM }
            }
            ?: return null
        val contest = ContestType.entries.first { it.id == contestId }

        val gradesCsv = (data["gradesCsv"] as? String).orEmpty()
        val grades = ReferenceArchiveService.decodeGrades(gradesCsv)
        if (grades.isEmpty() || grades.any { it !in contest.grades }) return null
        val normalizedGrades = ReferenceArchiveService.encodeGrades(grades)

        val stage = (data["stage"] as? String)
            ?.trim()
            ?.takeIf { it.isNotBlank() }
            ?.take(100)
        when (contest) {
            ContestType.PUCHACZ ->
                if (stage !in setOf("Etap 1", "Etap 2", "Etap 3 (Finał)")) return null
            ContestType.OMJ ->
                if (stage !in setOf("Test OMJ", "Zadania otwarte")) return null
            else -> Unit
        }

        val year = (data["year"] as? Number)
            ?.toInt()
            ?.takeIf { it in 1990..2100 }
        val confidence = (data["confidence"] as? Number)
            ?.toDouble()
            ?.takeIf { it in 0.0..1.0 }
            ?: return null
        val questionCount = (data["questionCount"] as? Number)
            ?.toInt()
            ?.takeIf { it in 1..100 }

        val rawAnalysis = (data["analysisJson"] as? String)
            ?.takeIf { it.isNotBlank() && it.length <= MAX_ANALYSIS_JSON_CHARS }
            ?: return null

        // Re-run the whitelist parser for data received from the network.
        val sanitized = runCatching {
            ReferenceArchiveService.parseAnalysis(rawAnalysis)
        }.getOrNull() ?: return null

        val generationProfile = sanitized.generationProfile
            .take(MAX_GENERATION_PROFILE_CHARS)

        val publishedAt = (data["publishedAt"] as? Number)
            ?.toLong()
            ?.takeIf { it > 0L }
            ?: 0L

        return ReferenceSheetEntity(
            id = "shared-$contentHash",
            contentHash = contentHash,
            title = title,
            sourceType = SOURCE_TYPE_SHARED,
            sourceLabel = SHARED_SOURCE_LABEL,
            sourceUrl = null,
            contestId = contestId,
            gradesCsv = normalizedGrades,
            stage = stage,
            year = year,
            confidence = confidence,
            isConfirmed = true,
            questionCount = questionCount,
            analysisJson = sanitized.analysisJson,
            generationProfile = generationProfile,
            importedAt = publishedAt
        )
    }
}
