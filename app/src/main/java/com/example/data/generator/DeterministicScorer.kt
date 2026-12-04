package com.example.data.generator

import com.example.data.model.OpenEvaluationResult
import com.example.data.model.Question
import com.example.data.model.QuestionEvaluation
import com.example.data.model.TestResult
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

object DeterministicScorer {
    fun scoreTest(
        testId: String, studentName: String, contestId: String, contestName: String,
        grade: Int, category: String? = null, stage: String? = null,
        profileVersion: String = "4.0", mode: String, scoringModel: String,
        startPoints: Int, maxPoints: Int, questions: List<Question>,
        studentAnswers: Map<String, String>, durationSeconds: Long,
        isDemoOffline: Boolean = false,
        descriptiveReviews: Map<String, OpenEvaluationResult> = emptyMap()
    ): TestResult {
        val evaluations = questions.map { q ->
            val raw = studentAnswers[q.id]?.trim()
            val skipped = raw.isNullOrEmpty() || raw.equals("BRAK", ignoreCase = true)
            var review: OpenEvaluationResult? = null
            val points: Double
            val correct: Boolean
            if (skipped) {
                points = 0.0; correct = false
            } else if (q.type in AnswerReviewPolicy.descriptiveTypes) {
                // There is deliberately no string-match fallback for descriptive answers.
                review = descriptiveReviews[q.id] ?: throw ReviewNotReadyException()
                require(!review.needsHumanReview && review.maxPoints == q.points.toDouble() &&
                    review.awardedPoints.isFinite() && review.awardedPoints in 0.0..review.maxPoints)
                points = review.awardedPoints
                correct = points == review.maxPoints
            } else if ((scoringModel == "olimpus" || scoringModel == "logika") && q.type == "multiple_choice") {
                val expected = extractAllLetters(q.correctAnswer)
                val actual = extractAllLetters(raw!!)
                points = listOf("A", "B", "C", "D").sumOf { if ((it in expected) == (it in actual)) 1.0 else -1.0 }
                correct = points == 4.0
            } else if (scoringModel == "fenek" && q.type == "multiple_choice") {
                val expected = if (q.correctAnswer.equals("NONE", true)) emptySet() else extractAllLetters(q.correctAnswer)
                val actual = if (raw.equals("NONE", true)) emptySet() else extractAllLetters(raw!!)
                val ok = if (expected.isEmpty()) actual.isEmpty() else actual.isNotEmpty() && actual.all { it in expected }
                points = if (ok) q.points.toDouble() else 0.0
                correct = ok
            } else if (scoringModel == "omj_test" && q.type == "true_false_statements") {
                val expected = parseStatementsAnswer(q.correctAnswer)
                val actual = parseStatementsAnswer(raw!!)
                val matches = listOf("a", "b", "c").count { expected[it] != null && expected[it] == actual[it] }
                points = when (matches) { 3 -> 1.0; 2 -> .5; else -> 0.0 }
                correct = matches == 3
            } else {
                correct = checkAnswer(q, raw!!)
                points = if (correct) q.points.toDouble() else when (scoringModel) {
                    "kangur", "alfik" -> -.25 * q.points
                    "olimpus_winter" -> -1.0 * q.points
                    else -> 0.0
                }
            }
            QuestionEvaluation(
                question = q, studentAnswer = raw, isCorrect = correct,
                isSkipped = skipped, pointsAwarded = points, explanation = q.fullSolution,
                distractorReason = if (review != null) null else if (!correct && !skipped) findDistractorReason(q, raw) else null,
                skill = q.skill, openEvaluation = review
            )
        }
        val earned = evaluations.sumOf { it.pointsAwarded }
        val total = (startPoints + earned).coerceAtLeast(0.0)
        val maximum = if (maxPoints > 0) maxPoints else startPoints + questions.sumOf { it.points }
        val percentage = if (maximum > 0) (100.0 * total / maximum).coerceIn(0.0, 100.0) else 0.0
        val completed = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.forLanguageTag("pl-PL"))
            .apply { timeZone = TimeZone.getTimeZone("Europe/Warsaw") }.format(Date())
        val reviewed = descriptiveReviews.isNotEmpty()
        return TestResult(
            testId = testId, studentName = studentName, contestId = contestId, contestName = contestName,
            grade = grade, category = category, stage = stage,
            profileVersion = if (reviewed) "$profileVersion-${AnswerReviewPolicy.VERSION}" else profileVersion,
            mode = mode,
            scoringModel = if (reviewed) "$scoringModel-${AnswerReviewPolicy.VERSION}" else scoringModel,
            startPoints = startPoints, earnedPoints = earned, totalPoints = total,
            maxPoints = maximum, percentage = percentage,
            correctCount = evaluations.count { it.isCorrect },
            // Incomplete credit is displayed separately, not called a wrong final answer.
            wrongCount = evaluations.count { !it.isCorrect && !it.isSkipped && it.pointsAwarded <= 0 },
            skippedCount = evaluations.count { it.isSkipped }, totalQuestions = questions.size,
            durationSeconds = durationSeconds, completedAt = completed, evaluations = evaluations,
            isDemoOffline = isDemoOffline
        )
    }

    private fun parseStatementsAnswer(input: String): Map<String, Boolean> {
        val result = mutableMapOf<String, Boolean>()
        val keys = listOf("a", "b", "c")
        var index = 0
        for (part in input.split(",", ";", " ").filter { it.isNotBlank() }) {
            val pieces = part.trim().split(":", "=")
            val key = if (pieces.size == 2) pieces[0].trim().lowercase().removeSurrounding("(", ")") else keys.getOrNull(index++) ?: continue
            val value = pieces.last().trim().uppercase()
            val parsed = when (value) {
                "T", "P", "1", "TRUE", "TAK" -> true
                "N", "F", "0", "FALSE", "NIE" -> false
                else -> null
            }
            if (parsed != null) result[key] = parsed
        }
        return result
    }

    fun checkAnswer(question: Question, rawAnswer: String): Boolean {
        if (question.type in AnswerReviewPolicy.descriptiveTypes) throw ReviewNotReadyException()
        val expected = question.correctAnswer.trim()
        val user = rawAnswer.trim()
        if (expected.isEmpty() || user.isEmpty()) return false
        return when (question.type) {
            "single_choice" -> {
                val expectedLetter = extractOptionLetter(expected)
                val userLetter = extractOptionLetter(user)
                val userOption = question.options.find { it.id.equals(userLetter ?: user, true) }
                val expectedOption = question.options.find { it.id.equals(expectedLetter ?: expected, true) }
                if (userOption != null && expectedOption != null) userOption.id.equals(expectedOption.id, true)
                else equivalentScalar(userOption?.text ?: user, expectedOption?.text ?: expected)
            }
            "multiple_choice" -> {
                val a = extractAllLetters(expected); val b = extractAllLetters(user)
                a.isNotEmpty() && a == b
            }
            "true_false_statements" -> {
                val a = parseStatementsAnswer(expected); val b = parseStatementsAnswer(user)
                a.isNotEmpty() && a == b
            }
            "numeric" -> equivalentScalar(user, expected)
            else -> user.equals(expected, true)
        }
    }

    private fun equivalentScalar(a: String, b: String): Boolean {
        if (normalizeText(a) == normalizeText(b)) return true
        val x = scalar(a); val y = scalar(b)
        return x != null && y != null && x.first == y.first && (x.second.isEmpty() || y.second.isEmpty() || x.second == y.second)
    }
    private fun scalar(text: String): Pair<java.math.BigDecimal, String>? {
        // Do not accept a correct number merely occurring inside a calculation/negation.
        val match = Regex("""^\s*([-+]?\d+(?:[.,]\d+)?)\s*([\p{L}]+(?:\u00b2|\u00b3)?|%)?\s*[.!]?\s*$""").matchEntire(text) ?: return null
        val value = match.groupValues[1].replace(',', '.').toBigDecimalOrNull()?.stripTrailingZeros() ?: return null
        val unit = when (val u = match.groupValues[2].lowercase(Locale.ROOT)) {
            "z\u0142", "zl", "pln", "z\u0142oty", "z\u0142ote", "z\u0142otych" -> "pln"
            "l", "litr", "litry", "litr\u00f3w" -> "l"
            "godzina", "godziny", "godzin", "h" -> "h"
            "minuta", "minuty", "minut", "min" -> "min"
            else -> u
        }
        return value to unit
    }
    private fun extractOptionLetter(input: String): String? {
        return Regex("""(?i)^(?:odp(?:owied\u017a)?\.?\s*|opcja\s*)?\[?([A-E])(?:\]|\)|\.)?\s*$""")
            .matchEntire(input.trim())?.groupValues?.get(1)?.uppercase()
    }
    private fun extractAllLetters(input: String): Set<String> = Regex("""(?i)\b[A-E]\b""")
        .findAll(input).map { it.value.uppercase() }.toSet()
    private fun normalizeText(input: String): String = input.trim().lowercase(Locale.forLanguageTag("pl-PL"))
        .replace(Regex("""\s+"""), " ").trimEnd('.', ';')
    private fun findDistractorReason(question: Question, chosen: String?): String {
        val specific = question.distractorReasons[extractOptionLetter(chosen.orEmpty()) ?: chosen.orEmpty()]
        return specific ?: "Por\u00f3wnaj odpowied\u017a z rozwi\u0105zaniem. Nie ustalono przyczyny b\u0142\u0119du."
    }
}
