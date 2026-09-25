package com.example

import com.example.data.generator.ContestRegistry
import com.example.data.generator.DeterministicScorer
import com.example.data.generator.OfflineQuestionBank
import com.example.data.model.ContestType
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.example.data.model.QuestionStatement
import com.example.data.model.QuestionType
import org.junit.Assert.*
import org.junit.Test

class ExampleUnitTest {

    @Test
    fun contestProfilesMatchExpectedFormats() {
        val zaczek = ContestRegistry.getProfile(ContestType.KANGUR, 2)
        val maluch = ContestRegistry.getProfile(ContestType.KANGUR, 3)
        val beniamin = ContestRegistry.getProfile(ContestType.KANGUR, 5)
        val kadet = ContestRegistry.getProfile(ContestType.KANGUR, 7)

        assertEquals(21, zaczek.totalQuestions)
        assertEquals(105, zaczek.maxPoints)
        assertEquals(24, maluch.totalQuestions)
        assertEquals(120, maluch.maxPoints)
        assertEquals(30, beniamin.totalQuestions)
        assertEquals(150, beniamin.maxPoints)
        assertEquals(30, kadet.totalQuestions)
        assertEquals(150, kadet.maxPoints)

        val alfik1 = ContestRegistry.getProfile(ContestType.ALFIK, 1)
        val alfik2 = ContestRegistry.getProfile(ContestType.ALFIK, 2)
        val alfik3 = ContestRegistry.getProfile(ContestType.ALFIK, 3)
        val alfik4 = ContestRegistry.getProfile(ContestType.ALFIK, 4)
        assertEquals(21, alfik1.totalQuestions)
        assertEquals(4, alfik1.optionCount)
        assertEquals(24, alfik2.totalQuestions)
        assertEquals(27, alfik3.totalQuestions)
        assertEquals(30, alfik4.totalQuestions)

        val olimpus = ContestRegistry.getProfile(ContestType.OLIMPUS, 5)
        assertEquals(26, olimpus.totalQuestions)
        assertEquals(45, olimpus.durationMinutes)
        assertEquals(104, olimpus.startPoints)
        assertEquals(208, olimpus.maxPoints)
        assertTrue(olimpus.questionBlocks.all { it.defaultType == QuestionType.MULTIPLE_CHOICE })

        val omjTest = ContestRegistry.getProfile(ContestType.OMJ, 7, "Test OMJ")
        assertEquals(15, omjTest.totalQuestions)
        assertEquals(75, omjTest.durationMinutes)
        assertEquals(15, omjTest.maxPoints)
        assertTrue(omjTest.questionBlocks.all { it.defaultType == QuestionType.TRUE_FALSE_STATEMENTS })

        val omjOpen = ContestRegistry.getProfile(ContestType.OMJ, 7, "Zadania otwarte")
        assertEquals(7, omjOpen.totalQuestions)
        assertEquals(100, omjOpen.durationMinutes)
        assertEquals(21, omjOpen.maxPoints)
        assertTrue(omjOpen.questionBlocks.all { it.defaultType == QuestionType.OPEN_REASONING })
    }

    @Test
    fun kangurAndAlfikPenaltiesAreDeterministic() {
        val q3 = choiceQuestion("q3", 3, "A")
        val q4 = choiceQuestion("q4", 4, "B")
        val q5 = choiceQuestion("q5", 5, "A")

        val kangur = DeterministicScorer.scoreTest(
            testId = "k",
            studentName = "Zosia",
            contestId = "kangur",
            contestName = "Kangur",
            grade = 3,
            mode = "full",
            scoringModel = "kangur",
            startPoints = 24,
            maxPoints = 120,
            questions = listOf(q3, q4, q5),
            studentAnswers = mapOf("q3" to "A", "q4" to "A"),
            durationSeconds = 100
        )
        assertEquals(26.0, kangur.totalPoints, 0.0001)
        assertEquals(1, kangur.correctCount)
        assertEquals(1, kangur.wrongCount)
        assertEquals(1, kangur.skippedCount)

        val alfik = DeterministicScorer.scoreTest(
            testId = "a",
            studentName = "Zosia",
            contestId = "alfik",
            contestName = "Alfik",
            grade = 4,
            mode = "full",
            scoringModel = "alfik",
            startPoints = 30,
            maxPoints = 150,
            questions = listOf(q4),
            studentAnswers = mapOf("q4" to "A"),
            durationSeconds = 100
        )
        assertEquals(29.0, alfik.totalPoints, 0.0001)
    }

    @Test
    fun omjTestUsesOfficialOneHalfZeroScoring() {
        val q = Question(
            id = "omj",
            number = 1,
            type = QuestionType.TRUE_FALSE_STATEMENTS.typeId,
            prompt = "Oceń zdania",
            statements = listOf(
                QuestionStatement("a", "A"),
                QuestionStatement("b", "B"),
                QuestionStatement("c", "C")
            ),
            points = 1,
            difficulty = 4,
            skill = "Logika",
            correctAnswer = "a:T,b:N,c:T",
            fullSolution = "test"
        )

        fun score(answer: String): Double = DeterministicScorer.scoreTest(
            testId = answer,
            studentName = "Uczeń",
            contestId = "omj",
            contestName = "OMJ",
            grade = 7,
            mode = "full",
            scoringModel = "omj_test",
            startPoints = 0,
            maxPoints = 15,
            questions = listOf(q),
            studentAnswers = mapOf("omj" to answer),
            durationSeconds = 1
        ).earnedPoints

        assertEquals(1.0, score("a:T,b:N,c:T"), 0.0001)
        assertEquals(0.5, score("a:T,b:N,c:N"), 0.0001)
        assertEquals(0.0, score("a:N,b:T,c:N"), 0.0001)
    }

