package com.example

import com.example.data.generator.ContestRegistry
import com.example.data.generator.DeterministicScorer
import com.example.data.generator.GenerationRules
import com.example.data.generator.OfflineQuestionBank
import com.example.data.generator.ReferenceArchiveService
import com.example.data.generator.SharedReferenceLibraryService
import com.example.data.local.ReferenceSheetEntity
import com.example.data.model.ContestType
import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.ui.screens.escapeHtmlForPrint
import com.example.ui.viewmodel.PrintMode
import com.example.ui.viewmodel.securePrintMode
import org.junit.Assert.*
import org.junit.Test

class ExampleUnitTest {

    @Test
    fun testActiveAttemptPrintPolicyCannotRevealSolutions() {
        assertEquals(
            PrintMode.WITHOUT_ANSWERS,
            securePrintMode(PrintMode.WITH_SOLUTIONS, allowSolutions = false)
        )
        assertEquals(
            PrintMode.WITH_ANSWER_KEY,
            securePrintMode(PrintMode.WITH_ANSWER_KEY, allowSolutions = false)
        )
        assertEquals(
            PrintMode.WITH_SOLUTIONS,
            securePrintMode(PrintMode.WITH_SOLUTIONS, allowSolutions = true)
        )
    }


    @Test
    fun testKangurScoringRules() {
        // Kangur Maluch kl. 3: 24 questions, 24 start points, max 120 points
        val q1 = Question(
            id = "q1",
            number = 1,
            type = "single_choice",
            prompt = "Zadanie za 3 pkt",
            options = listOf(QuestionOption("A", "1"), QuestionOption("B", "2")),
            points = 3,
            difficulty = 2,
            skill = "Arytmetyka",
            correctAnswer = "A",
            fullSolution = "Sol 1",
            distractorReasons = mapOf("B" to "Pomyłka")
        )
        val q2 = Question(
            id = "q2",
            number = 2,
            type = "single_choice",
            prompt = "Zadanie za 4 pkt",
            options = listOf(QuestionOption("A", "1"), QuestionOption("B", "2")),
            points = 4,
            difficulty = 3,
            skill = "Geometria",
            correctAnswer = "B",
            fullSolution = "Sol 2"
        )
        val q3 = Question(
            id = "q3",
            number = 3,
            type = "single_choice",
            prompt = "Zadanie za 5 pkt",
            options = listOf(QuestionOption("A", "1"), QuestionOption("B", "2")),
            points = 5,
            difficulty = 4,
            skill = "Kombinatoryka",
            correctAnswer = "A",
            fullSolution = "Sol 3"
        )

        // Case 1: All correct
        val resultAllCorrect = DeterministicScorer.scoreTest(
            testId = "t1",
            studentName = "Zosia",
            contestId = "kangur",
            contestName = "Kangur Matematyczny",
            grade = 3,
            mode = "full",
            scoringModel = "kangur",
            startPoints = 24,
            maxPoints = 120,
            questions = listOf(q1, q2, q3),
            studentAnswers = mapOf("q1" to "A", "q2" to "B", "q3" to "A"),
            durationSeconds = 1200
        )
        // 24 start + 3 + 4 + 5 = 36
        assertEquals(36.0, resultAllCorrect.totalPoints, 0.001)
        assertEquals(3, resultAllCorrect.correctCount)
        assertEquals(0, resultAllCorrect.wrongCount)
        assertEquals(0, resultAllCorrect.skippedCount)

        // Case 2: One correct (+3), one wrong (-25% of 4 = -1.0), one skipped (0)
        val resultWithPenalty = DeterministicScorer.scoreTest(
            testId = "t2",
            studentName = "Wojtek",
            contestId = "kangur",
            contestName = "Kangur Matematyczny",
            grade = 3,
            mode = "full",
            scoringModel = "kangur",
            startPoints = 24,
            maxPoints = 120,
            questions = listOf(q1, q2, q3),
            studentAnswers = mapOf("q1" to "A", "q2" to "A"), // q3 is skipped
            durationSeconds = 1500
        )
        // 24 start + 3 (q1) - 1.0 (q2 penalty) + 0 (q3 skipped) = 26.0
        assertEquals(26.0, resultWithPenalty.totalPoints, 0.001)
        assertEquals(1, resultWithPenalty.correctCount)
        assertEquals(1, resultWithPenalty.wrongCount)
        assertEquals(1, resultWithPenalty.skippedCount)
    }

