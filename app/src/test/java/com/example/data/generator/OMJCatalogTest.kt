package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

class OMJCatalogTest {
    @Test fun `matrix has audited corpus and finite banks`() {
        val c = OMJCatalog.data
        assertEquals(60, c.testFamilies.size)
        assertEquals(30, c.openFamilies.size)
        assertTrue(OMJCatalog.contextFor(OMJCore.TEST).contains(OMJCore.VERSION))
        assertTrue(OMJCatalog.contextFor(OMJCore.OPEN).contains("100"))
    }
    @Test fun `full local sheets do not recycle and then exhaust`() {
        for (grade in 6..8) {
            val used = mutableListOf<String>()
            repeat(4) { sheet ->
                val q = OMJCore.selectTest(OMJCatalog.data, grade, 15, 1000L + sheet, listOf(used.toList()))
                assertTrue(q.none { it.family in used }); used += q.map { it.family }
            }
            assertEquals(60, used.toSet().size)
            assertThrows(OMJCore.Exhausted::class.java) { OMJCore.selectTest(OMJCatalog.data, grade, 15, 9999L, listOf(used)) }
        }
    }
}