    @Test
    fun olimpusScoresFourIndependentDecisionsAndAllowsSkip() {
        val q = Question(
            id = "ol",
            number = 1,
            type = QuestionType.MULTIPLE_CHOICE.typeId,
            prompt = "Wybierz",
            options = listOf(
                QuestionOption("A", "A"),
                QuestionOption("B", "B"),
                QuestionOption("C", "C"),
                QuestionOption("D", "D")
            ),
            points = 4,
            difficulty = 3,
            skill = "Logika",
            correctAnswer = "A,C",
            fullSolution = ""
        )

        val perfect = DeterministicScorer.scoreTest(
            testId = "ol1",
            studentName = "U",
            contestId = "olimpus",
            contestName = "Olimpus",
            grade = 5,
            mode = "full",
            scoringModel = "olimpus",
            startPoints = 104,
            maxPoints = 208,
            questions = listOf(q),
            studentAnswers = mapOf("ol" to "A,C"),
            durationSeconds = 1
        )
        assertEquals(108.0, perfect.totalPoints, 0.0001)

        val skip = DeterministicScorer.scoreTest(
            testId = "ol2",
            studentName = "U",
            contestId = "olimpus",
            contestName = "Olimpus",
            grade = 5,
            mode = "full",
            scoringModel = "olimpus",
            startPoints = 104,
            maxPoints = 208,
            questions = listOf(q),
            studentAnswers = emptyMap(),
            durationSeconds = 1
        )
        assertEquals(104.0, skip.totalPoints, 0.0001)
        assertEquals(1, skip.skippedCount)
    }

    @Test
    fun openReasoningIsNeverAcceptedByStringContainment() {
        val q = Question(
            id = "open",
            number = 1,
            type = QuestionType.OPEN_REASONING.typeId,
            prompt = "Udowodnij",
            points = 3,
            difficulty = 5,
            skill = "Dowodzenie",
            correctAnswer = "42",
            fullSolution = "Pełne rozwiązanie"
        )
        assertFalse(DeterministicScorer.checkAnswer(q, "42 i jakiś tekst"))
    }

    @Test
    fun offlineModesHaveExactCountsAndCorrectStructures() {
        val practice = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR, 3, "practice", null, 3
        )
        assertEquals(3, practice.questions.size)

        val mistakes = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR, 3, "mistake_training", null, 8
        )
        assertEquals(8, mistakes.questions.size)

        val alfik1 = OfflineQuestionBank.generateOfflineTest(
            ContestType.ALFIK, 1, "full", null
        )
        assertEquals(21, alfik1.questions.size)
        assertTrue(alfik1.questions.all {
            it.type == QuestionType.SINGLE_CHOICE.typeId && it.options.size == 4
        })

        val olimpus = OfflineQuestionBank.generateOfflineTest(
            ContestType.OLIMPUS, 5, "full", null
        )
        assertEquals(26, olimpus.questions.size)
        assertTrue(olimpus.questions.all {
            it.type == QuestionType.MULTIPLE_CHOICE.typeId && it.options.size == 4
        })

        val omj = OfflineQuestionBank.generateOfflineTest(
            ContestType.OMJ, 7, "full", "Test OMJ"
        )
        assertEquals(15, omj.questions.size)
        assertTrue(omj.questions.all {
            it.type == QuestionType.TRUE_FALSE_STATEMENTS.typeId &&
                it.statements.size == 3 &&
                it.points == 1
        })

        val puchacz = OfflineQuestionBank.generateOfflineTest(
            ContestType.PUCHACZ, 2, "full", "Etap 2"
        )
        assertEquals(15, puchacz.questions.size)
        assertTrue(puchacz.questions.none { it.type == QuestionType.SINGLE_CHOICE.typeId })
    }

    @Test
    fun clientTestDoesNotExposeAnswerKey() {
        val test = OfflineQuestionBank.generateOfflineTest(
            ContestType.KANGUR, 3, "quick", null, 5
        )
        val client = test.toClientTest()
        assertEquals(test.questions.size, client.questions.size)
        val propertyNames = client.questions.first()::class.members.map { it.name }.toSet()
        assertFalse("correctAnswer" in propertyNames)
        assertFalse("fullSolution" in propertyNames)
        assertFalse("distractorReasons" in propertyNames)
    }

    @Test
    fun numericAndMultipleAnswerNormalizationWorks() {
        val qMulti = Question(
            id = "m",
            number = 1,
            type = QuestionType.MULTIPLE_CHOICE.typeId,
            prompt = "test",
            points = 4,
            difficulty = 2,
            skill = "test",
            correctAnswer = "A,C",
            fullSolution = ""
        )
        assertTrue(DeterministicScorer.checkAnswer(qMulti, "C, A"))
        assertFalse(DeterministicScorer.checkAnswer(qMulti, "A, B"))

        val qNum = Question(
            id = "n",
            number = 2,
            type = QuestionType.NUMERIC.typeId,
            prompt = "test",
            points = 3,
            difficulty = 2,
            skill = "test",
            correctAnswer = "14.5",
            fullSolution = ""
        )
        assertTrue(DeterministicScorer.checkAnswer(qNum, "14,5 cm"))
    }

    private fun choiceQuestion(id: String, points: Int, correct: String) = Question(
        id = id,
        number = 1,
        type = QuestionType.SINGLE_CHOICE.typeId,
        prompt = "test",
        options = listOf(
            QuestionOption("A", "1"),
            QuestionOption("B", "2")
        ),
        points = points,
        difficulty = 2,
        skill = "test",
        correctAnswer = correct,
        fullSolution = ""
    )
}
