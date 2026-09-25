package com.example.data.generator

import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.GeneratedTest
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.data.model.QuestionType
import java.util.Locale
import java.util.UUID
import kotlin.random.Random

object OfflineQuestionBank {

    private data class OfflineBlueprint(
        val number: Int,
        val points: Int,
        val difficulty: Int,
        val type: QuestionType
    )

    fun generateOfflineTest(
        contestType: ContestType,
        grade: Int,
        mode: String,
        submodeOrStage: String?,
        quickCount: Int = 10,
        difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST,
        markAsDemo: Boolean = false
    ): GeneratedTest {
        val profile = ContestRegistry
            .getProfile(contestType, grade, submodeOrStage)
            .applyDifficulty(difficultyLevel)

        val desiredCount = when (mode) {
            "quick" -> quickCount.coerceIn(5, 20)
            "practice" -> 3
            "mistake_training" -> 8
            else -> profile.totalQuestions
        }

        val blueprint = buildBlueprint(profile, desiredCount)
        val rng = Random(System.nanoTime() xor UUID.randomUUID().hashCode().toLong())
        val generators = getGeneratorsForContest(contestType, grade)

        require(generators.isNotEmpty()) {
            "Brak banku offline dla ${contestType.displayName}"
        }

        val questions = mutableListOf<Question>()
        val signatures = mutableSetOf<String>()

        blueprint.forEachIndexed { index, item ->
            var selected: Question? = null

            repeat(25) { attempt ->
                if (selected != null) return@repeat
                val generator = generators[(index + attempt) % generators.size]
                val raw = generator(item.number, item.points, grade, rng)
                val adapted = adaptQuestion(raw, item, profile.optionCount, rng)
                val signature = semanticSignature(adapted.prompt)
                if (signature !in signatures) {
                    signatures += signature
                    selected = adapted
                }
            }

            if (selected == null) {
                val raw = generators[index % generators.size](item.number, item.points, grade, rng)
                selected = adaptQuestion(raw, item, profile.optionCount, rng)
            }
            questions += selected!!
        }

        val titleSuffix = when (mode) {
            "quick" -> "Szybki trening"
            "practice" -> "Przećwicz to"
            "mistake_training" -> "Trening błędów"
            else -> "Pełny arkusz"
        }

        val effectiveStartPoints = when {
            mode == "full" -> profile.startPoints
            profile.scoringModel == "kangur" || profile.scoringModel == "alfik" -> desiredCount
            profile.scoringModel == "olimpus" -> desiredCount * 4
            else -> 0
        }

        return GeneratedTest(
            testId = UUID.randomUUID().toString(),
            contestId = contestType.id,
            contestName = contestType.displayName,
            profileVersion = profile.profileVersion,
            grade = grade,
            category = profile.categoryName,
            stage = profile.stageName,
            mode = mode,
            title = "${contestType.shortName} – Klasa $grade ($titleSuffix)",
            durationMinutes = when (mode) {
                "practice" -> 15
                "mistake_training" -> 25
                "quick" -> (desiredCount * 2.5).toInt().coerceAtLeast(15)
                else -> profile.durationMinutes
            },
            scoringModel = profile.scoringModel,
            startPoints = effectiveStartPoints,
            maxPoints = effectiveStartPoints + questions.sumOf { it.points },
            generatedAt = System.currentTimeMillis().toString(),
            instructions = buildList {
                add(profile.description)
                if (markAsDemo) {
                    add("Tryb awaryjny offline: Gemini było niedostępne. Ten wynik nie powinien być porównywany z rankingiem testów generowanych przez AI.")
                } else {
                    add("Autorski arkusz z lokalnego banku treningowego.")
                }
            },
            questions = questions,
            isDemoOffline = markAsDemo
        )
    }

    private fun buildBlueprint(
        profile: ContestProfile,
        targetCount: Int
    ): List<OfflineBlueprint> {
        val full = mutableListOf<OfflineBlueprint>()
        var number = 1
        profile.questionBlocks.forEach { block ->
            repeat(block.count) {
                full += OfflineBlueprint(
                    number = number++,
                    points = block.pointsPerQuestion,
                    difficulty = block.difficulty.coerceIn(1, 5),
                    type = block.defaultType
                )
            }
        }

        if (targetCount == full.size) return full
        if (full.isEmpty()) return emptyList()

        return (0 until targetCount).map { index ->
            val sourceIndex = ((index.toDouble() / targetCount) * full.size)
                .toInt()
                .coerceIn(0, full.lastIndex)
            full[sourceIndex].copy(number = index + 1)
        }
    }

