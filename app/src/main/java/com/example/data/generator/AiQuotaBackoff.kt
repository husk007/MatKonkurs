package com.example.data.generator

/**
 * Short, conservative client cooldown after a real Gemini 429.
 * Provider quotas may be minute/day/project/model dependent. The cooldown does
 * not claim that a quota resets when it expires; it only prevents rapid repeats.
 */
internal object AiQuotaBackoff {
    const val COOLDOWN_MILLIS: Long = 10L * 60L * 1000L

    fun nextAllowedAt(nowMillis: Long): Long = nowMillis + COOLDOWN_MILLIS

    fun remainingMillis(blockedUntilMillis: Long, nowMillis: Long): Long {
        if (blockedUntilMillis <= nowMillis) return 0L
        val remaining = blockedUntilMillis - nowMillis
        // If system time moved backwards dramatically, do not lock the app forever.
        return if (remaining > COOLDOWN_MILLIS) 0L else remaining
    }

    fun remainingMinutes(blockedUntilMillis: Long, nowMillis: Long): Int {
        val remaining = remainingMillis(blockedUntilMillis, nowMillis)
        return if (remaining == 0L) 0 else ((remaining + 59_999L) / 60_000L).toInt()
    }
}

internal class AiQuotaCooldownException(val modelName: String) : IllegalStateException("ai-quota-cooldown")
