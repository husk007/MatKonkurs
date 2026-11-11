package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

/** Owner review 2026-11-11: faithful diagrams only; fillers, clamped sizes and answer leaks are gone. */
class SourceVisualFactoryGroundingTest {
    @Test fun noFillerTablesOrBlankShapes() {
        // The reported case: "miejsca 1-4" became a table with 1 and -4.
        assertNull(SourceVisualFactory.forFamily("puchacz", "order-cards", prompt = "Karty A, B, C, D zajmują miejsca 1-4, po jednej na miejscu."))
        assertNull(SourceVisualFactory.forFamily("kangur", "balance-sum", values = mapOf("a" to 5L, "b" to 2L, "ans" to 999L), prompt = "Łączna masa jest równa 12 kg."))
        assertNull(SourceVisualFactory.forFamily("kangur", "painted-cube", prompt = "Sześcian ma 4 warstwy."))
        assertNull(SourceVisualFactory.forFamily("puchacz", "grid-border", prompt = "Plansza ma 4 rzędy i 6 kolumn. Kolorujemy pola przy brzegu."))
        assertNull(SourceVisualFactory.forFamily("kangur", "clock-hour", prompt = "Zajęcia trwały 10 minut."))
    }

    @Test fun growingRectangleVisualUsesTheSpecifiedThirdExample() {
        val v = SourceVisualFactory.forFamily("puchacz", "growing-rectangle", prompt = "Pierwsza plansza 1 na 2, druga 2 na 3, trzecia 3 na 4.")
        assertEquals(3, v?.grid?.rows); assertEquals(4, v?.grid?.cols); assertEquals(12, v?.grid?.filledCells?.size)
    }

    @Test fun clockOffsetsAreShownAsOffsetsNotMadeUpClockTime() {
        val v = SourceVisualFactory.forFamily("puchacz", "clock-offset", prompt = "Pierwszy zegar spieszy się o 3 min, a drugi spóźnia się o 4 min.")
        assertEquals(listOf("Pierwszy", "+3 min"), v?.table?.rows?.get(0)); assertEquals(listOf("Drugi", "-4 min"), v?.table?.rows?.get(1))
    }

    @Test fun numberLineMarksOnlyTheStatedStart() {
        val v = SourceVisualFactory.forFamily("leon", "number-line", prompt = "Pionek stoi na liczbie 3. Przesunięto go o 4 miejsca w prawo, a potem o 1 w lewo.")
        assertEquals(mapOf("start" to 3.0), v?.numberLine?.labeledPoints)
    }

    @Test fun gridsUseTrueSizesAndAreNeverClamped() {
        val v = SourceVisualFactory.forFamily("kangur", "grid-complement", values = mapOf("a" to 2L, "n" to 4L, "removed" to 4L, "ans" to 12L),
            prompt = "Kwadratową planszę podzielono na 4 wiersze i 4 kolumny. Wyjęto 4 pola.")
        assertEquals(4, v?.grid?.rows); assertEquals(4, v?.grid?.cols); assertTrue(v?.grid?.filledCells.isNullOrEmpty())
        assertNull(SourceVisualFactory.forFamily("kangur", "cross-stripes", values = mapOf("r" to 11L, "col" to 6L), prompt = "Na planszy 11 na 6 kratek…"))
    }

    @Test fun kangurClubTableUsesStudentLabelsWithoutInternalVariables() {
        val v = SourceVisualFactory.forFamily("kangur", "overlap-count",
            values = mapOf("both" to 1L, "first" to 3L, "second" to 4L, "ans" to 6L),
            prompt = "Koło plastyczne liczy 3 osoby, a teatralne 4 osoby. Do obu kół należy 1 osoba.")
        assertEquals(listOf("Plastyczne", "3"), v?.table?.rows?.get(0))
        assertFalse(v?.table?.rows.orEmpty().flatten().contains("6"))
    }
}
