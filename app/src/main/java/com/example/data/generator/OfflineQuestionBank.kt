package com.example.data.generator

import com.example.data.model.*
import java.util.UUID
import kotlin.random.Random

object OfflineQuestionBank {

    fun generateOfflineTest(
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        quickCount: Int = 10,
        difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST
    ): GeneratedTest {
        val profile = ContestRegistry
            .getProfile(contestType, grade, submodeOrStage)
            .applyDifficulty(difficultyLevel)
        val desiredCount = GenerationRules.questionCount(profile, mode, quickCount)

        // High-entropy random seed so consecutive training sheets are not clones.
        val rng = Random(System.nanoTime() xor (UUID.randomUUID().hashCode().toLong() shl 16))

        var targetRules = GenerationRules.targetRules(profile, desiredCount)
        if (mode == "open_training") {
            targetRules = targetRules.map { it.copy(defaultType = QuestionType.OPEN_REASONING) }
        }

        val uniqueQuestions = generateUniqueQuestionList(
            contestType = contestType,
            grade = grade,
            profile = profile,
            targetRules = targetRules,
            rng = rng
        )

        val startPoints = GenerationRules.scaledStartPoints(profile, mode, uniqueQuestions.size)
        val totalMax = if (mode == "full" && uniqueQuestions.size == profile.totalQuestions) {
            profile.maxPoints
        } else {
            startPoints + uniqueQuestions.sumOf { it.points }
        }

        val modeLabel = when (mode) {
            "quick" -> "Szybki trening"
            "practice" -> "Przećwicz to"
            "mistake_training" -> "Trening błędów"
            "open_training" -> "Trening otwarty"
            else -> "Pełny arkusz"
        }

        val duration = when (mode) {
            "full" -> profile.durationMinutes
            "open_training" -> (uniqueQuestions.size * 8).coerceAtLeast(15)
            else -> (uniqueQuestions.size * 3).coerceAtLeast(15)
        }

        return GeneratedTest(
            testId = UUID.randomUUID().toString(),
            contestId = contestType.id,
            contestName = contestType.displayName,
            profileVersion = "${profile.profileVersion}-offline",
            grade = grade,
            category = profile.categoryName,
            stage = profile.stageName,
            mode = mode,
            title = "${contestType.shortName} – Klasa $grade ($modeLabel)",
            durationMinutes = duration,
            scoringModel = profile.scoringModel,
            startPoints = startPoints,
            maxPoints = totalMax,
            generatedAt = System.currentTimeMillis().toString(),
            instructions = listOf(
                "Oryginalny arkusz treningowy dla konkursu ${contestType.displayName}.",
                profile.description,
                "Zadania zachowują typ odpowiedzi i krzywą trudności wybranego profilu. Kalkulator jest zabroniony, jeśli regulamin konkursu nie stanowi inaczej."
            ),
            questions = uniqueQuestions,
            isDemoOffline = false
        )
    }

    private fun generateUniqueQuestionList(
        contestType: ContestType,
        grade: Int,
        profile: ContestProfile,
        targetRules: List<QuestionBlockRule>,
        rng: Random
    ): List<Question> {
        if (targetRules.isEmpty()) return emptyList()

        // Named contests use only their own generator family. Mixing a Kangur
        // task into OMJ/Puchacz/Olimpus made the fallback formally incorrect.
        val primaryGenerators = getGeneratorsForContest(contestType, grade)
        require(primaryGenerators.isNotEmpty()) { "Brak generatorów dla ${contestType.id}" }

        val list = mutableListOf<Question>()
        val seenSignatures = mutableSetOf<String>()
        val maxAttempts = targetRules.size * 120 + 200
        var attempts = 0

        while (list.size < targetRules.size && attempts < maxAttempts) {
            attempts++
            val rule = targetRules[list.size]
            val generator = primaryGenerators.random(rng)
            val raw = generator(list.size + 1, rule.pointsPerQuestion, grade, rng)
            val adapted = adaptQuestionToRule(raw, rule, profile, rng)
                .copy(number = list.size + 1)

            val signature = adapted.prompt
                .lowercase()
                .filter { it.isLetterOrDigit() }

            if (signature.isNotBlank() && seenSignatures.add(signature)) {
                list.add(adapted)
            }
        }

        // In the extremely unlikely case that all randomized variants were
        // exhausted, complete the sheet from the same contest family rather
        // than silently importing tasks from another competition.
        var fallbackIndex = 0
        while (list.size < targetRules.size) {
            val rule = targetRules[list.size]
            val generator = primaryGenerators[fallbackIndex % primaryGenerators.size]
            val raw = generator(list.size + 1, rule.pointsPerQuestion, grade, rng)
            val adapted = adaptQuestionToRule(raw, rule, profile, rng)
                .copy(
                    number = list.size + 1,
                    prompt = raw.prompt + "\n(Wariant treningowy ${list.size + 1})"
                )
            list.add(adapted)
            fallbackIndex++
        }

        return list
    }