    @Test
    fun testAlfikScoringRules() {
        val q1 = Question(
            id = "q1",
            number = 1,
            type = "single_choice",
            prompt = "Alfik q1",
            points = 4,
            difficulty = 2,
            skill = "Logika",
            correctAnswer = "C",
            fullSolution = ""
        )
        // Wrong answer in Alfik loses 1/4 of question points (-1.0)
        val res = DeterministicScorer.scoreTest(
            testId = "t3",
            studentName = "Kacper",
            contestId = "alfik",
            contestName = "Alfik",
            grade = 4,
            mode = "full",
            scoringModel = "alfik",
            startPoints = 30,
            maxPoints = 150,
            questions = listOf(q1),
            studentAnswers = mapOf("q1" to "B"),
            durationSeconds = 600
        )
        assertEquals(29.0, res.totalPoints, 0.001) // 30 - 1.0 = 29.0
        assertEquals(1, res.wrongCount)
    }

    @Test
    fun testAnswerCheckingVariants() {
        val qMulti = Question(
            id = "qm",
            number = 1,
            type = "multiple_choice",
            prompt = "test",
            points = 3,
            difficulty = 2,
            skill = "test",
            correctAnswer = "A,C",
            fullSolution = ""
        )
        // User answers "C, A" with spaces and different order -> must match
        assertTrue(DeterministicScorer.checkAnswer(qMulti, "C, A"))
        assertTrue(DeterministicScorer.checkAnswer(qMulti, "A, C"))
        assertFalse(DeterministicScorer.checkAnswer(qMulti, "A, B"))

        val qNum = Question(
            id = "qn",
            number = 2,
            type = "numeric",
            prompt = "test",
            points = 3,
            difficulty = 2,
            skill = "test",
            correctAnswer = "14.5",
            fullSolution = ""
        )
        // Polish comma and unit support
        assertTrue(DeterministicScorer.checkAnswer(qNum, "14,5"))
        assertTrue(DeterministicScorer.checkAnswer(qNum, " 14,5 cm "))
        assertTrue(DeterministicScorer.checkAnswer(qNum, "14.5 zł"))
    }

    @Test
    fun testGeneratedTestValidation() {
        // Verify all contest profiles can be constructed and generate valid offline tests
        for (contest in ContestType.entries) {
            val grade = contest.grades.first()
            val test = OfflineQuestionBank.generateOfflineTest(contest, grade, "full", null)
            assertNotNull(test)
            assertTrue(test.questions.isNotEmpty())
            assertTrue(test.maxPoints > 0)
            assertTrue(test.title.isNotBlank())

            // Client sanitization test: ClientQuestion must not contain correctAnswer
            val clientTest = test.toClientTest()
            assertEquals(test.questions.size, clientTest.questions.size)
        }
    }

    @Test
    fun testQuestionUniquenessNoDuplicates() {
        // Kangur (24 questions for Maluch)
        val kangurTest = OfflineQuestionBank.generateOfflineTest(ContestType.KANGUR, 3, "full", null)
        val kangurPrompts = kangurTest.questions.map { it.prompt }
        assertEquals("Każde pytanie w Kangurze musi być unikalne", kangurPrompts.toSet().size, kangurPrompts.size)

        // Alfik (21 questions for kl. 1, 24 for kl. 2)
        val alfikTest = OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK, 2, "full", null)
        val alfikPrompts = alfikTest.questions.map { it.prompt }
        assertEquals("Każde pytanie w Alfiku musi być unikalne", alfikPrompts.toSet().size, alfikPrompts.size)

