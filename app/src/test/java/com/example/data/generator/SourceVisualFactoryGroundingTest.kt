package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

class SourceVisualFactoryGroundingTest {
    @Test fun borderGridShowsActualBorderInsteadOfUnrelatedCheckerboard() {
        val v = SourceVisualFactory.forFamily("puchacz", "grid-border",
            prompt = "Plansza ma 4 rzędy i 6 kolumn. Zamalowujemy wyłącznie pola przy brzegu.")
        val g = requireNotNull(v?.grid)
        assertEquals(4, g.rows)
        assertEquals(6, g.cols)
        assertEquals(16, g.filledCells.size)
        assertFalse(g.filledCells.contains(listOf(1, 1)))
    }

    @Test fun growingRectangleVisualUsesTheSpecifiedThirdExample() {
        val v = SourceVisualFactory.forFamily("puchacz", "growing-rectangle",
            prompt = "Pierwsza plansza 1 na 2, druga 2 na 3, trzecia 3 na 4.")
        assertEquals(3, v?.grid?.rows)
        assertEquals(4, v?.grid?.cols)
        assertEquals(12, v?.grid?.filledCells?.size)
    }

    @Test fun clockOffsetsAreShownAsOffsetsNotMadeUpClockTime() {
        val v = SourceVisualFactory.forFamily("puchacz", "clock-offset",
            prompt = "Pierwszy zegar spieszy się o 3 min, a drugi spóźnia się o 4 min.")
        assertEquals("table", v?.type)
        assertEquals(listOf("Pierwszy", "+3 min"), v?.table?.rows?.get(0))
        assertEquals(listOf("Drugi", "-4 min"), v?.table?.rows?.get(1))
    }

    @Test fun perimeterIsNotInventedAsSecondSide() {
        val v = SourceVisualFactory.forFamily("puchacz", "rectangle-perimeter",
            prompt = "Prostokąt ma bok 4 cm i obwód 20 cm. Jaki jest drugi bok?")
        assertEquals("4 cm", v?.polygon?.sideLabels?.get("top"))
        assertEquals("? cm", v?.polygon?.sideLabels?.get("left"))
    }

    @Test fun numberLineMarksOnlyExplicitlyStatedStart() {
        val v = SourceVisualFactory.forFamily("test", "number-line",
            prompt = "Żabka stoi na liczbie 3 i idzie 4 pola w prawo.")
        assertEquals(mapOf("start" to 3.0), v?.numberLine?.labeledPoints)
    }

    @Test fun cubicNetDoesNotInventLabelsFromArbitraryTaskNumbers() {
        val v = SourceVisualFactory.forFamily("kangur", "painted-cube",
            prompt = "Sześcian ma 4 warstwy i bok długości 3.")
        assertEquals(listOf("", "", "", "", "", ""), v?.cubeNet?.faceLabels)
    }

    @Test fun kangurGridComplementUsesDerivedBoardSideNotIntermediateA() {
        val visual = SourceVisualFactory.forFamily("kangur", "grid-complement",
            values = mapOf("a" to 2L, "b" to 5L, "n" to 4L, "removed" to 4L, "ans" to 12L),
            prompt = "Kwadratową planszę podzielono na 4 wiersze i 4 kolumny. Wyjęto 4 pola.")
        assertEquals(4, visual?.grid?.rows)
        assertEquals(4, visual?.grid?.cols)
        assertTrue(visual?.grid?.filledCells.isNullOrEmpty())
    }

    @Test fun kangurClubTableUsesStudentLabelsWithoutInternalVariables() {
        val visual = SourceVisualFactory.forFamily("kangur", "overlap-count",
            values = mapOf("a" to 2L, "b" to 3L, "c" to 1L,
                "both" to 1L, "first" to 3L, "second" to 4L, "ans" to 6L),
            prompt = "Koło plastyczne liczy 3 osoby, a teatralne 4 osoby. Do obu kół należy 1 osoba.")
        assertEquals("table", visual?.type)
        assertEquals(listOf("Plastyczne", "3"), visual?.table?.rows?.get(0))
        assertEquals(listOf("Teatralne", "4"), visual?.table?.rows?.get(1))
        assertEquals(listOf("Oba koła", "1"), visual?.table?.rows?.get(2))
        assertFalse(visual?.table?.rows.orEmpty().flatten().contains("6"))
    }

    @Test fun fallbackTableNeverLeaksCalculatedAnswerOrInventsMissingData() {
        val visual = SourceVisualFactory.forFamily("kangur", "balance-sum",
            values = mapOf("a" to 5L, "b" to 2L, "ans" to 999L),
            prompt = "Łączna masa jest równa 12 kg, a ciężarek waży 2 kg.")
        assertNotNull(visual?.table)
        assertFalse(visual?.table?.rows.orEmpty().flatten().contains("999"))
        assertNull(SourceVisualFactory.forFamily("kangur", "balance-sum",
            values = mapOf("ans" to 42L), prompt = "Ile ważą figurki?"))
    }
}
