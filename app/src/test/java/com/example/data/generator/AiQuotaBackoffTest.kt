package com.example.data.generator

import org.junit.Assert.assertEquals
import org.junit.Test

class AiQuotaBackoffTest {
    @Test fun retryIsBlockedForTenMinutesAfterProviderQuotaError() {
        val now = 1_800_000_000_000L
        val until = AiQuotaBackoff.nextAllowedAt(now)
        assertEquals(now + 600_000L, until)
        assertEquals(10, AiQuotaBackoff.remainingMinutes(until, now))
        assertEquals(1, AiQuotaBackoff.remainingMinutes(until, now + 599_999L))
        assertEquals(0, AiQuotaBackoff.remainingMinutes(until, now + 600_000L))
    }

    @Test fun invalidOrStaleTimestampNeverLocksUserOut() {
        val now = 1_800_000_000_000L
        assertEquals(0, AiQuotaBackoff.remainingMinutes(0L, now))
        assertEquals(0, AiQuotaBackoff.remainingMinutes(now - 1L, now))
        assertEquals(0, AiQuotaBackoff.remainingMinutes(now + 86_400_000L, now))
    }
}
