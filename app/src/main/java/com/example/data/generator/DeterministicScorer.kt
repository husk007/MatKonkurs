package com.example.data.generator

import com.example.data.model.Question
import com.example.data.model.QuestionEvaluation
import com.example.data.model.TestResult
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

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
        studentAnswers: Map<String, String>, // questionId -> answer
        durationSeconds: Long,
        isDemoOffline: Boolean = false
    ): TestResult {
        var earnedPoints = 0.0
        var correctCount = 0
        var wrongCount = 0
        var skippedCount = 0

        val evaluations = mutableListOf<QuestionEvaluation>()

        for (q in questions) {
            val rawAnswer = studentAnswers[q.id]?.trim()
            val isSkipped = rawAnswer.isNullOrEmpty() || rawAnswer.equals("BRAK", ignoreCase = true)

            var isCorrect = false
            var pointsAwarded = 0.0

            if (isSkipped) {
                skippedCount++
                pointsAwarded = 0.0
            } else {
                when (scoringModel) {
                    "olimpus" -> {
                        // Current MatKonkurs training model for Olimpus: 4 independent decisions (+1/-1). Source verification is still pending.
                        val expLetters = extractAllLetters(q.correctAnswer)
                        val userLetters = extractAllLetters(rawAnswer!!)
                        var qScore = 0.0
                        for (opt in listOf("A", "B", "C", "D")) {
                            val inExp = expLetters.contains(opt)
                            val inUser = userLetters.contains(opt)
                            if (inExp == inUser) qScore += 1.0 else qScore -= 1.0
                        }
                        pointsAwarded = qScore
                        isCorrect = (qScore == 4.0)
                        if (isCorrect) correctCount++ else wrongCount++
                    }
                    "omj_test" -> {
                        // Current MatKonkurs training scale for the OMJ test: each task has 3 independent
                        // statements. The 1/0.5/0 scale remains edition-dependent until verified against the relevant rules.
                        val expMap = parseStatementsAnswer(q.correctAnswer)
                        val userMap = parseStatementsAnswer(rawAnswer!!)
                        var matches = 0
                        for (key in listOf("a", "b", "c")) {
                            val expVal = expMap[key]
                            val userVal = userMap[key]
                            if (expVal != null && userVal != null && expVal == userVal) {
                                matches++
                            }
                        }
                        pointsAwarded = when (matches) {
                            3 -> 1.0
                            2 -> 0.5
                            else -> 0.0
                        }
                        isCorrect = (matches == 3)
                        if (isCorrect) correctCount++ else wrongCount++
                    }
                    else -> {
                        isCorrect = checkAnswer(q, rawAnswer!!)
                        val questionPoints = q.points.toDouble()
                        if (isCorrect) {
                            correctCount++
                            pointsAwarded = questionPoints
                        } else {
                            wrongCount++
                            pointsAwarded = when (scoringModel) {
                                "kangur", "alfik" -> -0.25 * questionPoints // negative penalty -25%
                                else -> 0.0
                            }
                        }
                    }
                }
            }

            earnedPoints += pointsAwarded

            val distractorReason = if (!isCorrect && !isSkipped) {
                findDistractorReason(q, rawAnswer)
            } else null

            evaluations.add(
                QuestionEvaluation(
                    question = q,
                    studentAnswer = rawAnswer,
                    isCorrect = isCorrect,
                    isSkipped = isSkipped,
                    pointsAwarded = pointsAwarded,
                    explanation = q.fullSolution,
                    distractorReason = distractorReason,
                    skill = q.skill
                )
            )
        }

        val totalPoints = (startPoints + earnedPoints).coerceAtLeast(0.0)
        val calculatedMax = if (maxPoints > 0) maxPoints else (startPoints + questions.sumOf { it.points })
        val percentage = if (calculatedMax > 0) {
            ((totalPoints / calculatedMax.toDouble()) * 100.0).coerceIn(0.0, 100.0)
        } else 0.0

        val dateFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale("pl", "PL"))
        dateFormat.timeZone = TimeZone.getTimeZone("Europe/Warsaw")
        val completedAt = dateFormat.format(Date())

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
            completedAt = completedAt,
            evaluations = evaluations,
            isDemoOffline = isDemoOffline
        )
    }

    private fun parseStatementsAnswer(input: String): Map<String, Boolean> {
        val res = mutableMapOf<String, Boolean>()
        // matches like "a:T,b:N,c:T" or "a=P, b=F" or "1:T, 2:N"
        val pairs = input.split(",", ";", " ")
        val keys = listOf("a", "b", "c")
        var autoIndex = 0
        for (part in pairs) {
            val p = part.trim()
            if (p.isEmpty()) continue
            if (p.contains(":") || p.contains("=")) {
                val pieces = p.split(":", "=")
                if (pieces.size == 2) {
                    val k = pieces[0].trim().lowercase().replace("(", "").replace(")", "")
                    val v = pieces[1].trim().uppercase()
                    val boolVal = v.startsWith("T") || v.startsWith("P") || v == "1" || v.startsWith("TRUE") || v.startsWith("TAK")
                    res[k] = boolVal
                }
            } else {
                // Positional e.g. "T,N,T"
                if (autoIndex < keys.size) {
                    val v = p.uppercase()
                    val boolVal = v.startsWith("T") || v.startsWith("P") || v == "1" || v.startsWith("TRUE") || v.startsWith("TAK")
                    res[keys[autoIndex]] = boolVal
                    autoIndex++
                }
            }
        }
        return res
    }

    /**
     * Highly resilient answer checking that correctly matches user choices
     * whether represented by option letter (A-E), option text, or numeric equivalence.
     */
    fun checkAnswer(question: Question, rawAnswer: String): Boolean {
        val expected = question.correctAnswer.trim()
        val user = rawAnswer.trim()

        if (expected.isEmpty() || user.isEmpty()) return false

        // Extract option letter if possible (e.g. "B" from "B", "B)", "B.", "odpowiedź B")
        val expectedLetter = extractOptionLetter(expected)
        val userLetter = extractOptionLetter(user)

        // 1. Direct letter-to-letter match (e.g. user="B", expected="B")
        if (expectedLetter != null && userLetter != null && expectedLetter.equals(userLetter, ignoreCase = true)) {
            return true
        }

        // 2. Direct string equality (case-insensitive)
        if (user.equals(expected, ignoreCase = true)) return true

        return when (question.type) {
            "single_choice" -> {
                // If user selected a letter (e.g. "B")
                val userOpt = question.options.find { it.id.equals(userLetter ?: user, ignoreCase = true) }
                // If expected specifies a letter (e.g. "B")
                val expectedOpt = question.options.find { it.id.equals(expectedLetter ?: expected, ignoreCase = true) }

                // Check if user choice matches expected option text or value
                if (userOpt != null && expectedOpt != null) {
                    if (userOpt.id.equals(expectedOpt.id, ignoreCase = true)) return true
                    if (normalizeText(userOpt.text) == normalizeText(expectedOpt.text)) return true
                    val uNum = normalizeNumber(userOpt.text)
                    val eNum = normalizeNumber(expectedOpt.text)
                    if (uNum != null && eNum != null && kotlin.math.abs(uNum - eNum) < 1e-4) return true
                }

                // If user selected option letter, check if that option's text equals expected string
                if (userOpt != null) {
                    if (normalizeText(userOpt.text) == normalizeText(expected)) return true
                    val uNum = normalizeNumber(userOpt.text)
                    val eNum = normalizeNumber(expected)
                    if (uNum != null && eNum != null && kotlin.math.abs(uNum - eNum) < 1e-4) return true
                }

                // If expected is an option letter, check if user typed or selected text matching expected option
                if (expectedOpt != null) {
                    if (normalizeText(user) == normalizeText(expectedOpt.text)) return true
                    val uNum = normalizeNumber(user)
                    val eNum = normalizeNumber(expectedOpt.text)
                    if (uNum != null && eNum != null && kotlin.math.abs(uNum - eNum) < 1e-4) return true
                }

                // Check if user text normalized matches expected normalized
                if (normalizeText(user) == normalizeText(expected)) return true

                val uNum = normalizeNumber(user)
                val eNum = normalizeNumber(expected)
                if (uNum != null && eNum != null && kotlin.math.abs(uNum - eNum) < 1e-4) return true

                false
            }

            "multiple_choice" -> {
                // Extract all option letters [A-Z] from both expected and user
                val expectedLetters = extractAllLetters(expected)
                val userLetters = extractAllLetters(user)

                if (expectedLetters.isNotEmpty() && userLetters.isNotEmpty() && expectedLetters == userLetters) {
                    return true
                }

                // Also check normalized comma-separated sets
                val expectedSet = expected.split(",", ";", " ")
                    .map { normalizeText(it) }
                    .filter { it.isNotEmpty() }
                    .toSet()
                val userSet = user.split(",", ";", " ")
                    .map { normalizeText(it) }
                    .filter { it.isNotEmpty() }
                    .toSet()

                expectedSet == userSet
            }

            "numeric" -> {
                val uNum = normalizeNumber(user)
                val eNum = normalizeNumber(expected)
                if (uNum != null && eNum != null) {
                    kotlin.math.abs(uNum - eNum) < 1e-4
                } else {
                    normalizeText(user) == normalizeText(expected)
                }
            }

            "short_text" -> {
                normalizeText(user) == normalizeText(expected)
            }

            "open_reasoning" -> {
                user.length >= 8 && (user.contains(expected, ignoreCase = true) || normalizeText(user) == normalizeText(expected))
            }

            else -> user.equals(expected, ignoreCase = true)
        }
    }

    private fun extractOptionLetter(str: String): String? {
        val trimmed = str.trim()
        if (trimmed.length == 1 && trimmed[0].uppercaseChar() in 'A'..'Z') {
            return trimmed.uppercase()
        }
        // Match patterns like "A)", "A.", "[A]", "odp. A", "odpowiedź A", "opcja A"
        val regex = Regex("""^(?:odp(?:owiedź)?\.?\s*|opcja\s*)?\[?([A-Za-z])(?:\]|\)|\.|\s|$)""")
        val match = regex.find(trimmed)
        return match?.groupValues?.get(1)?.uppercase()
    }

    private fun extractAllLetters(str: String): Set<String> {
        val regex = Regex("""(?i)\b[A-E]\b""")
        return regex.findAll(str).map { it.value.uppercase() }.toSet()
    }

    private fun normalizeNumber(input: String): Double? {
        // Numeric questions often carry a unit or a short label ("8 godzin",
        // "13 cm", "2,5 zł"). Extract the first standalone numeric value
        // instead of maintaining an incomplete list of units.
        val normalized = input.replace(',', '.')
        val match = Regex("""[-+]?\d+(?:\.\d+)?""").find(normalized) ?: return null
        return match.value.toDoubleOrNull()
    }

    private fun normalizeText(input: String): String {
        return input.trim()
            .lowercase(Locale("pl", "PL"))
            .replace("\\s+".toRegex(), " ")
            .replace(".", "")
            .replace(",", "")
            .replace(";", "")
            .replace("-", "")
            .replace("(", "")
            .replace(")", "")
            .replace("[", "")
            .replace("]", "")
    }

    private fun findDistractorReason(question: Question, chosenOption: String?): String {
        if (chosenOption == null) return "Brak odpowiedzi."
        val letter = extractOptionLetter(chosenOption) ?: chosenOption.trim().uppercase()
        val specific = question.distractorReasons[letter]
        if (specific != null) {
            return "Najbardziej prawdopodobny błąd: $specific"
        }
        return "Najbardziej prawdopodobny błąd: pomyłka rachunkowa lub błędna interpretacja warunku zadania."
    }
}
