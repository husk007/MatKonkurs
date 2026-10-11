package com.example.data.generator

import com.example.data.model.OpenEvaluationResult

/** Versioned practice rubric. AI supplies evidence, never a score or penalty. */
object AnswerReviewPolicy {
    const val VERSION = "descriptive-practice-v1"
    val descriptiveTypes = setOf("short_text", "open_reasoning")

    data class Verdict(
        val answerCorrect: Boolean,
        val reasoning: String,
        val keyValid: Boolean,
        val confidence: Double,
        val feedback: String
    )

    fun combine(type: String, points: Int, first: Verdict, second: Verdict, scoringModel: String? = null): OpenEvaluationResult {
        require(type in descriptiveTypes && points > 0)
        for (v in listOf(first, second)) {
            require(v.confidence.isFinite() && v.confidence in 0.0..1.0)
            require(v.reasoning in setOf("correct", "partial", "incorrect", "missing", "not_required"))
            require(v.feedback.isNotBlank() && v.feedback.length <= 1200)
        }
        // Disagreement/uncertainty is a REVIEW problem, never a pupil's wrong answer.
        if (!first.keyValid || !second.keyValid || first.confidence < .85 || second.confidence < .85 ||
            first.answerCorrect != second.answerCorrect || first.reasoning != second.reasoning ||
            (type == "open_reasoning" && first.reasoning == "not_required") ||
            (type == "short_text" && first.reasoning != "not_required")) {
            throw ReviewNotReadyException()
        }
        val conclusion = if (first.answerCorrect) 1.0 else 0.0
        val reasoning = when (first.reasoning) { "correct" -> 1.0; "partial" -> .5; else -> 0.0 }
        val fraction = if (type == "short_text") conclusion else .5 * conclusion + .5 * reasoning
        val awarded = if (type == "open_reasoning" && scoringModel == "omj_open") {
            when {
                first.answerCorrect && first.reasoning == "correct" -> points.toDouble()
                first.reasoning == "partial" || first.reasoning == "correct" -> minOf(1.0, points.toDouble())
                else -> 0.0
            }
        } else points * fraction
        val matched = buildList {
            if (first.answerCorrect) add("Poprawny wynik / odpowied\u017a")
            if (type == "open_reasoning" && reasoning > 0) add(if (reasoning == 1.0) "Poprawne uzasadnienie" else "Cz\u0119\u015bciowo poprawne uzasadnienie")
        }
        val missing = buildList {
            if (!first.answerCorrect) add("Poprawny wynik / odpowied\u017a")
            if (type == "open_reasoning" && reasoning < 1) add("Pe\u0142ne poprawne uzasadnienie")
        }
        return OpenEvaluationResult(
            awardedPoints = awarded,
            maxPoints = points.toDouble(),
            matchedCriteria = matched,
            missingCriteria = missing,
            feedbackForStudent = first.feedback,
            needsHumanReview = false
        )
    }
}

class ReviewNotReadyException : IllegalStateException("Descriptive answer needs review")
