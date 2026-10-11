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
        val level = when {
            grade <= 3 -> "Poziom 1 (kl. 1-3)"
            grade <= 6 -> "Poziom 2 (kl. 4-6)"
            else -> "Poziom 3 (kl. 7-8)"
        }
        val diffBase = when {
            grade <= 3 -> 2
            grade <= 6 -> 3
            else -> 4
        }

        return ContestProfile(
            contestType = ContestType.OLIMPUS,
            grade = grade,
            categoryName = "Olimpus Logiczny - $level",
            durationMinutes = 45,
            scoringModel = "olimpus",
            startPoints = 104,
            questionBlocks = listOf(
                QuestionBlockRule(10, 4, diffBase - 1, QuestionType.MULTIPLE_CHOICE),
                QuestionBlockRule(10, 4, diffBase, QuestionType.MULTIPLE_CHOICE),
                QuestionBlockRule(6, 4, diffBase + 1, QuestionType.MULTIPLE_CHOICE)
            ),
            optionCount = 4, // Zawsze A-D
            allowMultipleChoice = true,
            description = "Aktualny regulamin Olimpus 2026/27: 26 pytań wielokrotnego wyboru (A-D), 45 minut, 104 punkty startowe; każda z czterech decyzji daje +1 za poprawną, -1 za błędną, 0 za brak odpowiedzi. Profil trzeba wiązać z edycją zamiast traktować jako niezmienny.",
            skillsFocus = listOf(
                "Zagadki dedukcyjne",
                "Ciągi symboli i liczb",
                "Relacje przestrzenne i kolejności",
                "Wnioskowanie logiczne",
                "Parzystość i niezmienniki"
            )
        )
    }

    private fun getOmjProfile(grade: Int, stageOrSubmode: String): ContestProfile {
        val isOpen = stageOrSubmode.contains("Otwarte", ignoreCase = true)
        val validGrade = grade.coerceIn(6, 8)

        return if (isOpen) {
            ContestProfile(
                contestType = ContestType.OMJ,
                grade = validGrade,
                categoryName = "OMJ – Zadania otwarte",
                stageName = "Zadania otwarte",
                durationMinutes = 100,
                scoringModel = "omj_open",
                startPoints = 0,
                questionBlocks = listOf(
                    QuestionBlockRule(7, 3, 5, QuestionType.OPEN_REASONING)
                ),
                allowReasoningOpen = true,
                description = "7 olimpijskich zadań otwartych wymagających uzasadnienia (100 min). Materiały źródłowe potwierdzają skalę 3/1/0, ale automatyczna ocena częściowego postępu według rubryki nie jest jeszcze domknięta; obecny scorer nie powinien być traktowany jako oficjalna ocena dowodu.",
                skillsFocus = listOf(
                    "Dowodzenie i teoria liczb",
                    "Geometria euklidesowa",
                    "Nierówności i algebra",
                    "Kombinatoryka i przykłady",
                    "Zasada Dirichleta i niezmienniki"
                )
            )
        } else {
            ContestProfile(
                contestType = ContestType.OMJ,
                grade = validGrade,
                categoryName = "OMJ – Część testowa",
                stageName = "Test OMJ",
                durationMinutes = 75,
                scoringModel = "omj_test",
                startPoints = 0,
                questionBlocks = listOf(
                    QuestionBlockRule(5, 1, 3, QuestionType.TRUE_FALSE_STATEMENTS),
                    QuestionBlockRule(5, 1, 4, QuestionType.TRUE_FALSE_STATEMENTS),
                    QuestionBlockRule(5, 1, 5, QuestionType.TRUE_FALSE_STATEMENTS)
                ),
                optionCount = 3, // Stwierdzenia a, b, c
                description = "Aktualny regulamin OMJ dla pierwszej części I stopnia: 15 zadań testowych (75 min), każde z trzema niezależnymi stwierdzeniami. 3 poprawne oceny = 1 pkt, 2 poprawne = 0,5 pkt, 0-1 poprawna = 0 pkt (max 15 pkt). Profil należy wersjonować dla konkretnej edycji.",
                skillsFocus = listOf(
                    "Teoria liczb i podzielność",
                    "Własności trójkątów i wielokątów",
                    "Równania diofantyczne",
                    "Niezmienniki i kolorowanie",
                    "Wnioskowanie ścisłe"
                )
            )
        }
    }

    private fun getPuchaczProfile(grade: Int, stage: String): ContestProfile {
        val validGrade = grade.coerceIn(1, 3)
        val cleanStage = when {
            stage.contains("2") -> "Etap 2"
            stage.contains("3") || stage.contains("Finał", ignoreCase = true) -> "Etap 3 (Finał)"
            else -> "Etap 1"
        }
        val difficulty = when (cleanStage) {
            "Etap 1" -> 2
            "Etap 2" -> 3
            else -> 4
        }

        // The 2026 official papers do not use a fixed 15-question multiple-choice
        // layout. They contain numbered open / semi-open tasks and the count
        // differs by grade and stage.
        val questionCount = when (cleanStage) {
            "Etap 1" -> if (validGrade == 1) 8 else 9
            "Etap 2" -> when (validGrade) {
                1 -> 9
                2 -> 8
                else -> 10
            }
            else -> when (validGrade) {
                1 -> 11
                2 -> 9
                else -> 11
            }
        }

        return ContestProfile(
            contestType = ContestType.PUCHACZ,
            grade = validGrade,
            categoryName = "Puchacz Piotr – $cleanStage",
            stageName = cleanStage,
            durationMinutes = 60,
            scoringModel = "puchacz_training",
            startPoints = 0,
            questionBlocks = listOf(
                QuestionBlockRule(questionCount, 1, difficulty, QuestionType.OPEN_REASONING)
            ),
            allowNumericOpen = true,
            allowReasoningOpen = true,
            description = "Profil 2026: 60 minut i $questionCount numerowanych zadań otwartych lub półotwartych. W arkuszach oficjalnych zadania mają różne wagi punktowe; w treningu aplikacji każde numerowane zadanie liczy się jako 1 pkt, aby nie udawać nieistniejącej stałej punktacji.",
            skillsFocus = listOf(
                "Zegar, upływ czasu i godziny",
                "Pieniądze, zakupy i reszta",
                "Ciągi, tabele i zależności",
                "Figury, pomiary i symetria",
                "Sprytne rachunki i zadania wieloetapowe"
            )
        )
    }

    private fun getLeonProfile(grade: Int): ContestProfile {
        require(grade in 1..8)
        val count = listOf(25, 25, 26, 25, 29, 29, 29, 29)[grade - 1]
        val difficulty = when { grade <= 2 -> 2; grade <= 4 -> 3; grade <= 6 -> 4; else -> 5 }
        return ContestProfile(
            contestType = ContestType.LEON, grade = grade, categoryName = "LEON - Klasa $grade",
            durationMinutes = 45, scoringModel = "leon", startPoints = 0,
            questionBlocks = listOf(QuestionBlockRule(count, 1, difficulty, QuestionType.MULTIPLE_CHOICE)),
            optionCount = 4, allowMultipleChoice = true,
            description = "Profil treningowy z jednego dostarczonego arkusza LEON Wiosna 2025 dla klasy $grade: $count zadań i odpowiedzi A-D. Źródło miesza zadania z jedną i kilkoma poprawnymi odpowiedziami. 45 minut jest wyłącznie ustawieniem treningowym aplikacji - PDF nie podaje czasu ani kompletnej oficjalnej punktacji. Lokalny bank offline jest samowystarczalnym podzbiorem z jedną poprawną odpowiedzią; nie odtwarza pełnej warstwy obrazkowej.",
            skillsFocus = listOf("Działania i liczby", "Czas, kalendarz i miary", "Geometria", "Ułamki i procenty", "Algebra, wzory i zadania tekstowe"),
            profileVersion = "leon-sources-2026-v1"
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
