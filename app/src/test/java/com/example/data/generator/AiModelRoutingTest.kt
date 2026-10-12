package com.example.data.generator

import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AiModelRoutingTest {
    private val defaultConfig: (String) -> String = { "" }

    @Test fun basicGradesUseLiteForBothIndependentCalls() {
        listOf(
            ContestType.PUCHACZ to 3,
            ContestType.KANGUR to 4,
            ContestType.ALFIK to 3,
            ContestType.LEON to 3
        ).forEach { (contest, grade) ->
            val route = AiModelRouting.select(contest, grade, DifficultyLevel.CONTEST, "quick", defaultConfig)
            assertEquals(AiModelRouting.Tier.BASIC, route.tier)
            assertEquals(AiModelRouting.LITE, route.generation)
            assertEquals(AiModelRouting.LITE, route.verification)
            assertEquals("lite-lite", route.signature)
        }
    }

    @Test fun olderGradesUseLiteWriterAndFlashAnswerBlindVerifier() {
        listOf(
            ContestType.KANGUR to 5,
            ContestType.ALFIK to 7,
            ContestType.LEON to 6,
            ContestType.OLIMPUS to 4,
            ContestType.CUSTOM to 8
        ).forEach { (contest, grade) ->
            val route = AiModelRouting.select(contest, grade, DifficultyLevel.CONTEST, "quick", defaultConfig)
            assertEquals(AiModelRouting.Tier.ADVANCED, route.tier)
            assertEquals(AiModelRouting.LITE, route.generation)
            assertEquals(AiModelRouting.FLASH, route.verification)
        }
    }

    @Test fun olympiadAndHardReasoningRetainStrongerVerification() {
        val omj = AiModelRouting.select(ContestType.OMJ, 6, DifficultyLevel.CONTEST, "quick", defaultConfig)
        assertEquals(AiModelRouting.Tier.OLYMPIAD, omj.tier)
        assertEquals(AiModelRouting.FLASH, omj.generation)
        assertEquals(AiModelRouting.FLASH, omj.verification)
        val hard = AiModelRouting.select(ContestType.KANGUR, 3, DifficultyLevel.HARD, "quick", defaultConfig)
        assertEquals(AiModelRouting.Tier.ADVANCED, hard.tier)
        assertEquals(AiModelRouting.FLASH, hard.verification)
        val open = AiModelRouting.select(ContestType.PUCHACZ, 3, DifficultyLevel.CONTEST, "open_training", defaultConfig)
        assertEquals(AiModelRouting.Tier.ADVANCED, open.tier)
    }

    @Test fun remoteConfigDoesNotAllowUnknownOrUnsafeModels() {
        val invalid: (String) -> String = { "not-available-experimental-model" }
        val route = AiModelRouting.select(ContestType.LEON, 2, DifficultyLevel.CONTEST, "quick", invalid)
        assertEquals(AiModelRouting.LITE, route.generation)
        assertEquals(AiModelRouting.LITE, route.verification)

        val forceLite: (String) -> String = { AiModelRouting.LITE }
        val olympiad = AiModelRouting.select(ContestType.OMJ, 8, DifficultyLevel.HARD, "full", forceLite)
        assertEquals(AiModelRouting.FLASH, olympiad.verification)
        assertEquals(AiModelRouting.FLASH, olympiad.generation)
    }

    @Test fun validOverridesAffectOnlySelectedTierAndAreVisibleInSignature() {
        val upgraded: (String) -> String = { key ->
            if (key == "ai_model_basic_verification") AiModelRouting.FLASH else ""
        }
        val easy = AiModelRouting.select(ContestType.KANGUR, 3, DifficultyLevel.CONTEST, "quick", upgraded)
        assertEquals(AiModelRouting.LITE, easy.generation)
        assertEquals(AiModelRouting.FLASH, easy.verification)
        assertEquals("lite-flash", easy.signature)
        assertEquals(6, AiModelRouting.defaults().size)
        assertTrue(AiModelRouting.defaults().containsKey("ai_model_olympiad_verification"))
        val higher = AiModelRouting.select(ContestType.KANGUR, 6, DifficultyLevel.CONTEST, "quick", upgraded)
        assertNotEquals(easy.tier, higher.tier)
    }
}
