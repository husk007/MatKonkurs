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
                val h = time?.groupValues?.getOrNull(1)?.toIntOrNull() ?: intValue("hour","start","a") ?: 9
                val m = time?.groupValues?.getOrNull(2)?.toIntOrNull() ?: intValue("minutes") ?: 0
                VisualSpec("clock", title, clock = ClockSpec(h.coerceIn(0,23), m.coerceIn(0,59)))
            }
            "number_line" -> {
                val raw = (values.values.map { it.toDouble() } + nums).distinct().take(6)
                val lo0 = raw.minOrNull() ?: 0.0
                val hi0 = raw.maxOrNull() ?: 10.0
                val lo = kotlin.math.floor(lo0 - 1.0)
                val hi = kotlin.math.ceil(if (hi0 <= lo) lo + 10 else hi0 + 1.0)
                val points = raw.take(4).mapIndexed { i, v -> ('A' + i).toString() to v }.toMap()
                VisualSpec("number_line", title, numberLine = NumberLineSpec(lo, hi, 1.0, points))
            }
            "grid" -> {
                val rows = bounded(intValue("r","rows","a"), nums.getOrNull(0)?.toInt()?.coerceIn(2,8) ?: 4)
                val cols = bounded(intValue("col","cols","c2","b"), nums.getOrNull(1)?.toInt()?.coerceIn(2,8) ?: rows)
                val filled = buildList {
                    for (r in 0 until rows) for (c in 0 until cols) if ((r + c) % 2 == 0) add(listOf(r,c))
                }
                VisualSpec("grid", title, grid = GridSpec(rows, cols, filled.take(32)))
            }
            "polygon" -> {
                val f = family.lowercase()
                val shape = when {
                    f.contains("triangle") || f.contains("iso") || f.contains("pythag") -> "triangle"
                    f.contains("square") -> "square"
                    else -> "rectangle"
                }
                val labels = linkedMapOf<String,String>()
                nums.getOrNull(0)?.let { labels["top"] = clean(it) }
                nums.getOrNull(1)?.let { labels["left"] = clean(it) }
                VisualSpec("polygon", title, polygon = PolygonSpec(shape, sideLabels = labels))
            }
            "cube_net" -> {
                val base = nums.take(3).map(::clean)
                val labels = if (base.isEmpty()) listOf("1","2","3","4","5","6") else
                    List(6) { i -> base.getOrElse(i % base.size) { "" } }
                VisualSpec("cube_net", title, cubeNet = CubeNetSpec(labels))
            }
            "bar_chart" -> {
                val vals = if (nums.isEmpty()) listOf(2f,4f,3f) else nums.take(6).map { kotlin.math.abs(it).toFloat() }
                VisualSpec("bar_chart", title, barChart = BarChartSpec(categories = vals.indices.map { ('A'+it).toString() }, values = vals, yMax = (vals.maxOrNull() ?: 1f).coerceAtLeast(1f)))
            }
            "matchsticks" -> VisualSpec("matchsticks", title, matchsticks = MatchsticksSpec(prompt.take(100).ifBlank { "□ □ □" }, "Schemat z patyczków"))
            "table" -> {
                val vals = (values.entries.map { it.key.uppercase() to it.value.toString() } +
                    nums.mapIndexed { i, v -> ("D" + (i + 1)) to clean(v) }).distinctBy { it.first }.take(6)
                val rows = if (vals.isEmpty()) listOf(listOf("A","B")) else vals.map { listOf(it.first,it.second) }
                VisualSpec("table", title, table = TableSpec(listOf("Dane","Wartość"), rows))
            }
            else -> null
        }
    }
    private fun clean(v: Double): String = if (v % 1.0 == 0.0) v.toLong().toString() else v.toString()
}
