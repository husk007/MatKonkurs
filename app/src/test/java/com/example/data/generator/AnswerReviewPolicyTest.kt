package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

/** Uses production models/policy in Gradle tests; model verdicts are explicit fixtures. */
class AnswerReviewPolicyTest {
    private fun verdict(reason: String = "correct") = AnswerReviewPolicy.Verdict(true, reason, true, .95, "Ocena testowa")
    @Test fun finalAnswerWithoutDerivationGetsItsPartOnly() {
        val v = verdict("missing")
        val r = AnswerReviewPolicy.combine("open_reasoning", 2, v, v)
        assertEquals(1.0, r.awardedPoints, .0001)
        assertFalse(r.needsHumanReview)
        assertEquals(1, r.matchedCriteria.size)
        assertEquals(1, r.missingCriteria.size)
    }
    @Test fun shortAnswerDoesNotNeedAProof() {
        val v = verdict("not_required")
        assertEquals(2.0, AnswerReviewPolicy.combine("short_text", 2, v, v).awardedPoints, .0001)
    }
    @Test(expected = ReviewNotReadyException::class)
    fun disagreeingAssessorsDoNotYieldAWrongScore() {
        AnswerReviewPolicy.combine("open_reasoning", 2, verdict(), verdict().copy(answerCorrect = false))
    }
    @Test(expected = ReviewNotReadyException::class)
    fun invalidReferenceAnswerNeedsHumanReview() {
        AnswerReviewPolicy.combine("open_reasoning", 2, verdict().copy(keyValid = false), verdict())
    }
}
