package com.example.ui.viewmodel

import android.app.Application
import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.generator.ContestRegistry
import com.example.data.generator.DeterministicScorer
import com.example.data.generator.GeminiExamService
import com.example.data.generator.OfflineQuestionBank
import com.example.data.generator.ReferenceAttachment
import com.example.data.local.AttemptEntity
import com.example.data.local.MatKonkursDatabase
import com.example.data.local.SkillStatEntity
import com.example.data.model.*
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.util.UUID

sealed interface Screen {
    object Home : Screen
    data class Generating(
        val step: Int = 1,
        val totalSteps: Int = 4,
        val message: String = "Przygotowuję generator...",
        val elapsedSeconds: Int = 0
    ) : Screen
    object Exam : Screen
    data class Result(val testResult: TestResult) : Screen
    object History : Screen
    object Leaderboard : Screen
    object Stats : Screen
    object Sources : Screen
    data class PrintPreview(
        val test: GeneratedTest,
        val mode: PrintMode = PrintMode.WITHOUT_ANSWERS,
        val allowSolutions: Boolean = false
    ) : Screen
}

enum class PrintMode(val label: String) {
    WITHOUT_ANSWERS("Arkusz bez odpowiedzi"),
    WITH_ANSWER_KEY("Arkusz + karta odpowiedzi"),
    WITH_SOLUTIONS("Arkusz + pełne rozwiązania")
}

data class ExamUiState(
    val studentName: String = "",
    val selectedContest: ContestType = ContestType.KANGUR,
    val selectedGrade: Int = 3,
    val selectedCategory: String = "Maluch (kl. 3)",
    val selectedStage: String? = null,
    val selectedMode: TestMode = TestMode.FULL,
    val difficultyLevel: DifficultyLevel = DifficultyLevel.CONTEST,
    val quickQuestionCount: Int = 10,
    val timerEnabled: Boolean = true,
    val referenceText: String = "",
    val referenceUrls: String = "",
    val referenceAttachments: List<ReferenceAttachment> = emptyList(),
    val referenceAttachmentError: String? = null,
    val useBuiltinProfile: Boolean = true,
    // Active solving
    val activeTest: GeneratedTest? = null,
    val currentQuestionIndex: Int = 0,
    val studentAnswers: Map<String, String> = emptyMap(),
    val flaggedQuestionIds: Set<String> = emptySet(),
    val remainingSeconds: Long = 0,
    val elapsedSeconds: Long = 0,
    val isTimerRunning: Boolean = false,
    val showSubmitConfirmDialog: Boolean = false,
    val isGenerating: Boolean = false,
    // Leaderboard active filter
    val filterContestId: String? = null,
    val filterGrade: Int? = null,
    val filterMode: String? = null
)

class MatKonkursViewModel(application: Application) : AndroidViewModel(application) {

    private val db = MatKonkursDatabase.getDatabase(application)
    private val dao = db.attemptDao()
    private val prefs = application.getSharedPreferences("matkonkurs_prefs", Context.MODE_PRIVATE)

    private val _currentScreen = MutableStateFlow<Screen>(Screen.Home)
    val currentScreen: StateFlow<Screen> = _currentScreen.asStateFlow()

    private val _uiState = MutableStateFlow(ExamUiState())
    val uiState: StateFlow<ExamUiState> = _uiState.asStateFlow()

