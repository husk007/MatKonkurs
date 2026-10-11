package com.example.data.generator

import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.QuestionType
import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class QuestionBlockRule(
    val count: Int,
    val pointsPerQuestion: Int,
    val difficulty: Int,
    val defaultType: QuestionType = QuestionType.SINGLE_CHOICE
)

@JsonClass(generateAdapter = true)
data class ContestProfile(
    val contestType: ContestType,
    val grade: Int,
    val categoryName: String,
    val stageName: String? = null,
    val durationMinutes: Int,
    val scoringModel: String, // "kangur", "alfik", "olimpus", "omj_test", "omj_open", "puchacz", "leon", "standard"
    val startPoints: Int,
    val questionBlocks: List<QuestionBlockRule>,
    val optionCount: Int = 5,
    val allowMultipleChoice: Boolean = false,
    val allowNumericOpen: Boolean = false,
    val allowReasoningOpen: Boolean = false,
    val description: String,
    val skillsFocus: List<String>,
    val profileVersion: String = "4.0"
) {
    val totalQuestions: Int get() = questionBlocks.sumOf { it.count }
    val maxPoints: Int get() = startPoints + questionBlocks.sumOf { it.count * it.pointsPerQuestion }

    fun applyDifficulty(level: DifficultyLevel): ContestProfile {
        if (level == DifficultyLevel.CONTEST) return this
        val adjustedBlocks = questionBlocks.map { block ->
            val newDiff = when (level) {
                DifficultyLevel.GENTLE -> (block.difficulty - 1).coerceAtLeast(1)
                DifficultyLevel.HARD -> (block.difficulty + 1).coerceAtMost(5)
                DifficultyLevel.CONTEST -> block.difficulty
            }
            block.copy(difficulty = newDiff)
        }
        return copy(questionBlocks = adjustedBlocks)
    }
}

object ContestRegistry {

    fun getProfile(contestType: ContestType, grade: Int, stageOrCategory: String? = null): ContestProfile {
        return when (contestType) {
            ContestType.KANGUR -> getKangurProfile(grade)
            ContestType.ALFIK -> getAlfikProfile(grade)
            ContestType.LEON -> getLeonProfile(grade)
            ContestType.PUCHACZ -> getPuchaczProfile(grade, stageOrCategory ?: "Etap 1")
            ContestType.OMJ -> getOmjProfile(grade, stageOrCategory ?: "Test OMJ")
            ContestType.OLIMPUS -> getOlimpusProfile(grade)
            ContestType.CUSTOM -> getCustomProfile(grade)
        }
    }

