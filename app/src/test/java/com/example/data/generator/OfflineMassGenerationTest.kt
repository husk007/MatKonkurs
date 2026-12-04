package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

/** Owner requirement 2026-11-10: long offline series for every contest, grade and stage, never a hard stop. */
class OfflineMassGenerationTest {
    @Test fun `every contest grade and stage yields a long series of correct papers`() {
        val oldRead = GenerationMemory.read
        val oldWrite = GenerationMemory.write
        val memory = mutableMapOf<String, List<List<String>>>()
        GenerationMemory.read = { memory[it].orEmpty() }
        GenerationMemory.write = { key, value -> memory[key] = value }
        try {
            val cases = buildList {
                for (g in 1..8) add(Triple(ContestType.ALFIK, g, null))
                for (g in 2..8) add(Triple(ContestType.KANGUR, g, null))
                for (g in 1..8) add(Triple(ContestType.LEON, g, null))
                for (g in 4..8) { add(Triple(ContestType.OLIMPUS, g, null)); add(Triple(ContestType.OLIMPUS, g, "Sesja zimowa")) }
                for (g in 1..8) add(Triple(ContestType.LOGIKA, g, null))
                for (g in 1..4) add(Triple(ContestType.FENEK, g, null))
                for (g in 1..3) for (stage in 1..3) add(Triple(ContestType.PUCHACZ, g, "Etap $stage"))
                for (g in 6..8) { add(Triple(ContestType.OMJ, g, "Test OMJ")); add(Triple(ContestType.OMJ, g, "Zadania otwarte")) }
            }
            for ((contest, grade, stage) in cases) {
                var previous: Set<String>? = null
                repeat(15) { paper ->
                    val label = "${contest.id} grade=$grade stage=$stage paper=${paper + 1}"
                    val test = OfflineQuestionBank.generateOfflineTest(contest, grade, "full", stage)
                    assertTrue(label, test.questions.isNotEmpty())
                    for (q in test.questions) {
                        assertFalse("$label ${q.prompt}", (q.prompt + q.fullSolution).contains('{'))
                        if (q.type == "single_choice") {
                            assertEquals(label, q.options.size, q.options.map { it.text }.toSet().size)
                            assertTrue("$label ${q.correctAnswer}", q.options.any { it.id == q.correctAnswer })
                        }
                    }
                    val mechanisms = test.questions.mapNotNull { q -> q.subskills.firstOrNull { it.startsWith("mechanism:") } }.toSet()
                    if (contest != ContestType.PUCHACZ && contest != ContestType.LOGIKA && contest != ContestType.FENEK && previous != null)
                        assertTrue("$label repeats the previous paper", mechanisms.intersect(previous!!).isEmpty())
                    previous = mechanisms
                }
            }
        } finally {
            GenerationMemory.read = oldRead
            GenerationMemory.write = oldWrite
        }
    }
}
