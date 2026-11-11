package com.example.data.generator

import com.example.data.model.*

/**
 * Original structured diagrams derived only from generated public task parameters.
 * Owner review 2026-11-11: a diagram shows exactly what the task states (true sizes, no clamping),
 * never the answer or an intermediate step; otherwise the task has no diagram. Mirrors web/src/alfik-visual.js.
 */
object AlfikVisualFactory {
    fun forItem(item: AlfikCore.Item): VisualSpec? {
        val v = item.values
        fun n(key: String): Int = v[key]?.toInt() ?: Int.MIN_VALUE
        fun fits(vararg xs: Int) = xs.all { it in 2..8 }
        fun cells(rows: Int, cols: Int, keep: (Int, Int) -> Boolean) =
            (0 until rows).flatMap { r -> (0 until cols).filter { c -> keep(r, c) }.map { c -> listOf(r, c) } }
        fun grid(rows: Int, cols: Int, title: String, keep: (Int, Int) -> Boolean = { _, _ -> false }) =
            VisualSpec(type = "grid", title = title, grid = GridSpec(rows, cols, filledCells = cells(rows, cols, keep)))
        fun table(title: String, headers: List<String>, rows: List<List<String>>) = VisualSpec("table", title, table = TableSpec(headers, rows))
        return when (item.family) {
            "rectangular-dots" -> if (fits(n("a"), n("b"))) grid(n("a"), n("b"), "Układ kropek") { _, _ -> true } else null
            "grid-hole" -> if (fits(n("rows"), n("cols"))) grid(n("rows"), n("cols"), "Plansza przed usunięciem brzegu") else null
            "odd-grid-weight" -> if (fits(n("side"))) grid(n("side"), n("side"), "Czarne pola szachownicy") { r, c -> (r + c) % 2 == 0 } else null
            "layer-removal" -> if (fits(n("a"), n("b"))) grid(n("a"), n("b"), "Jedna warstwa (widok z góry)") { _, _ -> true } else null
            "cross-arm-count" -> { val arm = n("a"); if (arm in 1..3) grid(2 * arm + 1, 2 * arm + 1, "Krzyżyk z pól") { r, c -> r == arm || c == arm } else null }
            "next-square-array" -> { val s = n("side") - 1; if (fits(s)) grid(s, s, "Obecny kwadrat kropek") { _, _ -> true } else null }
            "grid-new-row-column" -> if (fits(n("a") + 1, n("b") + 1))
                grid(n("a") + 1, n("b") + 1, "Stary prostokąt (zamalowany) i dodany rząd z kolumną") { r, c -> r < n("a") && c < n("b") } else null
            "rectangular-repeated-border" -> if (fits(n("side"))) grid(n("side"), n("side"), "Kwadratowa plansza") else null
            "equal-jumps" -> { val s = n("a").toDouble(); val e = n("end").toDouble()
                VisualSpec("number_line", "Start i meta pionka", numberLine = NumberLineSpec(s, e, 1.0, linkedMapOf("start" to s, "meta" to e))) }
            "four-side-frame" -> VisualSpec("polygon", "Prostokątna ramka", polygon = PolygonSpec("rectangle", sideLabels = mapOf("top" to "${n("a")} cm", "left" to "${n("b")} cm")))
            "opposite-equal-sides" -> VisualSpec("polygon", "Prostokątna ramka", polygon = PolygonSpec("rectangle", sideLabels = mapOf("top" to "${n("a")} cm", "left" to "? cm")))
            "gcd-tiling" -> VisualSpec("polygon", "Prostokąt do wyklejenia", polygon = PolygonSpec("rectangle", sideLabels = mapOf("top" to "${n("width")} cm", "left" to "${n("height")} cm")))
            "triangle-largest-integer" -> VisualSpec("polygon", "Trzeci bok jest niewiadomą", polygon = PolygonSpec("triangle", sideLabels = mapOf("top" to "${n("a")} cm", "left" to "${n("b")} cm")))
            "clock-angle-half-hour" -> VisualSpec("clock", "Wskazanie zegara", clock = ClockSpec(n("hour"), 30))
            "shared-square-chain" -> if (n("a") in 1..8) VisualSpec("matchsticks", "Łańcuch kwadratów",
                matchsticks = MatchsticksSpec("□" + "─□".repeat(n("a") - 1), "Sąsiednie kwadraty mają wspólny bok")) else null
            "missing-die", "three-dice-equal" -> table("Dane z rzutów", listOf("Rzut / suma", "Wartość"),
                listOf(listOf("pierwszy rzut", n("a").toString()), listOf("razem", n("sum").toString()), listOf("szukany", "?")))
            "known-pair-symbol" -> table("Wartości symboli", listOf("Symbol", "Wartość"), listOf(listOf("gwiazda", n("a").toString()), listOf("koło", n("b").toString())))
            "two-balances" -> table("Dwa ważenia", listOf("Na wadze", "Masa"), listOf(listOf("2 walce", "${n("aa")} g"), listOf("walec + stożek", "${n("ab")} g")))
            "recolor-equality" -> VisualSpec("bar_chart", "Liczba pól przed przemalowaniem", barChart = BarChartSpec(categories = listOf("czerwone", "niebieskie"),
                values = listOf(n("red").toFloat(), n("a").toFloat()), yMax = maxOf(n("red"), n("a")).toFloat()))
            "prism-edges" -> table("Dane bryły", listOf("Parametr", "Wartość"), listOf(listOf("liczba boków podstawy", n("a").toString())))
            "prism-vertices-faces" -> table("Dane bryły", listOf("Parametr", "Wartość"), listOf(listOf("liczba ścian", n("faces").toString())))
            else -> null
        }
    }
}
