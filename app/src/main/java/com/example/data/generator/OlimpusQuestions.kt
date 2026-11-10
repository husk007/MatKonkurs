package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import kotlin.random.Random

object OlimpusQuestions {
    var onExhausted: () -> Unit = {}
    private val catalog get() = OlimpusCatalog.data
    private fun level(x: DifficultyLevel) = when (x) { DifficultyLevel.GENTLE -> -1; DifficultyLevel.HARD -> 1; else -> 0 }

    private fun adapt(x: OlimpusCore.Item, number: Int): Question {
        val correct = if (x.correctIndices.isEmpty()) "NONE" else x.correctIndices.map { ('A' + it).toString() }.joinToString(",")
        return Question(
            id = java.util.UUID.randomUUID().toString(), number = number, type = "multiple_choice",
            prompt = x.prompt, options = x.options.mapIndexed { i, text -> QuestionOption(('A' + i).toString(), text) },
            points = 4, difficulty = x.difficulty, skill = x.topic,
            visual = SourceVisualFactory.forFamily("olimpus", x.family, x.values, x.prompt),
            subskills = listOf("mechanism:olimpus-${x.family}", "source:${OlimpusCore.VERSION}"),
            correctAnswer = correct, fullSolution = x.solution
        )
    }

    @Synchronized fun select(grade: Int, count: Int, rng: Random, difficulty: DifficultyLevel): List<Question> {
        require(grade in 4..8)
        val scope = "olimpus:$grade:bank-v1:offline"
        val durable = GenerationMemory.read != null && GenerationMemory.write != null
        val used = if (durable) GenerationMemory.recent(scope).firstOrNull().orEmpty() else emptyList()
        return try {
            val seed = rng.nextLong()
            val (rows, base) = OfflineRotation.union(used, count) { u -> OlimpusCore.select(catalog, grade, count, seed, listOf(u), level(difficulty)) }
            if (durable) GenerationMemory.remember(scope, (base + rows.map { it.family }).distinct())
            rows.mapIndexed { i, x -> adapt(x, i + 1) }
        } catch (e: OlimpusCore.Exhausted) { onExhausted(); throw e }
    }

    /** Legacy CUSTOM calls remain supported without persistent Olimpus source history. */
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> {
        if (grade !in 4..8) return emptyList()
        return catalog.families.filter { it.minimumGrade <= grade }.take(20).map { family ->
            { n, _, g, rng -> require(g == grade); adapt(OlimpusCore.instantiate(catalog, family, grade, OlimpusCore.Random32(rng.nextLong())), n) }
        }
    }
}
