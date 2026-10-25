package com.example.data.generator

import com.example.data.model.*

/** Builds original structured diagrams; source PDF artwork is never embedded or copied. */
object SourceVisualFactory {
    private val number = Regex("-?\\d+(?:[.,]\\d+)?")

    fun forFamily(contestId: String, family: String, values: Map<String, Long> = emptyMap(), prompt: String = ""): VisualSpec? {
        val kind = SourceVisualPolicy.kind(family) ?: return null
        val nums = number.findAll(prompt).mapNotNull { it.value.replace(',', '.').toDoubleOrNull() }.take(8).toList()
        fun intValue(vararg keys: String): Int? = keys.firstNotNullOfOrNull { values[it]?.toInt() }
        fun bounded(n: Int?, fallback: Int = 4) = (n ?: fallback).coerceIn(2, 8)
        val title = "Autorski schemat do zadania"
        return when (kind) {
            "clock" -> {
                val time = Regex("(\\d{1,2}):(\\d{2})").find(prompt)
                if (time != null) {
                    val h = time.groupValues[1].toInt()
                    val m = time.groupValues[2].toInt()
                    VisualSpec("clock", "Godzina podana w zadaniu", clock = ClockSpec(h.coerceIn(0,23), m.coerceIn(0,59)))
                } else if (family == "clock-offset" && nums.size >= 2) {
                    VisualSpec("table", "Odchylenia obu zegarów", table = TableSpec(
                        listOf("Zegar", "Odchylenie"), listOf(
                            listOf("Pierwszy", "+${clean(nums[0])} min"),
                            listOf("Drugi", "-${clean(nums[1])} min")
                        )
                    ))
                } else {
                    // A blank clock would imply a diagram that is not in the task.
                    null
                }
            }
            "number_line" -> {
                val raw = (values.values.map { it.toDouble() } + nums).distinct().take(6)
                val lo0 = raw.minOrNull() ?: 0.0
                val hi0 = raw.maxOrNull() ?: 10.0
                val lo = kotlin.math.floor(lo0 - 1.0)
                val hi = kotlin.math.ceil(if (hi0 <= lo) lo + 10 else hi0 + 1.0)
                // Never mark arbitrary prompt numbers as coordinates A/B/C. They can
                // represent lengths, jump counts or the answer itself.
                val start = Regex("(?iu)(?:zaczynamy w punkcie|stoi na liczbie|od liczby)\\s*(-?\\d+(?:[.,]\\d+)?)")
                    .find(prompt)?.groupValues?.get(1)?.replace(',', '.')?.toDoubleOrNull()
                val points = if (start != null && start in lo..hi) mapOf("start" to start) else emptyMap()
                VisualSpec("number_line", "Oś liczbowa (wartości na podziałce)", numberLine = NumberLineSpec(lo, hi, 1.0, points))
            }
            "grid" -> {
                // In grid-complement, a is an intermediate parameter (n = a + 2).
                // Reading a as the row count produced a false 2x5 board for a 4x4 task.
                val rows = when (family) {
                    "growing-rectangle" -> 3
                    "grid-complement" -> bounded(intValue("n"))
                    else -> bounded(intValue("r", "rows", "a"), nums.getOrNull(0)?.toInt() ?: 4)
                }
                val cols = when (family) {
                    "growing-rectangle" -> 4
                    "grid-complement" -> rows // The source explicitly says a square board.
                    "triangular-rows" -> rows
                    else -> bounded(intValue("col", "cols", "c2", "b"), nums.getOrNull(1)?.toInt() ?: rows)
                }
                val filled = buildList {
                    for (r in 0 until rows) for (c in 0 until cols) {
                        val show = when (family) {
                            "grid-border" -> r == 0 || c == 0 || r == rows - 1 || c == cols - 1
                            "growing-rectangle" -> true // Third 3x4 example, explicitly stated in the prompt.
                            "triangular-rows" -> c <= r
                            else -> false // A random checkerboard misrepresents the problem.
                        }
                        if (show) add(listOf(r, c))
                    }
                }
                val caption = when (family) {
                    "grid-border" -> "Pola na brzegu prostokątnej planszy"
                    "growing-rectangle" -> "Trzeci przykład: 3 rzędy po 4 pola"
                    "triangular-rows" -> "Układ trójkątny: kolejne rzędy"
                    else -> "Siatka pomocnicza bez zaznaczonych pól"
                }
                VisualSpec("grid", caption, grid = GridSpec(rows, cols, filled))
            }
            "polygon" -> {
                val f = family.lowercase()
                val shape = when {
                    f.contains("triangle") || f.contains("iso") || f.contains("pythag") -> "triangle"
                    f.contains("square") -> "square"
                    else -> "rectangle"
                }
                val labels = linkedMapOf<String,String>()
                when (family) {
                    "rectangle-perimeter" -> {
                        nums.firstOrNull()?.let { labels["top"] = "${clean(it)} cm" }
                        labels["left"] = "? cm" // Perimeter is NOT the second side.
                    }
                    "rectangle-cut" -> if (nums.size >= 2) {
                        labels["top"] = "${clean(nums[0])} cm"
                        labels["left"] = "${clean(nums[1])} cm"
                    }
                }
                VisualSpec("polygon", title, polygon = PolygonSpec(shape, sideLabels = labels))
            }
            "cube_net" -> {
                // Numbers in the prompt are not necessarily values printed on cube faces.
                // Empty labels draw only the net and never imply false face values.
                VisualSpec("cube_net", "Pomocnicza siatka sześcianu", cubeNet = CubeNetSpec(List(6) { "" }))
            }
            "bar_chart" -> {
                if (nums.isEmpty()) null else {
                    val vals = nums.take(6).map { kotlin.math.abs(it).toFloat() }
                    VisualSpec("bar_chart", title, barChart = BarChartSpec(categories = vals.indices.map { ('A'+it).toString() }, values = vals, yMax = (vals.maxOrNull() ?: 1f).coerceAtLeast(1f)))
                }
            }
            "matchsticks" -> VisualSpec("matchsticks", title, matchsticks = MatchsticksSpec(prompt.take(100).ifBlank { "□ □ □" }, "Schemat z patyczków"))
            "table" -> {
                if (family == "overlap-count" && intValue("first") != null &&
                    intValue("second") != null && intValue("both") != null &&
                    prompt.contains("plastyczn", ignoreCase = true) &&
                    prompt.contains("teatraln", ignoreCase = true)) {
                    VisualSpec("table", "Liczebność kół zainteresowań",
                        table = TableSpec(listOf("Koło", "Liczba osób"), listOf(
                            listOf("Plastyczne", intValue("first").toString()),
                            listOf("Teatralne", intValue("second").toString()),
                            listOf("Oba koła", intValue("both").toString())
                        )))
                } else {
                    // Never print internal A/B/C, calculated ans/total or fabricated rows.
                    // Only literal numbers visible in the pupil's task may enter a fallback.
                    val rows = nums.distinct().take(6).mapIndexed { i, value ->
                        listOf("Liczba z treści ${i + 1}", clean(value))
                    }
                    if (rows.isEmpty()) null else VisualSpec(
                        "table", "Liczby wymienione w treści zadania",
                        table = TableSpec(listOf("Dane", "Wartość"), rows))
                }
            }
            else -> null
        }
    }
    private fun clean(v: Double): String = if (v % 1.0 == 0.0) v.toLong().toString() else v.toString()
}
