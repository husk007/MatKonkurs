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
            ContestType.OLIMPUS -> getOlimpusProfile(grade, stageOrCategory)
            ContestType.LOGIKA -> getLogikaProfile(grade)
            ContestType.FENEK -> getFenekProfile(grade)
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

    private fun getLeonProfile(grade: Int): ContestProfile {
        require(grade in 1..8)
        val count = listOf(25, 25, 26, 25, 29, 29, 29, 29)[grade - 1]
        val difficulty = when { grade <= 2 -> 2; grade <= 4 -> 3; grade <= 6 -> 4; else -> 5 }
        return ContestProfile(
            contestType = ContestType.LEON, grade = grade, categoryName = "LEON - Klasa $grade",
            durationMinutes = 45, scoringModel = "leon", startPoints = 0,
            // Regulamin 2026/27: także zadania otwarte i za 2 pkt — trzy ostatnie zadania otwarte (liczba) po 2 pkt.
            questionBlocks = listOf(QuestionBlockRule(count - LeonCatalog.openTaskCount, 1, difficulty, QuestionType.MULTIPLE_CHOICE),
                QuestionBlockRule(LeonCatalog.openTaskCount, LeonCatalog.openTaskPoints, (difficulty + 1).coerceAtMost(5), QuestionType.NUMERIC)),
            optionCount = 4, allowMultipleChoice = true, allowNumericOpen = true,
            description = "Profil treningowy z jednego dostarczonego arkusza LEON Wiosna 2025 dla klasy $grade: $count zadań i odpowiedzi A-D. Źródło miesza zadania z jedną i kilkoma poprawnymi odpowiedziami. 45 minut jest wyłącznie ustawieniem treningowym aplikacji - PDF nie podaje czasu ani kompletnej oficjalnej punktacji. Lokalny bank offline jest samowystarczalnym podzbiorem z jedną poprawną odpowiedzią; nie odtwarza pełnej warstwy obrazkowej.",
            skillsFocus = listOf("Działania i liczby", "Czas, kalendarz i miary", "Geometria", "Ułamki i procenty", "Algebra, wzory i zadania tekstowe"),
            profileVersion = "leon-sources-2026-v1"
        )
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
        // Archive-derived format: numbered numeric tasks worth 2-12 points, 33-68 in total.
        val schedule = PuchaczFormat.schedule(cleanStage.filter(Char::isDigit).ifEmpty { "1" }, validGrade)
        val questionCount = schedule.size

        return ContestProfile(
            contestType = ContestType.PUCHACZ,
            grade = validGrade,
            categoryName = "Puchacz Piotr – $cleanStage",
            stageName = cleanStage,
            durationMinutes = PuchaczFormat.durationMinutes,
            scoringModel = "puchacz_training",
            startPoints = 0,
            questionBlocks = schedule.map { QuestionBlockRule(1, it, difficulty, QuestionType.NUMERIC) },
            allowNumericOpen = true,
            allowReasoningOpen = true,
            description = "Profil 2026: 60 minut i $questionCount numerowanych zadań z odpowiedzią liczbową. Punkty zadań (2–12, razem ${schedule.sum()}) odwzorowują arkusze archiwalne; ocena offline jest automatyczna, bez AI.",
            skillsFocus = listOf(
                "Zegar, upływ czasu i godziny",
                "Pieniądze, zakupy i reszta",
                "Ciągi, tabele i zależności",
                "Figury, pomiary i symetria",
                "Sprytne rachunki i zadania wieloetapowe"
            )
        )
    }


    private fun getOmjProfile(grade: Int, stageOrSubmode: String): ContestProfile {
        val isOpen = stageOrSubmode.contains("Otwarte", ignoreCase = true) ||
            stageOrSubmode.equals("open", ignoreCase = true)
        val validGrade = grade.coerceIn(6, 8)

        return if (isOpen) {
            ContestProfile(
                contestType = ContestType.OMJ,
                grade = validGrade,
                categoryName = "OMJ – Zadania otwarte I stopnia",
                stageName = "Zadania otwarte",
                durationMinutes = 100,
                scoringModel = "omj_open",
                startPoints = 0,
                questionBlocks = listOf(QuestionBlockRule(7, 3, 5, QuestionType.OPEN_REASONING)),
                allowReasoningOpen = true,
                description = "Najnowszy kompletny dostarczony arkusz otwarty to XXI OMJ (08.10.2025): 7 zadań i 100 minut. Źródło opisuje 3 pkt za pełne rozwiązanie, 1 pkt za istotny postęp i 0 pkt za samą odpowiedź bez poprawnego uzasadnienia. Ocena AI w aplikacji jest wyłącznie treningowym przybliżeniem tej skali, nie oceną jury.",
                skillsFocus = listOf("Teoria liczb i dowodzenie","Geometria płaska","Algebra i liczby rzeczywiste","Kombinatoryka i logika","Geometria przestrzenna"),
                profileVersion = OMJCore.VERSION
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
                optionCount = 3,
                description = "Dostarczony test XXII OMJ (24.09.2026): 15 zadań, 75 minut i po trzy niezależne stwierdzenia T/N. 3 poprawne oceny = 1 pkt, 2 poprawne = 0,5 pkt, 0–1 = 0 pkt. Matryca źródłowa jest wspólna dla klas 6–8; wybór klasy w aplikacji steruje wyłącznie poziomem treningu.",
                skillsFocus = listOf("Teoria liczb","Geometria płaska","Algebra i liczby rzeczywiste","Kombinatoryka i logika","Geometria przestrzenna"),
                profileVersion = OMJCore.VERSION
            )
        }
    }


    private fun getOlimpusProfile(grade: Int, stage: String? = null): ContestProfile {
        require(grade in 4..8)
        val source = OlimpusCatalog.data.profile(grade)
        if (stage?.contains("zim", ignoreCase = true) == true) return ContestProfile(
            // Regulamin 2026/27, sesja zimowa: 30 pytań jednokrotnego wyboru A-D, 80 min,
            // 30 pkt na start, +1 za poprawną, -1 za błędną, 0 za brak odpowiedzi.
            contestType = ContestType.OLIMPUS, grade = grade,
            categoryName = "Olimpus – Matematyka, sesja zimowa – klasa $grade", stageName = "Sesja zimowa",
            durationMinutes = 80, scoringModel = "olimpus_winter", startPoints = source.count,
            questionBlocks = listOf(QuestionBlockRule(source.count, 1, when (grade) { 4 -> 2; 5 -> 3; 6 -> 3; 7 -> 4; else -> 5 }, QuestionType.SINGLE_CHOICE)),
            optionCount = 4,
            description = "Sesja zimowa 2026/27: 30 pytań jednokrotnego wyboru A-D i 80 minut. Start 30 pkt, +1 za poprawną odpowiedź, -1 za błędną, 0 za brak odpowiedzi (wynik 0-60).",
            skillsFocus = listOf("Arytmetyka i liczby", "Geometria i miary", "Zadania tekstowe i matematyka w praktyce", "Logika, wzory i kombinatoryka"),
            profileVersion = OlimpusCore.VERSION
        )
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

    private fun getLogikaProfile(grade: Int): ContestProfile {
        val level = LogikaCore.level(grade.coerceIn(1, 8))
        return ContestProfile(
            contestType = ContestType.LOGIKA, grade = grade.coerceIn(1, 8),
            categoryName = "Olimpus Logika – poziom $level", stageName = "Poziom $level",
            durationMinutes = LogikaCore.durationMinutes, scoringModel = "logika", startPoints = LogikaCore.startPoints,
            questionBlocks = listOf(QuestionBlockRule(LogikaCore.questionCount, 4, 1 + level, QuestionType.MULTIPLE_CHOICE)),
            optionCount = 4, allowMultipleChoice = true,
            description = "Olimpiada Zadań Logicznych 2026/27: 26 pytań i 45 minut. Cztery odpowiedzi A-D, poprawna jest jedna, dwie, trzy lub wszystkie. Start 104 pkt, +1/-1 za każdą decyzję, pominięte pytanie 0 pkt (maks. 208).",
            skillsFocus = listOf("Rycerze i kłamcy", "Zasada szufladkowa", "Ciągi i wzory", "Ważenie i porównywanie", "Liczenie i kolejność"),
            profileVersion = LogikaCore.version
        )
    }

    private fun getFenekProfile(grade: Int): ContestProfile {
        val validGrade = grade.coerceIn(1, 4)
        return ContestProfile(
            contestType = ContestType.FENEK,
            grade = validGrade,
            categoryName = "Fenek – klasa $validGrade",
            durationMinutes = FenekCore.durationMinutes,
            scoringModel = "fenek",
            startPoints = FenekCore.startPoints,
            questionBlocks = listOf(QuestionBlockRule(FenekCore.questionCount, 1, validGrade, QuestionType.MULTIPLE_CHOICE)),
            optionCount = 4,
            allowMultipleChoice = true,
            description = "Fenek 2026/27: 24 zadania zamknięte A-D i 45 minut. Większość zadań ma jedną poprawną odpowiedź; część poleceń każe zaznaczyć wszystkie poprawne (może ich być zero, jedna, kilka albo wszystkie cztery). Punkt za zadanie tylko wtedy, gdy zaznaczono wyłącznie poprawne opcje (i tylko je); start 0 pkt, maks. ${FenekCore.questionCount}.",
            skillsFocus = listOf(
                "Działania i zadania tekstowe",
                "Czas, kalendarz i jednostki",
                "Geometria i figury",
                "Liczby, podzielność i cyfry rzymskie"
            ),
            profileVersion = FenekCore.version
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