    private fun adaptQuestion(
        raw: Question,
        blueprint: OfflineBlueprint,
        optionCount: Int,
        rng: Random
    ): Question {
        val rawCorrectOption = raw.options.firstOrNull {
            it.id.equals(raw.correctAnswer.trim(), ignoreCase = true)
        }
        val correctText = rawCorrectOption?.text ?: raw.correctAnswer

        return when (blueprint.type) {
            QuestionType.SINGLE_CHOICE -> {
                val choice = rebuildChoice(raw, optionCount, rng)
                choice.copy(
                    number = blueprint.number,
                    type = QuestionType.SINGLE_CHOICE.typeId,
                    points = blueprint.points,
                    difficulty = blueprint.difficulty
                )
            }

            QuestionType.MULTIPLE_CHOICE -> {
                val choice = rebuildChoice(raw, optionCount, rng)
                choice.copy(
                    number = blueprint.number,
                    type = QuestionType.MULTIPLE_CHOICE.typeId,
                    points = blueprint.points,
                    difficulty = blueprint.difficulty
                )
            }

            QuestionType.NUMERIC -> {
                val numberAnswer = extractFirstNumber(correctText) ?: correctText
                raw.copy(
                    id = UUID.randomUUID().toString(),
                    number = blueprint.number,
                    type = QuestionType.NUMERIC.typeId,
                    options = emptyList(),
                    statements = emptyList(),
                    points = blueprint.points,
                    difficulty = blueprint.difficulty,
                    correctAnswer = numberAnswer,
                    distractorReasons = emptyMap()
                )
            }

            QuestionType.SHORT_TEXT -> raw.copy(
                id = UUID.randomUUID().toString(),
                number = blueprint.number,
                type = QuestionType.SHORT_TEXT.typeId,
                options = emptyList(),
                statements = emptyList(),
                points = blueprint.points,
                difficulty = blueprint.difficulty,
                correctAnswer = correctText,
                distractorReasons = emptyMap()
            )

            QuestionType.OPEN_REASONING -> raw.copy(
                id = UUID.randomUUID().toString(),
                number = blueprint.number,
                type = QuestionType.OPEN_REASONING.typeId,
                prompt = raw.prompt + "\nUzasadnij swoją odpowiedź i pokaż tok rozumowania.",
                options = emptyList(),
                statements = emptyList(),
                points = blueprint.points,
                difficulty = blueprint.difficulty,
                correctAnswer = correctText,
                distractorReasons = emptyMap(),
                scoringRubric = "0 pkt – brak istotnego postępu; 1 pkt – istotny poprawny postęp; ${blueprint.points} pkt – pełne poprawne rozwiązanie z uzasadnieniem."
            )

            QuestionType.TRUE_FALSE_STATEMENTS -> buildTrueFalseQuestion(
                raw = raw,
                blueprint = blueprint,
                rng = rng
            )
        }
    }

    private fun rebuildChoice(
        raw: Question,
        optionCount: Int,
        rng: Random
    ): Question {
        val originalCorrect = raw.options.firstOrNull {
            it.id.equals(raw.correctAnswer.trim(), ignoreCase = true)
        } ?: raw.options.firstOrNull()

        if (originalCorrect == null) return raw

        val wrong = raw.options
            .filterNot { it.id == originalCorrect.id }
            .shuffled(rng)
            .take((optionCount - 1).coerceAtLeast(0))

        val pool = (wrong + originalCorrect).shuffled(rng)
        val newOptions = mutableListOf<QuestionOption>()
        val newReasons = mutableMapOf<String, String>()
        var newCorrect = "A"

        pool.forEachIndexed { index, option ->
            val newId = ('A' + index).toString()
            newOptions += QuestionOption(newId, option.text)
            if (option.id == originalCorrect.id) {
                newCorrect = newId
            } else {
                raw.distractorReasons[option.id]?.let { newReasons[newId] = it }
            }
        }

        return raw.copy(
            id = UUID.randomUUID().toString(),
            options = newOptions,
            correctAnswer = newCorrect,
            distractorReasons = newReasons
        )
    }

    private fun buildTrueFalseQuestion(
        raw: Question,
        blueprint: OfflineBlueprint,
        rng: Random
    ): Question {
        val correct = raw.options.firstOrNull {
            it.id.equals(raw.correctAnswer.trim(), ignoreCase = true)
        } ?: raw.options.firstOrNull()

        val wrong = raw.options.filterNot { it.id == correct?.id }.shuffled(rng).take(2)
        val entries = buildList {
            if (correct != null) add(correct.text to true)
            wrong.forEach { add(it.text to false) }
        }.shuffled(rng)

        val statements = entries.mapIndexed { index, pair ->
            QuestionStatement(
                id = ('a' + index).toString(),
                text = "Rozważ odpowiedź: ${pair.first}"
            )
        }
        val answer = entries.mapIndexed { index, pair ->
            "${('a' + index)}:${if (pair.second) "T" else "N"}"
        }.joinToString(",")

        return raw.copy(
            id = UUID.randomUUID().toString(),
            number = blueprint.number,
            type = QuestionType.TRUE_FALSE_STATEMENTS.typeId,
            options = emptyList(),
            statements = statements,
            points = blueprint.points,
            difficulty = blueprint.difficulty,
            correctAnswer = answer,
            distractorReasons = emptyMap(),
            fullSolution = raw.fullSolution + " Na tej podstawie oceń każde z trzech stwierdzeń."
        )
    }

    private fun getGeneratorsForContest(
        contestType: ContestType,
        grade: Int
    ): List<(Int, Int, Int, Random) -> Question> = when (contestType) {
        ContestType.KANGUR -> KangurQuestions.getGenerators(grade)
        ContestType.ALFIK -> AlfikQuestions.getGenerators(grade)
        ContestType.LEON -> LeonQuestions.getGenerators(grade)
        ContestType.PUCHACZ -> PuchaczQuestions.getGenerators(grade)
        ContestType.OMJ -> OMJQuestions.getGenerators(grade)
        ContestType.OLIMPUS -> OlimpusQuestions.getGenerators(grade)
        ContestType.CUSTOM -> ProceduralBackups.getGenerators()
    }

    private fun semanticSignature(prompt: String): String =
        prompt.lowercase(Locale("pl", "PL"))
            .replace(Regex("\\d+"), "#")
            .replace(Regex("\\s+"), " ")
            .replace(Regex("[^a-ząćęłńóśźż# ]"), "")
            .take(180)

    private fun extractFirstNumber(value: String): String? =
        Regex("""-?\\d+(?:[.,]\\d+)?""")
            .find(value)
            ?.value
            ?.replace(",", ".")
}