        // LEON (profile-defined full sheet)
        val leonTest = OfflineQuestionBank.generateOfflineTest(ContestType.LEON, 3, "full", null)
        val leonPrompts = leonTest.questions.map { it.prompt }
        assertEquals("Każde pytanie w Leonie musi być unikalne", leonPrompts.toSet().size, leonPrompts.size)
    }

    @Test
    fun testContestSpecificGenerationsAndRandomness() {
        val kangur1 = OfflineQuestionBank.generateOfflineTest(ContestType.KANGUR, 3, "quick", null, 5)
        val alfik1 = OfflineQuestionBank.generateOfflineTest(ContestType.ALFIK, 3, "quick", null, 5)
        val leon1 = OfflineQuestionBank.generateOfflineTest(ContestType.LEON, 3, "quick", null, 5)

        // Verify that different contests have different questions
        assertNotEquals(kangur1.questions.first().prompt, alfik1.questions.first().prompt)
        assertNotEquals(alfik1.questions.first().prompt, leon1.questions.first().prompt)

        // Verify that options have valid labels A..E
        for (q in kangur1.questions) {
            assertTrue(q.options.isNotEmpty())
            assertTrue(q.correctAnswer in listOf("A", "B", "C", "D", "E"))
        }
    }


    @Test
    fun testOmjCurrentRegulationScoringScale() {
        val profile = ContestRegistry.getProfile(ContestType.OMJ, 7, "Test OMJ")
        assertEquals("Current OMJ first-degree test should have 15 tasks", 15, profile.totalQuestions)
        assertEquals("Current OMJ first-degree test should have maximum 15 points", 15, profile.maxPoints)

        val q = Question(
            id = "omj1",
            number = 1,
            type = "true_false_statements",
            prompt = "Oceń trzy stwierdzenia.",
            statements = listOf(
                QuestionStatement("a", "A"),
                QuestionStatement("b", "B"),
                QuestionStatement("c", "C")
            ),
            points = 1,
            difficulty = 3,
            skill = "Logika",
            correctAnswer = "a:T,b:N,c:T",
            fullSolution = "Uzasadnienie"
        )

        fun score(answer: String): Double = DeterministicScorer.scoreTest(
            testId = "omj",
            studentName = "Uczeń",
            contestId = "omj",
            contestName = "OMJ",
            grade = 7,
            mode = "full",
            scoringModel = "omj_test",
            startPoints = 0,
            maxPoints = 1,
            questions = listOf(q),
            studentAnswers = mapOf("omj1" to answer),
            durationSeconds = 30
        ).earnedPoints

        assertEquals(1.0, score("a:T,b:N,c:T"), 0.001)
        assertEquals(0.5, score("a:T,b:N,c:N"), 0.001)
        assertEquals(0.0, score("a:T,b:T,c:N"), 0.001)
    }

    @Test
    fun testTrainingModesKeepRequestedCounts() {
        val practice = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR, 3, "practice", null, 17
        )
        val mistakes = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR, 3, "mistake_training", null, 1
        )

        assertEquals(3, practice.questions.size)
        assertEquals(8, mistakes.questions.size)
        assertEquals(3, practice.startPoints)
        assertEquals(8, mistakes.startPoints)

        val profile = ContestRegistry.getProfile(ContestType.KANGUR, 3)
        assertEquals(3, GenerationRules.questionCount(profile, "practice", 17))
        assertEquals(8, GenerationRules.questionCount(profile, "mistake_training", 1))
    }

    @Test
    fun testOfflineQuestionTypesFollowContestProfiles() {
        val omj = OfflineQuestionBank.generateOfflineTest(
            ContestType.OMJ, 7, "full", "Test OMJ"
        )
        assertEquals(15, omj.questions.size)
        assertTrue(omj.questions.all { it.type == "true_false_statements" })
        assertTrue(omj.questions.all { it.statements.size == 3 })

        val olimpus = OfflineQuestionBank.generateOfflineTest(
            ContestType.OLIMPUS, 4, "full", null
        )
        assertEquals(30, olimpus.questions.size)
        assertTrue(olimpus.questions.all { it.type == "multiple_choice" })
        assertTrue(olimpus.questions.all { it.options.size == 4 })

        val puchacz = OfflineQuestionBank.generateOfflineTest(
            ContestType.PUCHACZ, 1, "full", "Etap 1"
        )
        assertEquals(8, puchacz.questions.size)
        assertTrue(puchacz.questions.all { it.type == "numeric" })

        val leon = OfflineQuestionBank.generateOfflineTest(
            ContestType.LEON, 3, "full", null
        )
        assertEquals(26, leon.questions.size)
        assertTrue(leon.questions.dropLast(3).all { it.type == "multiple_choice" } && leon.questions.takeLast(3).all { it.type == "numeric" && it.points == 2 })
        assertTrue(leon.questions.dropLast(3).all { it.options.size == 4 } && leon.questions.takeLast(3).all { it.options.isEmpty() && it.correctAnswer.toIntOrNull() != null })
        assertTrue(leon.questions.all { it.correctAnswer.split(',').filter(String::isNotBlank).size == 1 })
    }

    @Test
    fun testDifficultySettingChangesGeneratedCurve() {
        val gentle = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR,
            3,
            "full",
            null,
            difficultyLevel = DifficultyLevel.GENTLE
        )
        val hard = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR,
            3,
            "full",
            null,
            difficultyLevel = DifficultyLevel.HARD
        )

        assertTrue(gentle.questions.zip(hard.questions).all { (g, h) ->
            g.difficulty <= h.difficulty
        })
        assertTrue(gentle.questions.zip(hard.questions).any { (g, h) ->
            g.difficulty < h.difficulty
        })
    }


    @Test
    fun testReferenceArchiveSanitizesAndAggregatesPatterns() {
        val raw = """
            {
              "title": "Kangur 2025",
              "contestId": "kangur",
              "grades": [3, 4],
              "stage": null,
              "year": 2025,
              "confidence": 0.96,
              "questionCount": 2,
              "profile": {
                "formatSummary": "Zadania zamknięte o rosnącej trudności",
                "scoringPattern": "bloki punktowe",
                "difficultyCurve": "od prostszych do trudniejszych",
                "skillsDistribution": [
                  {
                    "skill": "geometria",
                    "sharePercent": 50,
                    "mechanisms": ["porównanie pól"]
                  }
                ],
                "questionPatterns": [
                  {
                    "number": 1,
                    "skill": "geometria",
                    "mechanism": "porównanie pól po przekształceniu figury",
                    "reasoningSteps": 2,
                    "answerFormat": "jednokrotny wybór",
                    "visualElements": "figura",
                    "trapType": "mylenie pola z obwodem",
                    "difficulty": 2,
                    "prompt": "COPY_ME"
                  },
                  {
                    "number": 2,
                    "skill": "arytmetyka",
                    "mechanism": "wnioskowanie z reszty z dzielenia",
                    "reasoningSteps": 3,
                    "answerFormat": "jednokrotny wybór",
                    "visualElements": "brak",
                    "trapType": "zbyt wczesne zaokrąglenie",
                    "difficulty": 4
                  }
                ],
                "generationGuidance": [
                  "preferuj krótki tekst i istotny krok rozumowania"
                ]
              }
            }
        """.trimIndent()

        val analysis = ReferenceArchiveService.parseAnalysis(raw)

        assertEquals("kangur", analysis.contestId)
        assertEquals(listOf(3, 4), analysis.grades)
        assertEquals("3,4", ReferenceArchiveService.encodeGrades(analysis.grades))
        assertEquals(listOf(3, 4), ReferenceArchiveService.decodeGrades("4,3,4"))
        assertEquals(2025, analysis.year)
        assertEquals(0.96, analysis.confidence, 0.001)
        assertTrue(ReferenceArchiveService.isAutoConfirmable(analysis))
        assertFalse(
            "Sanitized profile must never persist original task wording",
            analysis.analysisJson.contains("COPY_ME")
        )

        val sheet = ReferenceSheetEntity(
            id = "ref-1",
            contentHash = "hash-1",
            title = analysis.title,
            sourceType = "file",
            sourceLabel = "kangur.pdf",
            contestId = analysis.contestId,
            gradesCsv = ReferenceArchiveService.encodeGrades(analysis.grades),
            stage = analysis.stage,
            year = analysis.year,
            confidence = analysis.confidence,
            isConfirmed = true,
            questionCount = analysis.questionCount,
            analysisJson = analysis.analysisJson,
            generationProfile = analysis.generationProfile
        )

        val context = ReferenceArchiveService.buildGenerationContext(listOf(sheet))

        assertTrue(context.contains("Liczba potwierdzonych arkuszy: 1"))
        assertTrue(context.contains("Liczba przeanalizowanych zadań: 2"))
        assertTrue(context.contains("geometria"))
        assertTrue(context.contains("porównanie pól po przekształceniu figury"))
        assertTrue(context.contains("Krzywa trudności"))
        assertFalse(context.contains("COPY_ME"))
    }

    @Test
    fun testReferenceArchiveRequiresManualConfirmationWhenMetadataIsUncertain() {
        val raw = """
            {
              "title": "Nieznany arkusz",
              "contestId": null,
              "grades": [],
              "stage": null,
              "year": null,
              "confidence": 0.42,
              "questionCount": 8,
              "profile": {
                "formatSummary": "arkusz mieszany",
                "scoringPattern": "",
                "difficultyCurve": "",
                "skillsDistribution": [],
                "questionPatterns": [],
                "generationGuidance": []
              }
            }
        """.trimIndent()

        val analysis = ReferenceArchiveService.parseAnalysis(raw)
        assertFalse(ReferenceArchiveService.isAutoConfirmable(analysis))
        assertNull(analysis.contestId)
        assertTrue(analysis.grades.isEmpty())
    }


    @Test
    fun testReferenceArchiveRequiresStageForStageSpecificContest() {
        val raw = """
            {
              "title": "Puchacz",
              "contestId": "puchacz",
              "grades": [2],
              "stage": null,
              "year": 2025,
              "confidence": 0.98,
              "questionCount": 8,
              "profile": {
                "formatSummary": "",
                "scoringPattern": "",
                "difficultyCurve": "",
                "skillsDistribution": [],
                "questionPatterns": [],
                "generationGuidance": []
              }
            }
        """.trimIndent()

        val analysis = ReferenceArchiveService.parseAnalysis(raw)
        assertFalse(
            "Puchacz sheet without a recognized stage must require manual confirmation",
            ReferenceArchiveService.isAutoConfirmable(analysis)
        )
    }

    @Test
    fun testSharedReferencePayloadNeverContainsPrivateSourceData() {
        val raw = """
            {
              "title": "Kangur 2025",
              "contestId": "kangur",
              "grades": [3, 4],
              "stage": null,
              "year": 2025,
              "confidence": 0.91,
              "questionCount": 24,
              "profile": {
                "formatSummary": "profil",
                "scoringPattern": "",
                "difficultyCurve": "",
                "skillsDistribution": [],
                "questionPatterns": [],
                "generationGuidance": []
              }
            }
        """.trimIndent()
        val analysis = ReferenceArchiveService.parseAnalysis(raw)
        val hash = "a".repeat(64)
        val sheet = ReferenceSheetEntity(
            id = "local-id",
            contentHash = hash,
            title = analysis.title,
            sourceType = "url",
            sourceLabel = "Bruno-prywatny-arkusz.pdf",
            sourceUrl = "https://example.com/file.pdf?token=SECRET",
            contestId = "kangur",
            gradesCsv = "3,4",
            year = 2025,
            confidence = 0.91,
            isConfirmed = true,
            questionCount = 24,
            analysisJson = analysis.analysisJson,
            generationProfile = analysis.generationProfile
        )

        assertTrue(SharedReferenceLibraryService.isShareable(sheet))

        val payload = SharedReferenceLibraryService.toFirestorePayload(
            sheet,
            publishedAt = 123456L
        )

        assertFalse(payload.containsKey("sourceLabel"))
        assertFalse(payload.containsKey("sourceUrl"))
        assertFalse(payload.containsKey("studentName"))
        assertFalse(payload.values.filterIsInstance<String>().any { it.contains("Bruno") })
        assertFalse(payload.values.filterIsInstance<String>().any { it.contains("SECRET") })

        val restored = SharedReferenceLibraryService.fromFirestorePayload(hash, payload)
        assertNotNull(restored)
        assertEquals(SharedReferenceLibraryService.SOURCE_TYPE_SHARED, restored!!.sourceType)
        assertEquals(SharedReferenceLibraryService.SHARED_SOURCE_LABEL, restored.sourceLabel)
        assertNull(restored.sourceUrl)
        assertEquals(listOf(3, 4), ReferenceArchiveService.decodeGrades(restored.gradesCsv))
    }

    @Test
    fun testSharedReferenceLibraryRejectsInvalidOrPrivateProfiles() {
        val raw = """
            {
              "title": "Profil",
              "contestId": "kangur",
              "grades": [3],
              "stage": null,
              "year": 2025,
              "confidence": 0.40,
              "questionCount": 1,
              "profile": {
                "formatSummary": "",
                "scoringPattern": "",
                "difficultyCurve": "",
                "skillsDistribution": [],
                "questionPatterns": [],
                "generationGuidance": []
              }
            }
        """.trimIndent()
        val analysis = ReferenceArchiveService.parseAnalysis(raw)
        val base = ReferenceSheetEntity(
            id = "local",
            contentHash = "b".repeat(64),
            title = "Profil",
            sourceType = "file",
            sourceLabel = "local.pdf",
            contestId = "kangur",
            gradesCsv = "3",
            confidence = 0.40,
            isConfirmed = true,
            questionCount = 1,
            analysisJson = analysis.analysisJson,
            generationProfile = analysis.generationProfile
        )

        // Low AI confidence is allowed after explicit user confirmation.
        assertTrue(SharedReferenceLibraryService.isShareable(base))

        assertFalse(
            SharedReferenceLibraryService.isShareable(
                base.copy(contestId = ContestType.CUSTOM.id)
            )
        )
        assertFalse(
            SharedReferenceLibraryService.isShareable(
                base.copy(gradesCsv = "1")
            )
        )
        assertNull(
            SharedReferenceLibraryService.fromFirestorePayload(
                "c".repeat(64),
                SharedReferenceLibraryService.toFirestorePayload(base)
            )
        )
    }

    @Test
    fun testLeaderboardSortingOrder() {
        // Sorting: 1. Total Points, 2. Percentage, 3. Duration
        data class MockLeaderboardEntry(val name: String, val points: Double, val durationSec: Long)

        val list = listOf(
            MockLeaderboardEntry("Ania", 95.0, 1800),
            MockLeaderboardEntry("Bartek", 102.0, 2400),
            MockLeaderboardEntry("Czarek", 95.0, 1500) // same points as Ania, shorter time
        )

        val sorted = list.sortedWith(
            compareByDescending<MockLeaderboardEntry> { it.points }
                .thenBy { it.durationSec }
        )

        assertEquals("Bartek", sorted[0].name) // 102 pts
        assertEquals("Czarek", sorted[1].name) // 95 pts, 1500s
        assertEquals("Ania", sorted[2].name)   // 95 pts, 1800s
    }

    @Test
    fun testPrintHtmlEscapesDynamicContent() {
        assertEquals(
            "&lt;b&gt;A &amp; B&lt;/b&gt; &quot;x&quot; &#39;y&#39;",
            escapeHtmlForPrint("<b>A & B</b> \"x\" 'y'")
        )
    }

}
