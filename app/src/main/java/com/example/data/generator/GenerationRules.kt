package com.example.data.generator

import kotlin.math.roundToInt

/**
 * Shared rules for deciding how many questions to generate and which profile
 * block applies to each generated question. Keeping this in one place prevents
 * the online and offline generators from drifting apart.
 */
object GenerationRules {

    fun questionCount(profile: ContestProfile, mode: String, requestedCount: Int): Int {
        return when (mode) {
            "quick" -> requestedCount.coerceIn(5, 20)
            "practice" -> 3
            "mistake_training" -> 8
            "open_training" -> requestedCount.coerceIn(1, 20)
            else -> profile.totalQuestions
        }
    }

    fun targetRules(profile: ContestProfile, count: Int): List<QuestionBlockRule> {
        if (count <= 0) return emptyList()

        val expanded = profile.questionBlocks.flatMap { block ->
            List(block.count) { block }
        }
        if (expanded.isEmpty()) return emptyList()
        if (count == expanded.size) return expanded
        if (count == 1) return listOf(expanded[expanded.lastIndex / 2])

        // Sample the whole contest difficulty curve instead of taking only the
        // easiest first block for shorter training modes.
        return List(count) { index ->
            val sourceIndex = (
                index.toDouble() * expanded.lastIndex.toDouble() / (count - 1).toDouble()
            ).roundToInt().coerceIn(0, expanded.lastIndex)
            expanded[sourceIndex]
        }
    }

    fun scaledStartPoints(profile: ContestProfile, mode: String, count: Int): Int {
        if (mode == "full" || count == profile.totalQuestions) return profile.startPoints
        if (profile.startPoints == 0 || profile.totalQuestions == 0) return 0

        val perQuestion = profile.startPoints.toDouble() / profile.totalQuestions.toDouble()
        return (perQuestion * count).roundToInt()
    }
}
