package com.example.data.generator

import kotlin.math.ceil

/** Source-informed minimums and family-to-diagram mapping. Historic artwork is never copied. */
object SourceVisualPolicy {
    private val tableFamilies = setOf(
        "balance-sum","pair-weights","shared-centre","inverse-pyramid","table-coordinate",
        "route-branches","route-displacement","path-choice","two-step-machine","weighted-shares",
        "equalise-transfer","heads-legs","overlap-count","token-value","nested-cups","displaced-water",
        "symbol-value","machine-double-plus","same-total-transfer","table-total","route-choices","order-cards",
        "pair-sums","fence-intervals","scale-map","route-manhattan","arithmetic-sequence-next",
        "arithmetic-sequence-missing","doubling-sequence","set-union","favourable-count"
    )
    private val gridFamilies = setOf(
        "grid-complement","row-stripe","cross-stripes","staircase-total","periodic-symbol","grid-rectangles",
        "grid-two-dimensional","grid-count","rectangle-tiles","border-stones","square-tiles-area","grid-cells",
        "frame-area","growing-rectangle","triangular-rows","grid-border","equal-rows"
    )
    private val polygonFamilies = setOf(
        "cut-perimeter","isosceles-angle","perimeter-rectangle","rectangle-perimeter","rectangle-area",
        "rectangle-missing-side","square-side-from-perimeter","triangle-perimeter","triangle-angle",
        "triangle-area","square-perimeter","triangle-sides-total","rectangle-cut","geo-triangle-angle",
        "geo-rect-perimeter","geo-rect-area","geo-triangle-area","geo-iso-base","geo-square-perimeter",
        "geo-square-area","geo-pythag345","geo-pythag512","open-triangle-angle","open-midsegment",
        "open-parallelogram-diagonals","open-rectangle-diagonals","open-triangle-inequality",
        "open-vertical-angles","open-similar-perimeter"
    )
    private val cubeFamilies = setOf(
        "painted-cube","cube-layers","cuboid-edge-sum","cuboid-vertices","sp-cube-edges",
        "sp-cuboid-volume","sp-cuboid-edge-sum","sp-shared-faces","sp-cube-volume",
        "open-cube-opposite","open-cuboid-diagonal","open-cube-faces","open-box-edge-sum"
    )
    private val clockFamilies = setOf(
        "clock-hour","cyclic-clock","clock-drift","elapsed-minutes","time-duration-hours","time-end-hour",
        "clock-offset","nt-clock"
    )
    private val numberLineFamilies = setOf("reflection-position","number-line","number-line-distance","nt-distance-multiples","temperature-difference","fence-posts-segments")
    private val matchstickFamilies = setOf("shared-matchsticks")
    private val barFamilies = setOf("data-difference")

    fun kind(family: String): String? {
        val f = family.lowercase()
        return when {
            f in barFamilies -> "bar_chart"
            f in clockFamilies || f.contains("clock") -> "clock"
            f in numberLineFamilies || f.contains("number-line") -> "number_line"
            f in matchstickFamilies || f.contains("matchstick") -> "matchsticks"
            f in cubeFamilies || f.contains("cube") || f.contains("cuboid") -> "cube_net"
            f in gridFamilies || f.startsWith("grid-") -> "grid"
            f in polygonFamilies -> "polygon"
            f in tableFamilies || f.contains("table") || f.contains("balance") -> "table"
            else -> null
        }
    }
    fun isVisualFamily(family: String): Boolean = kind(family) != null

    /** Conservative minimums from audited visual-risk/context evidence, not copied artwork counts. */
    fun fullTarget(contestId: String, grade: Int, stageOrCategory: String? = null): Int = when (contestId) {
        "alfik" -> if (grade in 1..3) 3 else if (grade in 4..8) 2 else 0
        "kangur" -> when (grade) { 2 -> 8; 3,4 -> 10; 5,6 -> 10; 7,8 -> 9; else -> 0 }
        "leon" -> when (grade) { 1 -> 3; 2 -> 2; 3 -> 1; 6 -> 2; else -> 0 }
        "olimpus" -> when (grade) { 4 -> 11; 5 -> 9; 6 -> 10; 7 -> 3; 8 -> 2; else -> 0 }
        "puchacz" -> {
            val stage = Regex("[123]").find(stageOrCategory.orEmpty())?.value ?: "1"
            when (stage) {
                "1" -> when (grade) { 1 -> 5; 2 -> 6; 3 -> 5; else -> 0 }
                "2" -> when (grade) { 1 -> 5; 2 -> 7; 3 -> 5; else -> 0 }
                else -> when (grade) { 1 -> 6; 2 -> 4; 3 -> 2; else -> 0 }
            }
        }
        "omj" -> 0
        else -> 0
    }
    fun scaledTarget(contestId: String, grade: Int, stageOrCategory: String?, count: Int, fullCount: Int): Int {
        if (count < 5 || fullCount <= 0) return 0
        val full = fullTarget(contestId, grade, stageOrCategory)
        if (full <= 0) return 0
        return ceil(count.toDouble() * full / fullCount).toInt().coerceIn(1, count)
    }
}
