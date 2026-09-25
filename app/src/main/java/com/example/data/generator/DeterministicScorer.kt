package com.example.data.generator

import com.example.data.model.OpenEvaluationResult
import com.example.data.model.Question
import com.example.data.model.QuestionEvaluation
import com.example.data.model.TestResult
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs

object DeterministicScorer {

    fun scoreTest(
        testId: String,
        studentName: String,
        contestId: String,
        contestName: String,
        grade: Int,
        category: String? = null,
        stage: String? = null,
        profileVersion: String = "4.0",
        mode: String,
        scoringModel: String,
        startPoints: Int,
        maxPoints: Int,
        questions: List<Question>,
        studentAnswers: Map<String, String>,
        durationSeconds: Long,
        isDemoOffline: Boolean = false,
        openEvaluations: Map<String, OpenEvaluationResult> = emptyMap()
    ): TestResult {
        var earnedPoints = 0.0
        var correctCount = 0
        var wrongCount = 0
        var skippedCount = 0

        val evaluations = mutableListOf<QuestionEvaluation>()

        for (q in questions) {
            val rawAnswer = studentAnswers[q.id]?.trim()
            val isSkipped = rawAnswer.isNullOrEmpty() || rawAnswer.equals("BRAK", ignoreCase = true)
            val openEvaluation = openEvaluations[q.id]

            var isCorrect = false
            var pointsAwarded = 0.0

            if (isSkipped) {
                skippedCount++
            } else if (q.type == "open_reasoning") {
                pointsAwarded = (openEvaluation?.awardedPoints ?: 0.0)
                    .coerceIn(0.0, q.points.toDouble())
                isCorrect = openEvaluation != null &&
                    !openEvaluation.needsHumanReview &&
                    pointsAwarded >= q.points.toDouble()
                if (isCorrect) correctCount++ else wrongCount++
            } else {
                when (scoringModel) {
                    "olimpus" -> {
                        // Four independent yes/no decisions. A completely blank question is
                        // handled above as "skipped" and changes the score by 0.
                        val expectedLetters = extractAllLetters(q.correctAnswer)
                        val userLetters = extractAllLetters(rawAnswer!!)
                        var score = 0.0
                        for (option in listOf("A", "B", "C", "D")) {
                            val expectedSelected = option in expectedLetters
                            val userSelected = option in userLetters
                            score += if (expectedSelected == userSelected) 1.0 else -1.0
                        }
                        pointsAwarded = score
                        isCorrect = score == 4.0
                        if (isCorrect) correctCount++ else wrongCount++
                    }

                    "omj_test" -> {
                        val expected = parseStatementsAnswer(q.correctAnswer)
                        val user = parseStatementsAnswer(rawAnswer!!)
                        var matches = 0
                        for (key in listOf("a", "b", "c")) {
                            if (expected[key] != null && expected[key] == user[key]) matches++
                        }
                        pointsAwarded = when (matches) {
                            3 -> 1.0
                            2 -> 0.5
                            else -> 0.0
                        }
                        isCorrect = matches == 3
                        if (isCorrect) correctCount++ else wrongCount++
                    }

                    else -> {
                        isCorrect = checkAnswer(q, rawAnswer!!)
                        if (isCorrect) {
                            correctCount++
                            pointsAwarded = q.points.toDouble()
                        } else {
                            wrongCount++
                            pointsAwarded = when (scoringModel) {
                                "kangur", "alfik" -> -0.25 * q.points.toDouble()
                                else -> 0.0
                            }
                        }
                    }
                }
            }

            earnedPoints += pointsAwarded

            val distractorReason = if (!isCorrect && !isSkipped && q.type != "open_reasoning") {
                findDistractorReason(q, rawAnswer)
            } else {
                null
            }

            evaluations += QuestionEvaluation(
                question = q,
                studentAnswer = rawAnswer,
                isCorrect = isCorrect,
                isSkipped = isSkipped,
                pointsAwarded = pointsAwarded,
                explanation = q.fullSolution,
                distractorReason = distractorReason,
                skill = q.skill,
                openEvaluation = openEvaluation
            )
        }

        val totalPoints = (startPoints + earnedPoints).coerceAtLeast(0.0)
        val calculatedMax = if (maxPoints > 0) {
            maxPoints
        } else {
            startPoints + questions.sumOf { it.points }
        }
        val percentage = if (calculatedMax > 0) {
            ((totalPoints / calculatedMax.toDouble()) * 100.0).coerceIn(0.0, 100.0)
        } else {
            0.0
        }

        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale("pl", "PL"))
        dateFormat.timeZone = TimeZone.getTimeZone("Europe/Warsaw")

