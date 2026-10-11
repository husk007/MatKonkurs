package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.*
import org.junit.Test

class SourceVisualCoverageTest {
    @Test fun `structured factory covers supported source visual mechanisms`() {
        val samples = mapOf(
            "clock-hour" to "clock",
            "number-line-distance" to "number_line",
            "grid-border" to "grid",
            "rectangle-perimeter" to "polygon",
            "painted-cube" to "cube_net",
            "shared-matchsticks" to "matchsticks",
            "data-difference" to "bar_chart",
            "balance-sum" to "table"
        )
        samples.forEach { (family, type) ->
            assertEquals(type, SourceVisualPolicy.kind(family))
            assertEquals(type, SourceVisualFactory.forFamily("test", family, mapOf("a" to 4L, "b" to 6L), "Dane: 4 i 6. Zegar 9:00.")?.type)
        }
    }

    @Test fun `full offline papers meet audited visual minimums on Android`() {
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
                for (g in 4..8) add(Triple(ContestType.OLIMPUS, g, null))
                for (g in 1..3) for (stage in 1..3) add(Triple(ContestType.PUCHACZ, g, "Etap $stage"))
                for (g in 6..8) add(Triple(ContestType.OMJ, g, "Test OMJ"))
            }
            for ((contest, grade, stage) in cases) {
                val test = OfflineQuestionBank.generateOfflineTest(contest, grade, "full", stage)
                val expected = when (contest) {
                    ContestType.ALFIK -> AlfikBuiltinCatalog.visualTargetFor(grade, test.questions.size)
                    ContestType.KANGUR -> SourceVisualPolicy.fullTarget("kangur", grade, test.category)
                    ContestType.LEON -> SourceVisualPolicy.fullTarget("leon", grade)
                    ContestType.OLIMPUS -> SourceVisualPolicy.fullTarget("olimpus", grade)
                    ContestType.PUCHACZ -> SourceVisualPolicy.fullTarget("puchacz", grade, stage)
                    ContestType.OMJ -> 0
                    else -> 0
                }
                assertTrue("${contest.id} grade=$grade stage=$stage has ${test.questions.count { it.visual != null }}, expected >= $expected",
                    test.questions.count { it.visual != null } >= expected)
            }
        } finally {
            GenerationMemory.read = oldRead
            GenerationMemory.write = oldWrite
        }
    }
}
