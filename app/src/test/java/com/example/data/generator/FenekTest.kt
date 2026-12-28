package com.example.data.generator

import com.example.data.model.ContestType
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import org.junit.Assert.*
import org.junit.Test

/** Fenek per the publicly described 2026/27 regulamin and format, same catalog as web/src/fenek-core.js. */
class FenekTest {
    @Test fun papersFollowTheRulesAndScoring() {
        assertEquals(listOf(1, 2, 3, 4), ContestType.FENEK.grades)
        for (grade in 1..4) {
            val p = ContestRegistry.getProfile(ContestType.FENEK, grade)
            assertEquals(45, p.durationMinutes); assertEquals(0, p.startPoints); assertEquals(24, p.maxPoints)
            val test = OfflineQuestionBank.generateOfflineTest(ContestType.FENEK, grade, "full", null)
            assertEquals(24, test.questions.size)
            for (q in test.questions) {
                assertEquals("multiple_choice", q.type)
                assertEquals(4, q.options.size)
                assertEquals(4, q.options.map { it.id }.toSet().size)
                assertFalse(q.prompt.contains('{') || q.fullSolution.contains('{'))
                assertTrue(q.correctAnswer, q.correctAnswer == "NONE" ||
                    q.correctAnswer.split(",").all { it in listOf("A", "B", "C", "D") })
            }
            fun score(a: Map<String, String>) = DeterministicScorer.scoreTest("t", "u", "fenek", "Fenek", grade, mode = "full",
                scoringModel = test.scoringModel, startPoints = test.startPoints, maxPoints = test.maxPoints, questions = test.questions,
                studentAnswers = a, durationSeconds = 60).totalPoints
            assertEquals(24.0, score(test.questions.associate { it.id to it.correctAnswer }), 0.0)
            assertEquals(0.0, score(emptyMap()), 0.0)
        }
    }

    @Test fun subsetCreditScoringMatchesRegulamin() {
        fun q(correct: String) = Question(
            id = "x", number = 1, type = "multiple_choice", prompt = "p",
            options = listOf("A", "B", "C", "D").map { QuestionOption(it, it) }, points = 1, difficulty = 1,
            skill = "t", correctAnswer = correct, fullSolution = "s"
        )
        fun score(correct: String, answer: String): Double = DeterministicScorer.scoreTest(
            "t", "u", "fenek", "Fenek", 3, mode = "full", scoringModel = "fenek", startPoints = 0, maxPoints = 1,
            questions = listOf(q(correct)), studentAnswers = mapOf("x" to answer), durationSeconds = 10
        ).totalPoints
        // Two correct options (B,D): any non-empty subset of {B,D} earns the point.
        assertEquals(1.0, score("B,D", "B"), 0.0)
        assertEquals(1.0, score("B,D", "D"), 0.0)
        assertEquals(1.0, score("B,D", "B,D"), 0.0)
        // Any incorrect option included, or no selection at all, loses the point.
        assertEquals(0.0, score("B,D", "B,A"), 0.0)
        assertEquals(0.0, score("B,D", "A"), 0.0)
        assertEquals(0.0, score("B,D", "NONE"), 0.0)
        // Zero correct options (the "NONE" case): only deliberately selecting nothing earns the point.
        assertEquals(1.0, score("NONE", "NONE"), 0.0)
        assertEquals(0.0, score("NONE", "A"), 0.0)
    }

    @Test fun romanNumeralsRenderCorrectly() {
        assertEquals("XIV", FenekCore.render("{R:a}", mapOf("a" to 14L)))
        assertEquals("XC", FenekCore.render("{R:a}", mapOf("a" to 90L)))
        assertEquals("I", FenekCore.render("{R:a}", mapOf("a" to 1L)))
        assertEquals("CL", FenekCore.render("{R:a}", mapOf("a" to 150L)))
    }

    @Test fun eligibleFamilyPoolGrowsWithGrade() {
        assertEquals(24, FenekCore.families.count { it.minGrade <= 1 })
        assertEquals(32, FenekCore.families.count { it.minGrade <= 2 })
        assertEquals(40, FenekCore.families.count { it.minGrade <= 3 })
        assertEquals(48, FenekCore.families.count { it.minGrade <= 4 })
        assertEquals(48, FenekCore.families.map { it.id }.toSet().size)
    }

    @Test fun claimsStyleAlwaysHasExactlyTwoTrueEquations() {
        for (id in listOf("claims-verify-basic", "claims-verify-harder")) {
            val f = FenekCore.families.first { it.id == id }
            assertEquals("claims", f.style)
            val r = FenekCore.Random32(123L)
            repeat(500) {
                val item = FenekCore.instantiate(f, f.minGrade, r)
                assertEquals(4, item.options.size)
                assertEquals(2, item.correct.size)
                assertTrue(item.correct.all { it in 0..3 })
                assertFalse(item.options.any { it.contains('{') || it.contains('}') })
            }
        }
    }

    @Test fun markDivisibleBothNeverHasAZeroCandidate() {
        val f = FenekCore.families.first { it.id == "mark-divisible-both" }
        val r = FenekCore.Random32(7L)
        repeat(500) {
            val item = FenekCore.instantiate(f, f.minGrade, r)
            assertFalse(item.options.any { it == "0" })
        }
    }

    // Regression (owner report 2026-12): a plain random candidate is a multiple of `ans` with
    // probability only 1/ans, so these "zaznacz wszystkie liczby podzielne przez..." questions
    // almost always had zero correct options among the four once `ans` grew past ~4 - a printed
    // paper with no right answer to find. Every "div" family must always have a real,
    // non-trivial answer: at least one but not all four options divisible.
    @Test fun everyMarkDivisibleFamilyAlwaysHasOneToThreeCorrectOptions() {
        for (id in listOf("mark-divisible", "mark-divisible-harder", "mark-divisible-both", "mark-divisible-hardest")) {
            val f = FenekCore.families.first { it.id == id }
            assertEquals(id, "div", f.kind)
            val r = FenekCore.Random32(31L)
            repeat(500) {
                val item = FenekCore.instantiate(f, f.minGrade, r)
                assertEquals(4, item.options.size)
                assertTrue("$id: ${item.correct.size} correct among ${item.options}", item.correct.size in 1..3)
            }
        }
    }

    @Test fun romanSumAndDiffRenderOptionsAsRomanNumerals() {
        val romanPattern = Regex("^[MDCLXVI]+$")
        for (id in listOf("roman-sum", "roman-diff")) {
            val f = FenekCore.families.first { it.id == id }
            assertEquals("roman", f.kind)
            val r = FenekCore.Random32(55L)
            repeat(300) {
                val item = FenekCore.instantiate(f, f.minGrade, r)
                assertEquals(4, item.options.size)
                assertTrue(item.options.all { romanPattern.matches(it) })
            }
        }
    }
}
