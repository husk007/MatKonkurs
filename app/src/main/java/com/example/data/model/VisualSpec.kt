package com.example.data.model

import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class VisualSpec(
    val type: String, // "number_line", "clock", "polygon", "grid", "bar_chart", "matchsticks", "cube_net", "table"
    val title: String? = null,
    val numberLine: NumberLineSpec? = null,
    val clock: ClockSpec? = null,
    val polygon: PolygonSpec? = null,
    val grid: GridSpec? = null,
    val barChart: BarChartSpec? = null,
    val matchsticks: MatchsticksSpec? = null,
    val cubeNet: CubeNetSpec? = null,
    val table: TableSpec? = null
)

@JsonClass(generateAdapter = true)
data class NumberLineSpec(
    val min: Double,
    val max: Double,
    val step: Double,
    val labeledPoints: Map<String, Double> = emptyMap(), // e.g. "A" -> 3.5
    val highlightInterval: List<Double>? = null // [start, end]
)

@JsonClass(generateAdapter = true)
data class ClockSpec(
    val hours: Int,
    val minutes: Int,
    val showNumbers: Boolean = true
)

@JsonClass(generateAdapter = true)
data class PolygonSpec(
    val shapeType: String, // "rectangle", "triangle", "square", "trapezoid", "circle"
    val width: Float = 100f,
    val height: Float = 100f,
    val sideLabels: Map<String, String> = emptyMap(), // "top" -> "8 cm", "left" -> "5 cm"
    val shadedFraction: Float = 0f, // e.g. 0.5 for half shaded
    val angleDegrees: List<Int> = emptyList()
)

@JsonClass(generateAdapter = true)
data class GridSpec(
    val rows: Int,
    val cols: Int,
    val filledCells: List<List<Int>> = emptyList(), // list of [row, col]
    val highlightedCells: List<List<Int>> = emptyList(),
    val cellSize: Int = 32
)

@JsonClass(generateAdapter = true)
data class BarChartSpec(
    val title: String = "",
    val categories: List<String> = emptyList(),
    val values: List<Float> = emptyList(),
    val yMax: Float = 10f,
    val yUnit: String = ""
)

@JsonClass(generateAdapter = true)
data class MatchsticksSpec(
    val equationText: String, // e.g. "VI + IV = X"
    val description: String = ""
)

@JsonClass(generateAdapter = true)
data class CubeNetSpec(
    val faceLabels: List<String> = emptyList() // 6 face labels
)

@JsonClass(generateAdapter = true)
data class TableSpec(
    val headers: List<String> = emptyList(),
    val rows: List<List<String>> = emptyList()
)
