package com.example.data.generator

import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel

/**
 * Explicit, testable model routing. Defaults work offline without Remote Config,
 * and values fetched from Remote Config are restricted to known supported models.
 * Never silently downgrade olympiad verification to Lite.
 */
internal object AiModelRouting {
    const val LITE = "gemini-3.5-flash-lite"
    const val FLASH = "gemini-3.8-flash"
    private val allowed = setOf(LITE, FLASH)

    enum class Tier(val key: String) {
        BASIC("basic"),
        ADVANCED("advanced"),
        OLYMPIAD("olympiad")
    }

    data class Route(
        val tier: Tier,
        val generation: String,
        val verification: String
    ) {
        val signature: String
            get() = listOf(generation, verification).joinToString("-") { if (it == AiModelRouting.LITE) "lite" else "flash" }
    }

    fun tier(contest: ContestType, grade: Int, difficulty: DifficultyLevel, mode: String): Tier {
        if (contest == ContestType.OMJ) return Tier.OLYMPIAD
        if (difficulty == DifficultyLevel.HARD || mode == "open_training") return Tier.ADVANCED
        return when (contest) {
            ContestType.PUCHACZ -> Tier.BASIC
            ContestType.LEON -> if (grade <= 3) Tier.BASIC else Tier.ADVANCED
            ContestType.ALFIK -> if (grade <= 3) Tier.BASIC else Tier.ADVANCED
            ContestType.KANGUR -> if (grade <= 4) Tier.BASIC else Tier.ADVANCED
            else -> Tier.ADVANCED
        }
    }

    /** Key names are stable Firebase Remote Config client parameters. */
    fun key(tier: Tier, stage: String): String = "ai_model_${tier.key}_$stage"

    fun defaultFor(tier: Tier, stage: String): String {
        if (tier == Tier.OLYMPIAD) return FLASH
        if (tier == Tier.BASIC) return LITE
        return if (stage == "generation") LITE else FLASH
    }

    fun defaults(): Map<String, Any> = Tier.entries.flatMap { tier ->
        listOf("generation", "verification").map { stage ->
            key(tier, stage) to (defaultFor(tier, stage) as Any)
        }
    }.toMap()

    fun select(
        contest: ContestType, grade: Int, difficulty: DifficultyLevel, mode: String,
        remote: (String) -> String
    ): Route {
        val tier = tier(contest, grade, difficulty, mode)
        fun pick(stage: String): String {
            val fallback = defaultFor(tier, stage)
            val candidate = remote(key(tier, stage)).trim()
            if (candidate !in allowed) return fallback
            // Protect Olympiad from an accidental Lite downgrade in the console.
            if (tier == Tier.OLYMPIAD && candidate == LITE) return FLASH
            return candidate
        }
        return Route(tier, pick("generation"), pick("verification"))
    }
}
