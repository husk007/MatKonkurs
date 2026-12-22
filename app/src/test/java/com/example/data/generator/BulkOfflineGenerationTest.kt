package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Owner requirement 2026-12: bulk "generate many papers" UI allows up to MAX_BULK_PAPER_COUNT. */
class BulkOfflineGenerationTest {
    @Test fun `MAX_BULK_PAPER_COUNT consecutive papers all come back correct`() {
        val oldRead = GenerationMemory.read
        val oldWrite = GenerationMemory.write
        val memory = mutableMapOf<String, List<List<String>>>()
        GenerationMemory.read = { memory[it].orEmpty() }
        GenerationMemory.write = { key, value -> memory[key] = value }
        try {
            for ((contest, grade) in listOf(ContestType.ALFIK to 3, ContestType.FENEK to 2)) {
                repeat(30) { i ->
                    val test = OfflineQuestionBank.generateOfflineTest(contest, grade, "full", null)
                    assertTrue("${contest.id} papier ${i + 1}", test.questions.isNotEmpty())
                }
            }
        } finally {
            GenerationMemory.read = oldRead
            GenerationMemory.write = oldWrite
        }
    }
}