    val allAttempts: StateFlow<List<AttemptEntity>> = dao.getAllAttempts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val skillStats: StateFlow<List<SkillStatEntity>> = _uiState
        .map { state ->
            Triple(
                state.studentName.trim().lowercase(),
                state.selectedContest.id,
                state.selectedGrade
            )
        }
        .distinctUntilChanged()
        .flatMapLatest { (student, contestId, grade) ->
            if (student.isBlank()) flowOf(emptyList())
            else dao.getSkillStatsForContext(student, contestId, grade)
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private var timerJob: Job? = null
    private var generatingTimerJob: Job? = null
    private val moshi = Moshi.Builder().build()
    private val evalListType = Types.newParameterizedType(List::class.java, QuestionEvaluation::class.java)
    private val evalAdapter = moshi.adapter<List<QuestionEvaluation>>(evalListType)
    private val testAdapter = moshi.adapter(GeneratedTest::class.java)

    init {
        // Restore last used name, contest, grade
        val savedName = prefs.getString("saved_name", "") ?: ""
        val savedContestId = prefs.getString("saved_contest", ContestType.KANGUR.id) ?: ContestType.KANGUR.id
        val savedGrade = prefs.getInt("saved_grade", 3)
        val contest = ContestType.fromId(savedContestId)
        val validGrade = if (contest.grades.contains(savedGrade)) savedGrade else contest.grades.first()
        val profile = ContestRegistry.getProfile(contest, validGrade)

        _uiState.update {
            it.copy(
                studentName = savedName,
                selectedContest = contest,
                selectedGrade = validGrade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                filterContestId = contest.id,
                filterGrade = validGrade,
                filterMode = "all"
            )
        }
    }

    fun navigateTo(screen: Screen) {
        _currentScreen.value = screen
    }

    fun setStudentName(name: String) {
        _uiState.update { it.copy(studentName = name) }
        prefs.edit().putString("saved_name", name).apply()
    }

    fun selectContest(contest: ContestType) {
        val grade = if (contest.grades.contains(_uiState.value.selectedGrade)) {
            _uiState.value.selectedGrade
        } else {
            contest.grades.first()
        }
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update {
            it.copy(
                selectedContest = contest,
                selectedGrade = grade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                filterContestId = contest.id,
                filterGrade = grade
            )
        }
        prefs.edit().putString("saved_contest", contest.id).putInt("saved_grade", grade).apply()
    }

    fun selectGrade(grade: Int) {
        val contest = _uiState.value.selectedContest
        if (!contest.grades.contains(grade)) return
        val profile = ContestRegistry.getProfile(contest, grade)
        _uiState.update {
            it.copy(
                selectedGrade = grade,
                selectedCategory = profile.categoryName,
                selectedStage = profile.stageName,
                filterGrade = grade
            )
        }
        prefs.edit().putInt("saved_grade", grade).apply()
    }

    fun selectStageOrCategory(stage: String) {
        _uiState.update { it.copy(selectedStage = stage) }
    }

    fun selectTestMode(mode: TestMode) {
        _uiState.update { it.copy(selectedMode = mode) }
    }

    fun setDifficulty(diff: DifficultyLevel) {
        _uiState.update { it.copy(difficultyLevel = diff) }
    }

    fun setQuickQuestionCount(count: Int) {
        _uiState.update { it.copy(quickQuestionCount = count.coerceIn(5, 20)) }
    }

    fun setTimerEnabled(enabled: Boolean) {
        _uiState.update { it.copy(timerEnabled = enabled) }
    }

    fun setReferenceText(text: String) {
        _uiState.update { it.copy(referenceText = text) }
    }

    fun setReferenceUrls(urls: String) {
        _uiState.update { it.copy(referenceUrls = urls) }
    }

    fun setUseBuiltinProfile(use: Boolean) {
        _uiState.update { it.copy(useBuiltinProfile = use) }
    }

    fun addReferenceUris(uris: List<Uri>) {
        if (uris.isEmpty()) return

        viewModelScope.launch(Dispatchers.IO) {
            val resolver = getApplication<Application>().contentResolver
            val loaded = mutableListOf<ReferenceAttachment>()
            var error: String? = null

            for (uri in uris.take(6)) {
                try {
                    val mime = resolver.getType(uri)?.lowercase()
                        ?: "application/octet-stream"
                    if (mime !in setOf(
                            "application/pdf",
                            "image/png",
                            "image/jpeg",
                            "image/jpg",
                            "text/plain"
                        )
                    ) {
                        error = "Pominięto nieobsługiwany typ pliku: $mime"
                        continue
                    }

                    var displayName = uri.lastPathSegment ?: "materiał"
                    resolver.query(
                        uri,
                        arrayOf(OpenableColumns.DISPLAY_NAME),
                        null,
                        null,
                        null
                    )?.use { cursor ->
                        val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                        if (index >= 0 && cursor.moveToFirst()) {
                            displayName = cursor.getString(index) ?: displayName
                        }
                    }

                    val bytes = resolver.openInputStream(uri)?.use { input ->
                        val buffer = ByteArray(8192)
                        val output = java.io.ByteArrayOutputStream()
                        var total = 0
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            total += read
                            if (total > 5 * 1024 * 1024) {
                                throw IllegalArgumentException("Plik jest większy niż 5 MB")
                            }
                            output.write(buffer, 0, read)
                        }
                        output.toByteArray()
                    } ?: continue

                    loaded += ReferenceAttachment(
                        displayName = displayName,
                        mimeType = mime,
                        bytes = bytes
                    )
                } catch (e: Exception) {
                    error = "Nie udało się dodać jednego z plików: ${e.message ?: "nieznany błąd"}"
                }
            }

            _uiState.update { state ->
                state.copy(
                    referenceAttachments = (state.referenceAttachments + loaded).take(6),
                    referenceAttachmentError = error
                )
            }
        }
    }

