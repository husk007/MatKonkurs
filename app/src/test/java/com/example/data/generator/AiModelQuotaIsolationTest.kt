package com.example.data.generator

import org.junit.Assert.assertEquals
import org.junit.Test

class AiModelQuotaIsolationTest {
    @Test fun exhaustedFlashDoesNotBlockIndependentLiteOnlyRoute() {
        val now = 1_800_000_000_000L
        GenerationEnvironment.rememberQuotaExceeded(AiModelRouting.FLASH, now)
        assertEquals(10, GenerationEnvironment.quotaWaitMinutes(AiModelRouting.FLASH, now))
        assertEquals(0, GenerationEnvironment.quotaWaitMinutes(AiModelRouting.LITE, now))
        assertEquals(0, GenerationEnvironment.quotaWaitMinutes(AiModelRouting.FLASH, now + 600_000L))
    }

    @Test fun liteFailureIsTrackedSeparately() {
        val now = 1_800_100_000_000L
        GenerationEnvironment.rememberQuotaExceeded(AiModelRouting.LITE, now)
        assertEquals(10, GenerationEnvironment.quotaWaitMinutes(AiModelRouting.LITE, now))
        assertEquals(0, GenerationEnvironment.quotaWaitMinutes(AiModelRouting.FLASH, now))
    }
}