        return TestResult(
            testId = testId,
            studentName = studentName,
            contestId = contestId,
            contestName = contestName,
            grade = grade,
            category = category,
            stage = stage,
            profileVersion = profileVersion,
            mode = mode,
            scoringModel = scoringModel,
            startPoints = startPoints,
            earnedPoints = earnedPoints,
            totalPoints = totalPoints,
            maxPoints = calculatedMax,
            percentage = percentage,
            correctCount = correctCount,
            wrongCount = wrongCount,
            skippedCount = skippedCount,
            totalQuestions = questions.size,
            durationSeconds = durationSeconds,
            completedAt = dateFormat.format(Date()),
            evaluations = evaluations,
            isDemoOffline = isDemoOffline
        )
    }

    private fun parseStatementsAnswer(input: String): Map<String, Boolean> {
        val result = mutableMapOf<String, Boolean>()
        input.split(",", ";").forEach { rawPart ->
            val part = rawPart.trim()
            if (part.isBlank()) return@forEach
            val pieces = when {
                ":" in part -> part.split(":", limit = 2)
                "=" in part -> part.split("=", limit = 2)
                else -> emptyList()
            }
            if (pieces.size == 2) {
                val key = pieces[0].trim().lowercase()
                    .replace("(", "")
                    .replace(")", "")
                val value = pieces[1].trim().uppercase()
                result[key] = value in setOf("T", "P", "TRUE", "PRAWDA", "1", "TAK")
            }
        }
        return result
    }

    fun checkAnswer(question: Question, rawAnswer: String): Boolean {
        val expected = question.correctAnswer.trim()
        val user = rawAnswer.trim()
        if (expected.isEmpty() || user.isEmpty()) return false

        val expectedLetter = extractOptionLetter(expected)
        val userLetter = extractOptionLetter(user)

        if (expectedLetter != null && userLetter != null &&
            expectedLetter.equals(userLetter, ignoreCase = true)
        ) {
            return true
        }

        if (user.equals(expected, ignoreCase = true)) return true

        return when (question.type) {
            "single_choice" -> {
                val userOpt = question.options.find {
                    it.id.equals(userLetter ?: user, ignoreCase = true)
                }
                val expectedOpt = question.options.find {
                    it.id.equals(expectedLetter ?: expected, ignoreCase = true)
                }

                if (userOpt != null && expectedOpt != null) {
                    if (userOpt.id.equals(expectedOpt.id, ignoreCase = true)) return true
                    if (normalizeText(userOpt.text) == normalizeText(expectedOpt.text)) return true
                    val uNum = normalizeNumber(userOpt.text)
                    val eNum = normalizeNumber(expectedOpt.text)
                    if (uNum != null && eNum != null && abs(uNum - eNum) < 1e-4) return true
                }

                if (userOpt != null) {
                    if (normalizeText(userOpt.text) == normalizeText(expected)) return true
                    val uNum = normalizeNumber(userOpt.text)
                    val eNum = normalizeNumber(expected)
                    if (uNum != null && eNum != null && abs(uNum - eNum) < 1e-4) return true
                }

                if (expectedOpt != null) {
                    if (normalizeText(user) == normalizeText(expectedOpt.text)) return true
                    val uNum = normalizeNumber(user)
                    val eNum = normalizeNumber(expectedOpt.text)
                    if (uNum != null && eNum != null && abs(uNum - eNum) < 1e-4) return true
                }

                normalizeText(user) == normalizeText(expected)
            }

            "multiple_choice" -> {
                val expectedLetters = extractAllLetters(expected)
                val userLetters = extractAllLetters(user)
                expectedLetters.isNotEmpty() &&
                    userLetters.isNotEmpty() &&
                    expectedLetters == userLetters
            }

            "numeric" -> {
                val uNum = normalizeNumber(user)
                val eNum = normalizeNumber(expected)
                if (uNum != null && eNum != null) {
                    abs(uNum - eNum) < 1e-4
                } else {
                    normalizeText(user) == normalizeText(expected)
                }
            }

            "short_text" -> normalizeText(user) == normalizeText(expected)

            // Open reasoning is never graded by string containment.
            "open_reasoning" -> false

            else -> user.equals(expected, ignoreCase = true)
        }
    }

    private fun extractOptionLetter(value: String): String? {
        val trimmed = value.trim()
        if (trimmed.length == 1 && trimmed[0].uppercaseChar() in 'A'..'Z') {
            return trimmed.uppercase()
        }
        val regex = Regex("""^(?:odp(?:owiedź)?\.?\s*|opcja\s*)?\[?([A-Za-z])(?:\]|\)|\.|\s|$)""")
        return regex.find(trimmed)?.groupValues?.get(1)?.uppercase()
    }

    private fun extractAllLetters(value: String): Set<String> =
        Regex("""[A-Ea-e]""").findAll(value).map { it.value.uppercase() }.toSet()

    private fun normalizeNumber(input: String): Double? {
        val normalized = input
            .lowercase(Locale("pl", "PL"))
            .replace(",", ".")
            .replace(Regex("""\s+"""), "")
            .replace(Regex("""(zł|pln|km/h|cm|mm|km|kg|g|m|l|ml|°|%)"""), "")
            .trim()
        return normalized.toDoubleOrNull()
    }

    private fun normalizeText(input: String): String =
        input.trim()
            .lowercase(Locale("pl", "PL"))
            .replace(Regex("""\s+"""), " ")
            .replace(Regex("""[.,;()\[\]-]"""), "")

    private fun findDistractorReason(question: Question, chosenOption: String?): String {
        if (chosenOption == null) return "Brak odpowiedzi."
        val letter = extractOptionLetter(chosenOption) ?: chosenOption.trim().uppercase()
        val specific = question.distractorReasons[letter]
        return if (!specific.isNullOrBlank()) {
            "Najbardziej prawdopodobny błąd: $specific"
        } else {
            "Nie da się jednoznacznie ustalić rodzaju pomyłki na podstawie samej odpowiedzi."
        }
    }
}