    fun removeReferenceAttachment(index: Int) {
        _uiState.update { state ->
            if (index !in state.referenceAttachments.indices) {
                state
            } else {
                state.copy(
                    referenceAttachments = state.referenceAttachments.toMutableList().also {
                        it.removeAt(index)
                    },
                    referenceAttachmentError = null
                )
            }
        }
    }

    fun generateTest(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        if (state.isGenerating || state.studentName.isBlank()) return

        _uiState.update { it.copy(isGenerating = true) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Inicjalizuję profil ${state.selectedContest.displayName}...", elapsedSeconds = 0)

        startGeneratingTimer(state.selectedContest.displayName, state.selectedGrade)

        viewModelScope.launch {
            val urls = state.referenceUrls.split("\n", ",").map { it.trim() }.filter { it.startsWith("http") }

            val generatedTest = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = state.selectedMode.id,
                submodeOrStage = state.selectedStage,
                quickCount = state.quickQuestionCount,
                referenceText = state.referenceText.ifBlank { null },
                referenceUrls = urls,
                referenceAttachments = state.referenceAttachments,
                difficultyLevel = state.difficultyLevel,
                useBuiltinProfile = state.useBuiltinProfile,
                onProgressUpdate = { step, total, message ->
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                }
            )

            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false, activeTest = generatedTest) }

