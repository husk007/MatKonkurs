package com.example.data.generator

import com.example.data.model.*

/**
 * Builds original structured diagrams; source PDF artwork is never embedded or copied.
 * Owner review 2026-11-11: only diagrams that faithfully draw what the task states and do not reveal the
 * answer. Generic fillers (lists of numbers from the text, blank shapes, cube nets, matchstick text, grids
 * with guessed or clamped sizes, axes spanning the result) were misleading and are gone. Mirrors
 * web/src/source-visual.js.
 */
object SourceVisualFactory {
    private val number = Regex("-?\\d+(?:[.,]\\d+)?")

    fun forFamily(contestId: String, family: String, values: Map<String, Long> = emptyMap(), prompt: String = ""): VisualSpec? {
        val kind = SourceVisualPolicy.kind(family) ?: return null
        fun n(key: String): Int? = values[key]?.toInt()
        fun fits(vararg xs: Int?) = xs.all { it != null && it in 2..8 }
        fun emptyGrid(rows: Int, cols: Int, title: String) = VisualSpec("grid", title, grid = GridSpec(rows, cols))
        if (kind == "clock") {
            val time = Regex("(\\d{1,2}):(\\d{2})").find(prompt)
            if (time != null) return VisualSpec("clock", "Godzina podana w zadaniu",
                clock = ClockSpec(time.groupValues[1].toInt().coerceIn(0, 23), time.groupValues[2].toInt().coerceIn(0, 59)))
            val nums = number.findAll(prompt).mapNotNull { it.value.replace(',', '.').toDoubleOrNull() }.toList()
            return if (family == "clock-offset" && nums.size >= 2) VisualSpec("table", "Odchylenia obu zegarów", table = TableSpec(
                listOf("Zegar", "Odchylenie"), listOf(listOf("Pierwszy", "+${clean(nums[0])} min"), listOf("Drugi", "-${clean(nums[1])} min")))) else null
        }
        return when (family) {
            "grid-complement" -> if (fits(n("n"))) emptyGrid(n("n")!!, n("n")!!, "Plansza przed wyjęciem pól") else null
            // The prompt itself describes the third example (3 rows of 4 fields); later steps are asked about.
            "growing-rectangle" -> VisualSpec("grid", "Trzeci przykład: 3 rzędy po 4 pola", grid = GridSpec(3, 4,
                filledCells = (0 until 3).flatMap { r -> (0 until 4).map { c -> listOf(r, c) } }))
            "cross-stripes" -> if (fits(n("r"), n("col"))) emptyGrid(n("r")!!, n("col")!!, "Plansza przed zamalowaniem") else null
            "grid-two-dimensional" -> if (fits(n("r"), n("c2"))) emptyGrid(n("r")!!, n("c2")!!, "Siatka z treści zadania") else null
            "number-line" -> Regex("stoi na liczbie (\\d+)\\. Przesunięto go o (\\d+)").find(prompt)?.let { m ->
                val a = m.groupValues[1].toDouble(); val b = m.groupValues[2].toDouble()
                VisualSpec("number_line", "Pozycja startowa pionka", numberLine = NumberLineSpec(0.0, a + b + 1, 1.0, linkedMapOf("start" to a)))
            }
            "reflection-position" -> { val x = n("x"); val m = n("mirror")
                if (x == null || m == null) null else VisualSpec("number_line", "Punkt A i środek odbicia",
                    numberLine = NumberLineSpec(0.0, (2 * m - x + 1).toDouble(), 1.0, linkedMapOf("A" to x.toDouble(), "środek" to m.toDouble()))) }
            "number-line-distance" -> { val x = n("x"); val y = n("y")
                if (x == null || y == null) null else VisualSpec("number_line", "Punkty A i B na osi",
                    numberLine = NumberLineSpec((x - 1).toDouble(), (y + 1).toDouble(), 1.0, linkedMapOf("A" to x.toDouble(), "B" to y.toDouble()))) }
            "table-sum" -> { val a = n("a"); val b = n("b"); val c = n("c")
                if (a == null || b == null || c == null) null else VisualSpec("table", "Tabela z treści zadania", table = TableSpec(listOf("Wartość", "Liczba"),
                    listOf(listOf("pierwsza", "$a"), listOf("druga", "$b"), listOf("trzecia", "$c")))) }
            "data-difference" -> { val h = n("high"); val a = n("a")
                if (h == null || a == null) null else VisualSpec("bar_chart", "Wykres z treści zadania",
                    barChart = BarChartSpec(categories = listOf("pierwsza", "druga"), values = listOf(h.toFloat(), a.toFloat()), yMax = h.toFloat())) }
            "overlap-count" -> { val f = n("first"); val s = n("second"); val b = n("both")
                if (f == null || s == null || b == null || !prompt.contains("plastyczn", true) || !prompt.contains("teatraln", true)) null
                else VisualSpec("table", "Liczebność kół zainteresowań", table = TableSpec(listOf("Koło", "Liczba osób"),
                    listOf(listOf("Plastyczne", "$f"), listOf("Teatralne", "$s"), listOf("Oba koła", "$b")))) }
            else -> null
        }
    }
    private fun clean(v: Double): String = if (v % 1.0 == 0.0) v.toLong().toString() else v.toString()
}
