package com.example.data.generator

import com.example.data.model.ContestType
import com.squareup.moshi.JsonClass

@JsonClass(generateAdapter = true)
data class QuestionBlockRule(
    val count: Int,
    val pointsPerQuestion: Int,
    val difficulty: Int
)

@JsonClass(generateAdapter = true)
data class ContestProfile(
    val contestType: ContestType,
    val grade: Int,
    val categoryName: String,
    val stageName: String? = null,
    val durationMinutes: Int,
    val scoringModel: String, // "kangur", "alfik", "leon", "puchacz", "omj", "olimpus", "standard"
    val startPoints: Int,
    val questionBlocks: List<QuestionBlockRule>,
    val optionCount: Int = 5,
    val allowMultipleChoice: Boolean = false,
    val allowNumericOpen: Boolean = false,
    val allowReasoningOpen: Boolean = false,
    val description: String,
    val skillsFocus: List<String>
) {
    val totalQuestions: Int get() = questionBlocks.sumOf { it.count }
    val maxPoints: Int get() = startPoints + questionBlocks.sumOf { it.count * it.pointsPerQuestion }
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
                    QuestionBlockRule(7, 3, 2),
                    QuestionBlockRule(7, 4, 3),
                    QuestionBlockRule(7, 5, 4)
                ),
                21
            )
            3, 4 -> Triple(
                "Maluch (kl. $grade)",
                listOf(
                    QuestionBlockRule(8, 3, 2),
                    QuestionBlockRule(8, 4, 3),
                    QuestionBlockRule(8, 5, 4)
                ),
                24
            )
            5, 6 -> Triple(
                "Beniamin (kl. $grade)",
                listOf(
                    QuestionBlockRule(10, 3, 2),
                    QuestionBlockRule(10, 4, 3),
                    QuestionBlockRule(10, 5, 4)
                ),
                30
            )
            else -> Triple(
                "Kadet (kl. $grade)",
                listOf(
                    QuestionBlockRule(10, 3, 2),
                    QuestionBlockRule(10, 4, 3),
                    QuestionBlockRule(10, 5, 5)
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
            description = "Każde zadanie ma odpowiedzi A-E. Za poprawną otrzymujesz pełną liczbę punktów, za brak 0 pkt, a za błędną traci się 25% wartości zadania.",
            skillsFocus = listOf(
                "Logika i dedukcja",
                "Geometria i wyobraźnia przestrzenna",
                "Wzorce i ciągi liczbowe",
                "Kombinatoryka",
                "Zadania tekstowe z pułapką"
            )
        )
    }

    private fun getAlfikProfile(grade: Int): ContestProfile {
        val (blocks, startPts, optCount) = when (grade) {
            1 -> Triple(
                listOf(
                    QuestionBlockRule(7, 3, 1),
                    QuestionBlockRule(7, 4, 2),
                    QuestionBlockRule(7, 5, 3)
                ),
                21,
                4 // A-D
            )
            2 -> Triple(
                listOf(
                    QuestionBlockRule(8, 3, 2),
                    QuestionBlockRule(8, 4, 3),
                    QuestionBlockRule(8, 5, 4)
                ),
                24,
                5
            )
            3 -> Triple(
                listOf(
                    QuestionBlockRule(9, 3, 2),
                    QuestionBlockRule(9, 4, 3),
                    QuestionBlockRule(9, 5, 4)
                ),
                27,
                5
            )
            else -> Triple(
                listOf(
                    QuestionBlockRule(10, 3, 2),
                    QuestionBlockRule(10, 4, 3),
                    QuestionBlockRule(10, 5, 5)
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
            description = "Nieszablonowe myślenie i twórcze kojarzenie faktów. Punkty startowe równe liczbie pytań. Błąd to -25% wartości zadania.",
            skillsFocus = listOf(
                "Nietypowe zależności liczbowe",
                "Rozpoznawanie reguł i analogii",
                "Zagadki logiczne",
                "Planimetria i podziały figur",
                "Szacowanie wielkości"
            )
        )
    }

    private fun getLeonProfile(grade: Int): ContestProfile {
        return ContestProfile(
            contestType = ContestType.LEON,
            grade = grade,
            categoryName = "LEON Matematyka - Klasa $grade",
            durationMinutes = 45,
            scoringModel = "leon",
            startPoints = 0,
            questionBlocks = listOf(
                QuestionBlockRule(10, 2, 2),
                QuestionBlockRule(8, 3, 3),
                QuestionBlockRule(4, 5, 4)
            ),
            optionCount = 4,
            allowMultipleChoice = true,
            allowNumericOpen = true,
            description = "Pytania jednokrotnego i wielokrotnego wyboru oraz krótkie zadania otwarte. Dokładnie czytaj polecenia!",
            skillsFocus = listOf(
                "Arytmetyka i kolejność działań",
                "Pomiary, zegar i kalendarz",
                "Podstawy geometrii",
                "Zadania z treścią wieloetapowe"
            )
        )
    }

    private fun getPuchaczProfile(grade: Int, stage: String): ContestProfile {
        val stageMultiplier = when (stage) {
            "Etap 2" -> 3
            "Etap 3 (Finał)" -> 4
            else -> 2 // Etap 1
        }
        return ContestProfile(
            contestType = ContestType.PUCHACZ,
            grade = grade.coerceIn(1, 3),
            categoryName = "Puchacz Piotr - $stage",
            stageName = stage,
            durationMinutes = 60,
            scoringModel = "puchacz",
            startPoints = 0,
            questionBlocks = listOf(
                QuestionBlockRule(5, 2, stageMultiplier),
                QuestionBlockRule(5, 3, stageMultiplier + 1),
                QuestionBlockRule(5, 4, stageMultiplier + 1)
            ),
            optionCount = 4,
            allowNumericOpen = true,
            description = "Zadania otwarte i półotwarte dla najmłodszych: liczenie, logiczne wnioskowanie, zegar, monety, ciągi i rysunki.",
            skillsFocus = listOf(
                "Zegar i upływ czasu",
                "Monety i zakupy (pieniądze)",
                "Ciągi koralików i kształtów",
                "Podziały symetryczne i klocki",
                "Sprytne dodawanie"
            )
        )
    }

    private fun getOmjProfile(grade: Int, submode: String): ContestProfile {
        val isOpen = submode.contains("Otwarte", ignoreCase = true)
        return ContestProfile(
            contestType = ContestType.OMJ,
            grade = grade.coerceIn(6, 8),
            categoryName = "Olimpiada Matematyczna Juniorów - $submode",
            stageName = submode,
            durationMinutes = if (isOpen) 120 else 90,
            scoringModel = if (isOpen) "omj_open" else "omj_test",
            startPoints = 0,
            questionBlocks = if (isOpen) {
                listOf(
                    QuestionBlockRule(2, 6, 5),
                    QuestionBlockRule(2, 6, 5),
                    QuestionBlockRule(1, 6, 5)
                ) // 5 olimpijskich zadań otwartych po 6 pkt
            } else {
                listOf(
                    QuestionBlockRule(5, 3, 4),
                    QuestionBlockRule(5, 4, 5),
                    QuestionBlockRule(5, 5, 5)
                ) // 15 zadań testowych
            },
            optionCount = 5,
            allowReasoningOpen = isOpen,
            description = if (isOpen) {
                "Zadania olimpijskie otwarte. Wymagają pełnego dowodu i uzasadnienia. AI ocenia według oficjalnych kryteriów rubrykowych."
            } else {
                "Test wieloetapowego rozumowania OMJ. Wymaga wnikliwej analizy przypadków i własności liczb."
            },
            skillsFocus = listOf(
                "Teoria liczb i podzielność",
                "Geometria euklidesowa i kąty",
                "Zasada szufladkowa Dirichleta",
                "Niezmienniki i kolorowanie",
                "Dowodzenie algebraiczne"
            )
        )
    }

    private fun getOlimpusProfile(grade: Int): ContestProfile {
        val level = when {
            grade <= 3 -> "Poziom 1 (kl. 1-3)"
            grade <= 6 -> "Poziom 2 (kl. 4-6)"
            else -> "Poziom 3 (kl. 7-8)"
        }
        return ContestProfile(
            contestType = ContestType.OLIMPUS,
            grade = grade,
            categoryName = "Olimpus Logiczny - $level",
            durationMinutes = 55,
            scoringModel = "standard",
            startPoints = 0,
            questionBlocks = listOf(
                QuestionBlockRule(8, 2, 2),
                QuestionBlockRule(8, 3, 3),
                QuestionBlockRule(4, 4, 4)
            ),
            optionCount = 4,
            description = "Łamigłówki, ciągi logiczne, relacje przestrzenne, diagramy i wnioskowanie dedukcyjne.",
            skillsFocus = listOf(
                "Ciągi symboli i liczb",
                "Relacje rodzinne i kolejności",
                "Obrót i siatki figur",
                "Dedukcja i prawda/fałsz",
                "Równoważenie wag"
            )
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
                QuestionBlockRule(5, 3, 2),
                QuestionBlockRule(5, 4, 3),
                QuestionBlockRule(5, 5, 4)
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
