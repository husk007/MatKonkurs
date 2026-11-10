package com.example.data.generator

import com.example.data.model.ContestType
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Audit 2026-11-10: the shared Olimpus template used the container count as the answer. */
class OlimpusCapacityJarsKeyTest {
    @Test fun `capacity jars answer is total divided by containers`() {
        val oldRead = GenerationMemory.read; val oldWrite = GenerationMemory.write
        var seen = 0
        try {
            repeat(40) {
                GenerationMemory.read = { emptyList() }; GenerationMemory.write = { _, _ -> }
                for (grade in 4..8) {
                    val paper = OfflineQuestionBank.generateOfflineTest(ContestType.OLIMPUS, grade, "full", null)
                    for (q in paper.questions) {
                        val m = Regex("""Mamy (\d+) litrów soku i (\d+) jednakowych""").find(q.prompt) ?: continue
                        val total = m.groupValues[1].toInt(); val jars = m.groupValues[2].toInt()
                        val shown = Regex("""=(\d+) l\.""").find(q.fullSolution)!!.groupValues[1].toInt()
                        assertEquals(q.prompt, total / jars, shown)
                        seen++
                    }
                }
            }
        } finally { GenerationMemory.read = oldRead; GenerationMemory.write = oldWrite }
        assertTrue("template must be exercised", seen > 0)
    }
}
