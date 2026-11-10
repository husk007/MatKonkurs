package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import kotlin.random.Random

/** The catalog is generated from the same reviewed source data consumed by WWW. */
object AlfikQuestions {
    var onExhausted: () -> Unit = {}
    private val catalog get() = AlfikBuiltinCatalog.data
    private fun asQuestion(item: AlfikCore.Item, number: Int): Question = Question(
        id = java.util.UUID.randomUUID().toString(), number = number, type = "single_choice",
        prompt = item.prompt, options = item.options.mapIndexed { i,v -> QuestionOption(('A' + i).toString(), v.toString()) },
        points = item.points, difficulty = item.difficulty, skill = item.topic,
        subskills = listOf("mechanism:alfik-${item.family}", "source:${AlfikCore.VERSION}"),
        visual = AlfikVisualFactory.forItem(item),
        correctAnswer = ('A' + item.options.indexOf(item.answer)).toString(), fullSolution = item.solution
    )
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> =
        catalog.families.filter { it.id in catalog.profile(grade).families }.map { family ->
            { number, points, requestedGrade, rng ->
                require(requestedGrade == grade)
                asQuestion(AlfikCore.instantiate(catalog, family, grade, points, AlfikCore.Random32(rng.nextLong())), number)
            }
        }

    /** Scope is per installation/grade because Android account migration is still pending. */
    @Synchronized
    fun select(grade: Int, points: List<Int>, rng: Random, level: DifficultyLevel): List<Question> {
        // Preserve already-used family IDs from the merged v1 bank after the source-matrix upgrade.
        // Family IDs/tier assignments are unchanged; do not reset existing history.
        val scope = "alfik:$grade:alfik-sources-2026-v1:offline"
        // Without an installed persistence adapter this pure library remains stateless (JVM callers).
        // Application installs the adapter before allowing user generation.
        val durable = GenerationMemory.read != null && GenerationMemory.write != null
        val recent = if (durable) GenerationMemory.recent(scope) else emptyList()
        val seed = rng.nextLong()
        val selected = try {
            OfflineRotation.rotating(recent) { r -> AlfikCore.select(catalog, grade, points, seed, r,
                when (level) { DifficultyLevel.GENTLE -> -1; DifficultyLevel.HARD -> 1; else -> 0 }) }
        } catch (error: AlfikCore.Exhausted) { onExhausted(); throw error }
        val questions = selected.mapIndexed { index, item -> asQuestion(item, index + 1) }
        if (durable) GenerationMemory.remember(scope, selected.map { it.family })
        return questions
    }
}
