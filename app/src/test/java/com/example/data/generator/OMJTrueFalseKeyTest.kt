package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

/** Audit 2026-11-10 (task 2): balanced, unpredictable T/N keys on Android too. */
class OMJTrueFalseKeyTest {
    @Test fun patternsAreBalancedAndStatementsMatchTheKey() {
        val c = OMJCatalog.data
        val patterns = mutableMapOf<String, Int>(); var items = 0
        for (g in 6..8) for (seed in 0L until 300L) for (q in OMJCore.selectTest(c, g, 15, seed * 17 + g)) {
            items++; patterns.merge(q.truth.joinToString("") { if (it) "T" else "N" }, 1, Int::plus)
            q.statements.forEachIndexed { i, s ->
                val ans = q.answer
                Regex("^Wynik jest podzielny przez (\\d+)\\.$").find(s)?.let { assertEquals(s, Math.floorMod(ans, it.groupValues[1].toLong()) == 0L, q.truth[i]) }
                Regex("^Wynik jest równy (-?\\d+)\\.$").find(s)?.let { assertEquals(s, ans == it.groupValues[1].toLong(), q.truth[i]) }
                Regex("^Wynik jest większy od (-?\\d+)\\.$").find(s)?.let { assertEquals(s, ans > it.groupValues[1].toLong(), q.truth[i]) }
                Regex("^Wynik jest mniejszy od (-?\\d+)\\.$").find(s)?.let { assertEquals(s, ans < it.groupValues[1].toLong(), q.truth[i]) }
            }
        }
        assertEquals(8, patterns.size)
        patterns.forEach { (k, n) -> assertTrue("$k ${n * 100.0 / items}%", n.toDouble() / items in 0.10..0.15) }
    }
}