    private fun adaptQuestionToRule(
        raw: Question,
        rule: QuestionBlockRule,
        profile: ContestProfile,
        rng: Random
    ): Question {
        val base = raw.copy(
            points = rule.pointsPerQuestion,
            difficulty = rule.difficulty
        )

        return when (rule.defaultType) {
            QuestionType.SINGLE_CHOICE ->
                normalizeChoice(base, QuestionType.SINGLE_CHOICE, profile.optionCount, rng)

            QuestionType.MULTIPLE_CHOICE ->
                normalizeChoice(base, QuestionType.MULTIPLE_CHOICE, profile.optionCount, rng)

            QuestionType.TRUE_FALSE_STATEMENTS ->
                toTrueFalseStatements(base, rng)

            QuestionType.NUMERIC -> base.copy(
                type = QuestionType.NUMERIC.typeId,
                options = emptyList(),
                statements = emptyList(),
                correctAnswer = canonicalAnswerText(base)
            )

            QuestionType.SHORT_TEXT -> base.copy(
                type = QuestionType.SHORT_TEXT.typeId,
                options = emptyList(),
                statements = emptyList(),
                correctAnswer = canonicalAnswerText(base)
            )

            QuestionType.OPEN_REASONING -> base.copy(
                type = QuestionType.OPEN_REASONING.typeId,
                prompt = if (base.prompt.contains("uzasad", ignoreCase = true)) {
                    base.prompt
                } else {
                    base.prompt + " Zapisz tok rozumowania i odpowiedź."
                },
                options = emptyList(),
                statements = emptyList(),
                correctAnswer = canonicalAnswerText(base),
                scoringRubric = base.scoringRubric
                    ?: "Poprawny wynik końcowy oraz rozumowanie prowadzące do rozwiązania."
            )
        }
    }

    private fun normalizeChoice(
        question: Question,
        targetType: QuestionType,
        optionCount: Int,
        rng: Random
    ): Question {
        if (question.options.isEmpty()) {
            return question.copy(type = targetType.typeId)
        }

        val expectedIds = question.correctAnswer
            .split(",", ";", " ")
            .map { it.trim().uppercase() }
            .filter { it.isNotBlank() }
            .toSet()

        val allCorrect = question.options.filter { it.id.uppercase() in expectedIds }
        val correctOptions = when (targetType) {
            QuestionType.SINGLE_CHOICE -> listOfNotNull(allCorrect.firstOrNull() ?: question.options.firstOrNull())
            else -> if (allCorrect.isNotEmpty()) allCorrect else listOf(question.options.first())
        }

        val correctTexts = correctOptions.map { it.text }.toSet()
        val wrongOptions = question.options
            .filterNot { it.text in correctTexts }
            .shuffled(rng)

        val selected = (
            correctOptions + wrongOptions.take((optionCount - correctOptions.size).coerceAtLeast(0))
        ).take(optionCount).shuffled(rng)

        val newOptions = selected.mapIndexed { index, option ->
            QuestionOption(id = ('A' + index).toString(), text = option.text)
        }

        val newCorrect = selected.mapIndexedNotNull { index, option ->
            if (option.text in correctTexts) ('A' + index).toString() else null
        }.joinToString(",")

        val oldReasonByText = question.options.associate { option ->
            option.text to question.distractorReasons[option.id]
        }
        val newReasons = selected.mapIndexedNotNull { index, option ->
            val reason = oldReasonByText[option.text]
            if (option.text !in correctTexts && !reason.isNullOrBlank()) {
                ('A' + index).toString() to reason
            } else {
                null
            }
        }.toMap()

        return question.copy(
            type = targetType.typeId,
            options = newOptions,
            statements = emptyList(),
            correctAnswer = newCorrect,
            distractorReasons = newReasons
        )
    }

    private fun toTrueFalseStatements(question: Question, rng: Random): Question {
        if (question.statements.size == 3 && question.correctAnswer.contains(":")) {
            return question.copy(
                type = QuestionType.TRUE_FALSE_STATEMENTS.typeId,
                options = emptyList()
            )
        }

        val expectedId = question.correctAnswer
            .split(",", ";", " ")
            .firstOrNull()
            ?.trim()
            ?.uppercase()
        val correct = question.options.firstOrNull { it.id.uppercase() == expectedId }
            ?: question.options.firstOrNull()
        val wrong = question.options.filterNot { it == correct }.shuffled(rng).take(2)

        if (correct == null || wrong.size < 2) {
            return question.copy(type = QuestionType.TRUE_FALSE_STATEMENTS.typeId)
        }

        val candidates = (
            listOf(correct.text to true) + wrong.map { it.text to false }
        ).shuffled(rng)

        val statements = candidates.mapIndexed { index, (text, _) ->
            QuestionStatement(
                id = ('a' + index).toString(),
                text = "Poprawną odpowiedzią na pytanie jest: $text"
            )
        }
        val answer = candidates.mapIndexed { index, (_, isTrue) ->
            "${('a' + index)}:${if (isTrue) "T" else "N"}"
        }.joinToString(",")

        return question.copy(
            type = QuestionType.TRUE_FALSE_STATEMENTS.typeId,
            prompt = question.prompt + "\nOceń prawdziwość każdego z poniższych stwierdzeń.",
            options = emptyList(),
            statements = statements,
            correctAnswer = answer,
            distractorReasons = emptyMap()
        )
    }

    private fun canonicalAnswerText(question: Question): String {
        val expectedId = question.correctAnswer
            .split(",", ";", " ")
            .firstOrNull()
            ?.trim()
            ?.uppercase()
        return question.options
            .firstOrNull { it.id.uppercase() == expectedId }
            ?.text
            ?: question.correctAnswer
    }

    private fun getGeneratorsForContest(
        contestType: ContestType,
        grade: Int
    ): List<(Int, Int, Int, Random) -> Question> {
        return when (contestType) {
            ContestType.KANGUR -> KangurQuestions.getGenerators(grade)
            ContestType.ALFIK -> AlfikQuestions.getGenerators(grade)
            ContestType.LEON -> LeonQuestions.getGenerators(grade)
            ContestType.PUCHACZ -> PuchaczQuestions.getGenerators(grade)
            ContestType.OMJ -> OMJQuestions.getGenerators(grade)
            ContestType.OLIMPUS -> OlimpusQuestions.getGenerators(grade)
            ContestType.CUSTOM ->
                KangurQuestions.getGenerators(grade) +
                    AlfikQuestions.getGenerators(grade) +
                    LeonQuestions.getGenerators(grade)
        }
    }
}
