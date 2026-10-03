package com.example.data.generator

import kotlin.random.Random
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class GeneratedQuestionQualityTest {

    @Test
    fun duplicateAnswerTextsAreRejected() {
        assertFalse(
            GeneratedQuestionQuality.hasUniqueOptionTexts(
                listOf("1", "2", "2", "4")
            )
        )
    }

    @Test
    fun equivalentNumericFormatsAreRejectedAsDuplicates() {
        assertFalse(
            GeneratedQuestionQuality.hasUniqueOptionTexts(
                listOf("1", "2", "2,0", "4")
            )
        )
        assertFalse(
            GeneratedQuestionQuality.hasUniqueOptionTexts(
                listOf("1", "2.00", "2", "4")
            )
        )
    }

    @Test
    fun differentAnswerValuesAreAccepted() {
        assertTrue(
            GeneratedQuestionQuality.hasUniqueOptionTexts(
                listOf("1", "2", "3", "4")
            )
        )
    }

    @Test
    fun obviousPolishYearInflectionErrorsAreRejected() {
        assertTrue(
            GeneratedQuestionQuality.hasObviousPolishNumeralAgreementIssue(
                "Ola miała 3 lat, a Krzyś miał 1 lat."
            )
        )
        assertFalse(
            GeneratedQuestionQuality.hasObviousPolishNumeralAgreementIssue(
                "Ola miała 3 lata, a Krzyś miał 1 rok."
            )
        )
        assertFalse(
            GeneratedQuestionQuality.hasObviousPolishNumeralAgreementIssue(
                "Ania miała 12 lat, a Bartek 22 lata."
            )
        )
    }

    @Test
    fun offlineChoiceBuilderSkipsEquivalentDuplicateDistractors() {
        val question = QuestionBuilder.buildChoice(
            num = 1,
            prompt = "Ile?",
            correctText = "1",
            wrongOptions = listOf(
                "2" to "Błąd 1",
                "2,0" to "Ten sam wynik zapisany inaczej",
                "3" to "Błąd 2",
                "4" to "Błąd 3"
            ),
            points = 1,
            difficulty = 1,
            skill = "Test",
            fullSolution = "Wynik to 1.",
            rng = Random(0),
            optionCount = 4
        )

        assertEquals(4, question.options.size)
        assertTrue(
            GeneratedQuestionQuality.hasUniqueOptionTexts(
                question.options.map { it.text }
            )
        )
        assertEquals("1", question.options.first { it.id == question.correctAnswer }.text)
    }
}