    private fun getKangurProfile(grade: Int): ContestProfile {
        val (category, blocks, startPts) = when (grade) {
            2 -> Triple(
                "Żaczek (kl. 2)",
                listOf(
                    QuestionBlockRule(7, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(7, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(7, 5, 4, QuestionType.SINGLE_CHOICE)
                ),
                21
            )
            3, 4 -> Triple(
                "Maluch (kl. $grade)",
                listOf(
                    QuestionBlockRule(8, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(8, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(8, 5, 4, QuestionType.SINGLE_CHOICE)
                ),
                24
            )
            5, 6 -> Triple(
                "Beniamin (kl. $grade)",
                listOf(
                    QuestionBlockRule(10, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 5, 4, QuestionType.SINGLE_CHOICE)
                ),
                30
            )
            else -> Triple(
                "Kadet (kl. $grade)",
                listOf(
                    QuestionBlockRule(10, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 5, 5, QuestionType.SINGLE_CHOICE)
                ),
                30
            )
        }

        return ContestProfile(
            contestType = ContestType.KANGUR,
            grade = grade,
            categoryName = category,
            durationMinutes = 75,
            scoringModel = "kangur",
            startPoints = startPts,
            questionBlocks = blocks,
            optionCount = 5,
            description = "Każde zadanie ma 5 odpowiedzi A-E i dokładnie 1 poprawną. Punkty startowe równe liczbie pytań. Błędna odpowiedź: kara -25% wartości zadania. Brak: 0 pkt.",
            skillsFocus = listOf(
                "Logika i dedukcja przestrzenna",
                "Własności figur i klocków",
                "Sprytne zliczanie i łamigłówki",
                "Wzorce liczbowe",
                "Zadania z pułapką myślową"
            )
        )
    }

    private fun getAlfikProfile(grade: Int): ContestProfile {
        val (blocks, startPts, optCount) = when (grade) {
            1 -> Triple(
                listOf(
                    QuestionBlockRule(7, 3, 1, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(7, 4, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(7, 5, 3, QuestionType.SINGLE_CHOICE)
                ),
                21,
                4 // Klasa 1: wyłącznie A-D
            )
            2 -> Triple(
                listOf(
                    QuestionBlockRule(8, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(8, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(8, 5, 4, QuestionType.SINGLE_CHOICE)
                ),
                24,
                5
            )
            3 -> Triple(
                listOf(
                    QuestionBlockRule(9, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(9, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(9, 5, 4, QuestionType.SINGLE_CHOICE)
                ),
                27,
                5
            )
            else -> Triple(
                listOf(
                    QuestionBlockRule(10, 3, 2, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 4, 3, QuestionType.SINGLE_CHOICE),
                    QuestionBlockRule(10, 5, 5, QuestionType.SINGLE_CHOICE)
                ),
                30,
                5
            )
        }

        return ContestProfile(
            contestType = ContestType.ALFIK,
            grade = grade,
            categoryName = "Alfik Klasa $grade",
            durationMinutes = 75,
            scoringModel = "alfik",
            startPoints = startPts,
            questionBlocks = blocks,
            optionCount = optCount,
            description = "Nieszablonowe myślenie i kojarzenie faktów. Jedna poprawna odpowiedź. Punkty startowe = liczba zadań. Błąd: -25% wartości pytania, brak: 0.",
            skillsFocus = listOf(
                "Nietypowe zależności liczbowe",
                "Cechy podzielności i reszty",
                "Zasada szufladkowa Dirichleta",
                "Zegary i kalendarz",
                "Prędkość, droga i czas"
            )
        )
    }

    private fun getOlimpusProfile(grade: Int): ContestProfile {
        require(grade in 4..8)
        val source = OlimpusCatalog.data.profile(grade)
        return ContestProfile(
            contestType = ContestType.OLIMPUS,
            grade = grade,
            categoryName = "Olimpus – Matematyka, sesja jesienna – klasa $grade",
            stageName = "Sesja jesienna",
            durationMinutes = source.durationMinutes,
            scoringModel = "olimpus",
            startPoints = source.startPoints,
            questionBlocks = listOf(
                QuestionBlockRule(source.count, 4, when (grade) { 4 -> 2; 5 -> 3; 6 -> 3; 7 -> 4; else -> 5 }, QuestionType.MULTIPLE_CHOICE)
            ),
            optionCount = source.optionCount,
            allowMultipleChoice = true,
            description = "Profil źródłowy ${OlimpusCore.VERSION}: pełny trening ma 30 pytań i 80 minut. Każde pytanie to cztery niezależne decyzje A-D; poprawna może być żadna, jedna, kilka albo wszystkie odpowiedzi. Wstrzymanie się od całego pytania daje 0 pkt. Punktacja treningowa odwzorowuje bieżącą instrukcję 2026: 120 pkt startowych, +1 za każdą poprawną decyzję i -1 za błędną.",
            skillsFocus = listOf(
                "Arytmetyka i liczby",
                "Geometria i miary",
                "Zadania tekstowe i matematyka w praktyce",
                "Logika, wzory i kombinatoryka",
                "Zakres kumulatywny właściwy dla klasy"
            ),
            profileVersion = OlimpusCore.VERSION
        )
    }

    private fun getCustomProfile(grade: Int): ContestProfile {
        return ContestProfile(
            contestType = ContestType.CUSTOM,
            grade = grade,
            categoryName = "Własny arkusz treningowy",
            durationMinutes = 60,
            scoringModel = "standard",
            startPoints = 0,
            questionBlocks = listOf(
                QuestionBlockRule(5, 3, 2, QuestionType.SINGLE_CHOICE),
                QuestionBlockRule(5, 4, 3, QuestionType.SINGLE_CHOICE),
                QuestionBlockRule(5, 5, 4, QuestionType.SINGLE_CHOICE)
            ),
            optionCount = 5,
            description = "Arkusz wygenerowany na podstawie materiałów i preferencji użytkownika.",
            skillsFocus = listOf(
                "Ogólne rozumowanie matematyczne",
                "Arytmetyka",
                "Geometria",
                "Zadania z treścią"
            )
        )
    }
}
