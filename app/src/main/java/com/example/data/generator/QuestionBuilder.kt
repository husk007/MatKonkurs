package com.example.data.generator

import com.example.data.model.*
import java.util.UUID
import kotlin.random.Random

object QuestionBuilder {

    val NAMES = listOf(
        "Zosia", "Wojtek", "Maja", "Franek", "Kasia", "Staś", "Ania", "Bartek", "Zuzia",
        "Tymek", "Ola", "Janek", "Hania", "Kuba", "Julia", "Olek", "Pola", "Filip",
        "Klara", "Michał", "Emilka", "Laura", "Leon", "Natalka", "Marcel", "Piotrek",
        "Gabrysia", "Tomek", "Ignacy", "Alicja", "Kacper", "Maks", "Liliana", "Antoni",
        "Tymon", "Martynka", "Igor", "Dominik", "Weronika", "Miłosz", "Kalina", "Bruno"
    )

    fun buildChoice(
        num: Int,
        prompt: String,
        correctText: String,
        wrongOptions: List<Pair<String, String>>, // (text, distractorReason)
        points: Int,
        difficulty: Int,
        skill: String,
        fullSolution: String,
        visual: VisualSpec? = null,
        rng: Random,
        optionCount: Int = 5
    ): Question {
        data class RawOption(val text: String, val isCorrect: Boolean, val reason: String?)

        val candidateList = mutableListOf<RawOption>()
        val seenOptionKeys = mutableSetOf<String>()

        fun addCandidate(text: String, isCorrect: Boolean, reason: String?) {
            if (text.isBlank()) return
            val key = GeneratedQuestionQuality.semanticOptionKey(text)
            if (seenOptionKeys.add(key)) {
                candidateList.add(RawOption(text, isCorrect, reason))
            }
        }

        addCandidate(correctText, true, null)
        for (w in wrongOptions) {
            if (candidateList.size >= optionCount) break
            addCandidate(w.first, false, w.second)
        }

        if (candidateList.size != optionCount) {
            throw RejectedQuestionCandidateException(
                "Question $num does not provide $optionCount semantically unique answer options."
            )
        }

        // Shuffle candidate items thoroughly
        val shuffledCandidates = candidateList.shuffled(rng)

        val options = mutableListOf<QuestionOption>()
        var correctLetter = "A"
        val distractorReasons = mutableMapOf<String, String>()

        shuffledCandidates.forEachIndexed { index, item ->
            val letter = ('A' + index).toString()
            options.add(QuestionOption(id = letter, text = item.text))
            if (item.isCorrect) {
                correctLetter = letter
            } else if (item.reason != null) {
                distractorReasons[letter] = item.reason
            }
        }

        return Question(
            id = UUID.randomUUID().toString(),
            number = num,
            type = "single_choice",
            prompt = prompt,
            options = options,
            points = points,
            difficulty = difficulty,
            skill = skill,
            visual = visual,
            correctAnswer = correctLetter,
            fullSolution = fullSolution,
            distractorReasons = distractorReasons
        )
    }
}
