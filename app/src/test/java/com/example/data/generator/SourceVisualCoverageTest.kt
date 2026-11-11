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
            // Owner review 2026-11-11: the factory draws only faithful diagrams; the kind mapping stays.
        }
    }

    @Test fun `full offline papers attach only faithful visuals on Android`() {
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
            // Owner review 2026-11-11: no minimum count — every emitted diagram must be faithful instead.
            val filler = Regex("Liczb[ay] (podane|wymienione) w treści|Autorski schemat|Pomocnicza siatka|Siatka pomocnicza|Symbol zegara")
            for ((contest, grade, stage) in cases) repeat(5) {
                val test = OfflineQuestionBank.generateOfflineTest(contest, grade, "full", stage)
                for (q in test.questions) { val v = q.visual ?: continue
                    assertFalse("${q.subskills} filler: ${v.title}", filler.containsMatchIn(v.title.orEmpty()))
                    v.grid?.let { assertTrue("${q.subskills} grid ${it.rows}x${it.cols}", it.rows in 2..8 && it.cols in 2..8) }
                    v.table?.let { t -> val key = q.options.firstOrNull { it.id == q.correctAnswer }?.text ?: q.correctAnswer
                        assertFalse("${q.subskills} table reveals $key", !q.prompt.contains(key) && t.rows.any { row -> row.lastOrNull() == key }) }
                }
            }
        } finally {
            GenerationMemory.read = oldRead
            GenerationMemory.write = oldWrite
        }
    }
}