            if (openPrintDirectly) {
                _currentScreen.value = Screen.PrintPreview(generatedTest, PrintMode.WITHOUT_ANSWERS, allowSolutions = false)
            } else {
                startExam(generatedTest)
            }
        }
    }

    fun forceOfflineGenerate(openPrintDirectly: Boolean = false) {
        val state = _uiState.value
        if (state.studentName.isBlank()) return
        stopGeneratingTimer()
        val test = OfflineQuestionBank.generateOfflineTest(
            contestType = state.selectedContest,
            grade = state.selectedGrade,
            mode = state.selectedMode.id,
            submodeOrStage = state.selectedStage,
            quickCount = state.quickQuestionCount,
            difficultyLevel = state.difficultyLevel,
            markAsDemo = true
        )
        _uiState.update { it.copy(isGenerating = false, activeTest = test) }
        if (openPrintDirectly) {
            _currentScreen.value = Screen.PrintPreview(test, PrintMode.WITHOUT_ANSWERS, allowSolutions = false)
        } else {
            startExam(test)
        }
    }

    private fun startGeneratingTimer(contestName: String, grade: Int) {
        generatingTimerJob?.cancel()
        generatingTimerJob = viewModelScope.launch {
            var secs = 0
            val dynamicMessages = listOf(
                "Krok 1/4: Analizuję strukturę konkursu $contestName dla klasy $grade...",
                "Krok 2/4: Dobieram oryginalne zadania logiczne i arytmetyczne...",
                "Krok 2/4: Przygotowuję właściwy format odpowiedzi i rysunki...",
                "Krok 3/4: Sprawdzam jednoznaczność rozwiązań i eliminuję duplikaty...",
                "Krok 3/4: Obliczam punktację, wyjaśnienia i typowe pułapki...",
                "Krok 4/4: Finalizuję i formatuję arkusz treningowy..."
            )

            while (true) {
                delay(1000)
                secs++
                val curr = _currentScreen.value
                if (curr is Screen.Generating) {
                    val msgIndex = (secs / 3).coerceIn(0, dynamicMessages.size - 1)
                    val activeStep = when {
                        secs < 3 -> 1
                        secs < 8 -> 2
                        secs < 14 -> 3
                        else -> 4
                    }
                    _currentScreen.value = Screen.Generating(
                        step = activeStep,
                        totalSteps = 4,
                        message = dynamicMessages[msgIndex],
                        elapsedSeconds = secs
                    )
                } else {
                    break
                }
            }
        }
    }

    private fun stopGeneratingTimer() {
        generatingTimerJob?.cancel()
        generatingTimerJob = null
    }

    fun generateMistakeTraining() {
        val state = _uiState.value
        if (state.studentName.isBlank()) return

        _uiState.update { it.copy(isGenerating = true, selectedMode = TestMode.MISTAKE_TRAINING) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 4, message = "Analizuję wcześniejsze błędy i słabsze tematy...", elapsedSeconds = 0)
        startGeneratingTimer(state.selectedContest.displayName, state.selectedGrade)

        viewModelScope.launch {
            val studentNorm = state.studentName.trim().lowercase()
            val weak = dao.getWeakSkills(studentNorm, state.selectedContest.id, state.selectedGrade)
            val weakSkillNames = weak.map { it.skillName }.joinToString(", ")
            val referencePrompt = if (weakSkillNames.isNotBlank()) {
                "Skup się przede wszystkim na tematach, w których uczeń popełniał błędy: $weakSkillNames"
            } else {
                "Trening ogólnych umiejętności matematycznych"
            }

            val test = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = "mistake_training",
                submodeOrStage = state.selectedStage,
                quickCount = 8,
                referenceText = referencePrompt,
                referenceUrls = emptyList(),
                difficultyLevel = state.difficultyLevel,
                useBuiltinProfile = true,
                onProgressUpdate = { step, total, message ->
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                }
            )

            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false, activeTest = test) }
            startExam(test)
        }
    }

    fun practiceSpecificSkill(skillName: String) {
        val state = _uiState.value
        if (state.studentName.isBlank()) return
        _uiState.update { it.copy(isGenerating = true, selectedMode = TestMode.PRACTICE) }
        _currentScreen.value = Screen.Generating(step = 1, totalSteps = 3, message = "Generuję 3 zadania do umiejętności: $skillName...", elapsedSeconds = 0)
        startGeneratingTimer(state.selectedContest.displayName, state.selectedGrade)

        viewModelScope.launch {
            val test = GeminiExamService.generateExam(
                contestType = state.selectedContest,
                grade = state.selectedGrade,
                mode = "practice",
                submodeOrStage = state.selectedStage,
                quickCount = 3,
                referenceText = "Wygeneruj dokładnie 3 zadania ćwiczące umiejętność: $skillName",
                referenceUrls = emptyList(),
                difficultyLevel = state.difficultyLevel,
                useBuiltinProfile = true,
                onProgressUpdate = { step, total, message ->
                    val elapsed = (_currentScreen.value as? Screen.Generating)?.elapsedSeconds ?: 0
                    _currentScreen.value = Screen.Generating(step, total, message, elapsed)
                }
            )
            stopGeneratingTimer()
            _uiState.update { it.copy(isGenerating = false, activeTest = test) }
            startExam(test)
        }
    }

    private fun startExam(test: GeneratedTest) {
        val totalSecs = (test.durationMinutes ?: 60).toLong() * 60L
        _uiState.update {
            it.copy(
                activeTest = test,
                currentQuestionIndex = 0,
                studentAnswers = emptyMap(),
                flaggedQuestionIds = emptySet(),
                remainingSeconds = totalSecs,
                elapsedSeconds = 0,
                isTimerRunning = it.timerEnabled,
                showSubmitConfirmDialog = false,
                isGenerating = false
            )
        }
        _currentScreen.value = Screen.Exam
        startTimer()
    }

    private fun startTimer() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (true) {
                delay(1000)
                _uiState.update { s ->
                    val newElapsed = s.elapsedSeconds + 1
                    val newRemaining = (s.remainingSeconds - 1).coerceAtLeast(0)
                    s.copy(elapsedSeconds = newElapsed, remainingSeconds = newRemaining)
                }
                if (_uiState.value.timerEnabled && _uiState.value.remainingSeconds <= 0) {
                    submitExam()
                    break
                }
            }
        }
    }

    fun selectAnswer(questionId: String, answer: String) {
        _uiState.update {
            val updated = it.studentAnswers.toMutableMap()
            updated[questionId] = answer
            it.copy(studentAnswers = updated)
        }
    }

    fun toggleFlagQuestion(questionId: String) {
        _uiState.update {
            val flags = it.flaggedQuestionIds.toMutableSet()
            if (flags.contains(questionId)) flags.remove(questionId) else flags.add(questionId)
            it.copy(flaggedQuestionIds = flags)
        }
    }

    fun setCurrentQuestionIndex(index: Int) {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update {
            it.copy(currentQuestionIndex = index.coerceIn(0, total - 1))
        }
    }

    fun nextQuestion() {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update {
            it.copy(currentQuestionIndex = (it.currentQuestionIndex + 1).coerceAtMost(total - 1))
        }
    }

    fun previousQuestion() {
        val total = _uiState.value.activeTest?.questions?.size ?: 1
        _uiState.update {
            it.copy(currentQuestionIndex = (it.currentQuestionIndex - 1).coerceAtLeast(0))
        }
    }

    fun showSubmitDialog(show: Boolean) {
        _uiState.update { it.copy(showSubmitConfirmDialog = show) }
    }

    fun submitExam() {
        timerJob?.cancel()
        val state = _uiState.value
        val test = state.activeTest ?: return
        _uiState.update { it.copy(showSubmitConfirmDialog = false) }

        viewModelScope.launch {
            val hasOpenAnswers = test.questions.any {
                it.type == QuestionType.OPEN_REASONING.typeId &&
                    !state.studentAnswers[it.id].isNullOrBlank()
            }

            if (hasOpenAnswers) {
                _currentScreen.value = Screen.Generating(
                    step = 1,
                    totalSteps = 1,
                    message = "Oceniam rozwiązania zadań otwartych...",
                    elapsedSeconds = 0
                )
            }

            val openEvaluations = if (hasOpenAnswers) {
                GeminiExamService.evaluateOpenAnswers(test.questions, state.studentAnswers)
            } else {
                emptyMap()
            }

            val initialResult = DeterministicScorer.scoreTest(
                testId = test.testId,
                studentName = state.studentName,
                contestId = test.contestId,
                contestName = test.contestName,
                grade = test.grade,
                category = test.category,
                stage = test.stage,
                profileVersion = test.profileVersion,
                mode = test.mode,
                scoringModel = test.scoringModel,
                startPoints = test.startPoints,
                maxPoints = test.maxPoints,
                questions = test.questions,
                studentAnswers = state.studentAnswers,
                durationSeconds = state.elapsedSeconds,
                isDemoOffline = test.isDemoOffline,
                openEvaluations = openEvaluations
            )

            val jsonEval = try {
                evalAdapter.toJson(initialResult.evaluations)
            } catch (_: Exception) {
                "[]"
            }
            val jsonTest = try {
                testAdapter.toJson(test)
            } catch (_: Exception) {
                ""
            }

            val entity = AttemptEntity(
                id = initialResult.testId,
                studentName = initialResult.studentName,
                contestId = initialResult.contestId,
                contestName = initialResult.contestName,
                grade = initialResult.grade,
                category = initialResult.category,
                stage = initialResult.stage,
                profileVersion = initialResult.profileVersion,
                mode = initialResult.mode,
                scoringModel = initialResult.scoringModel,
                startPoints = initialResult.startPoints,
                earnedPoints = initialResult.earnedPoints,
                totalPoints = initialResult.totalPoints,
                maxPoints = initialResult.maxPoints,
                percentage = initialResult.percentage,
                correctCount = initialResult.correctCount,
                wrongCount = initialResult.wrongCount,
                skippedCount = initialResult.skippedCount,
                totalQuestions = initialResult.totalQuestions,
                durationSeconds = initialResult.durationSeconds,
                completedAt = initialResult.completedAt,
                isDemoOffline = initialResult.isDemoOffline,
                evaluationsJson = jsonEval,
                testJson = jsonTest
            )
            dao.insertAttempt(entity)

            prefs.edit()
                .putString("last_result_contest", initialResult.contestId)
                .putInt("last_result_grade", initialResult.grade)
                .putString("last_result_mode", initialResult.mode)
                .putString("last_result_student", initialResult.studentName)
                .apply()

            val studentNorm = initialResult.studentName.trim().lowercase()
            if (!initialResult.isDemoOffline) for (ev in initialResult.evaluations) {
                val currentStat = dao.getSkillStat(
                    studentNorm,
                    initialResult.contestId,
                    initialResult.grade,
                    ev.skill
                )
                dao.insertSkillStat(
                    SkillStatEntity(
                        studentNameNormalized = studentNorm,
                        contestId = initialResult.contestId,
                        grade = initialResult.grade,
                        skillName = ev.skill,
                        attempts = (currentStat?.attempts ?: 0) + 1,
                        correct = (currentStat?.correct ?: 0) + if (ev.isCorrect) 1 else 0,
                        wrong = (currentStat?.wrong ?: 0) + if (!ev.isCorrect && !ev.isSkipped) 1 else 0,
                        skipped = (currentStat?.skipped ?: 0) + if (ev.isSkipped) 1 else 0,
                        lastAttemptTimestamp = System.currentTimeMillis()
                    )
                )
            }

            val rank = if (initialResult.isDemoOffline) null else try {
                dao.calculateRankPosition(
                    contestId = initialResult.contestId,
                    grade = initialResult.grade,
                    mode = initialResult.mode,
                    category = initialResult.category,
                    stage = initialResult.stage,
                    scoringModel = initialResult.scoringModel,
                    profileVersion = initialResult.profileVersion,
                    points = initialResult.totalPoints,
                    percentage = initialResult.percentage,
                    durationSeconds = initialResult.durationSeconds
                )
            } catch (_: Exception) {
                null
            }

            val totalParticipants = if (initialResult.isDemoOffline) null else try {
                dao.countParticipants(
                    contestId = initialResult.contestId,
                    grade = initialResult.grade,
                    mode = initialResult.mode,
                    category = initialResult.category,
                    stage = initialResult.stage,
                    scoringModel = initialResult.scoringModel,
                    profileVersion = initialResult.profileVersion
                )
            } catch (_: Exception) {
                null
            }

            _uiState.update {
                it.copy(
                    filterContestId = test.contestId,
                    filterGrade = test.grade,
                    filterMode = test.mode
                )
            }
            _currentScreen.value = Screen.Result(
                initialResult.copy(
                    rankingPosition = rank,
                    totalRankParticipants = totalParticipants
                )
            )
        }
    }

    fun openPastAttempt(attempt: AttemptEntity) {
        val evals = try {
            evalAdapter.fromJson(attempt.evaluationsJson) ?: emptyList()
        } catch (e: Exception) {
            emptyList()
        }

        val testResult = TestResult(
            testId = attempt.id,
            studentName = attempt.studentName,
            contestId = attempt.contestId,
            contestName = attempt.contestName,
            grade = attempt.grade,
            category = attempt.category,
            stage = attempt.stage,
            profileVersion = attempt.profileVersion,
            mode = attempt.mode,
            scoringModel = attempt.scoringModel,
            startPoints = attempt.startPoints,
            earnedPoints = attempt.earnedPoints,
            totalPoints = attempt.totalPoints,
            maxPoints = attempt.maxPoints,
            percentage = attempt.percentage,
            correctCount = attempt.correctCount,
            wrongCount = attempt.wrongCount,
            skippedCount = attempt.skippedCount,
            totalQuestions = attempt.totalQuestions,
            durationSeconds = attempt.durationSeconds,
            completedAt = attempt.completedAt,
            evaluations = evals,
            isDemoOffline = attempt.isDemoOffline
        )

        val restoredTest = try {
            if (attempt.testJson.isNotBlank()) testAdapter.fromJson(attempt.testJson) else null
        } catch (_: Exception) {
            null
        }
        // Older migrated attempts may not contain a serialized test. In that case
        // clear activeTest rather than accidentally printing a different, newer test.
        _uiState.update { it.copy(activeTest = restoredTest) }

        _currentScreen.value = Screen.Result(testResult)
    }

    fun openPrintPreview(mode: PrintMode = PrintMode.WITHOUT_ANSWERS) {
        val test = _uiState.value.activeTest ?: return
        val allowSolutions = _currentScreen.value is Screen.Result
        val safeMode = if (allowSolutions) mode else {
            if (mode == PrintMode.WITH_SOLUTIONS) PrintMode.WITHOUT_ANSWERS else mode
        }
        _currentScreen.value = Screen.PrintPreview(test, safeMode, allowSolutions)
    }

    fun getLeaderboardFlow(contestId: String?, grade: Int?, mode: String?): Flow<List<AttemptEntity>> {
        val cleanContest = if (contestId == "all" || contestId.isNullOrBlank()) null else contestId
        val cleanGrade = if (grade == null || grade <= 0) null else grade
        val cleanMode = if (mode == "all" || mode.isNullOrBlank()) null else mode

        val active = _uiState.value.activeTest
        val sameContext = active != null &&
            cleanContest == active.contestId &&
            cleanGrade == active.grade &&
            cleanMode == active.mode

        return dao.getLeaderboard(
            contestId = cleanContest,
            grade = cleanGrade,
            mode = cleanMode,
            category = if (sameContext) active?.category else null,
            stage = if (sameContext) active?.stage else null,
            scoringModel = if (sameContext) active?.scoringModel else null,
            profileVersion = if (sameContext) active?.profileVersion else null
        )
    }

    fun viewResultInLeaderboard(testResult: TestResult) {
        _uiState.update {
            it.copy(
                filterContestId = testResult.contestId,
                filterGrade = testResult.grade,
                filterMode = testResult.mode
            )
        }
        _currentScreen.value = Screen.Leaderboard
    }
}
