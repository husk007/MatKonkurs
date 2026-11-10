package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import kotlin.random.Random

object LeonQuestions {
    var onExhausted: () -> Unit = {}
    private val catalog get() = LeonCatalog.data
    private fun question(x: LeonCore.Item, n: Int) = Question(
        id = java.util.UUID.randomUUID().toString(), number = n, type = "single_choice", prompt = x.prompt,
        options = x.options.mapIndexed { i, v -> QuestionOption(('A' + i).toString(), v.toString()) },
        points = x.points, difficulty = x.difficulty, skill = x.topic,
        visual = SourceVisualFactory.forFamily("leon", x.family, x.values, x.prompt),
        subskills = listOf("mechanism:leon-${x.family}", "source:${LeonCore.VERSION}"),
        correctAnswer = ('A' + x.options.indexOf(x.answer)).toString(), fullSolution = x.solution
    )

    /** CUSTOM legacy calls remain stateless; normal LEON generation uses select(). */
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> =
        if (grade !in 1..8) emptyList() else catalog.families.filter { it.id in catalog.profile(grade).families }.map { f ->
            { n, _, g, rng ->
                require(g == grade)
                question(LeonCore.instantiate(catalog, f, grade, LeonCore.Random32(rng.nextLong())), n)
            }
        }

    @Synchronized fun select(grade: Int, count: Int, rng: Random, level: DifficultyLevel): List<Question> {
        val scope = "leon:$grade:bank-v1:offline"
        val durable = GenerationMemory.read != null && GenerationMemory.write != null
        val recent = if (durable) GenerationMemory.recent(scope) else emptyList()
        val seed = rng.nextLong()
        val rows = try {
            OfflineRotation.rotating(recent) { r -> LeonCore.select(catalog, grade, count, seed, r,
                when (level) { DifficultyLevel.GENTLE -> -1; DifficultyLevel.HARD -> 1; else -> 0 }) }
        } catch (e: LeonCore.Exhausted) { onExhausted(); throw e }
        val result = rows.mapIndexed { i, x -> question(x, i + 1) }
        if (durable) GenerationMemory.remember(scope, rows.map { it.family })
        return result
    }
}
