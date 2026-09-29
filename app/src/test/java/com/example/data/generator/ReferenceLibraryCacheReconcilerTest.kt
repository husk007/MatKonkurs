package com.example.data.generator

import com.example.data.local.ReferenceSheetEntity
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ReferenceLibraryCacheReconcilerTest {
    private val hash = "a".repeat(64)

    private fun sheet(id: String, title: String, sourceType: String) = ReferenceSheetEntity(
        id = id,
        contentHash = hash,
        title = title,
        sourceType = sourceType,
        sourceLabel = title,
        contestId = "kangur",
        gradesCsv = "3",
        confidence = 0.9,
        isConfirmed = true,
        analysisJson = "{}",
        generationProfile = "{}"
    )

    @Test
    fun offlineProfileBecomesCanonicalAfterReconnect() = runTest {
        val local = mutableMapOf(hash to sheet("local-id", "Local", "file"))
        val remote = sheet("shared-$hash", "Canonical", "shared")
        ReferenceLibraryCacheReconciler.reconcile(
            remoteSheets = listOf(remote),
            findLocal = { local[it] },
            save = { local[it.contentHash] = it }
        )
        assertEquals("local-id", local[hash]?.id)
        assertEquals("Canonical", local[hash]?.title)
        assertEquals("shared", local[hash]?.sourceType)
    }

    @Test
    fun offlineCacheSurvivesAnEmptyRemoteResultAndNewRecordIsAdded() = runTest {
        val local = mutableMapOf(hash to sheet("cached", "Cached", "shared"))
        ReferenceLibraryCacheReconciler.reconcile(emptyList(), { local[it] }, { local[it.contentHash] = it })
        assertEquals("Cached", local[hash]?.title)

        val newHash = "b".repeat(64)
        val newRemote = sheet("shared-$newHash", "New", "shared").copy(contentHash = newHash)
        ReferenceLibraryCacheReconciler.reconcile(listOf(newRemote), { local[it] }, { local[it.contentHash] = it })
        assertEquals("shared-$newHash", local[newHash]?.id)
        assertNull(local["c".repeat(64)])
    }
}
